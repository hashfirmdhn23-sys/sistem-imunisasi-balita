/* ===== Inti web admin: ikon, helper, sesi, router, layout, modal =====
   Memakai ../js/data.js (Store, hariIni, hitungJadwal, statusEfektif, labelDosis, ...) sehingga
   data admin & pengguna dimuat dari API backend ke cache memori. */

const ICONS = {
  heart: '<svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
  grid: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
  clipboard: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 2h6v4H9zM9 12h6M9 16h4"/></svg>',
  smile: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/></svg>',
  calendar: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  calx: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M10 14l4 4M14 14l-4 4"/></svg>',
  history: '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  settings: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  logout: '<svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeoff: '<svg viewBox="0 0 24 24"><path d="M17.9 17.9A10.9 10.9 0 0 1 12 19c-7 0-11-7-11-7a19.8 19.8 0 0 1 5.1-5.9M9.9 5.2A10.4 10.4 0 0 1 12 5c7 0 11 7 11 7a19.7 19.7 0 0 1-3.2 4.2M14.1 14.1a3 3 0 1 1-4.2-4.2M1 1l22 22"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
  filter: '<svg viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
  check: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M8 12l3 3 5-6"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/></svg>',
  users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1M17 4a4 4 0 0 1 0 8M22 21v-1a6 6 0 0 0-4-5.6"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  alert: '<svg viewBox="0 0 24 24"><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/></svg>',
  swap: '<svg viewBox="0 0 24 24"><path d="M17 3l4 4-4 4M21 7H8M7 21l-4-4 4-4M3 17h13"/></svg>',
  menu: '<svg viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/></svg>',
  download: '<svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>',
  syringe: '<svg viewBox="0 0 24 24"><path d="M18 2l4 4M20 4l-3 3M17 7l-9.5 9.5L5 19l-3 3M8 14l2 2M11 11l2 2M14 8l2 2"/></svg>'
};
const icon = (n) => ICONS[n] || '';

/* ---------- Helper ---------- */
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DB = () => Store.db;

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const parseTgl = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const toISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const tglPendek = (iso) => { if (!iso) return '-'; const d = parseTgl(iso); return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`; };
const tglPanjang = (iso) => { if (!iso) return '-'; const d = parseTgl(iso); return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN_PANJANG[d.getMonth()]} ${d.getFullYear()}`; };
const tglAngka = (iso) => { if (!iso) return '-'; const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; };
const jamPendek = (j) => String(j || '').replace(':', '.');

function umur(iso) {
  const bln = umurBulan(iso), t = Math.floor(bln / 12), b = bln % 12;
  return t ? (b ? `${t} th ${b} bln` : `${t} th`) : `${b} bln`;
}

/* ---------- Cache admin diisi dari API backend ---------- */
function pastikanDefault() { return false; }
function muatDB() { Store.load(); }
// Cache hanya untuk membaca/merender data. Semua perubahan dilakukan melalui Api.*.
const balitaById = (id) => DB().balita.find((b) => b.id === id);
const ortuById = (id) => DB().users.find((u) => u.id === id);
const ortuBalita = (b) => (b ? ortuById(b.userId) : null);
const namaOrtu = (b) => { const u = ortuBalita(b); return u ? u.nama : '-'; };
const hariIniISO = () => toISO(hariIni());

function ringkasan() {
  const d = DB(), hari = hariIniISO();
  return {
    tukar: d.tukar.filter((t) => t.status === 'Menunggu admin').length,
    hariIni: d.jadwal.filter((j) => j.tanggal === hari && j.status !== 'berhenti').length,
    terlambat: d.jadwal.filter((j) => statusEfektif(j) === 'terlambat').length
  };
}

/* ---------- Badge ---------- */
const badge = (cls, label) => `<span class="badge ${cls}">${esc(label)}</span>`;
function badgeJadwal(j) {
  const st = statusEfektif(j);
  if (st === 'selesai') return badge('selesai', 'Selesai');
  if (st === 'berhenti') return badge('berhenti', 'Berhenti');
  if (st === 'terlambat') return badge('terlambat', 'Terlambat');
  if (st === 'menunggu') return badge('menunggu', 'Minta tukar');
  return j.tanggal === hariIniISO() ? badge('menunggu', 'Menunggu') : badge('terjadwal', 'Terjadwal');
}

