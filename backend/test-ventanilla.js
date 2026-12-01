// backend/test-ventanilla.js
import { pool, verificarConexion } from './db.js';
import {
  listarBoletasVentanilla,
  registrarEntregaVentanilla,
  listarBoletasEnviadas,
  reenviarBoleta,
} from './src/services/ventanillaService.js';

const PLANILLA_ID = Number(process.argv[2] || 1);

async function main() {
  try {
    await verificarConexion();

    const pendientes = await listarBoletasVentanilla({
      planillaId: PLANILLA_ID,
      soloPendientes: true,
    });
    console.log(`📋 Pendientes ventanilla (planilla ${PLANILLA_ID}): ${pendientes.length}`);
    if (pendientes[0]) {
      console.log('Primera pendiente:', pendientes[0]);

      const entrega = await registrarEntregaVentanilla({
        boletaId: pendientes[0].boleta_id,
        observacion: 'Entrega de prueba en ventanilla',
        ipOrigen: '127.0.0.1',
      });
      console.log('✅ Entrega registrada:', entrega);

      const reentrega = await reenviarBoleta({
        boletaId: pendientes[0].boleta_id,
        motivo: 'Copia solicitada por trabajador',
        ipOrigen: '127.0.0.1',
      });
      console.log('🔁 Reentrega registrada:', reentrega);
    }

    const enviadas = await listarBoletasEnviadas({ planillaId: PLANILLA_ID });
    console.log(`📤 Enviadas / entregadas registradas: ${enviadas.length}`);
  } catch (err) {
    console.error('❌ Error en prueba de ventanilla:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();