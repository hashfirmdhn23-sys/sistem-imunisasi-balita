/* ===== Halaman: Masuk petugas ===== */

const GAMBAR_PUSKESMAS = `<svg viewBox="0 0 320 210" role="img" aria-label="Ilustrasi gedung Puskesmas">
  <rect width="320" height="210" rx="14" fill="#eaf4fd"/>
  <circle cx="70" cy="60" r="34" fill="#d3e8fa"/><circle cx="105" cy="48" r="26" fill="#d3e8fa"/><circle cx="250" cy="52" r="30" fill="#d3e8fa"/>
  <rect x="0" y="176" width="320" height="34" fill="#cfe3d2"/><rect x="0" y="176" width="320" height="4" fill="#b7d3bb"/>
  <rect x="64" y="70" width="192" height="108" fill="#fff" stroke="#1b4a7a" stroke-width="2"/>
  <rect x="64" y="70" width="192" height="14" fill="#1b4a7a"/>
  <rect x="104" y="46" width="112" height="30" rx="3" fill="#fff" stroke="#1b4a7a" stroke-width="2"/>
  <text x="160" y="66" text-anchor="middle" font-family="Inter,sans-serif" font-size="13" font-weight="800" fill="#1b4a7a">PUSKESMAS</text>
  <rect x="74" y="34" width="26" height="42" rx="3" fill="#fff" stroke="#1b4a7a" stroke-width="2"/>
  <rect x="84" y="42" width="6" height="22" rx="1" fill="#e4506a"/><rect x="76" y="50" width="22" height="6" rx="1" fill="#e4506a"/>
  <rect x="82" y="108" width="50" height="34" rx="2" fill="#cfe6f8" stroke="#1b4a7a" stroke-width="1.5"/>
  <rect x="188" y="108" width="50" height="34" rx="2" fill="#cfe6f8" stroke="#1b4a7a" stroke-width="1.5"/>
  <rect x="140" y="112" width="40" height="66" rx="2" fill="#a9d0f0" stroke="#1b4a7a" stroke-width="1.5"/>
  <path d="M160 112v66" stroke="#1b4a7a" stroke-width="1.5"/>
  <rect x="64" y="90" width="192" height="8" fill="#e8f1fa"/>
  <ellipse cx="38" cy="150" rx="18" ry="26" fill="#6fb76f"/><rect x="36" y="168" width="4" height="12" fill="#7a5a3a"/>
  <ellipse cx="284" cy="150" rx="18" ry="26" fill="#6fb76f"/><rect x="282" y="168" width="4" height="12" fill="#7a5a3a"/>
  <circle cx="108" cy="170" r="7" fill="#f2b8a2"/><rect x="103" y="177" width="10" height="14" rx="3" fill="#1565c0"/>
  <circle cx="218" cy="166" r="6" fill="#f2b8a2"/><rect x="213" y="172" width="10" height="16" rx="3" fill="#e8799c"/>
</svg>`;

Pages.login = {
  auth: true,
  render() {
    return `<div class="login-page"><div class="login-card">
      <section class="login-form">
        <div class="logo-big">${icon('heart')}</div>
        <h1>${esc(DB().puskesmas?.nama || 'Puskesmas Duri Kosambi')}</h1>
        <p class="sub">Sistem Penjadwalan dan Pengingat Imunisasi Balita</p>
        <form id="form-login" novalidate>
          <div class="field"><label for="l-user">Username</label>
            <div class="input-wrap">${icon('user')}<input id="l-user" autocomplete="username" placeholder="Masukkan username admin" /></div></div>
          <div class="field"><label for="l-pw">Password</label>
            <div class="input-wrap">${icon('lock')}<input id="l-pw" type="password" autocomplete="current-password" placeholder="Masukkan password" />
              <button type="button" class="eye-btn" id="eye" aria-label="Tampilkan password">${icon('eye')}</button></div></div>
          <div class="error" id="err" role="alert"></div>
          <button class="btn btn-primary btn-block" type="submit">Masuk</button>
        </form>
        <p class="login-foot">Orang tua/wali? <a href="../index.html">Buka aplikasi pengguna</a></p>
      </section>
      <aside class="login-side">
        <div class="illus">${GAMBAR_PUSKESMAS}</div>
        <h2>Portal Petugas Puskesmas</h2>
        <p>Kelola pendaftaran, jadwal imunisasi, dan laporan balita secara terpusat.</p>
      </aside>
    </div></div>`;
  },
  mount() {
    $('#l-user').focus();
    $('#eye').addEventListener('click', () => {
      const inp = $('#l-pw'), tampil = inp.type === 'password';
      inp.type = tampil ? 'text' : 'password';
      $('#eye').innerHTML = icon(tampil ? 'eyeoff' : 'eye');
      $('#eye').setAttribute('aria-label', tampil ? 'Sembunyikan password' : 'Tampilkan password');
    });
    $('#form-login').addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = $('#l-user').value.trim(), password = $('#l-pw').value;
      if (!username || !password) return galat('Username dan password wajib diisi.');
      const button = $('#form-login button[type="submit"]');
      button.disabled = true; button.textContent = 'Memeriksa...';
      try {
        const result = await Api.post('/auth/admin/login', { username, password }, 'admin');
        Api.setToken(result.data.token, 'admin');
        await Api.loadAdminState(result.data.admin);
        go('dashboard');
      } catch (error) {
        galat(error.message);
      } finally {
        button.disabled = false; button.textContent = 'Masuk';
      }
    });
  }
};
