// backend/test-generacion-zip.js
import fs from 'fs';
import path from 'path';
import { pool, verificarConexion } from './db.js';
import { procesarArchivoBoletasXls } from './src/services/xlsParserService.js';
import { procesarPlanillaYGenerarPdfs } from './src/services/planillaBoletaService.js';
import { exportarZipSinFirmaPlanilla } from './src/services/zipExportService.js';

const RUTA_XLS = path.resolve(process.env.TEST_RUTA_XLS || './storage/uploads/boletas.xls');
const GRUPO_CODIGO = process.env.TEST_GRUPO_CODIGO || 'EMP_ESTABLE';
const CARPETA_PDFS = path.resolve('./storage/sin_firma');
const CARPETA_ZIPS = path.resolve(
  process.env.TEST_CARPETA_ZIP || './storage/exports/sin_firma'
);

async function main() {
  const inicio = Date.now();

  try {
    const conn = await verificarConexion();
    console.log('✅ Conectado a BD:', conn);

    if (!fs.existsSync(RUTA_XLS)) {
      throw new Error(`No se encontró el archivo Excel en: ${RUTA_XLS}`);
    }

    const bufferXls = fs.readFileSync(RUTA_XLS);
    const { metaPlanilla, resumen, boletas } = procesarArchivoBoletasXls(bufferXls);

    console.log('📊 Resumen Excel:', resumen);
    console.log('📅 Meta detectada:', {
      anio: metaPlanilla.anio,
      mes: metaPlanilla.mes,
      detalle: metaPlanilla.detalle,
      fuenteFinanciamiento: metaPlanilla.fuenteFinanciamiento,
      regimenExcel: metaPlanilla.regimenNombre,
    });

    const carga = await procesarPlanillaYGenerarPdfs({
      metaPlanilla: {
        ...metaPlanilla,
        grupoCodigo: GRUPO_CODIGO,
        archivoXlsNombre: path.basename(RUTA_XLS),
        rutaXlsGuardado: RUTA_XLS,
      },
      boletasData: boletas,
      usuarioId: null,
      ipOrigen: '127.0.0.1',
      carpetaSalidaBase: CARPETA_PDFS,
    });

    console.log(
      `💾 Planilla ID: ${carga.planillaId} | PDFs generados/actualizados: ${carga.totalBoletas}`
    );

    const zipRes = await exportarZipSinFirmaPlanilla({
      planillaId: carga.planillaId,
      soloPendientesFirma: true,
      usuarioId: null,
      ipOrigen: '127.0.0.1',
      carpetaSalida: CARPETA_ZIPS,
    });

    const segundos = ((Date.now() - inicio) / 1000).toFixed(2);
    console.log('📦 ZIP sin firmar generado:', {
      ...zipRes,
      tiempoTotalSeg: segundos,
    });
  } catch (err) {
    console.error('❌ Error en test de generación y zipeado:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();