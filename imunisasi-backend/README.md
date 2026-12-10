# Backend Sistem Penjadwalan & Pengingat Imunisasi Balita

Backend REST API untuk frontend `imunisasi-frontend` milik proyek RPL Puskesmas 1 Duri Kosambi.

## Teknologi

- Node.js 20+
- Express.js
- MySQL 8.0+ (bisa dijalankan melalui XAMPP)
- mysql2 untuk koneksi database
- bcryptjs untuk hashing password
- JSON Web Token (JWT) untuk autentikasi

## 1. Persiapan database

1. Jalankan MySQL dari XAMPP.
2. Buka phpMyAdmin (`http://localhost/phpmyadmin`).
3. Pilih menu **Import**.
4. Import file `database/schema.sql`.
5. Pastikan database `db_imunisasi` dan tabel-tabelnya berhasil dibuat.

Atau jalankan isi file SQL tersebut melalui MySQL CLI.

## 2. Konfigurasi backend

Buka terminal pada folder backend:

```bash
npm install
```

Salin `.env.example` menjadi `.env`, lalu sesuaikan konfigurasi database. Contoh konfigurasi XAMPP standar:

```env
PORT=3000
NODE_ENV=development
FRONTEND_ORIGIN=http://127.0.0.1:5500,http://localhost:5500
JWT_SECRET=ganti-dengan-string-acak-minimal-32-karakter
JWT_EXPIRES_IN=8h
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=db_imunisasi
DB_USER=root
DB_PASSWORD=
```

`JWT_SECRET` harus diganti dengan string rahasia milik tim. Jangan mengunggah `.env` ke GitHub.

## 3. Menjalankan backend

```bash
npm run dev
```

Backend berjalan pada `http://localhost:3000`.

Cek koneksi API dan database melalui:

```text
http://localhost:3000/api/health
```

Hasil yang diharapkan:

```json
{
  "success": true,
  "message": "API Sistem Imunisasi aktif.",
  "database": "connected"
}
```

Saat pertama kali dijalankan, aplikasi membuat akun admin awal, profil Puskesmas, master jenis imunisasi, dan tiga data dokter apabila belum ada. Kredensial awal diambil dari `.env.example`; ganti password setelah login pertama.

## 4. Menjalankan frontend bersama backend

Frontend sudah disambungkan ke REST API melalui `imunisasi-frontend/js/api.js`. Data bisnis tidak lagi disimpan ke `localStorage`; browser hanya menyimpan token sesi di `sessionStorage`, sedangkan data utama dibaca dan ditulis ke MySQL.

Untuk menjalankan frontend melalui VS Code Live Server, tambahkan origin Live Server ke `FRONTEND_ORIGIN` di `.env`. Contoh port Live Server `5500`:

```env
FRONTEND_ORIGIN=http://127.0.0.1:5500,http://localhost:5500
```

Restart backend setelah mengubah `.env`.

## 5. Fitur integrasi yang sudah disambungkan

- Pengguna: registrasi, login, profil, data balita, pendaftaran imunisasi, jadwal, konfirmasi hadir/berhenti, permintaan tukar jadwal, riwayat, dan notifikasi.
- Admin: login, data balita, data pendaftaran, jadwal, slot, dokter, persetujuan tukar jadwal, penandaan imunisasi selesai, riwayat, laporan bulanan, profil Puskesmas, dan pengaturan akun.
- Master jenis imunisasi, daftar akun orang tua, dan ringkasan laporan diambil dari API.
- Fitur simulasi waktu dan penghapusan data demo dinonaktifkan ketika menggunakan backend.

## 6. Struktur folder

```text
imunisasi-backend/
├── database/
│   └── schema.sql
├── docs/
│   └── API.md
├── src/
│   ├── config/          # Koneksi MySQL
│   ├── middleware/      # Autentikasi JWT
│   ├── routes/          # Endpoint auth, pengguna, dan admin
│   ├── services/        # Bootstrap, penjadwalan, notifikasi
│   ├── utils/           # Validasi, tanggal, HTTP helper
│   ├── app.js
│   └── server.js
├── tests/
├── .env.example
├── .gitignore
└── package.json
```

## 7. Aturan bisnis yang sudah dipindahkan ke backend

- Password disimpan sebagai hash bcrypt, bukan plaintext atau hash demo di browser.
- Pengguna hanya dapat membaca dan mengubah data balita miliknya sendiri.
- Pendaftaran imunisasi memeriksa jumlah dosis selesai, jadwal aktif, dan batas usia dari master jenis imunisasi.
- Jadwal dihitung dari tanggal lahir + usia ideal dosis, mempertimbangkan jarak minimum dosis, minimal H+3, dan memindahkan jadwal akhir pekan ke hari kerja berikutnya.
- Slot yang masih memiliki kuota dipilih berdasarkan jam paling awal. Jika tidak ditemukan slot, jadwal menggunakan jam layanan default `08.00-10.00`, sama seperti frontend demo.
- Permintaan tukar jadwal harus diproses petugas admin.
- Penandaan imunisasi selesai dilakukan oleh admin dan menimbulkan notifikasi di aplikasi.
- Semua query database menggunakan parameter binding untuk mengurangi risiko SQL injection.

## 8. Pengujian otomatis dan integrasi

Jalankan pengujian unit utilitas tanggal dan validasi request dengan perintah:

```bash
npm test
```

Skenario uji manual untuk web pengguna dan admin tersedia pada `docs/PENGUJIAN-INTEGRASI.md`.

## 9. Batasan yang perlu diketahui

- Integrasi pengiriman WhatsApp sungguhan belum dibuat karena memerlukan akun/provider dan kredensial resmi. Backend membuat notifikasi H-3/H-1 dan status keterlambatan di database untuk ditampilkan pada aplikasi.
- Fitur lupa password/OTP belum dihubungkan ke layanan pengiriman email atau WhatsApp.
- Aturan dosis pada master imunisasi mengikuti data demo frontend. Tim Puskesmas/dosen perlu memvalidasi jadwal medis sebelum digunakan sebagai sistem operasional.
- Simulasi pergeseran tanggal (`demoHari`) pada frontend tidak dipakai dalam backend produksi.
- Backend ini merupakan fondasi API untuk integrasi frontend, bukan pengganti validasi medis oleh tenaga kesehatan.
