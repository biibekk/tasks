import pg from 'pg';
import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

const { Pool } = pg;

// Create a connection pool using DATABASE_URL from environment
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/shecan',
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

pool.on('connect', () => {
  console.log('Connected to the She Can Foundation PostgreSQL database.');
});

pool.on('error', (err) => {
  console.error('Unexpected database pool error:', err.message);
  process.exit(-1);
});

// Password hashing using Node.js built-in crypto
export function hashPassword(password) {
  const salt = 'she-can-salt-2026';
  return crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
}

// Initialize tables and seed default admin
export async function initializeDatabase() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Create submissions table
    await client.query(`
      CREATE TABLE IF NOT EXISTS submissions (
        id        SERIAL PRIMARY KEY,
        name      TEXT NOT NULL,
        email     TEXT NOT NULL,
        role      TEXT NOT NULL,
        message   TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // 2. Create admins table
    await client.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id       SERIAL PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL
      )
    `);

    await client.query('COMMIT');
    console.log('Database tables are ready.');

    // Seed default admin if none exist
    await seedDefaultAdmin();

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error initialising database:', err.message);
    throw err;
  } finally {
    client.release();
  }
}

async function seedDefaultAdmin() {
  const defaultUsername = 'admin';
  const defaultPassword = 'admin123';

  const existing = await pool.query('SELECT id FROM admins WHERE username = $1', [defaultUsername]);
  if (existing.rows.length === 0) {
    const hashed = hashPassword(defaultPassword);
    await pool.query('INSERT INTO admins (username, password) VALUES ($1, $2)', [defaultUsername, hashed]);
    console.log(`Default administrator seeded — username: ${defaultUsername} / password: ${defaultPassword}`);
  }
}

// ─── Query helpers ────────────────────────────────────────────────────────────

/** Run an INSERT / UPDATE / DELETE and return { rows, rowCount, insertId }. */
export async function dbRun(query, params = []) {
  const result = await pool.query(query, params);
  return {
    rows: result.rows,
    rowCount: result.rowCount,
    insertId: result.rows[0]?.id ?? null
  };
}

/** Return all matching rows. */
export async function dbAll(query, params = []) {
  const result = await pool.query(query, params);
  return result.rows;
}

/** Return the first matching row, or undefined. */
export async function dbGet(query, params = []) {
  const result = await pool.query(query, params);
  return result.rows[0];
}

export default pool;
