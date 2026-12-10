/* ===== Halaman: Data Pendaftaran (dibuat orang tua lewat web pengguna) ===== */

const pdfState = { q: '', status: '', jenis: '', page: 1 };

function pdfRows() {
  const q = pdfState.q.toLowerCase();
  return DB().pendaftaran.slice().sort((a, c) => c.id - a.id).filter((p) => {
    const b = balitaById(p.balitaId); if (!b) return false;
    if (pdfState.status && p.status_pendaftaran !== pdfState.status) return false;
    if (pdfState.jenis && String(p.jenisId) !== pdfState.jenis) return false;
    return !q || b.nama.toLowerCase().includes(q) || namaOrtu(b).toLowerCase().includes(q);
  });
}
function pdfTabel() {
  return tabelHtml({
    state: pdfState, rows: pdfRows(),
    kosong: DB().pendaftaran.length ? 'Tidak ada pendaftaran yang cocok dengan pencarian atau filter.' : 'Belum ada pendaftaran. Data muncul saat orang tua mendaftar imunisasi lewat aplikasi pengguna.',
    cols: [
      { h: 'No', cls: 'narrow', c: (p, i) => i + 1 },
      { h: 'Nama Balita', c: (p) => `<b>${esc(balitaById(p.balitaId).nama)}</b>` },
      { h: 'Nama Orang Tua', c: (p) => esc(namaOrtu(balitaById(p.balitaId))) },
      { h: 'Imunisasi', c: (p) => esc(getJenis(p.jenisId).nama) },
      { h: 'Tanggal Daftar', c: (p) => tglAngka(p.tanggalDaftar) },
      { h: 'Status', c: (p) => p.status_pendaftaran === 'Ditolak' ? badge('ditolak', 'Ditolak') : badge('terbit', 'Jadwal Terbit') },
      { h: 'Aksi', cls: 'aksi', c: (p) => `<button class="act" onclick="detailPendaftaran(${p.id})" aria-label="Lihat detail">${icon('eye')}</button>` }
    ]
  });
}
function pdfRefresh() { const h = $('#tbl'); h.innerHTML = pdfTabel(); pasangTabel(h, pdfState, pdfRefresh); }

Pages.pendaftaran = {
  render() {
    return `
      <h1 class="title">Data Pendaftaran Balita</h1>
      <p class="subtitle">Daftar balita yang telah didaftarkan oleh orang tua/wali.</p>
      <div class="card toolbar">${cariHtml('cari', pdfState.q, 'Cari nama balita atau nama orang tua...')}
        ${filterHtml(pdfState, [
          { key: 'status', label: 'Status', opts: [['Jadwal Terbit', 'Jadwal Terbit'], ['Ditolak', 'Ditolak']] },
          { key: 'jenis', label: 'Jenis imunisasi', opts: JENIS_IMUNISASI.map((j) => [j.id, j.nama]) }])}</div>
      <section class="card panel flush" id="tbl">${pdfTabel()}</section>`;
  },
  mount() {
    pasangTabel($('#tbl'), pdfState, pdfRefresh);
    $('#cari').addEventListener('input', (e) => { pdfState.q = e.target.value.trim(); pdfState.page = 1; pdfRefresh(); });
    pasangFilter(pdfState, () => { pdfRefresh(); const n = ['status', 'jenis'].filter((k) => pdfState[k]).length; $('#btn-filter').innerHTML = `${icon('filter')} Filter${n ? ` (${n})` : ''}`; });
  }
};

function detailPendaftaran(id) {
  const p = DB().pendaftaran.find((x) => x.id === id), b = balitaById(p.balitaId), u = ortuBalita(b), jn = getJenis(p.jenisId);
  const j = p.jadwalId ? DB().jadwal.find((x) => x.id === p.jadwalId) : null;
  bukaModal(`
    <div class="modal-head"><h3>Detail Pendaftaran</h3><button class="icon-btn sm" onclick="tutupModal()" aria-label="Tutup">${icon('x')}</button></div>
    <div class="detail-row"><span>Nama balita</span><b>${esc(b.nama)}</b></div>
    <div class="detail-row"><span>Usia</span><b>${umur(b.tanggalLahir)}</b></div>
    <div class="detail-row"><span>No. Buku KIA</span><b>${esc(p.noKia)}</b></div>
    <div class="detail-row"><span>Orang tua</span><b>${esc(u ? u.nama : p.namaOrangTua)}</b></div>
    <div class="detail-row"><span>WhatsApp</span><b>${esc(p.wa)}</b></div>
    <div class="detail-row"><span>Imunisasi</span><b>${esc(jn.nama)}</b></div>
    <div class="detail-row"><span>Tanggal daftar</span><b>${tglPanjang(p.tanggalDaftar)}</b></div>
    <div class="detail-row"><span>Status</span>${p.status_pendaftaran === 'Ditolak' ? badge('ditolak', 'Ditolak') : badge('terbit', 'Jadwal Terbit')}</div>
    ${p.alasanTolak ? `<div class="alert danger" style="margin-top:12px">${icon('alert')}<div><b>Alasan penolakan</b>${esc(p.alasanTolak)}</div></div>` : ''}
    ${j ? `<div class="detail-row"><span>Jadwal</span><b>${tglPanjang(j.tanggal)}, ${esc(jamPendek(j.jam))}</b></div>
      <div class="detail-row"><span>Status jadwal</span>${badgeJadwal(j)}</div>` : ''}
    <div class="btns" style="margin-top:16px"><button class="btn btn-outline" onclick="tutupModal()">Tutup</button>
      ${j ? `<button class="btn btn-primary" onclick="detailJadwalA(${j.id})">Kelola jadwal</button>` : ''}</div>`);
}
