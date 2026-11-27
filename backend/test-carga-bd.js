// backend/test-carga-bd.js
import fs from 'fs';
import path from 'path';
import { verificarConexion, pool } from './db.js';
import { procesarArchivoBoletasXls } from './src/services/xlsParserService.js';
import { procesarPlanillaYGenerarPdfs } from './src/services/planillaBoletaService.js';

const RUTA_XLS = path.resolve('./storage/uploads/boletas.xls');
const GRUPO_CODIGO = process.env.TEST_GRUPO_CODIGO || 'EMP_ESTABLE';

async function main() {
  try {
    const conn = await verificarConexion();
    console.log('✅ Conectado a BD:', conn);

    const buffer = fs.readFileSync(RUTA_XLS);
    const { metaPlanilla, resumen, boletas } = procesarArchivoBoletasXls(buffer);

    const resultado = await procesarPlanillaYGenerarPdfs({
      metaPlanilla: {
        ...metaPlanilla,
        grupoCodigo: GRUPO_CODIGO,
        archivoXlsNombre: path.basename(RUTA_XLS),
        rutaXlsGuardado: RUTA_XLS,
      },
      boletasData: boletas,
      usuarioId: null,
      ipOrigen: '127.0.0.1',
    });

    console.log('📊 Resumen Excel:', resumen);
    console.log(`💾 Planilla ID: ${resultado.planillaId} | Boletas procesadas: ${resultado.totalBoletas}`);
    console.log('📄 Muestra de boletas:', resultado.boletas.slice(0, 3));
  } catch (err) {
    console.error('❌ Error en la prueba:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();