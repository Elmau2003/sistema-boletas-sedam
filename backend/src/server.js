// src/server.js
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { pool, verificarConexionBD } from './config/db.js';

import authRoutes from './routes/auth.routes.js';
import gruposRoutes from './routes/grupos.routes.js';
import planillasRoutes from './routes/planillas.routes.js';
import trabajadoresRoutes from './routes/trabajadores.routes.js';
import boletasRoutes from './routes/boletas.routes.js';
import auditoriaRoutes from './routes/auditoria.routes.js';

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

app.get('/api/health', async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, codigo, nombre FROM grupos_laborales WHERE activo = TRUE ORDER BY orden'
    );
    res.json({ ok: true, servicio: 'API Boletas SEDAM Huancayo', grupos: rows });
  } catch (error) {
    next(error);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/grupos', gruposRoutes);
app.use('/api/planillas', planillasRoutes);
app.use('/api/trabajadores', trabajadoresRoutes);
app.use('/api/boletas', boletasRoutes);
app.use('/api/auditoria', auditoriaRoutes);

app.use((_req, res) => {
  res.status(404).json({ ok: false, error: 'Ruta no encontrada.' });
});

app.use((err, _req, res, _next) => {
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