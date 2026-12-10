const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { asyncHandler, HttpError } = require('../utils/http');
const { requireText, requireDate, requirePositiveInt, requireTime } = require('../utils/validation');
const { todayJakarta, parseISO, ageInMonths } = require('../utils/date');
const { createNotification } = require('../services/notification');
const { parseJson, formatLongDate } = require('../services/scheduling');

const router = express.Router();
router.use(authenticate('admin'));

function mapDoctor(row) {
  return { id: row.id, nama: row.nama, hari: parseJson(row.hari_praktik), aktif: Boolean(row.aktif) };
}
function mapSlot(row) {
  return { id: row.id, tanggal: row.tanggal, jam: row.jam, jenisId: row.jenis_id, dokterId: row.dokter_id, dokter: row.nama_dokter, kuota: row.kuota };
}
function weekdayFromISO(iso) {
  return parseISO(iso).getUTCDay();
}

async function notifyChildParent(executor, childId, type, title, body, key = null) {
  const [rows] = await executor.execute('SELECT user_id FROM balita WHERE id = ?', [childId]);
  if (rows.length && rows[0].user_id) {
    await createNotification(executor, { userId: rows[0].user_id, type, title, body, key });
  }
}

router.get('/dashboard', asyncHandler(async (req, res) => {
  const today = todayJakarta();
  const [[counts]] = await pool.execute(
    `SELECT
      (SELECT COUNT(*) FROM balita) AS totalBalita,
      (SELECT COUNT(*) FROM jadwal WHERE status = 'selesai') AS totalSelesai,
      (SELECT COUNT(*) FROM jadwal WHERE tanggal = ? AND status <> 'berhenti') AS jadwalHariIni,
      (SELECT COUNT(*) FROM tukar_jadwal WHERE status = 'Menunggu admin') AS permintaanTukar,
      (SELECT COUNT(*) FROM jadwal WHERE status IN ('terjadwal','menunggu') AND tanggal < ?) AS terlambat`,
    [today, today]
  );
  const [todayRows] = await pool.execute(
    `SELECT j.id, j.balita_id AS balitaId, b.nama AS namaBalita, u.nama AS namaOrangTua,
      ji.nama AS jenisImunisasi, j.dosis_ke AS dosisKe, j.tanggal, j.jam, j.status
     FROM jadwal j JOIN balita b ON b.id = j.balita_id
     LEFT JOIN users u ON u.id = b.user_id
     JOIN jenis_imunisasi ji ON ji.id = j.jenis_id
     WHERE j.tanggal = ? AND j.status <> 'berhenti' ORDER BY j.jam`, [today]
  );
  res.json({ success: true, data: { ...counts, tanggal: today, jadwalHariIni: todayRows } });
}));


router.get('/users', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT id, nama, wa, email FROM users ORDER BY nama'
  );
  res.json({ success: true, data: rows });
}));

router.get('/jenis-imunisasi', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT id, nama, dosis_usia_bulan, jarak_hari, usia_maks_bulan FROM jenis_imunisasi WHERE aktif = 1 ORDER BY id'
  );
  res.json({ success: true, data: rows.map((item) => ({
    id: item.id,
    nama: item.nama,
    dosis: parseJson(item.dosis_usia_bulan),
    jarakHari: item.jarak_hari,
    usiaMaksBulan: item.usia_maks_bulan
  })) });
}));

router.get('/pendaftaran', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT p.id, p.balita_id AS balitaId, p.jenis_id AS jenisId, p.nama_orang_tua AS namaOrangTua,
      p.no_kia AS noKia, p.wa, DATE_FORMAT(p.tanggal_daftar, '%Y-%m-%d') AS tanggalDaftar,
      p.status_pendaftaran, p.alasan_tolak AS alasanTolak, j.id AS jadwalId,
      b.nama AS namaBalita, u.id AS userId, ji.nama AS namaImunisasi
     FROM pendaftaran p JOIN balita b ON b.id = p.balita_id
     LEFT JOIN users u ON u.id = b.user_id
     JOIN jenis_imunisasi ji ON ji.id = p.jenis_id
     LEFT JOIN jadwal j ON j.pendaftaran_id = p.id
     ORDER BY p.id DESC`
  );
  res.json({ success: true, data: rows });
}));

router.get('/balita', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT b.id, b.user_id AS userId, b.nama, DATE_FORMAT(b.tanggal_lahir, '%Y-%m-%d') AS tanggalLahir,
      b.jenis_kelamin AS jenisKelamin, b.no_kia AS noKia,
      u.nama AS namaOrangTua, u.wa, u.email,
      (SELECT COUNT(*) FROM jadwal j WHERE j.balita_id = b.id AND j.status = 'selesai') AS imunisasiSelesai,
      (SELECT COUNT(*) FROM jadwal j WHERE j.balita_id = b.id AND j.status IN ('terjadwal','menunggu')) AS jadwalAktif
     FROM balita b LEFT JOIN users u ON u.id = b.user_id ORDER BY b.id DESC`
  );
  res.json({ success: true, data: rows });
}));

