import pg from 'pg';

const { Pool } = pg;

export const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: Number(process.env.PGPORT || 5432),
  database: process.env.PGDATABASE || 'boletas_sedam',
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || '',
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