const { HttpError } = require('./http');
const { isValidISO } = require('./date');

function requireText(value, label, max = 150) {
  const text = String(value ?? '').trim();
  if (!text) throw new HttpError(400, `${label} wajib diisi.`);
  if (text.length > max) throw new HttpError(400, `${label} maksimal ${max} karakter.`);
  return text;
}

function optionalEmail(value) {
  const email = String(value ?? '').trim().toLowerCase();
  if (!email) return null;
  if (email.length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'Format email tidak valid.');
  }
  return email;
}

function normalizeWhatsApp(value) {
  let digits = String(value ?? '').replace(/\D/g, '');
  if (digits.startsWith('62')) digits = `0${digits.slice(2)}`;
  else if (digits.startsWith('8')) digits = `0${digits}`;
  if (!/^08\d{8,12}$/.test(digits)) {
    throw new HttpError(400, 'Nomor WhatsApp tidak valid (contoh: 081234567890).');
  }
  return digits;
}

function requireDate(value, label) {
  const date = String(value ?? '').trim();
  if (!isValidISO(date)) throw new HttpError(400, `${label} tidak valid. Gunakan format YYYY-MM-DD.`);
  return date;
}

function requirePositiveInt(value, label) {
  const number = Number(value);
  if (!Number.isInteger(number) || number <= 0) throw new HttpError(400, `${label} harus berupa angka lebih dari 0.`);
  return number;
}

function requireTime(value, label = 'Jam') {
  const time = String(value ?? '').trim();
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw new HttpError(400, `${label} tidak valid. Gunakan format HH:MM.`);
  }
  return time;
}

module.exports = { requireText, optionalEmail, normalizeWhatsApp, requireDate, requirePositiveInt, requireTime };
