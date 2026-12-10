const { todayJakarta } = require('../utils/date');

async function createNotification(executor, { userId, type = 'info', title, body, key = null, date = todayJakarta() }) {
  if (key) {
    const [existing] = await executor.execute(
      'SELECT id FROM notifikasi WHERE user_id = ? AND notif_key = ? LIMIT 1',
      [userId, key]
    );
    if (existing.length) return existing[0].id;
  }

  const [result] = await executor.execute(
    `INSERT INTO notifikasi (user_id, tipe, judul, isi, tgl, baca, notif_key)
     VALUES (?, ?, ?, ?, ?, 0, ?)`,
    [userId, type, title, body, date, key]
  );
  return result.insertId;
}

module.exports = { createNotification };
