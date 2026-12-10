/* ===== Inti aplikasi: ikon, helper, router, layout ===== */

const ICONS = {
  heart: '<svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg>',
  smile: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/></svg>',
  calendar: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  history: '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 6l-10 7L2 6"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  check: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M8 12l3 3 5-6"/></svg>',
  logout: '<svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>',
  syringe: '<svg viewBox="0 0 24 24"><path d="M18 2l4 4M20 4l-3 3M17 7l-9.5 9.5L5 19l-3 3M8 14l2 2M11 11l2 2M14 8l2 2"/></svg>',
  alert: '<svg viewBox="0 0 24 24"><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeoff: '<svg viewBox="0 0 24 24"><path d="M17.9 17.9A10.9 10.9 0 0 1 12 19c-7 0-11-7-11-7a19.8 19.8 0 0 1 5.1-5.9M9.9 5.2A10.4 10.4 0 0 1 12 5c7 0 11 7 11 7a19.7 19.7 0 0 1-3.2 4.2M14.1 14.1a3 3 0 1 1-4.2-4.2M1 1l22 22"/></svg>',
  swap: '<svg viewBox="0 0 24 24"><path d="M17 3l4 4-4 4M21 7H8M7 21l-4-4 4-4M3 17h13"/></svg>'
};
const icon = (n) => ICONS[n] || '';

