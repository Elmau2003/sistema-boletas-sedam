// backend/test-import-zip.js
import path from 'path';
import { pool, verificarConexion } from './db.js';
import { importarZipFirmado } from './src/services/firmaImportService.js';

const RUTA_ZIP = path.resolve(process.argv[2] || './storage/imports/firmados.zip');
const PLANILLA_ID = process.argv[3] ? Number(process.argv[3]) : null;
const EXIGIR_MARCA = process.env.TEST_EXIGIR_MARCA !== 'false';

async function main() {
  try {
    await verificarConexion();
    const res = await importarZipFirmado({
      rutaZip: RUTA_ZIP,
      planillaId: PLANILLA_ID,
      exigirMarcaFirmado: EXIGIR_MARCA,
      usuarioId: null,
      ipOrigen: '127.0.0.1',
    });

    console.log('✅ Importación finalizada:', {
      totalEnZip: res.totalEnZip,
      importados: res.importados.length,
      omitidos: res.omitidos.length,
      errores: res.errores.length,
    });

    if (res.omitidos.length) console.log('⚠️ Omitidos:', res.omitidos);
    if (res.errores.length) console.log('❌ Errores:', res.errores);
  } catch (err) {
    console.error('❌ Error al importar ZIP firmado:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();