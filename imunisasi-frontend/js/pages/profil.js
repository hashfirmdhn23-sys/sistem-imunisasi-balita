/* ===== Halaman: Profil ===== */

Pages.profil = {
  render() {
    const u = me();
    const bl = myBalita(), jd = myJadwal();
    return `
      <h1 class="title">Profil Saya</h1>
      <p class="subtitle">Kelola informasi akun Anda.</p>
      <div class="profil-layout" style="margin-top:14px">
        <div class="card profil-card">
          ${avatar()}
          <div class="pf-id"><b>${esc(u.nama)}</b><div class="subtitle" style="margin:0">${esc(u.email || u.wa)}</div></div>
          <div class="pf-stats only-desktop">
            <div><b>${bl.length}</b><small>Balita</small></div>
            <div><b>${jd.filter(jadwalAktif).length}</b><small>Jadwal aktif</small></div>
            <div><b>${jd.filter((j) => j.status === 'selesai').length}</b><small>Dosis selesai</small></div>
          </div>
        </div>
        <form class="card form-grid" id="form-profil" novalidate>
          <h2 class="section fg-head">Informasi Akun</h2>
          <div class="field full"><label>Nama Lengkap</label><input id="p-nama" value="${esc(u.nama)}" /></div>
          <div class="field"><label>Nomor WhatsApp</label><input id="p-wa" type="tel" inputmode="numeric" value="${esc(u.wa)}" /></div>
          <div class="field"><label>Email</label><input id="p-email" type="email" value="${esc(u.email)}" /></div>
          <div class="error" id="err"></div>
          <button class="btn btn-primary btn-block" type="submit">Simpan Perubahan</button>
        </form>
        <div class="profil-actions">
          <button class="btn btn-danger btn-block" type="button" id="keluar">${icon('logout')} Keluar</button>
          <p class="hint" style="text-align:center;margin-top:12px">Data akun dan balita tersimpan di server Puskesmas.</p>
        </div>
      </div>`;
  },
  mount() {
    $('#form-profil').addEventListener('submit', async (e) => {
      e.preventDefault();
      const nama = $('#p-nama').value.trim(), wa = $('#p-wa').value.trim(), email = $('#p-email').value.trim();
      const err = $('#err');
      const fail = (m) => { err.textContent = m; err.classList.add('show'); };
      err.classList.remove('show');
      if (!nama) return fail('Nama wajib diisi.');
      if (!waValid(wa)) return fail('Nomor WhatsApp tidak valid.');
      if (email && !/^\S+@\S+\.\S+$/.test(email)) return fail('Format email tidak valid.');
      const button = $('#form-profil button[type="submit"]');
      button.disabled = true;
      button.textContent = 'Menyimpan...';
      try {
        await Api.patch('/user/profile', { nama, wa: normWa(wa), email });
        await Api.refreshParentState();
        render(); toast('Profil diperbarui');
      } catch (error) {
        fail(error.message);
      } finally {
        button.disabled = false;
        button.textContent = 'Simpan Perubahan';
      }
    });
    $('#keluar').addEventListener('click', () => {
      Api.clearToken('parent');
      Store.uid = 0;
      Store.db = emptyDB();
      go('login');
    });
  }
};
