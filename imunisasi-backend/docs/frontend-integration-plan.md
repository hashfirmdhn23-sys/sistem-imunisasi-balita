# Status Integrasi Frontend dan Backend

## Hasil integrasi

Frontend asli (HTML, CSS, dan Vanilla JavaScript) tetap dipakai. Tampilan dan navigasi tidak dibangun ulang. File `imunisasi-frontend/js/api.js` menjadi lapisan komunikasi ke REST API, sedangkan `Store.db` hanya menjadi cache di memori untuk membantu komponen halaman yang sudah ada.

Data bisnis utama sekarang dibaca dan ditulis melalui MySQL. `sessionStorage` hanya menyimpan token sesi pengguna dan admin secara terpisah.

### Web pengguna

| Halaman | Integrasi |
|---|---|
| Login dan Daftar | `POST /auth/login` dan `POST /auth/register`, lalu memuat data akun dari API. |
| Beranda | Menggunakan cache hasil API: profil, balita, jadwal, riwayat, dan notifikasi. |
| Data Balita | Tambah dan ubah data melalui `POST/PUT /user/balita`. |
| Daftar Imunisasi | Master imunisasi, validasi dan penjadwalan dilakukan backend melalui `POST /user/pendaftaran`. |
| Jadwal | Konfirmasi hadir/berhenti dan permintaan tukar jadwal dikirim ke API. |
| Riwayat | Membaca riwayat dan progres dari API. |
| Notifikasi | Membaca notifikasi server dan menandai seluruhnya dibaca melalui API. |
| Profil | Perubahan nama, WhatsApp, dan email disimpan melalui API. |

### Web admin

| Halaman | Integrasi |
|---|---|
| Login | `POST /auth/admin/login`, dengan token admin terpisah dari token pengguna. |
| Dashboard | Data balita, jadwal, dan permintaan tukar dimuat dari API. |
| Data Pendaftaran | Membaca seluruh pendaftaran dari API. |
| Data Balita | CRUD data balita dan daftar akun orang tua melalui API. |
| Jadwal Imunisasi | CRUD slot dan dokter, pemilihan slot, perubahan jadwal, serta pemrosesan permintaan tukar melalui API. |
| Riwayat | Koreksi tanggal imunisasi selesai dan pembatalan status selesai melalui API. |
| Laporan | Rekap bulanan diminta ke endpoint laporan backend; CSV dibuat dari hasil server. |
| Pengaturan | Profil Puskesmas dan akun admin disimpan melalui API. Penggeseran waktu demo dinonaktifkan. |

## Pengamanan dan aturan bisnis

- Password pengguna dan admin di-hash pada backend menggunakan bcrypt.
- Endpoint pengguna memeriksa kepemilikan data berdasarkan token, bukan `userId` kiriman browser.
- Token pengguna tidak dapat mengakses endpoint admin, dan sebaliknya.
- Pendaftaran, validasi dosis, perhitungan usia, jarak dosis, pemilihan slot, dan perubahan status dijalankan di backend.
- Backend memeriksa kapasitas slot, hari praktik dokter, serta konflik jadwal sebelum mengubah data.
- Koreksi riwayat tidak boleh menetapkan tanggal selesai di masa depan atau membatalkan dosis yang sudah memiliki dosis lanjutan/jadwal aktif.
- Data bisnis tidak disimpan ke `localStorage`. Cache frontend akan dimuat ulang setelah mutasi API.

## Batasan yang masih tersisa

1. Pengiriman pesan WhatsApp sungguhan belum terhubung ke provider resmi. Backend membuat notifikasi dalam aplikasi untuk pengingat H-3, H-1, dan jadwal terlambat. Balasan 1/2/3 pada UI tetap berupa simulasi yang memanggil endpoint backend.
2. Lupa password/OTP belum aktif karena belum ada provider pengiriman email/WhatsApp dan alur verifikasi reset password.
3. Pengujian integrasi end-to-end memerlukan MySQL lokal, instalasi dependensi npm, serta pengujian dua sesi browser (orang tua dan admin). Pengujian otomatis yang tersedia saat ini mencakup utilitas tanggal dan pemeriksaan sintaks JavaScript.
4. Aturan dosis pada master imunisasi masih mengikuti data demo frontend dan wajib divalidasi tenaga kesehatan sebelum dipakai operasional.

## Uji lokal yang perlu dilakukan

1. Import `database/schema.sql` ke MySQL.
2. Salin `.env.example` ke `.env`, isi `JWT_SECRET` acak minimal 32 karakter dan koneksi database.
3. Jalankan `npm install`, lalu `npm run dev`.
4. Pastikan `GET http://localhost:3000/api/health` mengembalikan `database: connected`.
5. Jalankan frontend menggunakan Live Server. Uji registrasi orang tua, tambah balita, daftar imunisasi, lalu login admin pada sesi/browser terpisah dan proses jadwal.
