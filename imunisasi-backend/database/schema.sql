-- Database Sistem Penjadwalan dan Pengingat Imunisasi Balita
-- Target: MySQL 8.0+ / MariaDB yang mendukung JSON.
CREATE DATABASE IF NOT EXISTS db_imunisasi
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE db_imunisasi;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nama VARCHAR(150) NOT NULL,
  wa VARCHAR(20) NOT NULL,
  email VARCHAR(190) NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_wa (wa),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS admin_users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  username VARCHAR(80) NOT NULL,
  nama VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  aktif TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admin_username (username)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS puskesmas (
  id TINYINT UNSIGNED NOT NULL DEFAULT 1,
  nama VARCHAR(180) NOT NULL,
  telepon VARCHAR(30) NULL,
  email VARCHAR(190) NULL,
  alamat VARCHAR(255) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS jenis_imunisasi (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nama VARCHAR(120) NOT NULL,
  dosis_usia_bulan JSON NOT NULL,
  jarak_hari INT UNSIGNED NOT NULL DEFAULT 0,
  usia_maks_bulan INT UNSIGNED NULL,
  aktif TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_jenis_nama (nama)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS dokter (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nama VARCHAR(150) NOT NULL,
  hari_praktik JSON NOT NULL,
  aktif TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_dokter_nama (nama)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS balita (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NULL,
  nama VARCHAR(150) NOT NULL,
  tanggal_lahir DATE NOT NULL,
  jenis_kelamin ENUM('Laki-laki', 'Perempuan') NOT NULL,
  no_kia VARCHAR(80) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_balita_no_kia (no_kia),
  KEY idx_balita_user (user_id),
  CONSTRAINT fk_balita_user FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS slot (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tanggal DATE NOT NULL,
  jam VARCHAR(30) NOT NULL,
  jenis_id INT UNSIGNED NOT NULL,
  dokter_id BIGINT UNSIGNED NOT NULL,
  kuota INT UNSIGNED NOT NULL DEFAULT 20,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_slot_dokter_waktu (tanggal, jam, dokter_id),
  KEY idx_slot_tanggal_jenis (tanggal, jenis_id),
  KEY idx_slot_dokter (dokter_id),
  CONSTRAINT fk_slot_jenis FOREIGN KEY (jenis_id) REFERENCES jenis_imunisasi(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_slot_dokter FOREIGN KEY (dokter_id) REFERENCES dokter(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pendaftaran (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  balita_id BIGINT UNSIGNED NOT NULL,
  jenis_id INT UNSIGNED NOT NULL,
  nama_orang_tua VARCHAR(150) NOT NULL,
  no_kia VARCHAR(80) NOT NULL,
  wa VARCHAR(20) NOT NULL,
  tanggal_daftar DATE NOT NULL,
  status_pendaftaran ENUM('Jadwal Terbit', 'Ditolak') NOT NULL,
  alasan_tolak TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_pendaftaran_balita (balita_id),
  KEY idx_pendaftaran_tanggal (tanggal_daftar),
  CONSTRAINT fk_pendaftaran_balita FOREIGN KEY (balita_id) REFERENCES balita(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_pendaftaran_jenis FOREIGN KEY (jenis_id) REFERENCES jenis_imunisasi(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS jadwal (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  pendaftaran_id BIGINT UNSIGNED NOT NULL,
  balita_id BIGINT UNSIGNED NOT NULL,
  jenis_id INT UNSIGNED NOT NULL,
  dosis_ke TINYINT UNSIGNED NOT NULL,
  tanggal DATE NOT NULL,
  jam VARCHAR(30) NOT NULL,
  lokasi VARCHAR(180) NOT NULL,
  slot_id BIGINT UNSIGNED NULL,
  dokter_id BIGINT UNSIGNED NULL,
  dokter_nama VARCHAR(150) NULL,
  status ENUM('terjadwal', 'menunggu', 'selesai', 'berhenti') NOT NULL DEFAULT 'terjadwal',
  konfirmasi ENUM('hadir', 'berhenti', 'tukar') NULL,
  tgl_selesai DATE NULL,
  catch_up TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_jadwal_pendaftaran (pendaftaran_id),
  KEY idx_jadwal_balita_jenis_status (balita_id, jenis_id, status),
  KEY idx_jadwal_tanggal (tanggal),
  KEY idx_jadwal_slot (slot_id),
  CONSTRAINT fk_jadwal_pendaftaran FOREIGN KEY (pendaftaran_id) REFERENCES pendaftaran(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_jadwal_balita FOREIGN KEY (balita_id) REFERENCES balita(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_jadwal_jenis FOREIGN KEY (jenis_id) REFERENCES jenis_imunisasi(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_jadwal_slot FOREIGN KEY (slot_id) REFERENCES slot(id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_jadwal_dokter FOREIGN KEY (dokter_id) REFERENCES dokter(id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tukar_jadwal (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  jadwal_id BIGINT UNSIGNED NOT NULL,
  alasan TEXT NOT NULL,
  tanggal_asal DATE NOT NULL,
  tgl_ajukan DATE NOT NULL,
  status ENUM('Menunggu admin', 'Disetujui', 'Ditolak') NOT NULL DEFAULT 'Menunggu admin',
  tanggal_baru DATE NULL,
  catatan TEXT NULL,
  diproses_oleh BIGINT UNSIGNED NULL,
  diproses_pada TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_tukar_status (status),
  KEY idx_tukar_jadwal (jadwal_id),
  CONSTRAINT fk_tukar_jadwal FOREIGN KEY (jadwal_id) REFERENCES jadwal(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_tukar_admin FOREIGN KEY (diproses_oleh) REFERENCES admin_users(id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notifikasi (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  tipe ENUM('info', 'warn', 'ok') NOT NULL DEFAULT 'info',
  judul VARCHAR(180) NOT NULL,
  isi TEXT NOT NULL,
  tgl DATE NOT NULL,
  baca TINYINT(1) NOT NULL DEFAULT 0,
  notif_key VARCHAR(190) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_notifikasi_user_key (user_id, notif_key),
  KEY idx_notifikasi_user_baca (user_id, baca),
  CONSTRAINT fk_notifikasi_user FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;
