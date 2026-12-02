// backend/src/services/zipExportService.js
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { pool } from '../config/db.js';

const require = createRequire(import.meta.url);
const { ZipArchive } = require('archiver');

function escribirZipEnDisco(archivos, rutaSalidaZip) {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(rutaSalidaZip);
    const archive = new ZipArchive({ zlib: { level: 9 } });

    let settled = false;
    const fail = (err) => {
      if (!settled) {
        settled = true;
        archive.destroy();
        reject(err);
      }
    };

    output.on('close', () => {
      if (!settled) {
        settled = true;
        resolve(archive.pointer());
      }
    });

    output.on('error', fail);
    archive.on('warning', (err) => {
      if (err.code !== 'ENOENT') {
        fail(err);
      }
    });
    archive.on('error', fail);

    archive.pipe(output);

    for (const { nombreArchivo, rutaArchivo } of archivos) {
      archive.file(rutaArchivo, { name: nombreArchivo });
    }

    archive.finalize();
  });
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
  let rutaZip = null;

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
      if (!b.ruta_pdf_generado || !fs.existsSync(b.ruta_pdf_generado)) {
        throw new Error(`No se encontró el PDF en disco para boleta ${b.id}: ${b.ruta_pdf_generado}`);
      }
      const nombreSeguro = path.basename(b.nombre_archivo_pdf);
      archivosZip.push({
        nombreArchivo: nombreSeguro,
        rutaArchivo: b.ruta_pdf_generado,
      });
    }

    fs.mkdirSync(carpetaSalida, { recursive: true });
    const mm = String(planilla.mes).padStart(2, '0');
    const nombreZip = `planilla_${idNum}_${planilla.anio}_${mm}_sin_firma.zip`;
    rutaZip = path.join(carpetaSalida, nombreZip);

    const tamanoBytes = await escribirZipEnDisco(archivosZip, rutaZip);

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
          `Incluido ${path.basename(b.nombre_archivo_pdf)} en ${nombreZip}`,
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
      tamanoBytes,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    if (rutaZip) {
      fs.rmSync(rutaZip, { force: true });
    }
    throw err;
  } finally {
    client.release();
  }
}