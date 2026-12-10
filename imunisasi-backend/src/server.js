require('dotenv').config();
const app = require('./app');
const pool = require('./config/database');
const { seedDefaults } = require('./services/bootstrap');
const { startReminderScheduler } = require('./services/reminders');

const port = Number(process.env.PORT || 3000);

async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET wajib diatur pada .env dan minimal 32 karakter.');
  }

  // Pastikan database dapat diakses dan master awal tersedia.
  await pool.query('SELECT 1');
  await seedDefaults();
  startReminderScheduler();

  app.listen(port, () => {
    console.log(`Backend Sistem Imunisasi berjalan di http://localhost:${port}`);
    console.log('Health check: http://localhost:' + port + '/api/health');
    console.log('Zona waktu aplikasi: Asia/Jakarta');
  });
}

start().catch((error) => {
  console.error('Gagal menjalankan backend:', error.message);
  process.exit(1);
});

process.on('SIGINT', async () => {
  await pool.end();
  process.exit(0);
});
process.on('SIGTERM', async () => {
  await pool.end();
  process.exit(0);
});
