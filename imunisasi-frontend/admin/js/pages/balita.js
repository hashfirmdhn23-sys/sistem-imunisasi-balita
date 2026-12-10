/* ===== Halaman: Data Balita (admin boleh menambah/mengubah balita milik akun orang tua) ===== */

const blState = { q: '', page: 1 };

function blStatus(b) {
  const aktif = DB().jadwal.some((j) => j.balitaId === b.id && jadwalAktif(j));
  return aktif ? badge('terjadwal', 'Terjadwal') : badge('berhenti', 'Belum terjadwal');
}
function blRows() {
  const q = blState.q.toLowerCase();
  return DB().balita.slice().sort((a, c) => c.id - a.id)
    .filter((b) => !q || b.nama.toLowerCase().includes(q) || namaOrtu(b).toLowerCase().includes(q) || String(b.noKia).includes(q));
}
function blTabel() {
  return tabelHtml({
    state: blState, rows: blRows(),
    kosong: DB().balita.length ? 'Tidak ada balita yang cocok dengan pencarian.' : 'Belum ada balita. Balita muncul saat orang tua mendaftarkannya, atau tambahkan lewat tombol Tambah Balita.',
    cols: [
      { h: 'No', cls: 'narrow', c: (b, i) => i + 1 },
      { h: 'Nama Balita', c: (b) => `<b>${esc(b.nama)}</b>` },
      { h: 'Orang Tua', c: (b) => esc(namaOrtu(b)) },
      { h: 'Jenis Kelamin', c: (b) => esc(b.jenisKelamin) },
      { h: 'Usia', c: (b) => umur(b.tanggalLahir) },
      { h: 'No. Buku KIA', c: (b) => esc(b.noKia) },
      { h: 'Status', c: (b) => blStatus(b) },
      { h: 'Aksi', cls: 'aksi', c: (b) => `<button class="act" onclick="detailBalitaA(${b.id})" aria-label="Lihat detail">${icon('eye')}</button><button class="act" onclick="formBalitaA(${b.id})" aria-label="Ubah data">${icon('edit')}</button>` }
    ]
  });
}
function blRefresh() { const h = $('#tbl'); h.innerHTML = blTabel(); pasangTabel(h, blState, blRefresh); }

Pages.balita = {
  render() {
    return `
      <h1 class="title">Data Balita</h1>
      <p class="subtitle">Kelola data balita yang terdaftar.</p>
      <div class="card toolbar">${cariHtml('cari', blState.q, 'Cari nama balita, orang tua, atau No. Buku KIA...')}
        <button class="btn btn-primary btn-sm" onclick="formBalitaA()">${icon('plus')} Tambah Balita</button></div>
      <section class="card panel flush" id="tbl">${blTabel()}</section>`;
  },
  mount() {
    pasangTabel($('#tbl'), blState, blRefresh);
    $('#cari').addEventListener('input', (e) => { blState.q = e.target.value.trim(); blState.page = 1; blRefresh(); });
  }
};

function detailBalitaA(id) {
  const b = balitaById(id), u = ortuBalita(b), jd = DB().jadwal.filter((j) => j.balitaId === id);
  const selesai = jd.filter((j) => j.status === 'selesai').length;
  const next = jd.filter(jadwalAktif).sort((a, c) => a.tanggal.localeCompare(c.tanggal))[0];
  const totalDosis = JENIS_IMUNISASI.reduce((s, jn) => s + jn.dosis.length, 0);
  bukaModal(`
    <div class="modal-head"><h3>Detail Balita</h3><button class="icon-btn sm" onclick="tutupModal()" aria-label="Tutup">${icon('x')}</button></div>
    <div class="detail-row"><span>Nama</span><b>${esc(b.nama)}</b></div>
    <div class="detail-row"><span>Tanggal lahir</span><b>${tglPanjang(b.tanggalLahir)} (${umur(b.tanggalLahir)})</b></div>
    <div class="detail-row"><span>Jenis kelamin</span><b>${esc(b.jenisKelamin)}</b></div>
    <div class="detail-row"><span>No. Buku KIA</span><b>${esc(b.noKia)}</b></div>
    <div class="detail-row"><span>Orang tua</span><b>${esc(u ? u.nama : '-')}</b></div>
    <div class="detail-row"><span>WhatsApp</span><b>${esc(u ? u.wa : '-')}</b></div>
    <div class="detail-row"><span>Dosis selesai</span><b>${selesai} dari ${totalDosis} dosis program</b></div>
    <div class="detail-row"><span>Jadwal berikutnya</span><b>${next ? esc(labelDosis(next)) + '<br>' + tglPendek(next.tanggal) : '-'}</b></div>
    <div class="btns" style="margin-top:16px"><button class="btn btn-outline" onclick="tutupModal()">Tutup</button>
      <button class="btn btn-primary" onclick="formBalitaA(${id})">${icon('edit')} Ubah data</button></div>`);
}

