# Panduan Pengujian Integrasi Frontend–Backend

Dokumen ini digunakan setelah backend dan MySQL dijalankan pada komputer pengembang. Gunakan data uji, bukan data pasien sebenarnya.

## A. Persiapan

1. Jalankan MySQL melalui XAMPP dan pastikan database `db_imunisasi` telah dibuat dari `database/schema.sql`.
2. Jalankan backend dengan `npm run dev`.
3. Buka `http://localhost:3000/api/health`. Pastikan respons memuat `success: true` dan `database: "connected"`.
4. Jalankan frontend melalui VS Code Live Server. Pastikan origin Live Server sudah tercantum pada `FRONTEND_ORIGIN` di `.env`.
5. Buka web pengguna dan web admin melalui dua tab/browser terpisah agar sesi uji tidak tercampur.

## B. Skenario pengguna/orang tua

| No. | Langkah | Hasil yang diharapkan |
|---|---|---|
| 1 | Daftarkan akun dengan nama, nomor WhatsApp, email opsional, dan password minimal 8 karakter. | Akun tersimpan di MySQL dan pengguna masuk ke aplikasi. |
| 2 | Keluar, lalu login kembali menggunakan nomor WhatsApp atau email. | Pengguna dapat masuk dan data akun dimuat dari server. |
| 3 | Tambahkan data balita dengan tanggal lahir, jenis kelamin, dan nomor Buku KIA. | Data balita tersimpan dan terlihat pada beranda. |
| 4 | Coba tambah balita dengan nomor KIA yang sama. | Backend menolak data duplikat dan aplikasi menampilkan pesan kesalahan. |
| 5 | Daftarkan salah satu jenis imunisasi yang memenuhi aturan dosis dan usia. | Pendaftaran tercatat; jadwal dihitung oleh backend dan tampil pada halaman Jadwal. |
| 6 | Coba mendaftarkan jenis imunisasi yang sama ketika jadwalnya masih aktif. | Pendaftaran ditolak dengan alasan jadwal aktif. |
| 7 | Konfirmasi hadir atau hentikan jadwal. | Status dan notifikasi tersimpan di database. |
| 8 | Ajukan tukar jadwal dengan alasan. | Status jadwal menjadi menunggu dan permintaan tampil pada web admin. |
| 9 | Buka halaman notifikasi dan tandai seluruhnya dibaca. | Status baca notifikasi tersimpan pada server. |

## C. Skenario admin/petugas

| No. | Langkah | Hasil yang diharapkan |
|---|---|---|
| 1 | Login menggunakan akun admin awal. | Admin masuk ke dashboard. Segera ubah username/password demo pada menu Pengaturan. |
| 2 | Buka Data Pendaftaran dan Data Balita. | Data yang dibuat pengguna terlihat pada web admin. |
| 3 | Tambahkan dokter dan slot pada hari praktik yang sesuai. | Dokter dan slot tersimpan di database. |
| 4 | Proses permintaan tukar jadwal dengan menyetujui tanggal baru. | Jadwal pengguna diperbarui dan notifikasi persetujuan dibuat. |
| 5 | Uji penolakan permintaan tukar dengan catatan. | Jadwal awal dipulihkan dan notifikasi penolakan dibuat. |
| 6 | Tandai jadwal yang memenuhi ketentuan sebagai selesai. | Status selesai dan tanggal imunisasi tercatat; pengguna dapat melihat riwayatnya. |
| 7 | Buka Laporan dan ganti periode bulan. | Rekap dihitung oleh backend dan CSV dapat diunduh. |
| 8 | Ubah profil Puskesmas. | Informasi Puskesmas tersimpan dan digunakan pada jadwal baru. |

## D. Pemeriksaan akses dan validasi

- Pastikan token orang tua tidak dapat mengakses endpoint `/api/admin/*`.
- Pastikan token admin tidak dapat mengakses endpoint `/api/user/*`.
- Pastikan orang tua tidak dapat membaca atau mengubah data balita milik akun lain.
- Coba kirim tanggal lahir di masa depan, usia balita 5 tahun atau lebih, jam tidak valid, serta tanggal slot pada akhir pekan. Backend seharusnya menolak permintaan tersebut.
- Coba hapus slot yang masih dipakai jadwal aktif. Backend seharusnya menolak penghapusan.

## E. Batasan fitur saat ini

- Pengingat H-3, H-1, dan keterlambatan dibuat sebagai notifikasi di aplikasi. Pesan WhatsApp sungguhan belum dikirim karena belum ada integrasi provider resmi.
- Lupa password/OTP belum aktif karena belum ada provider pengiriman kode dan alur reset password.
- Aturan dosis masih mengikuti data demo frontend dan harus diverifikasi tenaga kesehatan sebelum digunakan secara operasional.
