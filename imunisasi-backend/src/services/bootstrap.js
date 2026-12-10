const bcrypt = require('bcryptjs');
const pool = require('../config/database');

const DEFAULT_IMUNISASI = [
  { id: 1, nama: 'BCG', dosis: [1], jarak: 0, usiaMaks: 12 },
  { id: 2, nama: 'Hepatitis B', dosis: [0], jarak: 0, usiaMaks: 1 },
  { id: 3, nama: 'Polio', dosis: [1, 2, 3, 4], jarak: 28, usiaMaks: null },
  { id: 4, nama: 'DPT-HB-Hib', dosis: [2, 3, 4, 18], jarak: 28, usiaMaks: null },
  { id: 5, nama: 'Campak-Rubella (MR)', dosis: [9, 18], jarak: 28, usiaMaks: null },
  { id: 6, nama: 'PCV', dosis: [2, 4, 12], jarak: 28, usiaMaks: null },
  { id: 7, nama: 'Rotavirus', dosis: [2, 3, 4], jarak: 28, usiaMaks: 8 },
  { id: 8, nama: 'Japanese Encephalitis', dosis: [10], jarak: 0, usiaMaks: null }
];

async function seedDefaults() {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [admins] = await connection.execute('SELECT id FROM admin_users LIMIT 1');
    if (!admins.length) {
      const passwordHash = await bcrypt.hash(process.env.DEFAULT_ADMIN_PASSWORD || 'admin123', 12);
      await connection.execute(
        'INSERT INTO admin_users (username, nama, password_hash) VALUES (?, ?, ?)',
        [process.env.DEFAULT_ADMIN_USERNAME || 'admin', process.env.DEFAULT_ADMIN_NAME || 'Administrator Puskesmas', passwordHash]
      );
    }

    const [settings] = await connection.execute('SELECT id FROM puskesmas WHERE id = 1');
    if (!settings.length) {
      await connection.execute(
        `INSERT INTO puskesmas (id, nama, telepon, email, alamat)
         VALUES (1, 'Puskesmas Duri Kosambi', '021-1234567', 'puskesmasdurikosambi@gmail.com', 'Jl. Duri Kosambi No. 10, Cengkareng, Jakarta Barat')`
      );
    }

    for (const item of DEFAULT_IMUNISASI) {
      await connection.execute(
        `INSERT INTO jenis_imunisasi (id, nama, dosis_usia_bulan, jarak_hari, usia_maks_bulan)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE nama = VALUES(nama), dosis_usia_bulan = VALUES(dosis_usia_bulan),
           jarak_hari = VALUES(jarak_hari), usia_maks_bulan = VALUES(usia_maks_bulan)`,
        [item.id, item.nama, JSON.stringify(item.dosis), item.jarak, item.usiaMaks]
      );
    }

    const defaultDoctors = [
      ['dr. Andini', [1, 3, 5]],
      ['dr. Budi', [2, 4]],
      ['dr. Sinta', [1, 2, 3, 4, 5]]
    ];
    for (const [name, days] of defaultDoctors) {
      await connection.execute(
        `INSERT INTO dokter (nama, hari_praktik, aktif) VALUES (?, ?, 1)
         ON DUPLICATE KEY UPDATE hari_praktik = VALUES(hari_praktik)`,
        [name, JSON.stringify(days)]
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = { seedDefaults };
