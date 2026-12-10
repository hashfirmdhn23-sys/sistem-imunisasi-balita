/* ===== Halaman: Riwayat Imunisasi (jadwal berstatus selesai) ===== */

const rwState = { q: '', jenis: '', jk: '', page: 1 };

function rwRows() {
  const q = rwState.q.toLowerCase();
  return DB().jadwal.filter((j) => j.status === 'selesai').sort((a, c) => (c.tglSelesai || '').localeCompare(a.tglSelesai || '') || c.id - a.id)
    .filter((j) => {
      const b = balitaById(j.balitaId); if (!b) return false;
      if (rwState.jenis && String(j.jenisId) !== rwState.jenis) return false;
      if (rwState.jk && b.jenisKelamin !== rwState.jk) return false;
      return !q || b.nama.toLowerCase().includes(q);
    });
}
function rwTabel() {
  return tabelHtml({
    state: rwState, rows: rwRows(),
    kosong: DB().jadwal.some((j) => j.status === 'selesai') ? 'Tidak ada riwayat yang cocok dengan pencarian atau filter.' : 'Belum ada riwayat. Tandai imunisasi sebagai selesai dari Dashboard atau Jadwal Imunisasi.',
    cols: [
      { h: 'No', cls: 'narrow', c: (j, i) => i + 1 },
      { h: 'Nama Balita', c: (j) => `<b>${esc(balitaById(j.balitaId).nama)}</b>` },
      { h: 'Jenis Kelamin', c: (j) => esc(balitaById(j.balitaId).jenisKelamin) },
      { h: 'Jenis Imunisasi', c: (j) => esc(labelDosis(j)) },
      { h: 'Tanggal', c: (j) => tglAngka(j.tglSelesai) },
      { h: 'Status', c: () => badge('selesai', 'Selesai') },
      { h: 'Aksi', cls: 'aksi', c: (j) => `<button class="act" onclick="detailRiwayat(${j.id})" aria-label="Ubah catatan">${icon('edit')}</button>` }
    ]
  });
}
function rwRefresh() { const h = $('#tbl'); h.innerHTML = rwTabel(); pasangTabel(h, rwState, rwRefresh); }

Pages.riwayat = {
  render() {
    return `
      <h1 class="title">Riwayat Imunisasi</h1>
      <p class="subtitle">Lihat dan kelola riwayat imunisasi balita.</p>
      <div class="card toolbar">${cariHtml('cari', rwState.q, 'Cari nama balita...')}
        ${filterHtml(rwState, [
          { key: 'jenis', label: 'Jenis imunisasi', opts: JENIS_IMUNISASI.map((j) => [j.id, j.nama]) },
          { key: 'jk', label: 'Jenis kelamin', opts: [['Perempuan', 'Perempuan'], ['Laki-laki', 'Laki-laki']] }])}</div>
      <section class="card panel flush" id="tbl">${rwTabel()}</section>`;
  },
  mount() {
    pasangTabel($('#tbl'), rwState, rwRefresh);
    $('#cari').addEventListener('input', (e) => { rwState.q = e.target.value.trim(); rwState.page = 1; rwRefresh(); });
    pasangFilter(rwState, () => { rwRefresh(); const n = ['jenis', 'jk'].filter((k) => rwState[k]).length; $('#btn-filter').innerHTML = `${icon('filter')} Filter${n ? ` (${n})` : ''}`; });
  }
};

function detailRiwayat(id) {
  const j = DB().jadwal.find((x) => x.id === id), b = balitaById(j.balitaId);
  bukaModal(`
    <div class="modal-head"><h3>Catatan Imunisasi</h3><button class="icon-btn sm" onclick="tutupModal()" aria-label="Tutup">${icon('x')}</button></div>
    <div class="detail-row"><span>Balita</span><b>${esc(b.nama)}</b></div>
    <div class="detail-row"><span>Orang tua</span><b>${esc(namaOrtu(b))}</b></div>
    <div class="detail-row"><span>Imunisasi</span><b>${esc(labelDosis(j))}</b></div>
    <div class="detail-row"><span>Jadwal awal</span><b>${tglPendek(j.tanggal)}</b></div>
    <div class="detail-row"><span>Dokter</span><b>${esc(j.dokter || '-')}</b></div>
    <form id="form-rw" novalidate style="margin-top:14px">
      <div class="field"><label for="r-tgl">Tanggal imunisasi diberikan</label><input id="r-tgl" type="date" max="${hariIniISO()}" value="${esc(j.tglSelesai)}" /></div>
      <div class="error" id="err" role="alert"></div>
      <div class="btns"><button type="button" class="btn btn-danger" id="batal-selesai">Batalkan selesai</button><button class="btn btn-primary" type="submit">Simpan</button></div>
    </form>`);
  $('#form-rw').addEventListener('submit', async (e) => {
    e.preventDefault();
    const t = $('#r-tgl').value;
    if (!t) return galat('Tanggal wajib diisi.');
    if (parseTgl(t) > hariIni()) return galat('Tanggal tidak boleh di masa depan.');
    const button = $('#form-rw button[type="submit"]'); button.disabled = true;
    try { await Api.patch(`/admin/riwayat/${id}/tanggal`, { tglSelesai: t }, 'admin'); await Api.refreshAdminState(); render(); toast('Catatan diperbarui'); }
    catch (error) { galat(error.message); button.disabled = false; }
  });
  $('#batal-selesai').addEventListener('click', () => konfirmasi({
    judul: 'Batalkan status selesai?', isi: `${labelDosis(j)} untuk ${b.nama} kembali menjadi jadwal aktif dan hilang dari riwayat.`, ya: 'Ya, batalkan', bahaya: true
  }, async () => {
    try { await Api.patch(`/admin/riwayat/${id}/batalkan`, {}, 'admin'); await Api.refreshAdminState(); render(); toast('Status selesai dibatalkan'); }
    catch (error) { toast(error.message); }
  }));
}
