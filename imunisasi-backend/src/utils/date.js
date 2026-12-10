const TIME_ZONE = 'Asia/Jakarta';

function todayJakarta() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}

function parseISO(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))) return null;
  const [year, month, day] = iso.split('-').map(Number);
  const value = new Date(Date.UTC(year, month - 1, day));
  if (value.getUTCFullYear() !== year || value.getUTCMonth() !== month - 1 || value.getUTCDate() !== day) return null;
  return value;
}

function formatISO(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

function addDays(iso, amount) {
  const date = parseISO(iso);
  if (!date) throw new Error(`Tanggal tidak valid: ${iso}`);
  date.setUTCDate(date.getUTCDate() + amount);
  return formatISO(date);
}

function addMonths(iso, amount) {
  const date = parseISO(iso);
  if (!date) throw new Error(`Tanggal tidak valid: ${iso}`);
  const originalDay = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + amount);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(originalDay, lastDay));
  return formatISO(date);
}

function moveToWorkday(iso) {
  let date = parseISO(iso);
  if (!date) throw new Error(`Tanggal tidak valid: ${iso}`);
  while (date.getUTCDay() === 0 || date.getUTCDay() === 6) {
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return formatISO(date);
}

function ageInMonths(birthDate, referenceDate = todayJakarta()) {
  const birth = parseISO(birthDate);
  const reference = parseISO(referenceDate);
  if (!birth || !reference) throw new Error('Tanggal lahir atau tanggal acuan tidak valid.');
  let months = (reference.getUTCFullYear() - birth.getUTCFullYear()) * 12
    + reference.getUTCMonth() - birth.getUTCMonth();
  if (reference.getUTCDate() < birth.getUTCDate()) months -= 1;
  return Math.max(months, 0);
}

function isValidISO(iso) {
  return Boolean(parseISO(iso));
}

module.exports = { TIME_ZONE, todayJakarta, parseISO, formatISO, addDays, addMonths, moveToWorkday, ageInMonths, isValidISO };
