const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const adminRoutes = require('./routes/admin');

const pool = require('./config/database');
const { generateDailyReminders } = require('./services/reminders');
const { HttpError } = require('./utils/http');

// ==========================================
// INISIALISASI APLIKASI
// ==========================================

const app = express();

// Menonaktifkan ETag agar API tidak menghasilkan 304.
app.disable('etag');
app.disable('x-powered-by');

// ==========================================
// KONFIGURASI CORS
// ==========================================

const allowedOrigins = String(
  process.env.FRONTEND_ORIGIN ||
  'http://127.0.0.1:5500,http://localhost:5500,https://sistem-imunisasi-balita-frontend.vercel.app'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(helmet());

// Mencegah browser dan proxy menyimpan cache API.
app.use('/api', (req, res, next) => {
  res.set({
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0'
  });

  next();
});

// Konfigurasi CORS.
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(
      new Error('Origin tidak diizinkan oleh konfigurasi CORS.')
    );
  },
  credentials: false
}));

// Membaca JSON.
app.use(express.json({ limit: '1mb' }));

// Mencatat aktivitas request.
app.use(morgan(
  process.env.NODE_ENV === 'production' ? 'combined' : 'dev'
));

// ==========================================
// RATE LIMITER AUTENTIKASI
// ==========================================

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Terlalu banyak percobaan. Coba lagi beberapa saat.'
  }
});

// ==========================================
// HEALTH CHECK
// ==========================================

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');

    res.status(200).json({
      success: true,
      message: 'API Sistem Imunisasi aktif.',
      database: 'connected'
    });

  } catch (error) {
    res.status(503).json({
      success: false,
      message: 'API aktif, tetapi database belum terhubung.',
      database: 'disconnected'
    });
  }
});

// ==========================================
// ROUTES API
// ==========================================

// Autentikasi pengguna dan admin.
app.use('/api/auth', authLimiter, authRoutes);

// API orang tua/wali.
app.use('/api/user', userRoutes);

// API administrator.
app.use('/api/admin', adminRoutes);

// ==========================================
// PENGINGAT IMUNISASI OTOMATIS
// ==========================================

app.get('/api/cron/reminders', async (req, res, next) => {
  const secret = process.env.CRON_SECRET;

  // Memastikan hanya Vercel Cron yang bisa menjalankan pengingat.
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({
      success: false,
      message: 'Tidak diizinkan.'
    });
  }

  try {
    const generated = await generateDailyReminders();

    return res.status(200).json({
      success: true,
      message: 'Pemeriksaan pengingat imunisasi berhasil.',
      generated
    });
  } catch (error) {
    return next(error);
  }
});

// ==========================================
// ENDPOINT TIDAK DITEMUKAN
// ==========================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint tidak ditemukan.'
  });
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof HttpError) {
    return res.status(error.status).json({
      success: false,
      message: error.message,
      ...(error.details ? { details: error.details } : {})
    });
  }

  if (
    error.message &&
    error.message.includes('Origin tidak diizinkan')
  ) {
    return res.status(403).json({
      success: false,
      message: error.message
    });
  }

  if (error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      message: 'Data yang dimasukkan sudah terdaftar.'
    });
  }

  console.error(error);

  return res.status(500).json({
    success: false,
    message:
      process.env.NODE_ENV === 'production'
        ? 'Terjadi kesalahan pada server.'
        : (error.message || 'Kesalahan server.')
  });
});

// ==========================================
// EXPORT APLIKASI
// ==========================================

module.exports = app;