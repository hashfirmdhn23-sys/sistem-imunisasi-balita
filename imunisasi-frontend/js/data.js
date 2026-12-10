/* ===== Model data & logika domain =====
   Mengikuti Class Diagram laporan (Bab 2.2):
     User, Balita, PendaftaranImunisasi, JenisImunisasi, JadwalImunisasi, PermintaanPerubahanJadwal
   (+ Notifikasi untuk pengingat H-3 / H-1 yang dibuat backend)

   Data utama dimuat melalui REST API. Browser hanya menyimpan token sesi;
   cache di Store dipakai untuk merender halaman dan tidak menjadi sumber data utama. */

/* ---------- Class JenisImunisasi (master) ----------
   dosis        : usia ideal (bulan) tiap dosis. Panjang array = jumlah dosis.
   jarakHari    : jarak minimal antar dosis.
   usiaMaksBulan: batas usia pemberian (null = tidak dibatasi).
   CATATAN: aturan di bawah disederhanakan untuk demo, sesuaikan dengan pedoman Puskesmas/Kemenkes. */
let JENIS_IMUNISASI = [
  { id: 1, nama: 'BCG', dosis: [1], jarakHari: 0, usiaMaksBulan: 12 },
  { id: 2, nama: 'Hepatitis B', dosis: [0], jarakHari: 0, usiaMaksBulan: 1 },
  { id: 3, nama: 'Polio', dosis: [1, 2, 3, 4], jarakHari: 28, usiaMaksBulan: null },
  { id: 4, nama: 'DPT-HB-Hib', dosis: [2, 3, 4, 18], jarakHari: 28, usiaMaksBulan: null },
  { id: 5, nama: 'Campak-Rubella (MR)', dosis: [9, 18], jarakHari: 28, usiaMaksBulan: null },
  { id: 6, nama: 'PCV', dosis: [2, 4, 12], jarakHari: 28, usiaMaksBulan: null },
  { id: 7, nama: 'Rotavirus', dosis: [2, 3, 4], jarakHari: 28, usiaMaksBulan: 8 },
  { id: 8, nama: 'Japanese Encephalitis', dosis: [10], jarakHari: 0, usiaMaksBulan: null }
];
const getJenis = (id) => JENIS_IMUNISASI.find((j) => j.id === id);
const lokasiPkm = () => (Store.db && Store.db.puskesmas && Store.db.puskesmas.nama) || LOKASI;
// Slot terisi = jadwal yang memakai slot tsb dan belum dihentikan
const slotTerisi = (sl) => Store.db.jadwal.filter((j) => j.slotId === sl.id && j.status !== 'berhenti').length;
// Cari slot admin pada tanggal & jenis imunisasi tertentu yang masih punya kuota (paling pagi lebih dulu)
function cariSlot(tanggalISO, jenisId) {
  return (Store.db.slot || []).filter((x) => x.tanggal === tanggalISO && x.jenisId === jenisId && slotTerisi(x) < x.kuota)
    .sort((a, c) => a.jam.localeCompare(c.jam))[0] || null;
}
const JAM_LAYANAN = '08.00-10.00';
const LOKASI = 'Puskesmas Duri Kosambi';

/* ---------- Penyimpanan ----------
   users               -> User {id, nama, wa, email} (hash password tetap di server)
   balita              -> Balita {id, userId, nama, tanggalLahir, jenisKelamin, noKia}
   pendaftaran         -> PendaftaranImunisasi {id, balitaId, jenisId, namaOrangTua, noKia, wa, tanggalDaftar, status_pendaftaran, alasanTolak, jadwalId}
   jadwal              -> JadwalImunisasi {id, pendaftaranId, balitaId, jenisId, dosisKe, tanggal, jam, lokasi, status, konfirmasi, tglSelesai}
                          status: terjadwal | menunggu | selesai | berhenti   ("terlambat" dihitung otomatis)
   tukar               -> PermintaanPerubahanJadwal {id, jadwalId, alasan, tanggalAsal, tglAjukan, status, tanggalBaru, catatan}
   demoHari            -> selalu 0 pada mode backend (simulasi tanggal dinonaktifkan) */
/* Data yang dikelola WEB ADMIN (folder admin/) melalui API backend:
   slot      -> {id, tanggal, jam, jenisId, dokterId, dokter, kuota}  slot layanan per hari (jam, dokter, kuota)
   dokter    -> {id, nama, hari:[1..5], aktif}
   puskesmas -> {nama, telepon, email, alamat}
   admin     -> {username, nama, password(hash)}
   Pendaftaran baru otomatis memakai slot yang tersedia (lihat cariSlot). Jika tidak ada slot, dipakai jam layanan default. */
const emptyDB = () => ({ users: [], balita: [], pendaftaran: [], jadwal: [], tukar: [], notifikasi: [], slot: [], dokter: [], puskesmas: null, admin: null, riwayat: [], demoHari: 0 });

