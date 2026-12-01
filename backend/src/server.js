import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { pool, verificarConexionBD } from './config/db.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3005);

const origenesPermitidos = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || origenesPermitidos.length === 0 || origenesPermitidos.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origen no permitido por política CORS.'));
    },
  })
);
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));

// Ruta de verificación de salud y grupos laborales
app.get('/api/health', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, codigo, nombre FROM grupos_laborales WHERE activo = TRUE ORDER BY orden'
    );
    res.json({ ok: true, servicio: 'API Boletas SEDAM Huancayo', grupos: rows });
  } catch (error) {
    next(error);
  }
});

// Middleware 404 para rutas no encontradas
app.use((req, res) => {
  res.status(404).json({ ok: false, error: 'Ruta no encontrada.' });
});

// Middleware centralizado de manejo de errores
app.use((err, req, res, _next) => {
  const status = err.status || err.statusCode || 500;
  const mensaje = status >= 500 ? 'Error interno del servidor.' : err.message;
  if (status >= 500) {
    console.error('❌ Error no controlado:', err);
  }
  res.status(status).json({ ok: false, error: mensaje });
});

let servidor = null;

async function iniciarServidor() {
  try {
    await verificarConexionBD();
    servidor = app.listen(PORT, () => {
      console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ No se pudo iniciar el servidor:', error.message);
    process.exit(1);
  }
}

async function apagarServidor(senal) {
  console.log(`\n🛑 Recibida señal ${senal}, cerrando servidor...`);
  try {
    if (servidor) {
      await new Promise((resolve) => servidor.close(resolve));
    }
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('❌ Error al cerrar recursos:', err.message);
    process.exit(1);
  }
}

process.on('SIGINT', () => apagarServidor('SIGINT'));
process.on('SIGTERM', () => apagarServidor('SIGTERM'));

iniciarServidor();