router.post('/balita', asyncHandler(async (req, res) => {
  const nama = requireText(req.body.nama, 'Nama balita');
  const tanggalLahir = requireDate(req.body.tanggalLahir, 'Tanggal lahir');
  const jenisKelamin = String(req.body.jenisKelamin || '');
  const noKia = requireText(req.body.noKia, 'Nomor Buku KIA', 80);
  const userId = requirePositiveInt(req.body.userId, 'Akun orang tua');
  if (!['Laki-laki', 'Perempuan'].includes(jenisKelamin)) throw new HttpError(400, 'Jenis kelamin tidak valid.');
  if (tanggalLahir > todayJakarta()) throw new HttpError(400, 'Tanggal lahir tidak boleh di masa depan.');
  if (ageInMonths(tanggalLahir) >= 60) throw new HttpError(400, 'Layanan ini untuk balita (di bawah 5 tahun).');
  const [parent] = await pool.execute('SELECT id FROM users WHERE id = ? LIMIT 1', [userId]);
  if (!parent.length) throw new HttpError(404, 'Akun orang tua tidak ditemukan.');
  try {
    const [result] = await pool.execute(
      'INSERT INTO balita (user_id, nama, tanggal_lahir, jenis_kelamin, no_kia) VALUES (?, ?, ?, ?, ?)',
      [userId, nama, tanggalLahir, jenisKelamin, noKia]
    );
    res.status(201).json({ success: true, message: 'Data balita berhasil ditambahkan.', data: { id: result.insertId, userId, nama, tanggalLahir, jenisKelamin, noKia } });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'Nomor Buku KIA sudah terdaftar.');
    throw error;
  }
}));

router.put('/balita/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const nama = requireText(req.body.nama, 'Nama balita');
  const tanggalLahir = requireDate(req.body.tanggalLahir, 'Tanggal lahir');
  const jenisKelamin = String(req.body.jenisKelamin || '');
  const noKia = requireText(req.body.noKia, 'Nomor Buku KIA', 80);
  if (!['Laki-laki', 'Perempuan'].includes(jenisKelamin)) throw new HttpError(400, 'Jenis kelamin tidak valid.');
  if (tanggalLahir > todayJakarta() || ageInMonths(tanggalLahir) >= 60) throw new HttpError(400, 'Tanggal lahir harus sesuai usia balita (di bawah 5 tahun).');
  try {
    const [result] = await pool.execute(
      'UPDATE balita SET nama = ?, tanggal_lahir = ?, jenis_kelamin = ?, no_kia = ? WHERE id = ?',
      [nama, tanggalLahir, jenisKelamin, noKia, id]
    );
    if (!result.affectedRows) throw new HttpError(404, 'Data balita tidak ditemukan.');
    res.json({ success: true, message: 'Data balita berhasil diperbarui.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'Nomor Buku KIA sudah terdaftar.');
    throw error;
  }
}));

router.delete('/balita/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute('SELECT id FROM balita WHERE id = ? FOR UPDATE', [id]);
    if (!rows.length) throw new HttpError(404, 'Data balita tidak ditemukan.');
    const [appointments] = await connection.execute(
      "SELECT id FROM jadwal WHERE balita_id = ? AND status IN ('terjadwal','menunggu') LIMIT 1", [id]
    );
    if (appointments.length) throw new HttpError(409, 'Balita masih memiliki jadwal imunisasi aktif. Hentikan atau selesaikan jadwal terlebih dahulu.');
    await connection.execute('DELETE FROM balita WHERE id = ?', [id]);
    await connection.commit();
    res.json({ success: true, message: 'Data balita dan data turunannya berhasil dihapus.' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally { connection.release(); }
}));

router.get('/dokter', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute('SELECT id, nama, hari_praktik, aktif FROM dokter ORDER BY nama');
  res.json({ success: true, data: rows.map(mapDoctor) });
}));

router.post('/dokter', asyncHandler(async (req, res) => {
  const nama = requireText(req.body.nama, 'Nama dokter');
  const hari = Array.isArray(req.body.hari) ? [...new Set(req.body.hari.map(Number))] : [];
  if (!hari.length || hari.some((day) => !Number.isInteger(day) || day < 1 || day > 5)) {
    throw new HttpError(400, 'Hari praktik harus berisi satu atau lebih hari kerja (1=Senin sampai 5=Jumat).');
  }
  const aktif = req.body.aktif === undefined ? true : Boolean(req.body.aktif);
  try {
    const [result] = await pool.execute(
      'INSERT INTO dokter (nama, hari_praktik, aktif) VALUES (?, ?, ?)',
      [nama, JSON.stringify(hari), aktif ? 1 : 0]
    );
    res.status(201).json({ success: true, message: 'Dokter berhasil ditambahkan.', data: { id: result.insertId, nama, hari, aktif } });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'Nama dokter sudah terdaftar.');
    throw error;
  }
}));

