const express = require('express');
const pool = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { asyncHandler, HttpError } = require('../utils/http');
const { requireText, requireDate, normalizeWhatsApp } = require('../utils/validation');
const { todayJakarta, ageInMonths } = require('../utils/date');
const { createRegistration, parseJson } = require('../services/scheduling');
const { createNotification } = require('../services/notification');

const router = express.Router();
router.use(authenticate('parent'));

router.get('/profile', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute('SELECT id, nama, wa, email FROM users WHERE id = ?', [req.auth.sub]);
  if (!rows.length) throw new HttpError(404, 'Akun pengguna tidak ditemukan.');
  res.json({ success: true, data: rows[0] });
}));

router.patch('/profile', asyncHandler(async (req, res) => {
  const nama = requireText(req.body.nama, 'Nama lengkap');
  const wa = normalizeWhatsApp(req.body.wa);
  const email = req.body.email ? String(req.body.email).trim().toLowerCase() : null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Format email tidak valid.');
  const [duplicates] = await pool.execute(
    'SELECT id FROM users WHERE id <> ? AND (wa = ? OR (? IS NOT NULL AND email = ?)) LIMIT 1',
    [req.auth.sub, wa, email, email]
  );
  if (duplicates.length) throw new HttpError(409, 'Nomor WhatsApp atau email sudah digunakan akun lain.');
  await pool.execute('UPDATE users SET nama = ?, wa = ?, email = ? WHERE id = ?', [nama, wa, email, req.auth.sub]);
  res.json({ success: true, message: 'Profil berhasil diperbarui.', data: { nama, wa, email } });
}));

router.patch('/profile/password', asyncHandler(async (req, res) => {
  const bcrypt = require('bcryptjs');
  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');
  if (newPassword.length < 8 || Buffer.byteLength(newPassword, 'utf8') > 72) throw new HttpError(400, 'Password baru harus 8-72 byte.');
  const [rows] = await pool.execute('SELECT password_hash FROM users WHERE id = ?', [req.auth.sub]);
  if (!rows.length || !(await bcrypt.compare(currentPassword, rows[0].password_hash))) {
    throw new HttpError(400, 'Password saat ini tidak sesuai.');
  }
  const hash = await bcrypt.hash(newPassword, 12);
  await pool.execute('UPDATE users SET password_hash = ? WHERE id = ?', [hash, req.auth.sub]);
  res.json({ success: true, message: 'Password berhasil diubah.' });
}));

router.get('/puskesmas', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute('SELECT nama, telepon, email, alamat FROM puskesmas WHERE id = 1');
  res.json({ success: true, data: rows[0] || null });
}));

router.get('/jenis-imunisasi', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT id, nama, dosis_usia_bulan, jarak_hari, usia_maks_bulan FROM jenis_imunisasi WHERE aktif = 1 ORDER BY id'
  );
  res.json({ success: true, data: rows.map((item) => ({
    id: item.id, nama: item.nama, dosis: parseJson(item.dosis_usia_bulan),
    jarakHari: item.jarak_hari, usiaMaksBulan: item.usia_maks_bulan
  })) });
}));

router.get('/balita', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT id, user_id AS userId, nama, DATE_FORMAT(tanggal_lahir, \'%Y-%m-%d\') AS tanggalLahir, jenis_kelamin AS jenisKelamin, no_kia AS noKia FROM balita WHERE user_id = ? ORDER BY id DESC',
    [req.auth.sub]
  );
  res.json({ success: true, data: rows });
}));

