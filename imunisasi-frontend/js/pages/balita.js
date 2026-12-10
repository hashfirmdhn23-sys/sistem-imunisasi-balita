/* ===== Halaman: Data Balita (UC-03: registrasi balita sebagai data awal) ===== */

Pages.balita = {
  render() {
    const list = myBalita();
    return `
      <div class="page-head">
        <div><h1 class="title">Data Balita Saya</h1><p class="subtitle">Daftar balita yang sudah terdaftar.</p></div>
        ${list.length ? `<button class="btn btn-primary btn-sm" onclick="formBalita()">${icon('plus')} Tambah Balita</button>` : ''}
      </div>
      <div class="stack">
        ${list.length ? list.map((b) => `
          <div class="card balita-card">
            <div class="row" style="align-items:flex-start">${avatar(b)}
              <div><b>${esc(b.nama)}</b>
                <small>${esc(b.jenisKelamin)} • ${umur(b.tanggalLahir)}<br>No. Buku KIA: ${esc(b.noKia)}</small></div></div>
            <div class="actions">
              <button class="btn btn-soft btn-sm" onclick="detailBalita(${b.id})">Lihat Detail</button>
              <button class="btn btn-outline btn-sm" onclick="formBalita(${b.id})">${icon('edit')} Edit</button>
            </div>
          </div>`).join('') : `
          <div class="card empty">
            <div class="ic blue" style="width:48px;height:48px;border-radius:50%;display:grid;place-items:center;margin:0 auto 10px;font-size:24px">${icon('smile')}</div>
            <b style="color:var(--navy);font-size:15px">Langkah pertama: daftarkan balita Anda</b><br>
            <span style="display:block;margin:6px 0 14px">Data balita dibutuhkan untuk menghitung jadwal imunisasi. Pendaftaran imunisasi baru bisa dilakukan setelah balita terdaftar.</span>
            <button class="btn btn-primary" onclick="formBalita()">${icon('plus')} Daftarkan Balita</button>
          </div>`}
      </div>`;
  },
  mount() {
    if (tampilkanFormAwal) { tampilkanFormAwal = false; formBalita(); }
  }
};

function formBalita(id) {
  const b = id ? getBalita(id) : { nama: '', tanggalLahir: '', jenisKelamin: 'Perempuan', noKia: '' };
  openModal(`
    <h3>${id ? 'Edit Data Balita' : 'Daftarkan Balita'}</h3>
    <form id="form-balita" novalidate>
      <div class="field"><label>Nama Balita</label><input id="f-nama" value="${esc(b.nama)}" placeholder="Nama lengkap balita" /></div>
      <div class="field"><label>Tanggal Lahir</label><input id="f-lahir" type="date" max="${toISO(hariIni())}" value="${esc(b.tanggalLahir)}" /></div>
      <div class="field"><label>Jenis Kelamin</label>
        <select id="f-jk"><option ${b.jenisKelamin === 'Perempuan' ? 'selected' : ''}>Perempuan</option><option ${b.jenisKelamin === 'Laki-laki' ? 'selected' : ''}>Laki-laki</option></select></div>
      <div class="field"><label>Nomor Buku KIA</label><input id="f-kia" inputmode="numeric" value="${esc(b.noKia)}" placeholder="Nomor pada Buku KIA" /></div>
      <div class="error" id="err"></div>
      <div class="btns"><button type="button" class="btn btn-outline" onclick="closeModal()">Batal</button>
        <button class="btn btn-primary" type="submit">Simpan</button></div>
    </form>`);
  $('#form-balita').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = { nama: $('#f-nama').value.trim(), tanggalLahir: $('#f-lahir').value, jenisKelamin: $('#f-jk').value, noKia: $('#f-kia').value.trim() };
    const err = $('#err');
    const fail = (m) => { err.textContent = m; err.classList.add('show'); };
    if (!data.nama || !data.tanggalLahir || !data.noKia) return fail('Semua kolom wajib diisi.');
    if (parseTgl(data.tanggalLahir) > hariIni()) return fail('Tanggal lahir tidak boleh di masa depan.');
    if (umurBulan(data.tanggalLahir) >= 60) return fail('Layanan ini untuk balita (di bawah 5 tahun).');
    const pertama = !id && !myBalita().length;
    const button = $('#form-balita button[type="submit"]');
    button.disabled = true;
    button.textContent = 'Menyimpan...';
    try {
      if (id) await Api.put(`/user/balita/${id}`, data);
      else await Api.post('/user/balita', data);
      await Api.refreshParentState();
      closeModal(); render();
      toast(id ? 'Data balita diperbarui' : pertama ? 'Balita terdaftar. Sekarang Anda bisa mendaftar imunisasi.' : 'Balita berhasil ditambahkan');
    } catch (error) {
      fail(error.message);
    } finally {
      button.disabled = false;
      button.textContent = 'Simpan';
    }
  });
}

function detailBalita(id) {
  const b = getBalita(id);
  const jd = myJadwal().filter((j) => j.balitaId === id);
  const selesai = jd.filter((j) => j.status === 'selesai').length;
  const next = jd.filter(jadwalAktif).sort((a, c) => a.tanggal.localeCompare(c.tanggal))[0];
  openModal(`
    <h3>Detail Balita</h3>
    <div class="row" style="margin-bottom:8px">${avatar(b)}<div><b style="color:var(--navy)">${esc(b.nama)}</b><div class="subtitle" style="margin:0">${umur(b.tanggalLahir)}</div></div></div>
    <div class="detail-row"><span>Tanggal lahir</span><b>${tglPanjang(b.tanggalLahir)}</b></div>
    <div class="detail-row"><span>Jenis kelamin</span><b>${esc(b.jenisKelamin)}</b></div>
    <div class="detail-row"><span>No. Buku KIA</span><b>${esc(b.noKia)}</b></div>
    <div class="detail-row"><span>Dosis imunisasi selesai</span><b>${selesai}</b></div>
    <div class="detail-row"><span>Jadwal berikutnya</span><b>${next ? esc(labelDosis(next)) + '<br>' + tglPendek(next.tanggal) : '-'}</b></div>
    <div class="btns" style="margin-top:14px">
      <button class="btn btn-outline" onclick="closeModal()">Tutup</button>
      <button class="btn btn-primary" onclick="location.hash='#/riwayat/${id}'">Lihat Riwayat</button>
    </div>`);
}