router.put('/dokter/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const nama = requireText(req.body.nama, 'Nama dokter');
  const hari = Array.isArray(req.body.hari) ? [...new Set(req.body.hari.map(Number))] : [];
  if (!hari.length || hari.some((day) => !Number.isInteger(day) || day < 1 || day > 5)) throw new HttpError(400, 'Hari praktik tidak valid.');
  const aktif = Boolean(req.body.aktif);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [current] = await connection.execute('SELECT id FROM dokter WHERE id = ? FOR UPDATE', [id]);
    if (!current.length) throw new HttpError(404, 'Dokter tidak ditemukan.');
    const [assignedSlots] = await connection.execute(
      'SELECT tanggal FROM slot WHERE dokter_id = ? AND tanggal >= ?', [id, todayJakarta()]
    );
    const unsupportedSlot = assignedSlots.find((slot) => !hari.includes(weekdayFromISO(String(slot.tanggal).slice(0, 10))));
    if (unsupportedSlot) {
      throw new HttpError(409, 'Hari praktik tidak dapat diubah karena masih ada slot dokter pada hari tersebut. Ubah atau hapus slot terkait terlebih dahulu.');
    }
    const [result] = await connection.execute(
      'UPDATE dokter SET nama = ?, hari_praktik = ?, aktif = ? WHERE id = ?',
      [nama, JSON.stringify(hari), aktif ? 1 : 0, id]
    );
    if (!result.affectedRows) throw new HttpError(404, 'Dokter tidak ditemukan.');
    await connection.execute('UPDATE jadwal SET dokter_nama = ? WHERE dokter_id = ?', [nama, id]);
    await connection.commit();
    res.json({ success: true, message: 'Data dokter berhasil diperbarui.' });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'Nama dokter sudah digunakan.');
    throw error;
  } finally { connection.release(); }
}));

router.delete('/dokter/:id', asyncHandler(async (req, res) => {
  const [slots] = await pool.execute('SELECT id FROM slot WHERE dokter_id = ? LIMIT 1', [req.params.id]);
  if (slots.length) throw new HttpError(409, 'Dokter masih digunakan pada slot jadwal. Hapus atau pindahkan slot terlebih dahulu.');
  const [result] = await pool.execute('DELETE FROM dokter WHERE id = ?', [req.params.id]);
  if (!result.affectedRows) throw new HttpError(404, 'Dokter tidak ditemukan.');
  res.json({ success: true, message: 'Dokter berhasil dihapus.' });
}));

router.get('/slot', asyncHandler(async (req, res) => {
  const date = req.query.tanggal;
  const params = [];
  let where = '';
  if (date) { where = 'WHERE s.tanggal = ?'; params.push(requireDate(date, 'Tanggal')); }
  const [rows] = await pool.execute(
    `SELECT s.id, DATE_FORMAT(s.tanggal, '%Y-%m-%d') AS tanggal, s.jam, s.jenis_id,
      s.dokter_id, d.nama AS nama_dokter, s.kuota,
      (SELECT COUNT(*) FROM jadwal j WHERE j.slot_id = s.id AND j.status <> 'berhenti') AS terisi
     FROM slot s JOIN dokter d ON d.id = s.dokter_id ${where}
     ORDER BY s.tanggal, s.jam`, params
  );
  res.json({ success: true, data: rows.map((row) => ({ ...mapSlot(row), terisi: row.terisi, sisa: Math.max(row.kuota - row.terisi, 0) })) });
}));

router.post('/slot', asyncHandler(async (req, res) => {
  const tanggal = requireDate(req.body.tanggal, 'Tanggal slot');
  const jam = requireTime(req.body.jam, 'Jam layanan');
  const jenisId = requirePositiveInt(req.body.jenisId, 'Jenis imunisasi');
  const dokterId = requirePositiveInt(req.body.dokterId, 'Dokter');
  const kuota = requirePositiveInt(req.body.kuota, 'Kuota');
  if (kuota > 200) throw new HttpError(400, 'Kuota maksimal 200.');
  if (tanggal < todayJakarta()) throw new HttpError(400, 'Tanggal slot tidak boleh di masa lalu.');
  if (weekdayFromISO(tanggal) === 0 || weekdayFromISO(tanggal) === 6) throw new HttpError(400, 'Slot hanya dapat dibuat pada hari kerja.');
  const [doctors] = await pool.execute('SELECT id, nama, hari_praktik, aktif FROM dokter WHERE id = ?', [dokterId]);
  if (!doctors.length || !doctors[0].aktif) throw new HttpError(400, 'Dokter tidak ditemukan atau sedang tidak aktif.');
  if (!parseJson(doctors[0].hari_praktik).includes(weekdayFromISO(tanggal))) throw new HttpError(400, 'Dokter tidak memiliki jadwal praktik pada hari tersebut.');
  const [vaccines] = await pool.execute('SELECT id FROM jenis_imunisasi WHERE id = ? AND aktif = 1', [jenisId]);
  if (!vaccines.length) throw new HttpError(400, 'Jenis imunisasi tidak valid.');
  const [duplicate] = await pool.execute('SELECT id FROM slot WHERE tanggal = ? AND jam = ? AND dokter_id = ?', [tanggal, jam, dokterId]);
  if (duplicate.length) throw new HttpError(409, 'Dokter sudah memiliki slot pada tanggal dan jam tersebut.');
  const [result] = await pool.execute(
    'INSERT INTO slot (tanggal, jam, jenis_id, dokter_id, kuota) VALUES (?, ?, ?, ?, ?)',
    [tanggal, jam, jenisId, dokterId, kuota]
  );
  res.status(201).json({ success: true, message: 'Slot layanan berhasil ditambahkan.', data: { id: result.insertId, tanggal, jam, jenisId, dokterId, dokter: doctors[0].nama, kuota } });
}));