router.post('/balita', asyncHandler(async (req, res) => {
  const nama = requireText(req.body.nama, 'Nama balita');
  const tanggalLahir = requireDate(req.body.tanggalLahir, 'Tanggal lahir');
  const jenisKelamin = String(req.body.jenisKelamin || '');
  const noKia = requireText(req.body.noKia, 'Nomor Buku KIA', 80);
  if (!['Laki-laki', 'Perempuan'].includes(jenisKelamin)) throw new HttpError(400, 'Jenis kelamin tidak valid.');
  if (tanggalLahir > todayJakarta()) throw new HttpError(400, 'Tanggal lahir tidak boleh di masa depan.');
  if (ageInMonths(tanggalLahir) >= 60) throw new HttpError(400, 'Layanan ini untuk balita (di bawah 5 tahun).');
  try {
    const [result] = await pool.execute(
      'INSERT INTO balita (user_id, nama, tanggal_lahir, jenis_kelamin, no_kia) VALUES (?, ?, ?, ?, ?)',
      [req.auth.sub, nama, tanggalLahir, jenisKelamin, noKia]
    );
    res.status(201).json({ success: true, message: 'Data balita berhasil ditambahkan.', data: { id: result.insertId, userId: Number(req.auth.sub), nama, tanggalLahir, jenisKelamin, noKia } });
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
  if (tanggalLahir > todayJakarta() || ageInMonths(tanggalLahir) >= 60) throw new HttpError(400, 'Tanggal lahir tidak sesuai ketentuan usia balita.');
  try {
    const [result] = await pool.execute(
      'UPDATE balita SET nama = ?, tanggal_lahir = ?, jenis_kelamin = ?, no_kia = ? WHERE id = ? AND user_id = ?',
      [nama, tanggalLahir, jenisKelamin, noKia, id, req.auth.sub]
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
    const [children] = await connection.execute('SELECT id FROM balita WHERE id = ? AND user_id = ? FOR UPDATE', [id, req.auth.sub]);
    if (!children.length) throw new HttpError(404, 'Data balita tidak ditemukan.');
    const [active] = await connection.execute(
      "SELECT id FROM jadwal WHERE balita_id = ? AND status IN ('terjadwal', 'menunggu') LIMIT 1",
      [id]
    );
    if (active.length) throw new HttpError(409, 'Balita masih memiliki jadwal aktif. Selesaikan atau hentikan jadwal terlebih dahulu.');
    await connection.execute('DELETE FROM balita WHERE id = ?', [id]);
    await connection.commit();
    res.json({ success: true, message: 'Data balita berhasil dihapus.' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally { connection.release(); }
}));

router.get('/pendaftaran', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT p.id, p.balita_id AS balitaId, p.jenis_id AS jenisId, p.nama_orang_tua AS namaOrangTua,
      p.no_kia AS noKia, p.wa, DATE_FORMAT(p.tanggal_daftar, '%Y-%m-%d') AS tanggalDaftar,
      p.status_pendaftaran, p.alasan_tolak AS alasanTolak, j.id AS jadwalId
     FROM pendaftaran p JOIN balita b ON b.id = p.balita_id
     LEFT JOIN jadwal j ON j.pendaftaran_id = p.id
     WHERE b.user_id = ? ORDER BY p.id DESC`,
    [req.auth.sub]
  );
  res.json({ success: true, data: rows });
}));

router.post('/pendaftaran', asyncHandler(async (req, res) => {
  const childId = Number(req.body.balitaId);
  const vaccineId = Number(req.body.jenisId);
  if (!Number.isInteger(childId) || childId <= 0) throw new HttpError(400, 'Balita harus dipilih.');
  if (!Number.isInteger(vaccineId) || vaccineId <= 0) throw new HttpError(400, 'Jenis imunisasi harus dipilih.');
  const whatsapp = normalizeWhatsApp(req.body.wa);

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [users] = await connection.execute('SELECT id, nama FROM users WHERE id = ? LIMIT 1', [req.auth.sub]);
    if (!users.length) throw new HttpError(401, 'Akun pengguna tidak ditemukan.');
    const result = await createRegistration(connection, { user: users[0], childId, vaccineId, whatsapp });
    await connection.commit();
    res.status(201).json({ success: true, message: 'Pendaftaran diproses.', data: result });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally { connection.release(); }
}));

router.get('/jadwal', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT j.id, j.pendaftaran_id AS pendaftaranId, j.balita_id AS balitaId, j.jenis_id AS jenisId,
      j.dosis_ke AS dosisKe, DATE_FORMAT(j.tanggal, '%Y-%m-%d') AS tanggal, j.jam, j.lokasi,
      j.slot_id AS slotId, j.dokter_nama AS dokter, j.status, j.konfirmasi,
      DATE_FORMAT(j.tgl_selesai, '%Y-%m-%d') AS tglSelesai, j.catch_up AS catchUp,
      b.nama AS namaBalita, p.nama_orang_tua AS namaOrangTua
     FROM jadwal j JOIN balita b ON b.id = j.balita_id
     JOIN pendaftaran p ON p.id = j.pendaftaran_id
     WHERE b.user_id = ? ORDER BY j.tanggal ASC, j.jam ASC`,
    [req.auth.sub]
  );
  res.json({ success: true, data: rows });
}));

router.post('/jadwal/:id/konfirmasi', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const action = String(req.body.action || '');
  if (!['hadir', 'berhenti'].includes(action)) throw new HttpError(400, 'Pilihan konfirmasi tidak valid.');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT j.id, j.status, b.user_id, b.nama AS nama_balita
       FROM jadwal j JOIN balita b ON b.id = j.balita_id
       WHERE j.id = ? AND b.user_id = ? FOR UPDATE`,
      [id, req.auth.sub]
    );
    if (!rows.length) throw new HttpError(404, 'Jadwal tidak ditemukan.');
    if (rows[0].status !== 'terjadwal') throw new HttpError(409, 'Jadwal sedang tidak dapat diubah. Selesaikan proses tukar jadwal dengan petugas terlebih dahulu bila ada.');
    if (action === 'berhenti') {
      await connection.execute("UPDATE jadwal SET status = 'berhenti', konfirmasi = 'berhenti' WHERE id = ?", [id]);
    } else {
      await connection.execute("UPDATE jadwal SET konfirmasi = 'hadir' WHERE id = ?", [id]);
    }
    await createNotification(connection, {
      userId: rows[0].user_id,
      type: action === 'hadir' ? 'ok' : 'warn',
      title: action === 'hadir' ? 'Kehadiran dikonfirmasi' : 'Jadwal dihentikan',
      body: action === 'hadir' ? `Kehadiran untuk jadwal ${rows[0].nama_balita} berhasil dikonfirmasi.` : `Jadwal imunisasi ${rows[0].nama_balita} telah dihentikan sesuai permintaan.`,
      key: `konfirmasi-${id}-${action}`
    });
    await connection.commit();
    res.json({ success: true, message: action === 'hadir' ? 'Kehadiran berhasil dikonfirmasi.' : 'Jadwal berhasil dihentikan.' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally { connection.release(); }
}));

router.post('/jadwal/:id/tukar', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const alasan = requireText(req.body.alasan, 'Alasan tukar jadwal', 2000);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT j.id, j.tanggal, j.status, b.user_id, b.nama AS nama_balita
       FROM jadwal j JOIN balita b ON b.id = j.balita_id
       WHERE j.id = ? AND b.user_id = ? FOR UPDATE`,
      [id, req.auth.sub]
    );
    if (!rows.length) throw new HttpError(404, 'Jadwal tidak ditemukan.');
    if (!['terjadwal', 'menunggu'].includes(rows[0].status)) throw new HttpError(409, 'Jadwal tidak dapat diajukan untuk tukar jadwal.');
    const [pending] = await connection.execute("SELECT id FROM tukar_jadwal WHERE jadwal_id = ? AND status = 'Menunggu admin' LIMIT 1", [id]);
    if (pending.length) throw new HttpError(409, 'Permintaan tukar jadwal untuk jadwal ini masih menunggu keputusan petugas.');

    const [result] = await connection.execute(
      `INSERT INTO tukar_jadwal (jadwal_id, alasan, tanggal_asal, tgl_ajukan, status)
       VALUES (?, ?, ?, ?, 'Menunggu admin')`,
      [id, alasan, rows[0].tanggal, todayJakarta()]
    );
    await connection.execute("UPDATE jadwal SET status = 'menunggu', konfirmasi = 'tukar' WHERE id = ?", [id]);
    await connection.commit();
    res.status(201).json({ success: true, message: 'Permintaan tukar jadwal berhasil dikirim.', data: { id: result.insertId, jadwalId: id, alasan, tanggalAsal: rows[0].tanggal, tglAjukan: todayJakarta(), status: 'Menunggu admin', tanggalBaru: null, catatan: '' } });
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
      DATE_FORMAT(t.tanggal_baru, '%Y-%m-%d') AS tanggalBaru, t.catatan
     FROM tukar_jadwal t JOIN jadwal j ON j.id = t.jadwal_id
     JOIN balita b ON b.id = j.balita_id WHERE b.user_id = ? ORDER BY t.id DESC`,
    [req.auth.sub]
  );
  res.json({ success: true, data: rows });
}));

router.get('/riwayat', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT j.id, j.pendaftaran_id AS pendaftaranId, j.balita_id AS balitaId, j.jenis_id AS jenisId,
      j.dosis_ke AS dosisKe, DATE_FORMAT(j.tanggal, '%Y-%m-%d') AS tanggal, j.jam, j.lokasi,
      j.status, DATE_FORMAT(j.tgl_selesai, '%Y-%m-%d') AS tglSelesai,
      b.nama AS namaBalita
     FROM jadwal j JOIN balita b ON b.id = j.balita_id
     WHERE b.user_id = ? AND j.status IN ('selesai', 'berhenti')
     ORDER BY COALESCE(j.tgl_selesai, j.tanggal) DESC, j.id DESC`,
    [req.auth.sub]
  );
  res.json({ success: true, data: rows });
}));

router.get('/notifikasi', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT id, tipe, judul, isi, DATE_FORMAT(tgl, '%Y-%m-%d') AS tgl, baca
     FROM notifikasi WHERE user_id = ? ORDER BY id DESC`,
    [req.auth.sub]
  );
  res.json({ success: true, data: rows });
}));

router.patch('/notifikasi/:id/baca', asyncHandler(async (req, res) => {
  const [result] = await pool.execute('UPDATE notifikasi SET baca = 1 WHERE id = ? AND user_id = ?', [req.params.id, req.auth.sub]);
  if (!result.affectedRows) throw new HttpError(404, 'Notifikasi tidak ditemukan.');
  res.json({ success: true, message: 'Notifikasi ditandai sudah dibaca.' });
}));

router.patch('/notifikasi/baca-semua', asyncHandler(async (req, res) => {
  await pool.execute('UPDATE notifikasi SET baca = 1 WHERE user_id = ?', [req.auth.sub]);
  res.json({ success: true, message: 'Semua notifikasi sudah ditandai dibaca.' });
}));

module.exports = router;
