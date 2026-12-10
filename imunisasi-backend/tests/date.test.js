const test = require('node:test');
const assert = require('node:assert/strict');
const { addDays, addMonths, ageInMonths, moveToWorkday, isValidISO } = require('../src/utils/date');

test('validasi tanggal ISO menerima tanggal valid dan menolak tanggal tidak valid', () => {
  assert.equal(isValidISO('2026-12-10'), true);
  assert.equal(isValidISO('2026-02-30'), false);
  assert.equal(isValidISO('10-12-2026'), false);
});

test('penambahan hari melewati pergantian bulan dan tahun', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2027-01-01', -1), '2026-12-31');
});

test('penambahan bulan menjaga tanggal terakhir bulan', () => {
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonths('2024-01-31', 1), '2024-02-29');
});

test('jadwal hari Sabtu/Minggu digeser ke hari kerja berikutnya', () => {
  assert.equal(moveToWorkday('2026-12-12'), '2026-12-14'); // Sabtu -> Senin
  assert.equal(moveToWorkday('2026-12-13'), '2026-12-14'); // Minggu -> Senin
  assert.equal(moveToWorkday('2026-12-14'), '2026-12-14'); // Senin tetap
});

test('perhitungan umur bulan memperhitungkan tanggal ulang bulan', () => {
  assert.equal(ageInMonths('2026-01-10', '2026-12-09'), 10);
  assert.equal(ageInMonths('2026-01-10', '2026-12-10'), 11);
  assert.equal(ageInMonths('2026-12-11', '2026-12-10'), 0);
});