/* ---------- Toast, modal, konfirmasi ---------- */
let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
function bukaModal(html, lebar) {
  $('#modal-root').innerHTML = `<div class="modal-backdrop"><div class="modal ${lebar ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div></div>`;
  $('.modal-backdrop').addEventListener('mousedown', (e) => { if (e.target.classList.contains('modal-backdrop')) tutupModal(); });
}
function tutupModal() { $('#modal-root').innerHTML = ''; }
function galat(msg) { const er = $('#err'); if (er) { er.textContent = msg; er.classList.add('show'); } }

let _cfCb = null;
function konfirmasi({ judul, isi, ya = 'Lanjutkan', batal = 'Batal', bahaya = false }, onYa) {
  tutupKonfirmasi(); _cfCb = onYa;
  const el = document.createElement('div'); el.id = 'confirm-root';
  el.innerHTML = `<div class="modal-backdrop confirm-backdrop"><div class="modal confirm">
    <div class="confirm-ic ${bahaya ? 'red' : 'orange'}">${icon('alert')}</div>
    <h3>${esc(judul)}</h3><p>${esc(isi)}</p>
    <div class="btns"><button class="btn btn-outline" id="cf-batal">${esc(batal)}</button>
    <button class="btn ${bahaya ? 'btn-danger-fill' : 'btn-primary'}" id="cf-ya">${esc(ya)}</button></div></div></div>`;
  document.body.appendChild(el);
  $('#cf-batal').onclick = tutupKonfirmasi;
  $('#cf-ya').onclick = () => { const cb = _cfCb; tutupKonfirmasi(); if (cb) cb(); };
}
function tutupKonfirmasi() { const el = $('#confirm-root'); if (el) el.remove(); _cfCb = null; }

