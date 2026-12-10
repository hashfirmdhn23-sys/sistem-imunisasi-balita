const cron = require('node-cron');
const pool = require('../config/database');
const { todayJakarta, addDays } = require('../utils/date');
const { createNotification } = require('./notification');

async function generateDailyReminders(referenceDate = todayJakarta()) {
  const [rows] = await pool.execute(
    `SELECT j.id, j.tanggal, j.jam, j.lokasi, j.status,
      b.user_id AS userId, b.nama AS namaBalita,
      ji.nama AS namaImunisasi, j.dosis_ke AS dosisKe, ji.dosis_usia_bulan AS dosisUsia
     FROM jadwal j JOIN balita b ON b.id = j.balita_id
     JOIN jenis_imunisasi ji ON ji.id = j.jenis_id
     WHERE j.status IN ('terjadwal', 'menunggu') AND b.user_id IS NOT NULL`
  );

  let generated = 0;
  for (const row of rows) {
    const doses = Array.isArray(row.dosisUsia) ? row.dosisUsia : JSON.parse(row.dosisUsia);
    const label = doses.length > 1 ? `${row.namaImunisasi} (Dosis ${row.dosisKe} dari ${doses.length})` : row.namaImunisasi;
    const subject = `${label} untuk ${row.namaBalita}`;
    let notification = null;

    if (row.tanggal < referenceDate) {
      notification = {
        type: 'warn', title: 'Imunisasi terlambat',
        body: `${subject} terlambat sejak ${row.tanggal}. Segera hubungi atau datang ke Puskesmas.`,
        key: `late-${row.id}-${row.tanggal}`
      };
    } else if (referenceDate === addDays(row.tanggal, -3)) {
      notification = {
        type: 'info', title: 'Pengingat H-3',
        body: `${subject} dijadwalkan ${row.tanggal}, pukul ${row.jam}. Mohon konfirmasi kehadiran melalui aplikasi.`,
        key: `h3-${row.id}-${row.tanggal}`
      };
    } else if (referenceDate === addDays(row.tanggal, -1)) {
      notification = {
        type: 'info', title: 'Pengingat H-1',
        body: `Besok jadwal ${subject}, pukul ${row.jam} di ${row.lokasi}. Jangan lupa membawa Buku KIA.`,
        key: `h1-${row.id}-${row.tanggal}`
      };
    }

    if (notification) {
      await createNotification(pool, { userId: row.userId, ...notification, date: referenceDate });
      generated += 1;
    }
  }
  return generated;
}

function startReminderScheduler() {
  // Jalankan sekali saat boot agar reminder hari ini tetap dibuat meski server baru dinyalakan setelah pukul 07.00.
  generateDailyReminders().then((count) => {
    console.log(`Pemeriksaan pengingat awal selesai (${count} notifikasi baru).`);
  }).catch((error) => console.error('Gagal membuat pengingat awal:', error.message));

  cron.schedule('0 7 * * *', async () => {
    try {
      const count = await generateDailyReminders();
      console.log(`Pemeriksaan pengingat harian selesai (${count} notifikasi baru).`);
    } catch (error) {
      console.error('Gagal membuat pengingat harian:', error.message);
    }
  }, { timezone: 'Asia/Jakarta' });
}

module.exports = { generateDailyReminders, startReminderScheduler };
