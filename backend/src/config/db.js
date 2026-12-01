// src/config/db.js
import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

const passwordRaw = process.env.DB_PASSWORD ?? process.env.PGPASSWORD ?? '';

export const pool = new Pool({
  host: process.env.DB_HOST || process.env.PGHOST || 'localhost',
  port: Number(process.env.DB_PORT || process.env.PGPORT || 5432),
  database: process.env.DB_NAME || process.env.PGDATABASE || 'boletas_sedam',
  user: process.env.DB_USER || process.env.PGUSER || 'postgres',
  password: String(passwordRaw),
  max: Number(process.env.PGPOOL_MAX || 10),
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on('error', (err) => {
  console.error('Error inesperado en el pool de PostgreSQL:', err);
});

export async function verificarConexion() {
  const client = await pool.connect();
  try {
    const res = await client.query('SELECT current_database() AS db, NOW() AS ahora');
    return res.rows[0];
  } finally {
    client.release();
  }
}

export const verificarConexionBD = verificarConexion;