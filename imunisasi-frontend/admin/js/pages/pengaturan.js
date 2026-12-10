/* ===== Halaman: Pengaturan (profil Puskesmas, akun admin, simulasi demo) ===== */

const setState = { tab: 'profil' };

Pages.pengaturan = {
  render() {
    const t = setState.tab, tab = (k, l) => `<button class="tab ${t === k ? 'active' : ''}" data-tab="${k}">${l}</button>`;
    return `
      <h1 class="title">Pengaturan Sistem</h1>
      <p class="subtitle">Kelola informasi dan akun admin.</p>
      <div class="tabs">${tab('profil', 'Profil Puskesmas')}${tab('akun', 'Akun Admin')}${tab('demo', 'Demo')}</div>
      <div class="card form-card">${{ profil: setProfil, akun: setAkun, demo: setDemo }[t]()}</div>`;
  },
  mount() {
    $$('.tabs .tab').forEach((b) => b.addEventListener('click', () => { setState.tab = b.dataset.tab; render(); }));
    ({ profil: mountProfil, akun: mountAkun, demo: mountDemo }[setState.tab])();
  }
};

function setProfil() {
  const p = DB().puskesmas;
  return `<form id="form-profil" novalidate>
    <div class="grid2">
      <div class="field"><label for="p-nama">Nama Puskesmas</label><input id="p-nama" value="${esc(p.nama)}" /></div>
      <div class="field"><label for="p-tel">Nomor Telepon</label><input id="p-tel" type="tel" value="${esc(p.telepon)}" /></div>
    </div>
    <div class="field"><label for="p-email">Email</label><input id="p-email" type="email" value="${esc(p.email)}" /></div>
    <div class="field"><label for="p-alamat">Alamat</label><textarea id="p-alamat">${esc(p.alamat)}</textarea></div>
    <div class="hint" style="margin-bottom:12px">Nama Puskesmas dipakai sebagai lokasi pada jadwal baru di aplikasi orang tua.</div>
    <div class="error" id="err" role="alert"></div>
    <button class="btn btn-primary" type="submit">Simpan Perubahan</button></form>`;
}
function mountProfil() {
  $('#form-profil').addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = { nama: $('#p-nama').value.trim(), telepon: $('#p-tel').value.trim(), email: $('#p-email').value.trim(), alamat: $('#p-alamat').value.trim() };
    if (!v.nama || !v.telepon || !v.alamat) return galat('Nama, telepon, dan alamat wajib diisi.');
    if (!/^[0-9+\-\s()]{6,20}$/.test(v.telepon)) return galat('Nomor telepon tidak valid.');
    if (v.email && !/^\S+@\S+\.\S+$/.test(v.email)) return galat('Format email tidak valid.');
    const button = $('#form-profil button[type="submit"]'); button.disabled = true;
    try { await Api.put('/admin/puskesmas', v, 'admin'); await Api.refreshAdminState(); render(); toast('Profil Puskesmas disimpan'); }
    catch (error) { galat(error.message); button.disabled = false; }
  });
}

function setAkun() {
  const a = DB().admin;
  return `<form id="form-akun" novalidate>
    <div class="grid2">
      <div class="field"><label for="a-nama">Nama tampilan</label><input id="a-nama" value="${esc(a.nama)}" /></div>
      <div class="field"><label for="a-user">Username</label><input id="a-user" value="${esc(a.username)}" autocomplete="username" /></div>
    </div>
    <div class="field"><label for="a-lama">Password saat ini</label><input id="a-lama" type="password" autocomplete="current-password" /></div>
    <div class="grid2"><div class="field"><label for="a-baru">Password baru</label><input id="a-baru" type="password" autocomplete="new-password" placeholder="Kosongkan jika tidak diganti" /></div>
      <div class="field"><label for="a-ulang">Ulangi password baru</label><input id="a-ulang" type="password" autocomplete="new-password" /></div></div>
    <div class="error" id="err" role="alert"></div>
    <button class="btn btn-primary" type="submit">Simpan Perubahan</button></form>`;
}
function mountAkun() {
  $('#form-akun').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nama = $('#a-nama').value.trim(), user = $('#a-user').value.trim(), lama = $('#a-lama').value, baru = $('#a-baru').value, ulang = $('#a-ulang').value;
    if (!nama || !user) return galat('Nama dan username wajib diisi.');
    if (!/^[A-Za-z0-9_.]{3,20}$/.test(user)) return galat('Username 3-20 karakter: huruf, angka, titik, atau garis bawah.');
    if (!lama) return galat('Masukkan password saat ini.');
    if (baru && baru.length < 8) return galat('Password baru minimal 8 karakter.');
    if (baru && baru !== ulang) return galat('Ulangi password baru tidak sama.');
    const button = $('#form-akun button[type="submit"]'); button.disabled = true;
    try { await Api.patch('/admin/akun', { nama, username: user, currentPassword: lama, newPassword: baru }, 'admin'); await Api.refreshAdminState(); render(); toast('Akun admin disimpan'); }
    catch (error) { galat(error.message); button.disabled = false; }
  });
}

function setDemo() {
  return `<div class="demo-card"><span class="demo-tag">MODE BACKEND</span>
    <p class="hint" style="margin:8px 0">Website saat ini sudah menggunakan database MySQL dan waktu server sebenarnya. Simulasi pergeseran tanggal serta penghapusan seluruh data demo dinonaktifkan agar tidak mengubah data produksi secara tidak sengaja.</p>
    <p class="hint" style="margin:8px 0 0">Untuk pengujian pengingat, gunakan jadwal uji pada database pengembangan dan jalankan worker notifikasi backend.</p></div>`;
}
function mountDemo() { /* Tidak ada aksi simulasi pada mode backend. */ }