function formBalitaA(id) {
  const b = id ? balitaById(id) : { nama: '', tanggalLahir: '', jenisKelamin: 'Perempuan', noKia: '', userId: '' };
  const ortu = DB().users;
  if (!id && !ortu.length) {
    return bukaModal(`<div class="modal-head"><h3>Tambah Balita</h3><button class="icon-btn sm" onclick="tutupModal()" aria-label="Tutup">${icon('x')}</button></div>
      <div class="note">Belum ada akun orang tua. Balita harus terhubung ke satu akun orang tua, jadi minta orang tua mendaftar dulu lewat aplikasi pengguna.</div>
      <div class="btns" style="margin-top:14px"><button class="btn btn-outline" onclick="tutupModal()">Tutup</button></div>`);
  }
  bukaModal(`
    <div class="modal-head"><h3>${id ? 'Ubah Data Balita' : 'Tambah Balita'}</h3><button class="icon-btn sm" onclick="tutupModal()" aria-label="Tutup">${icon('x')}</button></div>
    <form id="form-balita" novalidate>
      <div class="field"><label for="f-ortu">Orang tua/wali</label>
        <select id="f-ortu" ${id ? 'disabled' : ''}>${!id ? '<option value="">Pilih akun orang tua</option>' : ''}${ortu.map((u) => `<option value="${u.id}" ${u.id === b.userId ? 'selected' : ''}>${esc(u.nama)} (${esc(u.wa)})</option>`).join('')}</select></div>
      <div class="field"><label for="f-nama">Nama balita</label><input id="f-nama" value="${esc(b.nama)}" placeholder="Nama lengkap balita" /></div>
      <div class="grid2">
        <div class="field"><label for="f-lahir">Tanggal lahir</label><input id="f-lahir" type="date" max="${hariIniISO()}" value="${esc(b.tanggalLahir)}" /></div>
        <div class="field"><label for="f-jk">Jenis kelamin</label><select id="f-jk"><option ${b.jenisKelamin === 'Perempuan' ? 'selected' : ''}>Perempuan</option><option ${b.jenisKelamin === 'Laki-laki' ? 'selected' : ''}>Laki-laki</option></select></div>
      </div>
      <div class="field"><label for="f-kia">Nomor Buku KIA</label><input id="f-kia" inputmode="numeric" value="${esc(b.noKia)}" placeholder="Nomor pada Buku KIA" /></div>
      <div class="error" id="err" role="alert"></div>
      <div class="btns">${id ? `<button type="button" class="btn btn-danger" id="hapus">${icon('trash')} Hapus</button>` : '<button type="button" class="btn btn-outline" onclick="tutupModal()">Batal</button>'}
        <button class="btn btn-primary" type="submit">Simpan</button></div>
    </form>`);
  $('#form-balita').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = { nama: $('#f-nama').value.trim(), tanggalLahir: $('#f-lahir').value, jenisKelamin: $('#f-jk').value, noKia: $('#f-kia').value.trim() };
    const userId = id ? b.userId : Number($('#f-ortu').value);
    if (!userId) return galat('Pilih akun orang tua terlebih dahulu.');
    if (!data.nama || !data.tanggalLahir || !data.noKia) return galat('Semua kolom wajib diisi.');
    if (parseTgl(data.tanggalLahir) > hariIni()) return galat('Tanggal lahir tidak boleh di masa depan.');
    if (umurBulan(data.tanggalLahir) >= 60) return galat('Layanan ini untuk balita (di bawah 5 tahun).');
    const button = $('#form-balita button[type="submit"]'); button.disabled = true;
    try {
      if (id) await Api.put(`/admin/balita/${id}`, data, 'admin');
      else await Api.post('/admin/balita', { ...data, userId }, 'admin');
      await Api.refreshAdminState();
      render(); toast(id ? 'Data balita diperbarui' : 'Balita berhasil ditambahkan');
    } catch (error) { galat(error.message); button.disabled = false; }
  });
  const hapus = $('#hapus');
  if (hapus) hapus.addEventListener('click', () => {
    const n = DB().jadwal.filter((j) => j.balitaId === id).length;
    konfirmasi({ judul: `Hapus data ${b.nama}?`, isi: `Seluruh pendaftaran, ${n} jadwal, dan riwayat imunisasinya ikut terhapus dan tidak bisa dikembalikan.`, ya: 'Ya, hapus', bahaya: true }, async () => {
      try {
        await Api.delete(`/admin/balita/${id}`, 'admin');
        await Api.refreshAdminState();
        render(); toast('Data balita dihapus');
      } catch (error) { toast(error.message); }
    });
  });
}
