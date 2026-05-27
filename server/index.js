import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { dbRun, dbAll, dbGet, hashPassword, initializeDatabase } from './db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5050;
const JWT_SECRET = process.env.JWT_SECRET || 'she-can-secret-key-2026-xyz';

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Middleware: Verify JWT token on protected routes
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required. Please log in.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Session expired or invalid token. Please log in again.' });
    }
    req.user = user;
    next();
  });
}

// ==========================================
// API ROUTES
// ==========================================

// Public: Submit volunteer/student form
app.post('/api/submissions', async (req, res) => {
  const { name, email, role, message } = req.body;

  // Server-side validation
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Full Name is required.' });
  }
  if (!email || !email.trim()) {
    return res.status(400).json({ error: 'Email Address is required.' });
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (!role || !['student', 'mentor', 'volunteer'].includes(role)) {
    return res.status(400).json({ error: 'Please select a valid joining role.' });
  }

  try {
    // PostgreSQL uses $1, $2 … placeholders and RETURNING to get the new row id
    const result = await dbRun(
      `INSERT INTO submissions (name, email, role, message)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [name.trim(), email.trim(), role, message ? message.trim() : '']
    );

    res.status(201).json({
      success: true,
      message: 'Form submitted successfully!',
      submissionId: result.insertId
    });
  } catch (err) {
    console.error('Error saving submission:', err.message);
    res.status(500).json({ error: 'Failed to save submission. Please try again later.' });
  }
});

// Public: Admin login → returns a signed JWT
app.post('/api/admin/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  try {
    const admin = await dbGet('SELECT * FROM admins WHERE username = $1', [username]);

    if (!admin) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const hashedInput = hashPassword(password);
    if (hashedInput !== admin.password) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const token = jwt.sign(
      { id: admin.id, username: admin.username },
      JWT_SECRET,
      { expiresIn: '2h' }
    );

    res.json({ success: true, token, admin: { username: admin.username } });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ error: 'An error occurred during login. Please try again.' });
  }
});

// Protected: Retrieve all submissions
app.get('/api/admin/submissions', authenticateToken, async (req, res) => {
  try {
    const submissions = await dbAll('SELECT * FROM submissions ORDER BY created_at DESC');
    res.json(submissions);
  } catch (err) {
    console.error('Error fetching submissions:', err.message);
    res.status(500).json({ error: 'Failed to retrieve submissions.' });
  }
});

// Protected: Delete one submission by id
app.delete('/api/admin/submissions/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;

  try {
    const submission = await dbGet('SELECT id FROM submissions WHERE id = $1', [id]);
    if (!submission) {
      return res.status(404).json({ error: 'Submission not found.' });
    }

    await dbRun('DELETE FROM submissions WHERE id = $1', [id]);
    res.json({ success: true, message: 'Submission deleted successfully.' });
  } catch (err) {
    console.error('Error deleting submission:', err.message);
    res.status(500).json({ error: 'Failed to delete submission.' });
  }
});

// Serve Vite build in production
const distPath = path.join(__dirname, '../dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));

  app.get('*', (req, res, next) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(distPath, 'index.html'));
    } else {
      next();
    }
  });
}

// Error-handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal Server Error' });
});

// ─── Boot ─────────────────────────────────────────────────────────────────────
async function start() {
  try {
    await initializeDatabase();   // create tables & seed admin in PostgreSQL
    app.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
