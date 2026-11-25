import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

export const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'boletas_sedam',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
  max: 15,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('❌ Error inesperado en el pool de PostgreSQL:', err);
});

export async function verificarConexionBD() {
  const client = await pool.connect();
  try {
    const res = await client.query('SELECT NOW() AS hora_servidor, current_database() AS bd');
    const grupos = await client.query('SELECT COUNT(*)::int AS total FROM grupos_laborales');
    console.log(
      `✅ PostgreSQL conectado [${res.rows[0].bd}] | Grupos laborales cargados: ${grupos.rows[0].total}`
    );
  } finally {
    client.release();
  }
}