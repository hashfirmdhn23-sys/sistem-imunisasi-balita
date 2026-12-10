const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');
const { asyncHandler, HttpError } = require('../utils/http');
const { requireText, optionalEmail, normalizeWhatsApp } = require('../utils/validation');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

function makeToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '8h' });
}

router.post('/register', asyncHandler(async (req, res) => {
  const nama = requireText(req.body.nama, 'Nama lengkap');
  const wa = normalizeWhatsApp(req.body.wa);
  const email = optionalEmail(req.body.email);
  const password = String(req.body.password || '');
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) throw new HttpError(400, 'Password harus 8-72 byte.');

  const [existing] = await pool.execute(
    'SELECT id FROM users WHERE wa = ? OR (? IS NOT NULL AND email = ?) LIMIT 1',
    [wa, email, email]
  );
  if (existing.length) throw new HttpError(409, 'Nomor WhatsApp atau email sudah terdaftar.');

  const passwordHash = await bcrypt.hash(password, 12);
  const [result] = await pool.execute(
    'INSERT INTO users (nama, wa, email, password_hash) VALUES (?, ?, ?, ?)',
    [nama, wa, email, passwordHash]
  );
  const user = { id: result.insertId, nama, wa, email };
  const token = makeToken({ sub: String(user.id), role: 'parent', nama: user.nama });
  res.status(201).json({ success: true, message: 'Registrasi berhasil.', data: { user, token } });
}));

router.post('/login', asyncHandler(async (req, res) => {
  const identifier = requireText(req.body.identifier || req.body.wa || req.body.email, 'Nomor WhatsApp atau email');
  const password = String(req.body.password || '');
  if (!password) throw new HttpError(400, 'Password wajib diisi.');

  let normalizedIdentifier = identifier;
  if (!identifier.includes('@')) {
    try { normalizedIdentifier = normalizeWhatsApp(identifier); } catch { normalizedIdentifier = identifier.replace(/\D/g, ''); }
  } else normalizedIdentifier = identifier.toLowerCase();

  const [rows] = await pool.execute(
    `SELECT id, nama, wa, email, password_hash
     FROM users WHERE wa = ? OR LOWER(email) = LOWER(?) LIMIT 1`,
    [normalizedIdentifier, normalizedIdentifier]
  );
  if (!rows.length || !(await bcrypt.compare(password, rows[0].password_hash))) {
    throw new HttpError(401, 'Nomor WhatsApp/email atau password tidak sesuai.');
  }
  const user = { id: rows[0].id, nama: rows[0].nama, wa: rows[0].wa, email: rows[0].email };
  const token = makeToken({ sub: String(user.id), role: 'parent', nama: user.nama });
  res.json({ success: true, message: 'Login berhasil.', data: { user, token } });
}));

router.post('/admin/login', asyncHandler(async (req, res) => {
  const username = requireText(req.body.username, 'Username');
  const password = String(req.body.password || '');
  if (!password) throw new HttpError(400, 'Password wajib diisi.');
  const [rows] = await pool.execute(
    'SELECT id, username, nama, password_hash, aktif FROM admin_users WHERE username = ? LIMIT 1',
    [username]
  );
  if (!rows.length || !rows[0].aktif || !(await bcrypt.compare(password, rows[0].password_hash))) {
    throw new HttpError(401, 'Username atau password admin tidak sesuai.');
  }
  const admin = { id: rows[0].id, username: rows[0].username, nama: rows[0].nama };
  const token = makeToken({ sub: String(admin.id), role: 'admin', nama: admin.nama });
  res.json({ success: true, message: 'Login admin berhasil.', data: { admin, token } });
}));

router.get('/me', authenticate('parent'), asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT id, nama, wa, email, created_at FROM users WHERE id = ? LIMIT 1',
    [req.auth.sub]
  );
  if (!rows.length) throw new HttpError(401, 'Akun tidak ditemukan.');
  res.json({ success: true, data: rows[0] });
}));

router.get('/admin/me', authenticate('admin'), asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT id, username, nama FROM admin_users WHERE id = ? AND aktif = 1 LIMIT 1',
    [req.auth.sub]
  );
  if (!rows.length) throw new HttpError(401, 'Akun admin tidak ditemukan.');
  res.json({ success: true, data: rows[0] });
}));

module.exports = router;
