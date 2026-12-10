# Dokumentasi API

Base URL lokal: `http://localhost:3000/api`

Semua response menggunakan format JSON. Endpoint pengguna dan admin memerlukan header:

```http
Authorization: Bearer <token>
Content-Type: application/json
```

Token diperoleh dari proses login. Token pengguna (`role=parent`) tidak dapat dipakai untuk endpoint admin, begitu juga sebaliknya.

## Health check

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/health` | Mengecek API dan koneksi MySQL. |

## Autentikasi

| Method | Endpoint | Akses | Isi request penting |
|---|---|---|---|
| POST | `/auth/register` | Publik | `{ "nama", "wa", "email", "password" }` |
| POST | `/auth/login` | Publik | `{ "identifier", "password" }` (identifier dapat berupa WA/email) |
| POST | `/auth/admin/login` | Publik | `{ "username", "password" }` |
| GET | `/auth/me` | Pengguna | Data akun pengguna yang login |
| GET | `/auth/admin/me` | Admin | Data admin yang login |

## API pengguna

Prefix endpoint pengguna: `/user`

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/user/profile` | Membaca profil pengguna. |
| PATCH | `/user/profile` | Mengubah nama, WA, dan email. |
| PATCH | `/user/profile/password` | Mengubah password dengan verifikasi password lama. |
| GET | `/user/puskesmas` | Membaca profil Puskesmas. |
| GET | `/user/jenis-imunisasi` | Membaca master jenis imunisasi. |
| GET | `/user/balita` | Membaca balita milik pengguna login. |
| POST | `/user/balita` | Menambahkan balita. |
| PUT | `/user/balita/:id` | Mengubah balita milik pengguna login. |
| DELETE | `/user/balita/:id` | Menghapus balita jika tidak memiliki jadwal aktif. |
| GET | `/user/pendaftaran` | Membaca pendaftaran milik pengguna login. |
| POST | `/user/pendaftaran` | Mendaftar imunisasi dan menghitung jadwal. |
| GET | `/user/jadwal` | Membaca jadwal milik pengguna login. |
| POST | `/user/jadwal/:id/konfirmasi` | Body `{ "action": "hadir" }` atau `{ "action": "berhenti" }`. |
| POST | `/user/jadwal/:id/tukar` | Body `{ "alasan": "..." }`. |
| GET | `/user/tukar-jadwal` | Membaca permintaan tukar jadwal milik pengguna. |
| GET | `/user/riwayat` | Membaca catatan imunisasi selesai atau jadwal yang dihentikan. |
| GET | `/user/notifikasi` | Membaca notifikasi pengguna. Pengingat dalam aplikasi H-3/H-1 dibuat otomatis oleh worker harian pukul 07.00 WIB. |
| PATCH | `/user/notifikasi/:id/baca` | Menandai satu notifikasi telah dibaca. |
| PATCH | `/user/notifikasi/baca-semua` | Menandai semua notifikasi telah dibaca. |

Contoh request pendaftaran:

```http
POST /api/user/pendaftaran
Authorization: Bearer <token>
Content-Type: application/json
```

```json
{
  "balitaId": 1,
  "jenisId": 3,
  "wa": "081234567890"
}
```

## API admin

Prefix endpoint admin: `/admin`. Semua endpoint di bagian ini memerlukan token admin.

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/admin/dashboard` | Ringkasan dashboard dan daftar jadwal hari ini. |
| GET | `/admin/users` | Daftar akun orang tua untuk menghubungkan data balita. |
| GET | `/admin/jenis-imunisasi` | Master jenis imunisasi untuk tampilan admin. |
| GET | `/admin/pendaftaran` | Seluruh pendaftaran orang tua. |
| GET/POST | `/admin/balita` | Membaca atau menambahkan data balita. |
| PUT/DELETE | `/admin/balita/:id` | Mengubah atau menghapus data balita. Penghapusan ditolak jika masih ada jadwal aktif. |
| GET/POST | `/admin/dokter` | Membaca atau menambahkan dokter. |
| PUT/DELETE | `/admin/dokter/:id` | Mengubah atau menghapus dokter. Dokter yang dipakai slot tidak dapat dihapus. |
| GET/POST | `/admin/slot` | Membaca atau membuat slot layanan. `GET` menerima query opsional `?tanggal=YYYY-MM-DD`. |
| PUT/DELETE | `/admin/slot/:id` | Mengubah slot; penghapusan ditolak jika masih dipakai jadwal. |
| GET | `/admin/jadwal` | Membaca seluruh jadwal. |
| PATCH | `/admin/jadwal/:id/selesai` | Body opsional `{ "tglSelesai": "YYYY-MM-DD" }`. |
| PATCH | `/admin/jadwal/:id/ubah` | Body `{ "tanggal", "jam", "catatan" }`. Sistem memilih slot tersedia pada tanggal/jenis tersebut bila ada. |
| PATCH | `/admin/jadwal/:id/pilih-slot` | Body `{ "slotId": 1 }`. |
| GET | `/admin/tukar-jadwal` | Seluruh permintaan tukar jadwal. |
| PATCH | `/admin/tukar-jadwal/:id` | Setujui: `{ "action": "setujui", "tanggalBaru": "YYYY-MM-DD", "catatan": "..." }`; tolak: `{ "action": "tolak", "catatan": "Alasan penolakan" }`. |
| GET | `/admin/riwayat` | Seluruh riwayat imunisasi selesai. |
| PATCH | `/admin/riwayat/:id/tanggal` | Body `{ "tglSelesai": "YYYY-MM-DD" }`. |
| PATCH | `/admin/riwayat/:id/batalkan` | Mengembalikan status riwayat menjadi jadwal aktif. |
| GET | `/admin/laporan?bulan=YYYY-MM` | Rekap bulanan, per jenis imunisasi, dan detail. |
| GET/PUT | `/admin/puskesmas` | Membaca atau mengubah profil Puskesmas. |
| PATCH | `/admin/akun` | Mengubah akun admin. Wajib mengirim `currentPassword`; `newPassword` opsional. |

## Format response

Sukses:

```json
{
  "success": true,
  "message": "Data berhasil diproses.",
  "data": {}
}
```

Gagal:

```json
{
  "success": false,
  "message": "Penjelasan kesalahan."
}
```

Kode status umum: `200` sukses, `201` data dibuat, `400` validasi, `401` belum login/token salah, `403` hak akses tidak sesuai, `404` data/endpoint tidak ditemukan, `409` konflik data, dan `500` kesalahan server.
