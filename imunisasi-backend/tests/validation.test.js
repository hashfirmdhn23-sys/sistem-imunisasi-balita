const test = require('node:test');
const assert = require('node:assert/strict');
const { HttpError } = require('../src/utils/http');
const { requireText, optionalEmail, normalizeWhatsApp, requireDate, requirePositiveInt, requireTime } = require('../src/utils/validation');

function expectHttpError(fn, status = 400) {
  assert.throws(fn, (error) => error instanceof HttpError && error.status === status);
}

test('teks wajib di-trim dan batas karakter diterapkan', () => {
  assert.equal(requireText('  Siti  ', 'Nama'), 'Siti');
  expectHttpError(() => requireText('  ', 'Nama'));
  expectHttpError(() => requireText('abcdef', 'Nama', 5));
});

test('email opsional menerima kosong dan memvalidasi format', () => {
  assert.equal(optionalEmail(''), null);
  assert.equal(optionalEmail('User@Example.com'), 'user@example.com');
  expectHttpError(() => optionalEmail('alamat-tidak-valid'));
});

test('nomor WhatsApp dinormalisasi ke format 08', () => {
  assert.equal(normalizeWhatsApp('0812-3456-7890'), '081234567890');
  assert.equal(normalizeWhatsApp('+6281234567890'), '081234567890');
  expectHttpError(() => normalizeWhatsApp('12345'));
});

test('tanggal wajib menggunakan format ISO dan tanggal kalender valid', () => {
  assert.equal(requireDate('2026-12-10', 'Tanggal'), '2026-12-10');
  expectHttpError(() => requireDate('2026-02-30', 'Tanggal'));
  expectHttpError(() => requireDate('10/12/2026', 'Tanggal'));
});

test('angka ID dan kuota harus berupa bilangan bulat positif', () => {
  assert.equal(requirePositiveInt('12', 'ID'), 12);
  expectHttpError(() => requirePositiveInt(0, 'ID'));
  expectHttpError(() => requirePositiveInt(1.5, 'ID'));
});

test('jam layanan harus mengikuti format 24 jam HH:MM', () => {
  assert.equal(requireTime('08:30'), '08:30');
  assert.equal(requireTime('23:59'), '23:59');
  expectHttpError(() => requireTime('8:30'));
  expectHttpError(() => requireTime('24:00'));
  expectHttpError(() => requireTime('08.30'));
});
