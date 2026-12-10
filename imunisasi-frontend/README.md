# Front End - Sistem Penjadwalan & Pengingat Imunisasi Balita
Puskesmas 1 Duri Kosambi (HTML + CSS + JavaScript biasa, tanpa framework)

## Cara menjalankan
Jalankan backend Node.js dan MySQL terlebih dahulu (petunjuk ada di `../imunisasi-backend/README.md`). Setelah itu buka `index.html` melalui ekstensi **Live Server** di VS Code, bukan `file://`.
**Data awal kosong untuk akun pengguna.** Buka "Daftar di sini", buat akun, lalu daftarkan balita. Data akun, balita, pendaftaran, jadwal, dan notifikasi disimpan di database backend. Token sesi disimpan di `sessionStorage`.

## Alur pengguna
1. Login hanya bisa jika akun sudah terdaftar (nomor WhatsApp atau email + password).
2. Akun baru -> diarahkan ke **Data Balita** (UC-03). Menu **Daftar Imunisasi** diblokir sampai ada balita.
3. Daftar Imunisasi -> data dikirim ke API backend untuk validasi dosis, usia, jadwal aktif, dan perhitungan tanggal -> **Jadwal Terbit** atau **Ditolak**. `hitungJadwal()` di frontend hanya dipakai sebagai informasi/perkiraan tampilan, bukan penentu hasil pendaftaran.
4. Pengingat H-3 / H-1 muncul di Notifikasi sesuai tanggal. Balasan WhatsApp 1/2/3 disimulasikan di Detail Jadwal.

## Fitur yang masih berupa simulasi
- **Balasan WhatsApp** 1 (hadir), 2 (berhenti), 3 (tukar jadwal + alasan) ditampilkan dalam bentuk antarmuka simulasi, tetapi setiap pilihan tetap disimpan melalui API backend.
- Pengiriman pesan WhatsApp sungguhan belum dihubungkan ke provider resmi. Pengingat H-3/H-1 dan informasi keterlambatan dibuat sebagai notifikasi dalam aplikasi oleh backend.
- Simulasi pergeseran tanggal dinonaktifkan pada mode backend.
- Persetujuan tukar jadwal dan penandaan "sudah diimunisasi" dilakukan petugas melalui web admin.

## Web Admin (folder `admin/`)
Buka `admin/index.html` (atau tautan "Masuk sebagai petugas Puskesmas" di halaman login pengguna).
Login bawaan: **username `admin`, password `admin123`** (ganti di Pengaturan > Akun Admin).

Admin dan pengguna menggunakan **backend dan database MySQL yang sama** melalui REST API. Jalankan keduanya lewat Live Server / `http://localhost` dan pastikan origin frontend diizinkan pada `FRONTEND_ORIGIN` dalam file backend `.env`.

| Halaman admin | Yang dikelola | Efek ke web pengguna |
|---|---|---|
| Dashboard | ringkasan, jadwal hari ini, tandai selesai | status jadwal + notifikasi "Imunisasi selesai" |
| Data Pendaftaran | semua pendaftaran orang tua | hanya baca (detail & kelola jadwal) |
| Data Balita | tambah / ubah / hapus balita | data balita orang tua |
| Jadwal Imunisasi > Jadwal | slot per hari: jam, jenis, dokter, kuota | pendaftaran baru otomatis dapat jam & dokter dari slot yang masih tersedia |
| Jadwal Imunisasi > Ketersediaan Dokter | hari praktik, cuti | dipakai saat membuat slot |
| Jadwal Imunisasi > Permintaan Tukar | setujui / tolak (balasan WhatsApp 3) | status di tab Tukar Jadwal + notifikasi |
| Riwayat Imunisasi | catatan selesai (ubah tanggal / batalkan) | riwayat & progres pengguna |
| Laporan | rekap per bulan + grafik + unduh CSV | - |
| Pengaturan | profil Puskesmas dan akun admin; kontrol simulasi dinonaktifkan pada mode backend | - |

Data `slot`, `dokter`, `puskesmas`, dan akun admin dikelola melalui API backend. Data bisnis tidak lagi disimpan ke `localStorage`; hanya token sesi yang disimpan di `sessionStorage`.

## Struktur admin
```
admin/index.html          -> kerangka
admin/css/admin.css       -> gaya (token warna sama dengan web pengguna)
admin/js/core.js          -> ikon, helper, sesi, router, layout, modal, detail jadwal bersama
admin/js/pages/           -> login, dashboard, pendaftaran, balita, jadwal, riwayat, laporan, pengaturan
```

## Model data (js/data.js) -> Class Diagram Bab 2.2
| Class | Penyimpanan |
|---|---|
| User | `db.users` (cache profil; password tidak pernah dikirim ke frontend, disimpan sebagai hash bcrypt di backend) |
| Balita | `db.balita` (punya `userId`) |
| PendaftaranImunisasi | `db.pendaftaran` (`status_pendaftaran`: Jadwal Terbit / Ditolak) |
| JenisImunisasi | `JENIS_IMUNISASI` (master: jumlah dosis, usia ideal, jarak, batas usia) |
| JadwalImunisasi | `db.jadwal` (status Terlambat dihitung otomatis lewat `statusEfektif()`) |
| PermintaanPerubahanJadwal | `db.tukar` (alasan, status, jadwal baru, catatan admin) |

Aturan jadwal di `JENIS_IMUNISASI` disederhanakan untuk demo. Sesuaikan dengan pedoman Puskesmas/Kemenkes.

## Struktur
```
index.html          -> kerangka, memuat semua script
css/style.css       -> warna & komponen
js/data.js          -> model data, format tampilan, dan cache memori yang diisi dari API
js/app.js           -> ikon, helper, router (#/halaman), layout, toast, modal
js/pages/           -> auth, beranda, balita, imunisasi, jadwal, riwayat, profil, notifikasi
admin/              -> web admin (lihat bagian di atas)
```

## Integrasi backend
File `js/api.js` menyediakan fungsi request API dan pemuatan state pengguna/admin. Ubah `API_BASE_URL` bila backend tidak berjalan pada `http://localhost:3000/api`.
