const { HttpError } = require('../utils/http');
const { addDays, addMonths, ageInMonths, moveToWorkday, todayJakarta } = require('../utils/date');
const { createNotification } = require('./notification');

function parseJson(value, fallback = []) {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try { return JSON.parse(value); } catch { return fallback; }
  }
  return fallback;
}

function formatLongDate(iso) {
  const date = new Date(`${iso}T00:00:00+07:00`);
  return new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

async function createRegistration(connection, { user, childId, vaccineId, whatsapp }) {
  const [children] = await connection.execute(
    'SELECT * FROM balita WHERE id = ? AND user_id = ? FOR UPDATE',
    [childId, user.id]
  );
  if (!children.length) throw new HttpError(404, 'Data balita tidak ditemukan.');
  const child = children[0];

  const [vaccines] = await connection.execute(
    'SELECT * FROM jenis_imunisasi WHERE id = ? AND aktif = 1 LIMIT 1',
    [vaccineId]
  );
  if (!vaccines.length) throw new HttpError(404, 'Jenis imunisasi tidak ditemukan atau tidak aktif.');
  const vaccine = vaccines[0];
  const doses = parseJson(vaccine.dosis_usia_bulan);
  const today = todayJakarta();

  const [completed] = await connection.execute(
    `SELECT id, tgl_selesai FROM jadwal
     WHERE balita_id = ? AND jenis_id = ? AND status = 'selesai'
     ORDER BY tgl_selesai ASC, id ASC`,
    [child.id, vaccine.id]
  );

  let rejectionReason = '';
  let proposedDate = null;
  let doseNumber = null;
  let catchUp = false;

  if (completed.length >= doses.length) {
    rejectionReason = `Imunisasi ${vaccine.nama} untuk ${child.nama} sudah lengkap (${doses.length} dari ${doses.length} dosis).`;
  } else {
    const [active] = await connection.execute(
      `SELECT id, tanggal FROM jadwal
       WHERE balita_id = ? AND jenis_id = ? AND status IN ('terjadwal', 'menunggu')
       LIMIT 1 FOR UPDATE`,
      [child.id, vaccine.id]
    );
    if (active.length) {
      rejectionReason = `${child.nama} masih memiliki jadwal ${vaccine.nama} yang aktif pada ${formatLongDate(active[0].tanggal)}. Selesaikan atau ajukan tukar jadwal terlebih dahulu.`;
    } else if (vaccine.usia_maks_bulan !== null && ageInMonths(child.tanggal_lahir, today) > Number(vaccine.usia_maks_bulan)) {
      rejectionReason = `Usia ${child.nama} sudah melewati batas pemberian ${vaccine.nama} (maksimal ${vaccine.usia_maks_bulan} bulan).`;
    } else {
      const doseIndex = completed.length;
      let idealDate = addMonths(child.tanggal_lahir, Number(doses[doseIndex]));
      if (doseIndex > 0 && Number(vaccine.jarak_hari) > 0) {
        const minimumDate = addDays(completed[completed.length - 1].tgl_selesai, Number(vaccine.jarak_hari));
        if (minimumDate > idealDate) idealDate = minimumDate;
      }
      const earliestDate = addDays(today, 3);
      catchUp = idealDate < today;
      if (idealDate < earliestDate) idealDate = earliestDate;
      proposedDate = moveToWorkday(idealDate);
      doseNumber = doseIndex + 1;
    }
  }

  const [registrationResult] = await connection.execute(
    `INSERT INTO pendaftaran
     (balita_id, jenis_id, nama_orang_tua, no_kia, wa, tanggal_daftar, status_pendaftaran, alasan_tolak)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [child.id, vaccine.id, user.nama, child.no_kia, whatsapp, today,
      rejectionReason ? 'Ditolak' : 'Jadwal Terbit', rejectionReason || null]
  );
  const registrationId = registrationResult.insertId;

  if (rejectionReason) {
    await createNotification(connection, {
      userId: user.id, type: 'warn', title: 'Pendaftaran ditolak', body: rejectionReason
    });
    return { id: registrationId, balitaId: child.id, jenisId: vaccine.id, status_pendaftaran: 'Ditolak', alasanTolak: rejectionReason, jadwalId: null };
  }

  // Slot dengan jam paling awal dipilih, selama kuota masih tersedia.
  const [slots] = await connection.execute(
    `SELECT s.*, d.nama AS nama_dokter
     FROM slot s JOIN dokter d ON d.id = s.dokter_id
     WHERE s.tanggal = ? AND s.jenis_id = ? AND d.aktif = 1
       AND (SELECT COUNT(*) FROM jadwal j WHERE j.slot_id = s.id AND j.status <> 'berhenti') < s.kuota
     ORDER BY s.jam ASC, s.id ASC
     LIMIT 1 FOR UPDATE`,
    [proposedDate, vaccine.id]
  );
  const selectedSlot = slots[0] || null;
  const [settings] = await connection.execute('SELECT nama FROM puskesmas WHERE id = 1 LIMIT 1');
  const location = settings[0]?.nama || 'Puskesmas Duri Kosambi';
  const appointmentTime = selectedSlot ? selectedSlot.jam : '08.00-10.00';
  const doctorName = selectedSlot ? selectedSlot.nama_dokter : null;

  const [appointmentResult] = await connection.execute(
    `INSERT INTO jadwal
     (pendaftaran_id, balita_id, jenis_id, dosis_ke, tanggal, jam, lokasi, slot_id, dokter_id, dokter_nama, status, catch_up)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'terjadwal', ?)`,
    [registrationId, child.id, vaccine.id, doseNumber, proposedDate, appointmentTime, location,
      selectedSlot?.id || null, selectedSlot?.dokter_id || null, doctorName, catchUp ? 1 : 0]
  );
  const appointmentId = appointmentResult.insertId;

  const vaccineLabel = doses.length > 1 ? `${vaccine.nama} (Dosis ${doseNumber} dari ${doses.length})` : vaccine.nama;
  await createNotification(connection, {
    userId: user.id,
    type: 'info',
    title: 'Jadwal terbit',
    body: `${vaccineLabel} untuk ${child.nama} dijadwalkan ${formatLongDate(proposedDate)}, pukul ${appointmentTime}. Pengingat aplikasi akan dibuat otomatis pada H-3 dan H-1.`,
    key: `jadwal-${appointmentId}`
  });

  return {
    id: registrationId,
    balitaId: child.id,
    jenisId: vaccine.id,
    status_pendaftaran: 'Jadwal Terbit',
    alasanTolak: '',
    jadwalId: appointmentId,
    jadwal: {
      id: appointmentId, pendaftaranId: registrationId, balitaId: child.id,
      jenisId: vaccine.id, dosisKe: doseNumber, tanggal: proposedDate,
      jam: appointmentTime, lokasi: location, slotId: selectedSlot?.id || null,
      dokter: doctorName || '', status: 'terjadwal', konfirmasi: null,
      tglSelesai: null, catchUp
    }
  };
}

module.exports = { createRegistration, parseJson, formatLongDate };