/* ---------- Tabel, pencarian, filter (dipakai banyak halaman) ---------- */
const PER_HALAMAN = 10;
function tabelHtml({ cols, rows, state, kosong, per = PER_HALAMAN }) {
  const total = rows.length, hal = Math.max(1, Math.ceil(total / per));
  state.page = Math.min(Math.max(state.page || 1, 1), hal);
  const mulai = (state.page - 1) * per, bagian = rows.slice(mulai, mulai + per);
  if (!total) return `<div class="empty">${kosong || 'Belum ada data.'}</div>`;
  return `<div class="table-scroll"><table class="tbl"><thead><tr>${cols.map((c) => `<th class="${c.cls || ''}">${esc(c.h)}</th>`).join('')}</tr></thead>
    <tbody>${bagian.map((r, i) => `<tr>${cols.map((c) => `<td class="${c.cls || ''}">${c.c(r, mulai + i)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    ${total > per ? `<div class="pager"><span>Menampilkan ${mulai + 1}-${mulai + bagian.length} dari ${total}</span>
      <div><button class="btn btn-outline btn-sm" data-pg="-1" ${state.page <= 1 ? 'disabled' : ''}>Sebelumnya</button>
      <button class="btn btn-outline btn-sm" data-pg="1" ${state.page >= hal ? 'disabled' : ''}>Berikutnya</button></div></div>` : ''}`;
}
function pasangTabel(host, state, refresh) {
  $$('[data-pg]', host).forEach((b) => b.addEventListener('click', () => { state.page += +b.dataset.pg; refresh(); }));
}
function cariHtml(id, nilai, placeholder) {
  return `<div class="search">${icon('search')}<input id="${id}" type="search" value="${esc(nilai)}" placeholder="${esc(placeholder)}" autocomplete="off" /></div>`;
}
function filterHtml(state, fields) {
  const aktif = fields.filter((f) => state[f.key]).length;
  return `<div class="filter-wrap"><button class="btn btn-soft btn-sm" id="btn-filter" type="button">${icon('filter')} Filter${aktif ? ` (${aktif})` : ''}</button>
    <div class="popover filter-pop" id="pop-filter">${fields.map((f) => `<div class="field"><label for="flt-${f.key}">${esc(f.label)}</label>
      <select id="flt-${f.key}" data-key="${f.key}"><option value="">Semua</option>${f.opts.map(([v, l]) => `<option value="${esc(v)}" ${String(state[f.key]) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`).join('')}
      <button class="btn btn-outline btn-sm btn-block" id="flt-reset" type="button">Atur ulang</button></div></div>`;
}
function pasangFilter(state, refresh) {
  const btn = $('#btn-filter'), pop = $('#pop-filter');
  if (!btn) return;
  btn.addEventListener('click', (e) => { e.stopPropagation(); tutupPopover(pop); pop.classList.toggle('open'); });
  pop.addEventListener('click', (e) => e.stopPropagation());
  $$('select', pop).forEach((s) => s.addEventListener('change', () => { state[s.dataset.key] = s.value; state.page = 1; refresh(true); }));
  $('#flt-reset').addEventListener('click', () => { $$('select', pop).forEach((s) => { s.value = ''; state[s.dataset.key] = ''; }); state.page = 1; refresh(true); });
}

/* ---------- Popover (lonceng, menu admin, filter) ---------- */
function tutupPopover(kecuali) { $$('.popover.open').forEach((p) => { if (p !== kecuali) p.classList.remove('open'); }); }
function togglePop(id, ev) {
  ev.stopPropagation();
  const p = $('#' + id); tutupPopover(p); p.classList.toggle('open');
}
document.addEventListener('click', () => tutupPopover());
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { tutupPopover(); tutupKonfirmasi(); tutupModal(); } });

/* ---------- Sesi admin ---------- */
const Sesi = {
  get masuk() { return !!Api.token('admin'); },
  set masuk(v) { if (!v) Api.clearToken('admin'); }
};
function keluar() {
  konfirmasi({ judul: 'Keluar dari portal petugas?', isi: 'Anda perlu masuk lagi untuk mengelola data.', ya: 'Keluar' }, () => {
    Sesi.masuk = false;
    Store.db = emptyDB();
    go('login');
  });
}

/* ---------- Router (#/dashboard, #/jadwal, ...) ----------
   Pages.nama = { auth?, render(param), mount?(param) } */
const Pages = {};
const NAV = [
  { key: 'dashboard', label: 'Dashboard', icon: 'grid' },
  { key: 'pendaftaran', label: 'Data Pendaftaran', icon: 'clipboard' },
  { key: 'balita', label: 'Data Balita', icon: 'smile' },
  { key: 'jadwal', label: 'Jadwal Imunisasi', icon: 'calendar' },
  { key: 'riwayat', label: 'Riwayat Imunisasi', icon: 'history' },
  { key: 'laporan', label: 'Laporan', icon: 'chart' },
  { key: 'pengaturan', label: 'Pengaturan', icon: 'settings' }
];
const go = (path) => { if (location.hash === '#/' + path) render(); else location.hash = '#/' + path; };

function toggleSidebar(buka) {
  const s = $('#sidebar'); if (!s) return;
  const tampil = buka === undefined ? !s.classList.contains('open') : buka;
  s.classList.toggle('open', tampil); $('.scrim').classList.toggle('show', tampil);
}

function shell(body, aktif) {
  const r = ringkasan(), p = DB().puskesmas, a = DB().admin;
  const perhatian = r.tukar + r.terlambat > 0;
  const item = (href, ikon, teks, cls = '') => `<a class="pop-item ${cls}" onclick="${href}"><span class="pi">${icon(ikon)}</span><span>${teks}</span></a>`;
  return `<div class="shell">
    <aside class="sidebar" id="sidebar">
      <div class="brand"><span class="brand-ic">${icon('heart')}</span><b>${esc(p.nama)}</b></div>
      <nav>${NAV.map((n) => `<a class="nav-item ${n.key === aktif ? 'active' : ''}" onclick="toggleSidebar(false);go('${n.key}')">${icon(n.icon)}<span>${n.label}</span>${n.key === 'jadwal' && r.tukar ? `<i class="nav-count">${r.tukar}</i>` : ''}</a>`).join('')}</nav>
      <a class="nav-item logout" onclick="keluar()">${icon('logout')}<span>Keluar</span></a>
    </aside>
    <div class="scrim" onclick="toggleSidebar(false)"></div>
    <div class="main">
      <header class="topbar">
        <button class="icon-btn burger" onclick="toggleSidebar()" aria-label="Buka menu">${icon('menu')}</button>
        <div class="spacer"></div>
        <div class="pop-wrap">
          <button class="icon-btn" onclick="togglePop('pop-bell',event)" aria-label="Pemberitahuan">${icon('bell')}${perhatian ? '<span class="dot"></span>' : ''}</button>
          <div class="popover right" id="pop-bell" onclick="event.stopPropagation()">
            <div class="pop-title">Perlu ditindaklanjuti</div>
            ${r.tukar ? item("jadwalState.tab='tukar';go('jadwal')", 'swap', `<b>${r.tukar}</b> permintaan tukar jadwal menunggu`) : ''}
            ${r.terlambat ? item("go('jadwal')", 'alert', `<b>${r.terlambat}</b> jadwal terlambat (belum hadir)`) : ''}
            ${r.hariIni ? item("go('dashboard')", 'calendar', `<b>${r.hariIni}</b> jadwal imunisasi hari ini`) : ''}
            ${!r.tukar && !r.terlambat && !r.hariIni ? '<div class="pop-empty">Tidak ada yang perlu ditindaklanjuti.</div>' : ''}
          </div>
        </div>
        <div class="pop-wrap">
          <button class="admin-chip" onclick="togglePop('pop-admin',event)"><span class="avatar-o"></span>${esc(a.nama)}${icon('down')}</button>
          <div class="popover right" id="pop-admin" onclick="event.stopPropagation()">
            ${item("go('pengaturan')", 'settings', 'Pengaturan')}
            ${item("window.open('../index.html','_blank')", 'users', 'Buka web pengguna')}
            ${item('keluar()', 'logout', 'Keluar', 'danger')}
          </div>
        </div>
      </header>
      <main class="page">${body}</main>
    </div></div>`;
}

function render() {
  tutupModal(); tutupKonfirmasi();
  muatDB();
  const name = (location.hash.replace(/^#\//, '') || 'dashboard').split('/')[0];
  const page = Pages[name];
  if (!page) return go(Sesi.masuk ? 'dashboard' : 'login');
  if (!page.auth && !Sesi.masuk) return go('login');
  if (page.auth && Sesi.masuk) return go('dashboard');
  const body = page.render();
  $('#app').innerHTML = page.auth ? body : shell(body, page.nav || name);
  document.title = (page.auth ? 'Masuk' : (NAV.find((n) => n.key === name) || {}).label || 'Admin') + ' - Portal Petugas';
  window.scrollTo(0, 0);
  if (page.mount) page.mount();
}

async function mulaiAdmin() {
  muatDB();
  window.addEventListener('hashchange', render);
  if (Api.token('admin')) await Api.restoreAdminSession();
  render();
}

/* ---------- Aksi bersama: detail jadwal, tandai selesai, ubah jadwal ---------- */
function detailJadwalA(id) {
  const j = DB().jadwal.find((x) => x.id === id); if (!j) return;
  const b = balitaById(j.balitaId), u = ortuBalita(b), p = DB().pendaftaran.find((x) => x.id === j.pendaftaranId);
  const sudahHariH = parseTgl(j.tanggal) <= hariIni(), bisaSelesai = j.status === 'terjadwal' && sudahHariH;
  const konf = { hadir: 'Hadir (balasan 1)', berhenti: 'Berhenti (balasan 2)', tukar: 'Minta tukar jadwal (balasan 3)' }[j.konfirmasi] || 'Belum ada balasan';
  const aktif = jadwalAktif(j);
  bukaModal(`
    <div class="modal-head"><h3>Detail Jadwal</h3><button class="icon-btn sm" onclick="tutupModal()" aria-label="Tutup">${icon('x')}</button></div>
    <div class="detail-row"><span>Balita</span><b>${esc(b.nama)}</b></div>
    <div class="detail-row"><span>Orang tua</span><b>${esc(u ? u.nama : '-')}</b></div>
    <div class="detail-row"><span>WhatsApp</span><b>${esc(p ? p.wa : (u ? u.wa : '-'))}</b></div>
    <div class="detail-row"><span>Imunisasi</span><b>${esc(labelDosis(j))}</b></div>
    <div class="detail-row"><span>Tanggal</span><b>${tglPanjang(j.tanggal)}</b></div>
    <div class="detail-row"><span>Jam</span><b>${esc(jamPendek(j.jam))}</b></div>
    <div class="detail-row"><span>Dokter</span><b>${esc(j.dokter || '-')}</b></div>
    <div class="detail-row"><span>Lokasi</span><b>${esc(j.lokasi)}</b></div>
    <div class="detail-row"><span>Status</span>${badgeJadwal(j)}</div>
    ${aktif ? `<div class="detail-row"><span>Balasan WhatsApp</span><b>${konf}</b></div>` : ''}
    ${j.tglSelesai ? `<div class="detail-row"><span>Tercatat selesai</span><b>${tglPanjang(j.tglSelesai)}</b></div>` : ''}
    ${j.status === 'menunggu' ? '<div class="note" style="margin-top:12px">Orang tua mengajukan tukar jadwal. Proses di tab Permintaan Tukar pada menu Jadwal Imunisasi.</div>' : ''}
    ${j.status === 'terjadwal' && !sudahHariH ? '<div class="hint" style="margin-top:10px">Tombol selesai aktif mulai hari-H jadwal.</div>' : ''}
    <div class="btns" style="margin-top:16px">
      ${j.status === 'terjadwal' ? `<button class="btn btn-outline" onclick="pilihSlot(${j.id})">${icon('users')} Pilih slot</button>` : ''}
      ${j.status === 'terjadwal' ? `<button class="btn btn-outline" onclick="formUbahJadwal(${j.id})">${icon('edit')} Ubah jadwal</button>` : ''}
      ${j.status === 'terjadwal' ? `<button class="btn btn-primary" ${bisaSelesai ? '' : 'disabled'} onclick="tandaiSelesaiA(${j.id})">${icon('check')} Tandai selesai</button>` : `<button class="btn btn-outline" onclick="tutupModal()">Tutup</button>`}
    </div>`);
}

async function tandaiSelesaiA(id) {
  try {
    await Api.patch(`/admin/jadwal/${id}/selesai`, {} , 'admin');
    await Api.refreshAdminState();
    render(); toast('Imunisasi tercatat selesai');
  } catch (error) { toast(error.message); }
}

function formUbahJadwal(id) {
  const j = DB().jadwal.find((x) => x.id === id), b = balitaById(j.balitaId);
  bukaModal(`
    <div class="modal-head"><h3>Ubah Jadwal</h3><button class="icon-btn sm" onclick="tutupModal()" aria-label="Tutup">${icon('x')}</button></div>
    <p class="subtitle" style="margin:-6px 0 12px">${esc(labelDosis(j))} untuk ${esc(b.nama)}</p>
    <form id="form-ubah" novalidate>
      <div class="field"><label for="u-tgl">Tanggal</label><input id="u-tgl" type="date" min="${hariIniISO()}" value="${esc(j.tanggal < hariIniISO() ? hariIniISO() : j.tanggal)}" /></div>
      <div class="field"><label for="u-jam">Jam</label><input id="u-jam" type="time" value="${esc(String(j.jam).slice(0, 5))}" /><div class="hint">Jika ada slot pada tanggal tersebut, jam & dokter mengikuti slot.</div></div>
      <div class="field"><label for="u-cat">Alasan perubahan (dikirim ke orang tua)</label><input id="u-cat" placeholder="Contoh: dokter berhalangan hadir" /></div>
      <div class="error" id="err"></div>
      <div class="btns"><button type="button" class="btn btn-outline" onclick="detailJadwalA(${id})">Batal</button><button class="btn btn-primary" type="submit">Simpan</button></div>
    </form>`);
  $('#form-ubah').addEventListener('submit', async (e) => {
    e.preventDefault();
    const tgl = $('#u-tgl').value, jam = $('#u-jam').value, cat = $('#u-cat').value.trim();
    if (!tgl || !jam) return galat('Tanggal dan jam wajib diisi.');
    if (parseTgl(tgl) < hariIni()) return galat('Tanggal tidak boleh sebelum hari ini.');
    const hr = parseTgl(tgl).getDay(); if (hr === 0 || hr === 6) return galat('Layanan imunisasi hanya pada hari kerja (Senin-Jumat).');
    const button = $('#form-ubah button[type="submit"]'); button.disabled = true;
    try {
      await Api.patch(`/admin/jadwal/${id}/ubah`, { tanggal: tgl, jam, catatan: cat }, 'admin');
      await Api.refreshAdminState();
      render(); toast('Jadwal diperbarui dan orang tua diberi tahu');
    } catch (error) { galat(error.message); button.disabled = false; }
  });
}

/* ---------- Pasangkan jadwal pendaftar ke slot (jam + dokter) ---------- */
function pilihSlot(id) {
  const j = DB().jadwal.find((x) => x.id === id), b = balitaById(j.balitaId);
  const opsi = DB().slot.filter((sl) => sl.tanggal === j.tanggal && sl.jenisId === j.jenisId && (slotTerisi(sl) < sl.kuota || sl.id === j.slotId))
    .sort((a, c) => a.jam.localeCompare(c.jam));
  const kembali = `<button type="button" class="btn btn-outline" onclick="detailJadwalA(${id})">Batal</button>`;
  bukaModal(`
    <div class="modal-head"><h3>Pilih Slot Dokter</h3><button class="icon-btn sm" onclick="tutupModal()" aria-label="Tutup">${icon('x')}</button></div>
    <p class="subtitle" style="margin:-6px 0 12px">${esc(labelDosis(j))} untuk ${esc(b.nama)}<br>${tglPanjang(j.tanggal)}</p>
    ${opsi.length ? `<form id="form-pilih" novalidate><div class="list">${opsi.map((sl) => `
      <label class="list-row pick"><input type="radio" name="slot" value="${sl.id}" ${sl.id === j.slotId ? 'checked' : ''} />
        <div><b>${esc(jamPendek(sl.jam))} &middot; ${esc(sl.dokter)}</b><small>Sisa kuota ${sl.kuota - slotTerisi(sl) + (sl.id === j.slotId ? 1 : 0)} dari ${sl.kuota}</small></div></label>`).join('')}</div>
      <div class="error" id="err" role="alert" style="margin-top:10px"></div>
      <div class="btns" style="margin-top:14px">${kembali}<button class="btn btn-primary" type="submit">Simpan</button></div></form>`
    : `<div class="note">Belum ada slot ${esc(getJenis(j.jenisId).nama)} yang masih tersedia pada ${tglPanjang(j.tanggal)}. Tambahkan dulu lewat Jadwal Imunisasi &gt; Tambah Jadwal.</div>
      <div class="btns" style="margin-top:14px">${kembali}<button class="btn btn-primary" onclick="jadwalState.tab='slot';jadwalState.tanggal='${j.tanggal}';go('jadwal')">Ke Jadwal Imunisasi</button></div>`}`);
  const f = $('#form-pilih');
  if (f) f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = f.querySelector('input:checked'); if (!v) return galat('Pilih salah satu slot.');
    const button = f.querySelector('button[type="submit"]'); button.disabled = true;
    try {
      await Api.patch(`/admin/jadwal/${id}/pilih-slot`, { slotId: Number(v.value) }, 'admin');
      await Api.refreshAdminState();
      render(); toast('Slot dokter dipasang dan orang tua diberi tahu');
    } catch (error) { galat(error.message); button.disabled = false; }
  });
}

// Pasangkan semua jadwal aktif tanpa slot pada satu tanggal ke slot yang masih tersedia (paling pagi lebih dulu)
async function pasangSlotOtomatis(tanggal) {
  const appointments = DB().jadwal.filter((j) => j.tanggal === tanggal && !j.slotId && jadwalAktif(j));
  let berhasil = 0, gagal = 0;
  for (const appointment of appointments) {
    const slot = cariSlot(tanggal, appointment.jenisId);
    if (!slot) { gagal++; continue; }
    try {
      await Api.patch(`/admin/jadwal/${appointment.id}/pilih-slot`, { slotId: slot.id }, 'admin');
      // Update cache sementara supaya kuota slot berikutnya dihitung dengan benar.
      appointment.slotId = slot.id;
      appointment.jam = slot.jam;
      appointment.dokterId = slot.dokterId;
      appointment.dokter = slot.dokter;
      berhasil++;
    } catch (error) { gagal++; }
  }
  await Api.refreshAdminState();
  render();
  toast(`${berhasil} jadwal dipasangkan${gagal ? `, ${gagal} belum mendapat slot` : ''}`);
}
