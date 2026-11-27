// backend/src/services/firmaImportService.js
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import zlib from 'zlib';
import { pool } from '../../db.js';

function calcularSha256Archivo(rutaArchivo) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(rutaArchivo);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

function normalizarDni(dni) {
  return String(dni || '').replace(/\D/g, '').trim().padStart(8, '0');
}

function extraerEntradasZip(zipBuffer) {
  if (!Buffer.isBuffer(zipBuffer) || zipBuffer.length < 22) {
    throw new Error('El archivo ZIP está vacío o corrupto.');
  }

  let eocdOffset = -1;
  const minScan = Math.max(0, zipBuffer.length - 65557);
  for (let i = zipBuffer.length - 22; i >= minScan; i--) {
    if (zipBuffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset === -1) {
    throw new Error('No se encontró la cabecera final (EOCD) del archivo ZIP.');
  }

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  const centralDirSize = zipBuffer.readUInt32LE(eocdOffset + 12);
  const centralDirOffset = zipBuffer.readUInt32LE(eocdOffset + 16);

  if (centralDirOffset + centralDirSize > zipBuffer.length) {
    throw new Error('El directorio central del ZIP excede el tamaño del archivo.');
  }

  const entradas = [];
  let cursor = centralDirOffset;

  for (let idx = 0; idx < totalEntries; idx++) {
    if (cursor + 46 > zipBuffer.length || zipBuffer.readUInt32LE(cursor) !== 0x02014b50) {
      throw new Error(`Entrada central inválida en el ZIP (índice ${idx}).`);
    }

    const flags = zipBuffer.readUInt16LE(cursor + 8);
    const method = zipBuffer.readUInt16LE(cursor + 10);
    const compressedSize = zipBuffer.readUInt32LE(cursor + 20);
    const uncompressedSize = zipBuffer.readUInt32LE(cursor + 24);
    const fileNameLen = zipBuffer.readUInt16LE(cursor + 28);
    const extraFieldLen = zipBuffer.readUInt16LE(cursor + 30);
    const commentLen = zipBuffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(cursor + 42);

    const isUtf8 = (flags & 0x0800) !== 0;
    const rawName = zipBuffer.subarray(cursor + 46, cursor + 46 + fileNameLen);
    const entryName = rawName.toString(isUtf8 ? 'utf8' : 'latin1');

    cursor += 46 + fileNameLen + extraFieldLen + commentLen;

    if (entryName.endsWith('/') || entryName.endsWith('\\')) {
      continue;
    }

    if (
      localHeaderOffset + 30 > zipBuffer.length ||
      zipBuffer.readUInt32LE(localHeaderOffset) !== 0x04034b50
    ) {
      throw new Error(`Local file header inválido para "${entryName}".`);
    }

    const localNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compressedSize;

    if (dataEnd > zipBuffer.length) {
      throw new Error(`Datos truncados en el ZIP para "${entryName}".`);
    }

    const rawData = zipBuffer.subarray(dataStart, dataEnd);
    let contenido;

    if (method === 0) {
      contenido = Buffer.from(rawData);
    } else if (method === 8) {
      contenido = zlib.inflateRawSync(rawData);
    } else {
      throw new Error(`Método de compresión ZIP no soportado (${method}) en "${entryName}".`);
    }

    if (uncompressedSize > 0 && contenido.length !== uncompressedSize) {
      throw new Error(`Tamaño descomprimido no coincide en "${entryName}".`);
    }

    entradas.push({
      nombreOriginal: entryName,
      nombreBase: path.basename(entryName),
      contenido,
    });
  }

  return entradas;
}

function parsearNombrePdfBoleta(nombreBase) {
  const match = nombreBase.match(/^(\d{4})_(\d{2})_(\d{6,10})(\[F\])?\.pdf$/i);
  if (!match) return null;

  return {
    anio: Number(match[1]),
    mes: Number(match[2]),
    dni: normalizarDni(match[3]),
    tieneMarcaFirmado: Boolean(match[4]),
  };
}

export async function importarZipFirmado({
  rutaZip,
  bufferZip,
  planillaId = null,
  exigirMarcaFirmado = true,
  usuarioId = null,
  ipOrigen = null,
  carpetaFirmadosBase = path.join(process.cwd(), 'storage', 'firmados'),
}) {
  let zipData = bufferZip;
  if (!zipData) {
    if (!rutaZip) {
      throw new Error('Debes proporcionar rutaZip o bufferZip.');
    }
    zipData = fs.readFileSync(rutaZip);
  }

  const entradas = extraerEntradasZip(zipData);
  const pdfEntradas = entradas.filter((e) => e.nombreBase.toLowerCase().endsWith('.pdf'));

  if (pdfEntradas.length === 0) {
    throw new Error('El archivo ZIP no contiene ningún archivo PDF.');
  }

  const client = await pool.connect();
  const guardadosEnCorrida = [];

  const reporte = {
    totalEnZip: pdfEntradas.length,
    importados: [],
    omitidos: [],
    errores: [],
  };

  try {
    await client.query('BEGIN');

    if (planillaId !== null && planillaId !== undefined) {
      const pRes = await client.query('SELECT id FROM planillas WHERE id = $1', [Number(planillaId)]);
      if (pRes.rows.length === 0) {
        throw new Error(`No existe planilla con id: ${planillaId}`);
      }
    }

    const planillasAfectadas = new Set();

    for (const entrada of pdfEntradas) {
      const parsed = parsearNombrePdfBoleta(entrada.nombreBase);
      if (!parsed) {
        reporte.errores.push({
          archivo: entrada.nombreBase,
          motivo: 'Nombre de PDF no coincide con el formato esperado AAAA_MM_DNI[F].pdf',
        });
        continue;
      }

      if (exigirMarcaFirmado && !parsed.tieneMarcaFirmado) {
        reporte.omitidos.push({
          archivo: entrada.nombreBase,
          dni: parsed.dni,
          motivo: 'El archivo no tiene la marca [F] de firmado por FirmaONPE',
        });
        continue;
      }

      const params = [parsed.dni, parsed.anio, parsed.mes];
      let sqlBuscar = `
        SELECT
          b.id,
          b.planilla_id,
          b.trabajador_codigo,
          b.canal_asignado,
          b.estado_entrega,
          b.firmado_digitalmente,
          p.anio,
          p.mes
        FROM boletas b
        INNER JOIN trabajadores t ON t.codigo = b.trabajador_codigo
        INNER JOIN planillas p ON p.id = b.planilla_id
        WHERE LPAD(TRIM(t.dni), 8, '0') = $1
          AND p.anio = $2
          AND p.mes = $3
      `;

      if (planillaId !== null && planillaId !== undefined) {
        sqlBuscar += ' AND b.planilla_id = $4';
        params.push(Number(planillaId));
      }

      sqlBuscar += ' ORDER BY b.id DESC LIMIT 1';

      const bolRes = await client.query(sqlBuscar, params);
      if (bolRes.rows.length === 0) {
        reporte.errores.push({
          archivo: entrada.nombreBase,
          dni: parsed.dni,
          motivo: `No se encontró boleta para DNI ${parsed.dni} en periodo ${parsed.anio}-${String(parsed.mes).padStart(2, '0')}`,
        });
        continue;
      }

      const boleta = bolRes.rows[0];
      const carpetaDestino = path.join(carpetaFirmadosBase, String(boleta.planilla_id));
      fs.mkdirSync(carpetaDestino, { recursive: true });

      const nombreSeguro = path.basename(entrada.nombreBase);
      const rutaDestino = path.join(carpetaDestino, nombreSeguro);
      fs.writeFileSync(rutaDestino, entrada.contenido);
      guardadosEnCorrida.push(rutaDestino);

      const hashFirmado = await calcularSha256Archivo(rutaDestino);

      let nuevoEstadoEntrega = boleta.estado_entrega;
      if (['PENDIENTE_FIRMA', 'LISTO_ENVIO', 'PENDIENTE_VENTANILLA'].includes(boleta.estado_entrega)) {
        nuevoEstadoEntrega =
          boleta.canal_asignado === 'CORREO' ? 'LISTO_ENVIO' : 'PENDIENTE_VENTANILLA';
      }

      await client.query(
        `
        UPDATE boletas
        SET
          firmado_digitalmente = TRUE,
          firmado_en = NOW(),
          ruta_pdf_firmado = $1,
          hash_sha256_firmado = $2,
          estado_entrega = $3,
          mensaje_error = NULL
        WHERE id = $4
        `,
        [rutaDestino, hashFirmado, nuevoEstadoEntrega, boleta.id]
      );

      await client.query(
        `
        INSERT INTO auditoria_entregas (boleta_id, accion, detalle, usuario_id, ip_origen)
        VALUES ($1, 'FIRMADO_IMPORTADO', $2, $3, $4)
        `,
        [
          boleta.id,
          `Importado ${nombreSeguro} (sha256_firmado=${hashFirmado.slice(0, 12)}..., estado=${nuevoEstadoEntrega})`,
          usuarioId,
          ipOrigen,
        ]
      );

      planillasAfectadas.add(boleta.planilla_id);
      reporte.importados.push({
        boletaId: boleta.id,
        planillaId: boleta.planilla_id,
        dni: parsed.dni,
        archivo: nombreSeguro,
        hashFirmado,
        estadoEntrega: nuevoEstadoEntrega,
      });
    }

    for (const pId of planillasAfectadas) {
      const countsRes = await client.query(
        `
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE firmado_digitalmente = TRUE)::int AS firmadas,
          MAX(p.estado) AS estado_actual
        FROM boletas b
        INNER JOIN planillas p ON p.id = b.planilla_id
        WHERE b.planilla_id = $1
        GROUP BY p.estado
        `,
        [pId]
      );

      if (countsRes.rows.length > 0) {
        const { total, firmadas, estado_actual: estadoActual } = countsRes.rows[0];
        if (estadoActual !== 'DISTRIBUIDO' && estadoActual !== 'ANULADA') {
          let nuevoEstadoPlanilla = estadoActual;
          if (total > 0 && firmadas === total) {
            nuevoEstadoPlanilla = 'FIRMADO_COMPLETO';
          } else if (firmadas > 0) {
            nuevoEstadoPlanilla = 'FIRMADO_PARCIAL';
          }

          if (nuevoEstadoPlanilla !== estadoActual) {
            await client.query('UPDATE planillas SET estado = $1 WHERE id = $2', [
              nuevoEstadoPlanilla,
              pId,
            ]);
          }
        }
      }
    }

    await client.query('COMMIT');
    return reporte;
  } catch (err) {
    await client.query('ROLLBACK');
    for (const ruta of guardadosEnCorrida) {
      fs.rmSync(ruta, { force: true });
    }
    throw err;
  } finally {
    client.release();
  }
}