// backend/src/services/zipExportService.js
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { pool } from '../../db.js';

function crearZipBuffer(archivos) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const { nombreArchivo, contenido } of archivos) {
    const nameBuf = Buffer.from(nombreArchivo, 'utf8');
    const dataBuf = Buffer.isBuffer(contenido) ? contenido : Buffer.from(contenido);
    const crc = zlib.crc32(dataBuf) >>> 0;

    // Local file header (30 bytes + name + data)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // signature
    localHeader.writeUInt16LE(20, 4);         // version needed (2.0)
    localHeader.writeUInt16LE(0x0800, 6);     // UTF-8 filename flag
    localHeader.writeUInt16LE(0, 8);          // compression method: 0 = STORE
    localHeader.writeUInt16LE(0, 10);         // mod time
    localHeader.writeUInt16LE(0x0021, 12);     // mod date
    localHeader.writeUInt32LE(crc, 14);       // crc-32
    localHeader.writeUInt32LE(dataBuf.length, 18); // compressed size
    localHeader.writeUInt32LE(dataBuf.length, 22); // uncompressed size
    localHeader.writeUInt16LE(nameBuf.length, 26); // file name length
    localHeader.writeUInt16LE(0, 28);         // extra field length

    localParts.push(localHeader, nameBuf, dataBuf);

    // Central directory header (46 bytes + name)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // signature
    centralHeader.writeUInt16LE(20, 4);         // version made by
    centralHeader.writeUInt16LE(20, 6);         // version needed
    centralHeader.writeUInt16LE(0x0800, 8);     // UTF-8 flag
    centralHeader.writeUInt16LE(0, 10);         // compression: STORE
    centralHeader.writeUInt16LE(0, 12);         // mod time
    centralHeader.writeUInt16LE(0x0021, 14);     // mod date
    centralHeader.writeUInt32LE(crc, 16);       // crc-32
    centralHeader.writeUInt32LE(dataBuf.length, 20); // compressed size
    centralHeader.writeUInt32LE(dataBuf.length, 24); // uncompressed size
    centralHeader.writeUInt16LE(nameBuf.length, 28); // file name length
    centralHeader.writeUInt16LE(0, 30);         // extra field length
    centralHeader.writeUInt16LE(0, 32);         // comment length
    centralHeader.writeUInt16LE(0, 34);         // disk number start
    centralHeader.writeUInt16LE(0, 36);         // internal file attributes
    centralHeader.writeUInt32LE(0, 38);         // external file attributes
    centralHeader.writeUInt32LE(offset, 42);    // relative offset of local header

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + dataBuf.length;
  }

  const centralSize = centralParts.reduce((acc, b) => acc + b.length, 0);
  const centralOffset = offset;

  // End of central directory record (22 bytes)
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);          // signature
  eocd.writeUInt16LE(0, 4);                   // number of this disk
  eocd.writeUInt16LE(0, 6);                   // disk with start of central directory
  eocd.writeUInt16LE(archivos.length, 8);     // entries on this disk
  eocd.writeUInt16LE(archivos.length, 10);    // total entries
  eocd.writeUInt32LE(centralSize, 12);        // size of central directory
  eocd.writeUInt32LE(centralOffset, 16);      // offset of start of central directory
  eocd.writeUInt16LE(0, 20);                  // comment length

  return Buffer.concat([...localParts, ...centralParts, eocd]);
}

export async function exportarZipSinFirmaPlanilla({
  planillaId,
  soloPendientesFirma = true,
  usuarioId = null,
  ipOrigen = null,
  carpetaSalida = path.join(process.cwd(), 'storage', 'exports', 'sin_firma'),
}) {
  const idNum = Number(planillaId);
  if (!Number.isInteger(idNum) || idNum <= 0) {
    throw new Error(`planillaId inválido: ${planillaId}`);
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const planRes = await client.query(
      'SELECT id, anio, mes, estado FROM planillas WHERE id = $1',
      [idNum]
    );
    if (planRes.rows.length === 0) {
      throw new Error(`No existe la planilla con id: ${idNum}`);
    }
    const planilla = planRes.rows[0];

    const filtroEstado = soloPendientesFirma
      ? `AND estado_entrega = 'PENDIENTE_FIRMA'`
      : '';

    const bolRes = await client.query(
      `
      SELECT id, trabajador_codigo, nombre_archivo_pdf, ruta_pdf_generado
      FROM boletas
      WHERE planilla_id = $1
        AND ruta_pdf_generado IS NOT NULL
        ${filtroEstado}
      ORDER BY id ASC
      `,
      [idNum]
    );

    if (bolRes.rows.length === 0) {
      throw new Error(`No hay boletas disponibles para exportar en ZIP en la planilla ${idNum}.`);
    }

    const archivosZip = [];
    for (const b of bolRes.rows) {
      if (!fs.existsSync(b.ruta_pdf_generado)) {
        throw new Error(`No se encontró el PDF en disco para boleta ${b.id}: ${b.ruta_pdf_generado}`);
      }
      const contenido = fs.readFileSync(b.ruta_pdf_generado);
      archivosZip.push({
        nombreArchivo: b.nombre_archivo_pdf,
        contenido,
      });
    }

    fs.mkdirSync(carpetaSalida, { recursive: true });
    const mm = String(planilla.mes).padStart(2, '0');
    const nombreZip = `planilla_${idNum}_${planilla.anio}_${mm}_sin_firma.zip`;
    const rutaZip = path.join(carpetaSalida, nombreZip);

    const zipBuffer = crearZipBuffer(archivosZip);
    fs.writeFileSync(rutaZip, zipBuffer);

    if (planilla.estado === 'PROCESADO') {
      await client.query(
        `UPDATE planillas SET estado = 'ZIP_EXPORTADO' WHERE id = $1`,
        [idNum]
      );
    }

    for (const b of bolRes.rows) {
      await client.query(
        `
        INSERT INTO auditoria_entregas (boleta_id, accion, detalle, usuario_id, ip_origen)
        VALUES ($1, 'ZIP_EXPORTADO', $2, $3, $4)
        `,
        [
          b.id,
          `Incluido ${b.nombre_archivo_pdf} en ${nombreZip}`,
          usuarioId,
          ipOrigen,
        ]
      );
    }

    await client.query('COMMIT');

    return {
      planillaId: idNum,
      nombreZip,
      rutaZip,
      totalArchivos: archivosZip.length,
      tamanoBytes: zipBuffer.length,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}