router.put('/slot/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const tanggal = requireDate(req.body.tanggal, 'Tanggal slot');
  const jam = requireTime(req.body.jam, 'Jam layanan');
  const jenisId = requirePositiveInt(req.body.jenisId, 'Jenis imunisasi');
  const dokterId = requirePositiveInt(req.body.dokterId, 'Dokter');
  const kuota = requirePositiveInt(req.body.kuota, 'Kuota');
  if (kuota > 200) throw new HttpError(400, 'Kuota maksimal 200.');
  if (tanggal < todayJakarta() || [0, 6].includes(weekdayFromISO(tanggal))) {
    throw new HttpError(400, 'Tanggal slot harus hari ini atau setelahnya dan bukan akhir pekan.');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [currentRows] = await connection.execute('SELECT * FROM slot WHERE id = ? FOR UPDATE', [id]);
    if (!currentRows.length) throw new HttpError(404, 'Slot tidak ditemukan.');
    const current = currentRows[0];
    const [usedRows] = await connection.execute(
      "SELECT COUNT(*) AS jumlah FROM jadwal WHERE slot_id = ? AND status <> 'berhenti'", [id]
    );
    const used = Number(usedRows[0].jumlah);
    if (kuota < used) throw new HttpError(409, 'Kuota tidak boleh lebih kecil dari jumlah jadwal yang sudah menggunakan slot.');
    if (used > 0 && (String(current.tanggal).slice(0, 10) !== tanggal || Number(current.jenis_id) !== jenisId)) {
      throw new HttpError(409, 'Tanggal dan jenis imunisasi tidak dapat diubah karena slot sudah memiliki peserta.');
    }

    const [doctor] = await connection.execute('SELECT id, nama, hari_praktik, aktif FROM dokter WHERE id = ?', [dokterId]);
    if (!doctor.length || (!doctor[0].aktif && dokterId !== Number(current.dokter_id)) || !parseJson(doctor[0].hari_praktik).includes(weekdayFromISO(tanggal))) {
      throw new HttpError(400, 'Dokter tidak tersedia pada tanggal yang dipilih.');
    }
    const [duplicate] = await connection.execute(
      'SELECT id FROM slot WHERE tanggal = ? AND jam = ? AND dokter_id = ? AND id <> ?',
      [tanggal, jam, dokterId, id]
    );
    if (duplicate.length) throw new HttpError(409, 'Dokter sudah memiliki slot pada tanggal dan jam tersebut.');

    await connection.execute(
      'UPDATE slot SET tanggal = ?, jam = ?, jenis_id = ?, dokter_id = ?, kuota = ? WHERE id = ?',
      [tanggal, jam, jenisId, dokterId, kuota, id]
    );
    if (used > 0) {
      await connection.execute(
        `UPDATE jadwal SET jam = ?, dokter_id = ?, dokter_nama = ? WHERE slot_id = ? AND status <> 'berhenti'`,
        [jam, dokterId, doctor[0].nama, id]
      );
      const [owners] = await connection.execute(
        `SELECT DISTINCT b.user_id AS userId, b.nama AS namaBalita
         FROM jadwal j JOIN balita b ON b.id = j.balita_id
         WHERE j.slot_id = ? AND j.status <> 'berhenti' AND b.user_id IS NOT NULL`, [id]
      );
      for (const owner of owners) {
        await createNotification(connection, {
          userId: owner.userId,
          type: 'info',
          title: 'Jam/dokter imunisasi berubah',
          body: `Informasi slot imunisasi untuk ${owner.namaBalita} diperbarui menjadi pukul ${jam} dengan ${doctor[0].nama}.`
        });
      }
    }
    await connection.commit();
    res.json({ success: true, message: 'Slot berhasil diperbarui.' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally { connection.release(); }
}));

router.delete('/slot/:id', asyncHandler(async (req, res) => {
  const [used] = await pool.execute(
    "SELECT id FROM jadwal WHERE slot_id = ? AND status <> 'berhenti' LIMIT 1", [req.params.id]
  );
  if (used.length) throw new HttpError(409, 'Slot masih digunakan oleh jadwal imunisasi. Pindahkan peserta ke slot lain terlebih dahulu.');
  const [result] = await pool.execute('DELETE FROM slot WHERE id = ?', [req.params.id]);
  if (!result.affectedRows) throw new HttpError(404, 'Slot tidak ditemukan.');
  res.json({ success: true, message: 'Slot berhasil dihapus.' });
}));

router.get('/jadwal', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT j.id, j.pendaftaran_id AS pendaftaranId, j.balita_id AS balitaId,
      j.jenis_id AS jenisId, ji.nama AS namaImunisasi, j.dosis_ke AS dosisKe,
      DATE_FORMAT(j.tanggal, '%Y-%m-%d') AS tanggal, j.jam, j.lokasi, j.slot_id AS slotId,
      j.dokter_id AS dokterId, j.dokter_nama AS dokter, j.status, j.konfirmasi,
      DATE_FORMAT(j.tgl_selesai, '%Y-%m-%d') AS tglSelesai, j.catch_up AS catchUp,
      b.nama AS namaBalita, b.no_kia AS noKia, b.user_id AS userId, u.nama AS namaOrangTua, u.wa
     FROM jadwal j JOIN balita b ON b.id = j.balita_id
     LEFT JOIN users u ON u.id = b.user_id
     JOIN jenis_imunisasi ji ON ji.id = j.jenis_id
     ORDER BY j.tanggal, j.jam, j.id`
  );
  res.json({ success: true, data: rows });
}));

router.patch('/jadwal/:id/selesai', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const date = req.body.tglSelesai ? requireDate(req.body.tglSelesai, 'Tanggal selesai') : todayJakarta();
  if (date > todayJakarta()) throw new HttpError(400, 'Tanggal selesai tidak boleh di masa depan.');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT j.id, j.status, j.balita_id, b.nama AS nama_balita, ji.nama AS nama_imunisasi,
        j.dosis_ke, ji.dosis_usia_bulan
       FROM jadwal j JOIN balita b ON b.id = j.balita_id
       JOIN jenis_imunisasi ji ON ji.id = j.jenis_id
       WHERE j.id = ? FOR UPDATE`, [id]
    );
    if (!rows.length) throw new HttpError(404, 'Jadwal tidak ditemukan.');
    if (rows[0].status !== 'terjadwal') throw new HttpError(409, 'Jadwal tidak berada pada status yang dapat diselesaikan. Proses permintaan tukar jadwal terlebih dahulu bila ada.');
    await connection.execute("UPDATE jadwal SET status = 'selesai', tgl_selesai = ?, konfirmasi = NULL WHERE id = ?", [date, id]);
    const doses = parseJson(rows[0].dosis_usia_bulan);
    const label = doses.length > 1 ? `${rows[0].nama_imunisasi} (Dosis ${rows[0].dosis_ke} dari ${doses.length})` : rows[0].nama_imunisasi;
    await notifyChildParent(connection, rows[0].balita_id, 'ok', 'Imunisasi selesai', `${label} untuk ${rows[0].nama_balita} telah tercatat selesai oleh petugas. Jangan lupa pastikan tercatat di Buku KIA.`, `selesai-${id}`);
    await connection.commit();
    res.json({ success: true, message: 'Imunisasi berhasil ditandai selesai.' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally { connection.release(); }
}));