/* ---------- Helper ---------- */
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DB = () => Store.db;

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const parseTgl = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const tglPendek = (iso) => { const d = parseTgl(iso); return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`; };
const tglPanjang = (iso) => { const d = parseTgl(iso); return `${d.getDate()} ${BULAN_PANJANG[d.getMonth()]} ${d.getFullYear()}`; };
const toISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function umur(iso) {
  const bln = umurBulan(iso), t = Math.floor(bln / 12), b = bln % 12;
  return t ? (b ? `${t} tahun ${b} bulan` : `${t} tahun`) : `${b} bulan`;
}

const STATUS_LABEL = { terjadwal: 'Terjadwal', menunggu: 'Menunggu tukar jadwal', terlambat: 'Terlambat', selesai: 'Selesai', berhenti: 'Berhenti', terbit: 'Jadwal Terbit', ditolak: 'Ditolak' };
const badge = (status) => `<span class="badge ${status}">${STATUS_LABEL[status] || status}</span>`;
const avatar = (b) => `<div class="avatar ${b && b.jenisKelamin === 'Laki-laki' ? 'boy' : ''}">${icon('user')}</div>`;

/* Kartu jadwal (dipakai di Beranda & Jadwal). Klik = detail jadwal */
function jadwalCard(j, { showNama = false } = {}) {
  const d = parseTgl(j.tanggal), b = getBalita(j.balitaId), st = statusEfektif(j);
  return `<div class="card sched clickable" onclick="detailJadwal(${j.id})">
    <div class="date-box ${st === 'terlambat' ? 'late' : ''}"><b>${d.getDate()}</b><small>${BULAN[d.getMonth()]} ${d.getFullYear()}</small></div>
    <div class="info">
      <div class="top"><b>${esc(labelDosis(j))}</b>${badge(st)}</div>
      ${showNama && b ? `<div class="meta">${icon('smile')} ${esc(b.nama)}</div>` : ''}
      <div class="meta">${icon('clock')} ${esc(j.jam)}</div>
      <div class="meta">${icon('pin')} ${esc(j.lokasi)}</div>
      ${j.konfirmasi === 'hadir' ? `<div class="meta" style="color:var(--green)">${icon('check')} Hadir terkonfirmasi</div>` : ''}
    </div></div>`;
}

/* Kolom password dengan tombol mata (tampilkan / sembunyikan) */
function pwField(id, placeholder, auto) {
  return `<div class="input-wrap">${icon('lock')}<input id="${id}" type="password" autocomplete="${auto}" placeholder="${placeholder}" />
    <button type="button" class="eye-btn" data-eye="${id}" aria-label="Tampilkan password">${icon('eye')}</button></div>`;
}
function pasangMata() {
  $$('[data-eye]').forEach((btn) => btn.addEventListener('click', () => {
    const inp = $('#' + btn.dataset.eye), tampil = inp.type === 'password';
    inp.type = tampil ? 'text' : 'password';
    btn.innerHTML = icon(tampil ? 'eyeoff' : 'eye');
    btn.setAttribute('aria-label', tampil ? 'Sembunyikan password' : 'Tampilkan password');
  }));
}

/* ---------- Toast & Modal ---------- */
let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}
function openModal(html) {
  $('#modal-root').innerHTML = `<div class="modal-backdrop"><div class="modal">${html}</div></div>`;
  $('.modal-backdrop').addEventListener('click', (e) => { if (e.target.classList.contains('modal-backdrop')) closeModal(); });
}
function closeModal() { $('#modal-root').innerHTML = ''; }

/* ---------- Dialog konfirmasi (pengganti confirm() bawaan browser) ----------
   konfirmasi({ judul, isi, ya, bahaya, ikon }, () => { ...aksi jika Lanjut... }) */
let _konfirmasiCb = null;
function konfirmasi({ judul, isi, ya = 'Lanjutkan', batal = 'Batal', bahaya = false, ikon = 'alert' }, onYa) {
  tutupKonfirmasi();
  _konfirmasiCb = onYa;
  const el = document.createElement('div');
  el.id = 'confirm-root';
  el.innerHTML = `<div class="modal-backdrop confirm-backdrop"><div class="modal confirm">
    <div class="confirm-ic ${bahaya ? 'red' : 'orange'}">${icon(ikon)}</div>
    <h3>${esc(judul)}</h3><p>${esc(isi)}</p>
    <div class="btns"><button class="btn btn-outline" id="cf-batal">${esc(batal)}</button>
      <button class="btn ${bahaya ? 'btn-danger-fill' : 'btn-primary'}" id="cf-ya">${esc(ya)}</button></div></div></div>`;
  document.body.appendChild(el);
  $('#cf-batal').onclick = tutupKonfirmasi;
  $('#cf-ya').onclick = () => { const cb = _konfirmasiCb; tutupKonfirmasi(); if (cb) cb(); };
  $('.confirm-backdrop', el).addEventListener('click', (e) => { if (e.target.classList.contains('modal-backdrop')) tutupKonfirmasi(); });
}
function tutupKonfirmasi() { const el = $('#confirm-root'); if (el) el.remove(); _konfirmasiCb = null; }

/* ---------- Router (hash: #/beranda, #/jadwal, ...) ----------
   Tiap halaman didaftarkan di Pages: Pages.nama = { auth?, nav?, render(param), mount?(param) } */
const Pages = {};
const NAV = [
  { key: 'beranda', label: 'Beranda', icon: 'home' },
  { key: 'balita', label: 'Data Balita', icon: 'smile' },
  { key: 'jadwal', label: 'Jadwal', icon: 'calendar' },
  { key: 'riwayat', label: 'Riwayat', icon: 'history' },
  { key: 'profil', label: 'Profil', icon: 'user' }
];
const go = (path) => { location.hash = '#/' + path; };

function topbar() {
  const unread = myNotif().some((n) => !n.baca);
  return `<header class="topbar">
    <div class="logo">${icon('heart')}</div>
    <div class="brand"><b>Puskesmas Duri Kosambi</b><small>Orang Tua/Wali</small></div>
    <button class="icon-btn" onclick="go('notifikasi')" aria-label="Notifikasi">${icon('bell')}${unread ? '<span class="dot"></span>' : ''}</button>
    <a class="chip-user" onclick="go('profil')">${icon('user')} ${esc(me().nama.split(' ')[0])}</a>
  </header>`;
}
function bottomNav(active) {
  return `<nav class="bottom-nav"><div class="side-brand"><span class="logo">${icon('heart')}</span><div><b>${esc(lokasiPkm())}</b><small>Orang Tua/Wali</small></div></div>${NAV.map((n) =>
    `<a class="${n.key === active ? 'active' : ''}" onclick="go('${n.key}')">${icon(n.icon)}<span>${n.label}</span></a>`).join('')}</nav>`;
}

function render() {
  closeModal(); tutupKonfirmasi();
  const [name, param] = (location.hash.replace(/^#\//, '') || 'login').split('/');
  let page = Pages[name];
  if (!page) { return go(Store.loggedIn ? 'beranda' : 'login'); }
  if (!page.auth && !Store.loggedIn) return go('login');
  if (page.auth && Store.loggedIn) return go('beranda');

  if (Store.loggedIn) sinkronNotifikasi();
  const body = page.render(param);
  $('#app').innerHTML = page.auth
    ? `<div class="screen auth">${body}</div>`
    : `<div class="screen with-nav">${topbar()}<main class="content">${body}</main>${bottomNav(page.nav || name)}</div>`;
  window.scrollTo(0, 0);
  if (page.mount) page.mount(param);
}

async function startApp() {
  window.addEventListener('hashchange', render);
  // Pulihkan sesi dan muat ulang data server ketika halaman dibuka kembali.
  if (Api.token('parent')) await Api.restoreParentSession();
  render();
}