const Store = {
  db: null,
  load() {
    // Data aplikasi sekarang berasal dari API. Tidak membaca database demo lama.
    if (!this.db) this.db = emptyDB();
  },
  save() {
    // Tidak ada penyimpanan bisnis di browser; semua perubahan harus melalui API backend.
  },
  _uid: 0,
  get uid() { try { return +sessionStorage.getItem('uid') || 0; } catch (e) { return this._uid; } },
  set uid(v) { this._uid = Number(v) || 0; try { v ? sessionStorage.setItem('uid', v) : sessionStorage.removeItem('uid'); } catch (e) {} },
  get user() { return this.db?.users?.find((u) => Number(u.id) === Number(this.uid)) || null; },
  get loggedIn() {return Boolean(this.user && typeof Api !== 'undefined' && Api.token('parent'));}
};
Store.load();

/* ---------- Tanggal (mendukung "hari ini" simulasi) ---------- */
const hariIni = () => {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate() + ((Store.db && Store.db.demoHari) || 0));
};
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const addMonths = (d, n) => { const r = new Date(d.getFullYear(), d.getMonth() + n, d.getDate()); if (r.getDate() !== d.getDate()) r.setDate(0); return r; };
const hariKerja = (d) => { while (d.getDay() === 0 || d.getDay() === 6) d = addDays(d, 1); return d; };
function umurBulan(iso) {
  const l = parseTgl(iso), n = hariIni();
  let m = (n.getFullYear() - l.getFullYear()) * 12 + n.getMonth() - l.getMonth();
  if (n.getDate() < l.getDate()) m--;
  return Math.max(m, 0);
}

/* ---------- Validasi format nomor WhatsApp untuk form ---------- */
function normWa(s) { let d = String(s).replace(/\D/g, ''); if (d.startsWith('62')) d = '0' + d.slice(2); else if (d.startsWith('8')) d = '0' + d; return d; }
const waValid = (s) => /^08\d{8,12}$/.test(normWa(s));

/* ---------- Akses data milik pengguna yang login ---------- */
const me = () => Store.user;
const myBalita = () => Store.db.balita.filter((b) => b.userId === me().id);
const getBalita = (id) => Store.db.balita.find((b) => b.id === id && me() && b.userId === me().id);
const myJadwal = () => { const ids = new Set(myBalita().map((b) => b.id)); return Store.db.jadwal.filter((j) => ids.has(j.balitaId)); };
const myTukar = () => { const ids = new Set(myJadwal().map((j) => j.id)); return Store.db.tukar.filter((t) => ids.has(t.jadwalId)); };
const myPendaftaran = () => { const ids = new Set(myBalita().map((b) => b.id)); return Store.db.pendaftaran.filter((p) => ids.has(p.balitaId)); };
const myNotif = () => Store.db.notifikasi.filter((n) => n.userId === me().id);

/* ---------- Status jadwal ---------- */
const AKTIF = ['terjadwal', 'menunggu'];
const jadwalAktif = (j) => AKTIF.includes(j.status);
// "Terlambat" muncul otomatis: jadwal masih aktif tapi tanggalnya sudah lewat
const statusEfektif = (j) => (jadwalAktif(j) && parseTgl(j.tanggal) < hariIni() ? 'terlambat' : j.status);
const selesaiList = (balitaId, jenisId) => Store.db.jadwal
  .filter((j) => j.balitaId === balitaId && j.jenisId === jenisId && j.status === 'selesai')
  .sort((a, c) => a.tglSelesai.localeCompare(c.tglSelesai));
const jadwalAktifJenis = (balitaId, jenisId) => Store.db.jadwal.find((j) => j.balitaId === balitaId && j.jenisId === jenisId && jadwalAktif(j));
function labelDosis(j) {
  const jn = getJenis(j.jenisId);
  return jn.dosis.length > 1 ? `${jn.nama} (Dosis ${j.dosisKe} dari ${jn.dosis.length})` : jn.nama;
}
const fUsia = (m) => (m === 0 ? 'lahir' : m >= 24 && m % 12 === 0 ? `${m / 12} th` : `${m} bln`);

/* ---------- hitungJadwal() (Bab 1.1) ----------
   Tanggal dihitung dari tanggal lahir + usia ideal dosis berikutnya, lalu disesuaikan dengan riwayat
   (jarak minimal dari dosis terakhir yang selesai). Minimal H+3 dari hari ini agar pengingat H-3 sempat
   terkirim, dan jatuh di hari kerja. */
function hitungJadwal(balita, jenis) {
  const riwayat = selesaiList(balita.id, jenis.id), k = riwayat.length;
  if (k >= jenis.dosis.length) return { lengkap: true, k };
  let ideal = addMonths(parseTgl(balita.tanggalLahir), jenis.dosis[k]);
  if (k > 0 && jenis.jarakHari) {
    const minJarak = addDays(parseTgl(riwayat[k - 1].tglSelesai), jenis.jarakHari);
    if (minJarak > ideal) ideal = minJarak;
  }
  const paling = addDays(hariIni(), 3);
  const tanggal = hariKerja(ideal < paling ? paling : ideal);
  return { lengkap: false, k, dosisKe: k + 1, ideal, tanggal, catchUp: ideal < hariIni() };
}

/* Validasi pendaftaran, pencatatan, dan pembuatan notifikasi dilakukan backend. */
// Pengingat H-3, H-1 dan "terlambat" muncul otomatis sesuai tanggal (simulasi dari pengiriman WhatsApp)
function sinkronNotifikasi() {
  // Pengingat dan notifikasi dibuat di backend agar konsisten antarperangkat.
  // Halaman akan membaca notifikasi terbaru dari API saat data disegarkan.
}