router.patch('/jadwal/:id/ubah', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const tanggal = requireDate(req.body.tanggal, 'Tanggal jadwal');
  const jamManual = requireTime(req.body.jam, 'Jam jadwal');
  const catatan = String(req.body.catatan || '').trim();
  if (tanggal < todayJakarta() || [0, 6].includes(weekdayFromISO(tanggal))) throw new HttpError(400, 'Tanggal jadwal harus hari ini atau setelahnya dan bukan akhir pekan.');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT j.*, b.user_id, b.nama AS nama_balita, ji.nama AS nama_imunisasi, ji.dosis_usia_bulan
       FROM jadwal j JOIN balita b ON b.id = j.balita_id
       JOIN jenis_imunisasi ji ON ji.id = j.jenis_id WHERE j.id = ? FOR UPDATE`, [id]
    );
    if (!rows.length) throw new HttpError(404, 'Jadwal tidak ditemukan.');
    const appointment = rows[0];
    if (appointment.status !== 'terjadwal') throw new HttpError(409, 'Jadwal tidak dapat diubah saat ada proses lain yang belum selesai.');
    const [slots] = await connection.execute(
      `SELECT s.*, d.nama AS nama_dokter FROM slot s JOIN dokter d ON d.id = s.dokter_id
       WHERE s.tanggal = ? AND s.jenis_id = ? AND d.aktif = 1
         AND (SELECT COUNT(*) FROM jadwal x WHERE x.slot_id = s.id AND x.status <> 'berhenti' AND x.id <> ?) < s.kuota
       ORDER BY s.jam LIMIT 1 FOR UPDATE`, [tanggal, appointment.jenis_id, id]
    );
    const slot = slots[0] || null;
    await connection.execute(
      'UPDATE jadwal SET tanggal = ?, jam = ?, slot_id = ?, dokter_id = ?, dokter_nama = ?, status = \'terjadwal\', konfirmasi = NULL WHERE id = ?',
      [tanggal, slot ? slot.jam : jamManual, slot?.id || null, slot?.dokter_id || null, slot?.nama_dokter || null, id]
    );
    const doses = parseJson(appointment.dosis_usia_bulan);
    const label = doses.length > 1 ? `${appointment.nama_imunisasi} (Dosis ${appointment.dosis_ke} dari ${doses.length})` : appointment.nama_imunisasi;
    await notifyChildParent(connection, appointment.balita_id, 'info', 'Jadwal diubah petugas', `${label} untuk ${appointment.nama_balita} dipindahkan dari ${formatLongDate(appointment.tanggal)} ke ${formatLongDate(tanggal)}, pukul ${slot ? slot.jam : jamManual}.${catatan ? ` Alasan: ${catatan}.` : ''}`);
    await connection.commit();
    res.json({ success: true, message: 'Jadwal berhasil diperbarui.' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally { connection.release(); }
}));

router.patch('/jadwal/:id/pilih-slot', asyncHandler(async (req, res) => {
  const jadwalId = Number(req.params.id);
  const slotId = requirePositiveInt(req.body.slotId, 'Slot');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [appointments] = await connection.execute('SELECT * FROM jadwal WHERE id = ? FOR UPDATE', [jadwalId]);
    if (!appointments.length) throw new HttpError(404, 'Jadwal tidak ditemukan.');
    const appointment = appointments[0];
    if (appointment.status !== 'terjadwal') throw new HttpError(409, 'Slot hanya dapat dipasang pada jadwal yang masih terjadwal.');
    const [slots] = await connection.execute(
      `SELECT s.*, d.nama AS nama_dokter FROM slot s JOIN dokter d ON d.id = s.dokter_id
       WHERE s.id = ? AND s.tanggal = ? AND s.jenis_id = ? AND d.aktif = 1 FOR UPDATE`,
      [slotId, appointment.tanggal, appointment.jenis_id]
    );
    if (!slots.length) throw new HttpError(400, 'Slot tidak sesuai dengan tanggal atau jenis imunisasi pada jadwal.');
    const [count] = await connection.execute(
      "SELECT COUNT(*) AS total FROM jadwal WHERE slot_id = ? AND status <> 'berhenti' AND id <> ?", [slotId, jadwalId]
    );
    if (count[0].total >= slots[0].kuota) throw new HttpError(409, 'Kuota slot sudah penuh.');
    await connection.execute('UPDATE jadwal SET slot_id = ?, jam = ?, dokter_id = ?, dokter_nama = ? WHERE id = ?',
      [slotId, slots[0].jam, slots[0].dokter_id, slots[0].nama_dokter, jadwalId]);
    await notifyChildParent(connection, appointment.balita_id, 'info', 'Jam & dokter imunisasi ditetapkan', `Jam dan dokter untuk jadwal imunisasi telah ditetapkan pada ${formatLongDate(appointment.tanggal)} pukul ${slots[0].jam} dengan ${slots[0].nama_dokter}.`);
    await connection.commit();
    res.json({ success: true, message: 'Slot berhasil dipasangkan ke jadwal.' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally { connection.release(); }
}));

router.get('/tukar-jadwal', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT t.id, t.jadwal_id AS jadwalId, t.alasan,
      DATE_FORMAT(t.tanggal_asal, '%Y-%m-%d') AS tanggalAsal,
      DATE_FORMAT(t.tgl_ajukan, '%Y-%m-%d') AS tglAjukan, t.status,
      DATE_FORMAT(t.tanggal_baru, '%Y-%m-%d') AS tanggalBaru, t.catatan,
      j.balita_id AS balitaId, j.jenis_id AS jenisId, b.nama AS namaBalita,
      u.nama AS namaOrangTua, u.wa, ji.nama AS namaImunisasi
     FROM tukar_jadwal t JOIN jadwal j ON j.id = t.jadwal_id
     JOIN balita b ON b.id = j.balita_id LEFT JOIN users u ON u.id = b.user_id
     JOIN jenis_imunisasi ji ON ji.id = j.jenis_id
     ORDER BY t.id DESC`
  );
  res.json({ success: true, data: rows });
}));

