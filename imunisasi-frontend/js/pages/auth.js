/* ===== Halaman: Login, Registrasi, dan informasi lupa password ===== */

let tampilkanFormAwal = false;

function authHeader() {
  const namaPuskesmas = DB().puskesmas?.nama || 'Puskesmas Duri Kosambi';
  return `<div class="center"><div class="logo-big">${icon('heart')}</div>
    <h1 class="title">${esc(namaPuskesmas)}</h1>
    <p class="subtitle">Sistem Penjadwalan dan Pengingat Imunisasi Balita</p></div>`;
}

function tampilkanErrorAuth(element, message) {
  element.textContent = message;
  element.classList.add('show');
}

Pages.login = {
  auth: true,
  render() {
    return `${authHeader()}
    <form class="card" id="form-login" novalidate>
      <h2>Masuk Akun Orang Tua</h2>
      <div class="field"><label>Nomor WhatsApp atau Email</label>
        <div class="input-wrap">${icon('user')}<input id="ident" autocomplete="username" placeholder="081234567890 atau email@contoh.com" /></div></div>
      <div class="field"><label>Password</label>
        ${pwField('pw', 'Masukkan password', 'current-password')}</div>
      <div class="right-link"><a id="lupa">Lupa Password?</a></div>
      <div class="error" id="err"></div>
      <button class="btn btn-primary btn-block" type="submit">Masuk</button>
      <div class="foot">Belum punya akun? <a onclick="go('daftar')">Daftar di sini</a></div>
      <div class="petugas-wrap"><a class="link-petugas" href="admin/index.html">${icon('lock')} Masuk sebagai petugas Puskesmas</a></div>
    </form>`;
  },
  mount() {
    pasangMata();
    $('#form-login').addEventListener('submit', async (event) => {
      event.preventDefault();
      const identifier = $('#ident').value.trim();
      const password = $('#pw').value;
      const errorBox = $('#err');
      errorBox.classList.remove('show');
      if (!identifier) return tampilkanErrorAuth(errorBox, 'Nomor WhatsApp atau email wajib diisi.');
      if (!password) return tampilkanErrorAuth(errorBox, 'Password wajib diisi.');
      const isEmail = identifier.includes('@');
      if (isEmail ? !/^\S+@\S+\.\S+$/.test(identifier) : !waValid(identifier)) {
        return tampilkanErrorAuth(errorBox, isEmail ? 'Format email tidak valid.' : 'Nomor WhatsApp tidak valid.');
      }

      const button = $('#form-login button[type="submit"]');
      button.disabled = true;
      button.textContent = 'Memeriksa...';
      try {
        const result = await Api.post('/auth/login', { identifier, password });
        Api.setToken(result.data.token, 'parent');
        await Api.loadParentState(result.data.user);
        go('beranda');
      } catch (error) {
        tampilkanErrorAuth(errorBox, error.message);
      } finally {
        button.disabled = false;
        button.textContent = 'Masuk';
      }
    });
    $('#lupa').onclick = () => go('lupa');
  }
};

Pages.daftar = {
  auth: true,
  render() {
    return `${authHeader()}
    <form class="card" id="form-daftar" novalidate>
      <h2>Buat Akun Orang Tua</h2>
      <div class="field"><label>Nama Lengkap</label>
        <div class="input-wrap">${icon('user')}<input id="nama" placeholder="Nama orang tua/wali" /></div></div>
      <div class="field"><label>Nomor WhatsApp</label>
        <div class="input-wrap">${icon('phone')}<input id="wa" type="tel" inputmode="numeric" placeholder="081234567890" /></div></div>
      <div class="field"><label>Email (opsional)</label>
        <div class="input-wrap">${icon('mail')}<input id="email" type="email" placeholder="nama@email.com" /></div></div>
      <div class="field"><label>Password</label>
        ${pwField('pw', 'Minimal 8 karakter', 'new-password')}</div>
      <div class="field"><label>Konfirmasi Password</label>
        ${pwField('pw2', 'Ulangi password', 'new-password')}</div>
      <div class="error" id="err"></div>
      <button class="btn btn-primary btn-block" type="submit">Daftar</button>
      <div class="foot">Sudah punya akun? <a onclick="go('login')">Masuk di sini</a></div>
    </form>`;
  },
  mount() {
    pasangMata();
    $('#form-daftar').addEventListener('submit', async (event) => {
      event.preventDefault();
      const value = (id) => $('#' + id).value.trim();
      const errorBox = $('#err');
      errorBox.classList.remove('show');
      const nama = value('nama');
      const wa = value('wa');
      const email = value('email');
      const password = $('#pw').value;
      if (!nama) return tampilkanErrorAuth(errorBox, 'Nama lengkap wajib diisi.');
      if (!waValid(wa)) return tampilkanErrorAuth(errorBox, 'Nomor WhatsApp tidak valid (contoh: 081234567890).');
      if (email && !/^\S+@\S+\.\S+$/.test(email)) return tampilkanErrorAuth(errorBox, 'Format email tidak valid.');
      if (password.length < 8) return tampilkanErrorAuth(errorBox, 'Password minimal 8 karakter.');
      if (password !== $('#pw2').value) return tampilkanErrorAuth(errorBox, 'Konfirmasi password tidak sama.');

      const button = $('#form-daftar button[type="submit"]');
      button.disabled = true;
      button.textContent = 'Mendaftarkan...';
      try {
        const result = await Api.post('/auth/register', { nama, wa: normWa(wa), email, password });
        Api.setToken(result.data.token, 'parent');
        await Api.loadParentState(result.data.user);
        tampilkanFormAwal = true;
        go('balita');
        toast('Akun berhasil dibuat. Daftarkan data balita Anda.');
      } catch (error) {
        tampilkanErrorAuth(errorBox, error.message);
      } finally {
        button.disabled = false;
        button.textContent = 'Daftar';
      }
    });
  }
};

Pages.lupa = {
  auth: true,
  render() {
    return `${authHeader()}
      <div class="card">
        <h2>Lupa Password</h2>
        <p class="subtitle" style="text-align:center">Fitur pengaturan ulang password belum dihubungkan dengan layanan pengiriman kode verifikasi. Untuk sementara, silakan hubungi petugas Puskesmas.</p>
        <button class="btn btn-primary btn-block" type="button" onclick="go('login')">Kembali ke Halaman Masuk</button>
      </div>`;
  }
};
