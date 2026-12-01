// backend/test-correo.js
import { pool, verificarConexion } from './db.js';
import { verificarConexionSmtp, enviarCorreoBoleta } from './src/services/correoService.js';
import { reenviarBoleta } from './src/services/ventanillaService.js';

const BOLETA_ID = Number(process.argv[2] || 1);
const CORREO_PRUEBA = process.argv[3] || null;

async function main() {
  try {
    await verificarConexion();
    await verificarConexionSmtp();
    console.log('✅ Conexión SMTP con Google Workspace verificada');

    if (CORREO_PRUEBA) {
      const res = await reenviarBoleta({
        boletaId: BOLETA_ID,
        correoDestinoOverride: CORREO_PRUEBA,
        motivo: 'Prueba de envío con Google Workspace',
        enviarFn: (b) =>
          enviarCorreoBoleta(b, {
            esReenvio: true,
            motivo: 'Prueba de envío con Google Workspace',
          }),
        ipOrigen: '127.0.0.1',
      });
      console.log('📧 Envío de prueba completado:', res);
    } else {
      console.log('ℹ️ Pasa un correo destino como 2do argumento para enviar una boleta de prueba.');
      console.log('   Ejemplo: node --env-file=.env test-correo.js 1 tu_correo@gmail.com');
    }
  } catch (err) {
    console.error('❌ Error en prueba de correo:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();