router.patch('/tukar-jadwal/:id', asyncHandler(async (req, res) => {
  const exchangeId = Number(req.params.id);
  const action = String(req.body.action || '');
  const catatan = String(req.body.catatan || '').trim();
  if (!['setujui', 'tolak'].includes(action)) throw new HttpError(400, 'Aksi permintaan tukar jadwal tidak valid.');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT t.*, j.balita_id, j.jenis_id, j.dosis_ke, j.status AS jadwal_status, j.tanggal AS tanggal_jadwal,
        b.nama AS nama_balita, b.user_id, ji.nama AS nama_imunisasi, ji.dosis_usia_bulan
       FROM tukar_jadwal t JOIN jadwal j ON j.id = t.jadwal_id
       JOIN balita b ON b.id = j.balita_id JOIN jenis_imunisasi ji ON ji.id = j.jenis_id
       WHERE t.id = ? FOR UPDATE`, [exchangeId]
    );
    if (!rows.length) throw new HttpError(404, 'Permintaan tukar jadwal tidak ditemukan.');
    const item = rows[0];
    if (item.status !== 'Menunggu admin') throw new HttpError(409, 'Permintaan tukar jadwal sudah diproses.');
    if (item.jadwal_status !== 'menunggu') throw new HttpError(409, 'Status jadwal sudah berubah. Muat ulang data sebelum memproses permintaan ini.');

    let newDate = null;
    let note = catatan;
    if (action === 'setujui') {
      newDate = requireDate(req.body.tanggalBaru, 'Tanggal baru');
      if (newDate < todayJakarta() || [0, 6].includes(weekdayFromISO(newDate))) throw new HttpError(400, 'Tanggal baru harus hari ini atau setelahnya dan bukan akhir pekan.');
      const [slots] = await connection.execute(
        `SELECT s.*, d.nama AS nama_dokter FROM slot s JOIN dokter d ON d.id = s.dokter_id
         WHERE s.tanggal = ? AND s.jenis_id = ? AND d.aktif = 1
           AND (SELECT COUNT(*) FROM jadwal x WHERE x.slot_id = s.id AND x.status <> 'berhenti') < s.kuota
         ORDER BY s.jam LIMIT 1 FOR UPDATE`, [newDate, item.jenis_id]
      );
      const slot = slots[0] || null;
      await connection.execute(
        `UPDATE jadwal SET tanggal = ?, slot_id = ?, jam = ?, dokter_id = ?, dokter_nama = ?,
          status = 'terjadwal', konfirmasi = NULL WHERE id = ?`,
        [newDate, slot?.id || null, slot?.jam || '08.00-10.00', slot?.dokter_id || null, slot?.nama_dokter || null, item.jadwal_id]
      );
      note = note || 'Jadwal dipindahkan menyesuaikan ketersediaan layanan.';
      await connection.execute(
        `UPDATE tukar_jadwal SET status = 'Disetujui', tanggal_baru = ?, catatan = ?, diproses_oleh = ?, diproses_pada = NOW() WHERE id = ?`,
        [newDate, note, req.auth.sub, exchangeId]
      );
      const doses = parseJson(item.dosis_usia_bulan);
      const label = doses.length > 1 ? `${item.nama_imunisasi} (Dosis ${item.dosis_ke} dari ${doses.length})` : item.nama_imunisasi;
      if (item.user_id) await createNotification(connection, {
        userId: item.user_id, type: 'ok', title: 'Tukar jadwal disetujui',
        body: `${label} untuk ${item.nama_balita} dipindahkan ke ${formatLongDate(newDate)}. ${note}`
      });
    } else {
      if (note.length < 3) throw new HttpError(400, 'Catatan penolakan minimal 3 karakter.');
      await connection.execute(
        `UPDATE tukar_jadwal SET status = 'Ditolak', catatan = ?, diproses_oleh = ?, diproses_pada = NOW() WHERE id = ?`,
        [note, req.auth.sub, exchangeId]
      );
      await connection.execute("UPDATE jadwal SET status = 'terjadwal', konfirmasi = NULL WHERE id = ?", [item.jadwal_id]);
      const doses = parseJson(item.dosis_usia_bulan);
      const label = doses.length > 1 ? `${item.nama_imunisasi} (Dosis ${item.dosis_ke} dari ${doses.length})` : item.nama_imunisasi;
      if (item.user_id) await createNotification(connection, {
        userId: item.user_id, type: 'warn', title: 'Tukar jadwal ditolak',
        body: `${label} untuk ${item.nama_balita} tetap pada ${formatLongDate(item.tanggal_asal)}. Catatan petugas: ${note}`
      });
    }
    await connection.commit();
    res.json({ success: true, message: action === 'setujui' ? 'Permintaan tukar jadwal disetujui.' : 'Permintaan tukar jadwal ditolak.' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally { connection.release(); }
}));

router.get('/riwayat', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT j.id, j.pendaftaran_id AS pendaftaranId, j.balita_id AS balitaId,
      j.jenis_id AS jenisId, ji.nama AS namaImunisasi, j.dosis_ke AS dosisKe,
      DATE_FORMAT(j.tanggal, '%Y-%m-%d') AS tanggal, j.jam, j.lokasi,
      DATE_FORMAT(j.tgl_selesai, '%Y-%m-%d') AS tglSelesai, b.nama AS namaBalita,
      u.nama AS namaOrangTua
     FROM jadwal j JOIN balita b ON b.id = j.balita_id LEFT JOIN users u ON u.id = b.user_id
     JOIN jenis_imunisasi ji ON ji.id = j.jenis_id WHERE j.status = 'selesai'
     ORDER BY j.tgl_selesai DESC, j.id DESC`
  );
  res.json({ success: true, data: rows });
}));

