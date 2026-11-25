import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { pool, verificarConexionBD } from './config/db.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3005;

app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

// Ruta de verificación de salud y grupos laborales
app.get('/api/health', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT id, codigo, nombre FROM grupos_laborales ORDER BY orden');
    res.json({ ok: true, servicio: 'API Boletas SEDAM Huancayo', grupos: rows });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

async function iniciarServidor() {
  try {
    await verificarConexionBD();
    app.listen(PORT, () => {
      console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ No se pudo iniciar el servidor:', error.message);
    process.exit(1);
  }
}

iniciarServidor();