router.patch('/riwayat/:id/tanggal', asyncHandler(async (req, res) => {
  const date = requireDate(req.body.tglSelesai, 'Tanggal selesai');
  if (date > todayJakarta()) throw new HttpError(400, 'Tanggal imunisasi selesai tidak boleh di masa depan.');
  const [result] = await pool.execute("UPDATE jadwal SET tgl_selesai = ? WHERE id = ? AND status = 'selesai'", [date, req.params.id]);
  if (!result.affectedRows) throw new HttpError(404, 'Riwayat imunisasi tidak ditemukan.');
  res.json({ success: true, message: 'Tanggal riwayat berhasil diperbarui.' });
}));

router.patch('/riwayat/:id/batalkan', asyncHandler(async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      "SELECT id, balita_id, jenis_id, dosis_ke FROM jadwal WHERE id = ? AND status = 'selesai' FOR UPDATE",
      [req.params.id]
    );
    if (!rows.length) throw new HttpError(404, 'Riwayat imunisasi tidak ditemukan.');
    const item = rows[0];
    const [following] = await connection.execute(
      `SELECT id FROM jadwal WHERE balita_id = ? AND jenis_id = ? AND id <> ?
       AND (status IN ('terjadwal', 'menunggu') OR (status = 'selesai' AND dosis_ke > ?)) LIMIT 1`,
      [item.balita_id, item.jenis_id, item.id, item.dosis_ke]
    );
    if (following.length) {
      throw new HttpError(409, 'Riwayat ini tidak dapat dibatalkan karena sudah ada dosis lanjutan atau jadwal aktif. Selesaikan pemeriksaan urutan dosis terlebih dahulu.');
    }
    await connection.execute("UPDATE jadwal SET status = 'terjadwal', tgl_selesai = NULL WHERE id = ?", [item.id]);
    await connection.commit();
    res.json({ success: true, message: 'Status riwayat dikembalikan menjadi jadwal aktif.' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally { connection.release(); }
}));

router.get('/laporan', asyncHandler(async (req, res) => {
  const month = String(req.query.bulan || todayJakarta().slice(0, 7));
  if (!/^\d{4}-\d{2}$/.test(month)) throw new HttpError(400, 'Parameter bulan harus YYYY-MM.');
  const start = `${month}-01`;
  const nextMonthDate = new Date(`${start}T00:00:00Z`);
  nextMonthDate.setUTCMonth(nextMonthDate.getUTCMonth() + 1);
  const end = nextMonthDate.toISOString().slice(0, 10);
  const today = todayJakarta();
  const [[totals]] = await pool.execute(
    `SELECT
      SUM(CASE WHEN status = 'selesai' AND tgl_selesai >= ? AND tgl_selesai < ? THEN 1 ELSE 0 END) AS selesai,
      SUM(CASE WHEN status IN ('terjadwal','menunggu') AND tanggal >= ? AND tanggal < ? AND tanggal >= ? THEN 1 ELSE 0 END) AS mendatang,
      SUM(CASE WHEN status IN ('terjadwal','menunggu') AND tanggal >= ? AND tanggal < ? AND tanggal < ? THEN 1 ELSE 0 END) AS belumHadir,
      SUM(CASE WHEN status = 'berhenti' AND tanggal >= ? AND tanggal < ? THEN 1 ELSE 0 END) AS berhenti
     FROM jadwal`, [start, end, start, end, today, start, end, today, start, end]
  );
  const [byVaccine] = await pool.execute(
    `SELECT ji.nama AS jenisImunisasi,
      SUM(CASE WHEN j.status = 'selesai' AND j.tgl_selesai >= ? AND j.tgl_selesai < ? THEN 1 ELSE 0 END) AS selesai,
      SUM(CASE WHEN j.status IN ('terjadwal','menunggu') AND j.tanggal >= ? AND j.tanggal < ? AND j.tanggal >= ? THEN 1 ELSE 0 END) AS mendatang,
      SUM(CASE WHEN j.status IN ('terjadwal','menunggu') AND j.tanggal >= ? AND j.tanggal < ? AND j.tanggal < ? THEN 1 ELSE 0 END) AS belumHadir
     FROM jenis_imunisasi ji LEFT JOIN jadwal j ON j.jenis_id = ji.id
     GROUP BY ji.id, ji.nama ORDER BY ji.id`, [start, end, start, end, today, start, end, today]
  );
  const [details] = await pool.execute(
    `SELECT j.id, b.nama AS namaBalita, ji.nama AS jenisImunisasi, j.dosis_ke AS dosisKe,
      DATE_FORMAT(j.tanggal, '%Y-%m-%d') AS tanggal, DATE_FORMAT(j.tgl_selesai, '%Y-%m-%d') AS tglSelesai,
      j.status FROM jadwal j JOIN balita b ON b.id = j.balita_id
     JOIN jenis_imunisasi ji ON ji.id = j.jenis_id
     WHERE (j.tgl_selesai >= ? AND j.tgl_selesai < ?) OR (j.tanggal >= ? AND j.tanggal < ?)
     ORDER BY COALESCE(j.tgl_selesai, j.tanggal), b.nama`, [start, end, start, end]
  );
  res.json({ success: true, data: { bulan: month, ringkasan: totals, perJenisImunisasi: byVaccine, detail: details } });
}));

router.get('/puskesmas', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute('SELECT nama, telepon, email, alamat FROM puskesmas WHERE id = 1');
  res.json({ success: true, data: rows[0] || null });
}));

router.put('/puskesmas', asyncHandler(async (req, res) => {
  const nama = requireText(req.body.nama, 'Nama Puskesmas');
  const telepon = requireText(req.body.telepon, 'Nomor telepon', 30);
  const email = String(req.body.email || '').trim().toLowerCase() || null;
  const alamat = requireText(req.body.alamat, 'Alamat', 255);
  if (!/^[0-9+\-\s()]{6,30}$/.test(telepon)) throw new HttpError(400, 'Nomor telepon tidak valid.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Format email tidak valid.');
  await pool.execute(
    `INSERT INTO puskesmas (id, nama, telepon, email, alamat) VALUES (1, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE nama = VALUES(nama), telepon = VALUES(telepon), email = VALUES(email), alamat = VALUES(alamat)`,
    [nama, telepon, email, alamat]
  );
  res.json({ success: true, message: 'Profil Puskesmas berhasil diperbarui.', data: { nama, telepon, email, alamat } });
}));

router.patch('/akun', asyncHandler(async (req, res) => {
  const nama = requireText(req.body.nama, 'Nama admin');
  const username = requireText(req.body.username, 'Username admin', 20);
  if (!/^[A-Za-z0-9_.]{3,20}$/.test(username)) throw new HttpError(400, 'Username harus 3-20 karakter: huruf, angka, titik, atau garis bawah.');
  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');
  const [rows] = await pool.execute('SELECT id, password_hash FROM admin_users WHERE id = ?', [req.auth.sub]);
  if (!rows.length || !(await bcrypt.compare(currentPassword, rows[0].password_hash))) throw new HttpError(400, 'Password saat ini tidak sesuai.');
  if (newPassword && (newPassword.length < 8 || Buffer.byteLength(newPassword, 'utf8') > 72)) throw new HttpError(400, 'Password baru harus 8-72 byte.');
  const hash = newPassword ? await bcrypt.hash(newPassword, 12) : rows[0].password_hash;
  try {
    await pool.execute('UPDATE admin_users SET nama = ?, username = ?, password_hash = ? WHERE id = ?', [nama, username, hash, req.auth.sub]);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'Username sudah digunakan.');
    throw error;
  }
  res.json({ success: true, message: 'Akun admin berhasil diperbarui.' });
}));

module.exports = router;
