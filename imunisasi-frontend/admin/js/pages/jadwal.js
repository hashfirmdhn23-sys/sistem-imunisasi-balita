/* ===== Halaman: Jadwal Imunisasi
   Tab 1 Jadwal      : slot layanan per hari (jam, jenis imunisasi, dokter, kuota). Pendaftaran orang tua otomatis memakai slot yang masih tersedia.
   Tab 2 Dokter      : ketersediaan dokter (hari praktik, cuti).
   Tab 3 Permintaan  : permintaan tukar jadwal dari orang tua (balasan WhatsApp 3). ===== */

const jadwalState = { tab: 'slot', tanggal: '', tukarSemua: false, page: 1 };
const NAMA_HARI_PENDEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

Pages.jadwal = {
  render() {
    const r = ringkasan(), t = jadwalState.tab;
    const tab = (k, l, n) => `<button class="tab ${t === k ? 'active' : ''}" data-tab="${k}">${l}${n ? `<i class="tab-count">${n}</i>` : ''}</button>`;
    return `
      <h1 class="title">Jadwal Imunisasi</h1>
      <p class="subtitle">Atur slot layanan, ketersediaan dokter, dan permintaan tukar jadwal.</p>
      <div class="tabs">${tab('slot', 'Jadwal Imunisasi')}${tab('dokter', 'Ketersediaan Dokter')}${tab('tukar', 'Permintaan Tukar', r.tukar)}</div>
      <div id="tab-body">${jdBody()}</div>`;
  },
  mount() {
    $$('.tabs .tab').forEach((b) => b.addEventListener('click', () => { jadwalState.tab = b.dataset.tab; jadwalState.page = 1; render(); }));
    jdPasang();
  }
};
function jdBody() { return { slot: jdSlotHtml, dokter: jdDokterHtml, tukar: jdTukarHtml }[jadwalState.tab](); }
function jdPasang() {
  if (jadwalState.tab === 'slot') {
    $('#tgl').addEventListener('change', (e) => { jadwalState.tanggal = e.target.value || hariIniISO(); render(); });
  }
  if (jadwalState.tab === 'tukar') {
    $$('[data-tf]').forEach((c) => c.addEventListener('click', () => { jadwalState.tukarSemua = c.dataset.tf === 'semua'; jadwalState.page = 1; render(); }));
    pasangTabel($('#tbl'), jadwalState, jdTukarRefresh);
  }
}

/* ---------- Tab 1: Slot ---------- */
const tglSlot = () => jadwalState.tanggal || hariIniISO();
function jdSlotHtml() {
  const tgl = tglSlot(), d = DB();
  const slots = d.slot.filter((s) => s.tanggal === tgl).sort((a, c) => a.jam.localeCompare(c.jam));
  const tanpaSlot = d.jadwal.filter((j) => j.tanggal === tgl && !j.slotId && j.status !== 'berhenti');
  return `
    <div class="card toolbar"><label class="inline-field">Tanggal <input id="tgl" type="date" value="${esc(tgl)}" /></label>
      <button class="btn btn-primary btn-sm" onclick="formSlot()">${icon('plus')} Tambah Jadwal</button></div>
    <section class="card panel flush">${tabelHtml({
      state: {}, rows: slots, per: 50,
      kosong: `Belum ada slot pada ${tglPanjang(tgl)}.<br>Tambahkan jadwal agar pendaftar pada tanggal ini otomatis mendapat jam dan dokter.`,
      cols: [
        { h: 'No', cls: 'narrow', c: (s, i) => i + 1 },
        { h: 'Waktu', c: (s) => `<b class="blue">${esc(jamPendek(s.jam))}</b>` },
        { h: 'Jenis Imunisasi', c: (s) => esc(getJenis(s.jenisId).nama) },
        { h: 'Dokter', c: (s) => esc(s.dokter) },
        { h: 'Kuota', c: (s) => `${slotTerisi(s)}/${s.kuota}` },
        { h: 'Status', c: (s) => slotTerisi(s) >= s.kuota ? badge('terlambat', 'Penuh') : badge('selesai', 'Tersedia') },
        { h: 'Aksi', cls: 'aksi', c: (s) => `<button class="act" onclick="pesertaSlot(${s.id})" aria-label="Lihat peserta">${icon('users')}</button><button class="act" onclick="formSlot(${s.id})" aria-label="Ubah slot">${icon('edit')}</button>` }
      ] })}</section>
    ${tanpaSlot.length ? `<div class="note" style="margin-top:12px"><b>${tanpaSlot.length} jadwal</b> pada tanggal ini belum memakai slot (jam layanan default ${esc(JAM_LAYANAN)}). <a class="link" onclick="pesertaTanpaSlot()">Lihat daftar</a></div>` : ''}`;
}

function pesertaModal(judul, sub, list, tglOtomatis) {
  bukaModal(`
    <div class="modal-head"><h3>${esc(judul)}</h3><button class="icon-btn sm" onclick="tutupModal()" aria-label="Tutup">${icon('x')}</button></div>
    <p class="subtitle" style="margin:-6px 0 10px">${esc(sub)}</p>
    ${list.length ? `<div class="list">${list.map((j) => { const b = balitaById(j.balitaId); return `
      <div class="list-row"><div><b>${esc(b.nama)}</b><small>${esc(labelDosis(j))} &middot; ${esc(namaOrtu(b))}</small></div>
        ${badgeJadwal(j)}${!j.slotId && jadwalAktif(j) ? `<button class="btn btn-soft btn-sm" onclick="pilihSlot(${j.id})">Pilih slot</button>` : ''}<button class="act" onclick="detailJadwalA(${j.id})" aria-label="Detail jadwal">${icon('eye')}</button></div>`; }).join('')}</div>`
      : '<div class="empty">Belum ada peserta.</div>'}
    <div class="btns" style="margin-top:14px"><button class="btn btn-outline" onclick="tutupModal()">Tutup</button>
      ${tglOtomatis && list.some((j) => !j.slotId && jadwalAktif(j)) ? `<button class="btn btn-primary" onclick="pasangSlotOtomatis('${tglOtomatis}')">Pasang otomatis semua</button>` : ''}</div>`);
}
function pesertaSlot(id) {
  const s = DB().slot.find((x) => x.id === id);
  pesertaModal(`Peserta ${getJenis(s.jenisId).nama}`, `${tglPanjang(s.tanggal)}, ${jamPendek(s.jam)} - ${s.dokter} - terisi ${slotTerisi(s)}/${s.kuota}`,
    DB().jadwal.filter((j) => j.slotId === id && j.status !== 'berhenti'));
}
function pesertaTanpaSlot() {
  const tgl = tglSlot();
  pesertaModal('Jadwal tanpa slot', tglPanjang(tgl), DB().jadwal.filter((j) => j.tanggal === tgl && !j.slotId && j.status !== 'berhenti'), tgl);
}

function formSlot(id) {
  const d = DB(), s = id ? d.slot.find((x) => x.id === id) : { tanggal: tglSlot(), jam: '08:00', jenisId: '', dokterId: '', kuota: 20 };
  const terisi = id ? slotTerisi(s) : 0;
  const dokterAktif = d.dokter.filter((x) => x.aktif || x.id === s.dokterId);
  bukaModal(`
    <div class="modal-head"><h3>${id ? 'Ubah Jadwal' : 'Tambah Jadwal'}</h3><button class="icon-btn sm" onclick="tutupModal()" aria-label="Tutup">${icon('x')}</button></div>
    <form id="form-slot" novalidate>
      <div class="grid2">
        <div class="field"><label for="s-tgl">Tanggal</label><input id="s-tgl" type="date" ${terisi ? 'disabled' : ''} value="${esc(s.tanggal)}" /></div>
        <div class="field"><label for="s-jam">Jam mulai</label><input id="s-jam" type="time" value="${esc(s.jam)}" /></div>
      </div>
      <div class="field"><label for="s-jenis">Jenis imunisasi</label><select id="s-jenis" ${terisi ? 'disabled' : ''}><option value="">Pilih jenis imunisasi</option>${JENIS_IMUNISASI.map((j) => `<option value="${j.id}" ${j.id === s.jenisId ? 'selected' : ''}>${esc(j.nama)}</option>`).join('')}</select></div>
      <div class="grid2">
        <div class="field"><label for="s-dokter">Dokter</label><select id="s-dokter"><option value="">Pilih dokter</option>${dokterAktif.map((x) => `<option value="${x.id}" ${x.id === s.dokterId ? 'selected' : ''}>${esc(x.nama)}${x.aktif ? '' : ' (cuti)'}</option>`).join('')}</select></div>
        <div class="field"><label for="s-kuota">Kuota</label><input id="s-kuota" type="number" min="${Math.max(1, terisi)}" max="200" value="${s.kuota}" /></div>
      </div>
      ${terisi ? `<div class="hint" style="margin:-4px 0 10px">Slot sudah terisi ${terisi} orang: tanggal dan jenis imunisasi dikunci. Perubahan jam atau dokter akan diberitahukan ke orang tua.</div>` : ''}
      <div class="error" id="err" role="alert"></div>
      <div class="btns">${id ? `<button type="button" class="btn btn-danger" id="hapus-slot" ${terisi ? 'disabled title="Slot yang sudah terisi tidak bisa dihapus"' : ''}>${icon('trash')} Hapus</button>` : '<button type="button" class="btn btn-outline" onclick="tutupModal()">Batal</button>'}
        <button class="btn btn-primary" type="submit">Simpan</button></div>
    </form>`);
  $('#form-slot').addEventListener('submit', async (e) => {
    e.preventDefault();
    const tanggal = id && terisi ? s.tanggal : $('#s-tgl').value, jam = $('#s-jam').value;
    const jenisId = id && terisi ? s.jenisId : +$('#s-jenis').value, dokterId = +$('#s-dokter').value, kuota = +$('#s-kuota').value;
    if (!tanggal || !jam || !jenisId || !dokterId || !kuota) return galat('Semua kolom wajib diisi.');
    if (!Number.isInteger(kuota) || kuota < 1 || kuota > 200) return galat('Kuota harus bilangan bulat 1-200.');
    if (kuota < terisi) return galat(`Kuota tidak boleh di bawah jumlah peserta (${terisi}).`);
    if (!id && parseTgl(tanggal) < hariIni()) return galat('Tanggal tidak boleh sebelum hari ini.');
    const hr = parseTgl(tanggal).getDay(); if (hr === 0 || hr === 6) return galat('Layanan imunisasi hanya pada hari kerja (Senin-Jumat).');
    const dk = d.dokter.find((x) => x.id === dokterId);
    if (!dk.aktif && dokterId !== s.dokterId) return galat(`${dk.nama} sedang cuti.`);
    if (!dk.hari.includes(hr)) return galat(`${dk.nama} tidak praktik pada hari ${HARI[hr]}. Atur hari praktik di tab Ketersediaan Dokter.`);
    if (d.slot.some((x) => x.id !== id && x.tanggal === tanggal && x.jam === jam && x.dokterId === dokterId)) return galat(`${dk.nama} sudah punya slot pada jam ${jamPendek(jam)} di tanggal ini.`);
    const button = $('#form-slot button[type="submit"]'); button.disabled = true;
    const payload = { tanggal, jam, jenisId, dokterId, kuota };
    try {
      if (id) await Api.put(`/admin/slot/${id}`, payload, 'admin');
      else await Api.post('/admin/slot', payload, 'admin');
      await Api.refreshAdminState();
      jadwalState.tanggal = tanggal; render(); toast(id ? 'Jadwal diperbarui' : 'Jadwal ditambahkan');
    } catch (error) { galat(error.message); button.disabled = false; }
  });
  const h = $('#hapus-slot');
  if (h && !terisi) h.addEventListener('click', () => konfirmasi({ judul: 'Hapus jadwal ini?', isi: `Slot ${getJenis(s.jenisId).nama} pukul ${jamPendek(s.jam)} dihapus.`, ya: 'Ya, hapus', bahaya: true }, async () => {
    try { await Api.delete(`/admin/slot/${id}`, 'admin'); await Api.refreshAdminState(); jadwalState.tanggal = s.tanggal; render(); toast('Jadwal dihapus'); }
    catch (error) { toast(error.message); }
  }));
}

/* ---------- Tab 2: Dokter ---------- */
function jdDokterHtml() {
  const d = DB();
  return `
    <div class="card toolbar"><span class="muted">${d.dokter.filter((x) => x.aktif).length} dari ${d.dokter.length} dokter tersedia</span>
      <button class="btn btn-primary btn-sm" onclick="formDokter()">${icon('plus')} Tambah Dokter</button></div>
    <section class="card panel flush">${tabelHtml({
      state: {}, rows: d.dokter, per: 50, kosong: 'Belum ada dokter.',
      cols: [
        { h: 'No', cls: 'narrow', c: (x, i) => i + 1 },
        { h: 'Nama Dokter', c: (x) => `<b>${esc(x.nama)}</b>` },
        { h: 'Hari Praktik', c: (x) => x.hari.map((h) => NAMA_HARI_PENDEK[h]).join(', ') || '-' },
        { h: 'Slot Terjadwal', c: (x) => d.slot.filter((s) => s.dokterId === x.id && s.tanggal >= hariIniISO()).length },
        { h: 'Status', c: (x) => x.aktif ? badge('selesai', 'Tersedia') : badge('menunggu', 'Cuti') },
        { h: 'Aksi', cls: 'aksi', c: (x) => `<button class="act" onclick="formDokter(${x.id})" aria-label="Ubah dokter">${icon('edit')}</button>` }
      ] })}</section>
    <div class="hint" style="margin-top:10px">Dokter yang cuti tidak bisa dipilih untuk slot baru. Slot yang sudah ada tidak berubah otomatis.</div>`;
}
function formDokter(id) {
  const d = DB(), x = id ? d.dokter.find((k) => k.id === id) : { nama: 'dr. ', hari: [1, 2, 3, 4, 5], aktif: true };
  const dipakai = id ? d.slot.filter((s) => s.dokterId === id).length : 0;
  bukaModal(`
    <div class="modal-head"><h3>${id ? 'Ubah Dokter' : 'Tambah Dokter'}</h3><button class="icon-btn sm" onclick="tutupModal()" aria-label="Tutup">${icon('x')}</button></div>
    <form id="form-dokter" novalidate>
      <div class="field"><label for="d-nama">Nama dokter</label><input id="d-nama" value="${esc(x.nama)}" /></div>
      <div class="field"><label>Hari praktik</label><div class="checks">${[1, 2, 3, 4, 5].map((h) => `<label class="check"><input type="checkbox" value="${h}" ${x.hari.includes(h) ? 'checked' : ''} /> ${HARI[h]}</label>`).join('')}</div></div>
      <label class="check"><input type="checkbox" id="d-aktif" ${x.aktif ? 'checked' : ''} /> Tersedia (hilangkan centang jika sedang cuti)</label>
      <div class="error" id="err" role="alert" style="margin-top:10px"></div>
      <div class="btns" style="margin-top:12px">${id ? `<button type="button" class="btn btn-danger" id="hapus-dk" ${dipakai ? 'disabled title="Dokter masih dipakai di slot"' : ''}>${icon('trash')} Hapus</button>` : '<button type="button" class="btn btn-outline" onclick="tutupModal()">Batal</button>'}
        <button class="btn btn-primary" type="submit">Simpan</button></div>
    </form>`);
  $('#form-dokter').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nama = $('#d-nama').value.trim(), hari = $$('.checks input:checked').map((c) => +c.value), aktif = $('#d-aktif').checked;
    if (nama.length < 4) return galat('Nama dokter wajib diisi.');
    if (!hari.length) return galat('Pilih minimal satu hari praktik.');
    if (d.dokter.some((k) => k.id !== id && k.nama.toLowerCase() === nama.toLowerCase())) return galat('Nama dokter sudah ada.');
    const button = $('#form-dokter button[type="submit"]'); button.disabled = true;
    try {
      const payload = { nama, hari, aktif };
      if (id) await Api.put(`/admin/dokter/${id}`, payload, 'admin');
      else await Api.post('/admin/dokter', payload, 'admin');
      await Api.refreshAdminState(); render(); toast(id ? 'Data dokter diperbarui' : 'Dokter ditambahkan');
    } catch (error) { galat(error.message); button.disabled = false; }
  });
  const h = $('#hapus-dk');
  if (h && !dipakai) h.addEventListener('click', () => konfirmasi({ judul: `Hapus ${x.nama}?`, isi: 'Data dokter dihapus dari daftar.', ya: 'Ya, hapus', bahaya: true }, async () => {
    try { await Api.delete(`/admin/dokter/${id}`, 'admin'); await Api.refreshAdminState(); render(); toast('Dokter dihapus'); }
    catch (error) { toast(error.message); }
  }));
}

/* ---------- Tab 3: Permintaan tukar jadwal ---------- */
function jdTukarRows() {
  return DB().tukar.filter((t) => DB().jadwal.some((j) => j.id === t.jadwalId) && (jadwalState.tukarSemua || t.status === 'Menunggu admin')).sort((a, c) => c.id - a.id);
}
function jdTukarTabel() {
  return tabelHtml({
    state: jadwalState, rows: jdTukarRows(),
    kosong: jadwalState.tukarSemua ? 'Belum ada permintaan tukar jadwal.' : 'Tidak ada permintaan yang menunggu. Permintaan masuk saat orang tua membalas 3 pada pengingat WhatsApp.',
    cols: [
      { h: 'No', cls: 'narrow', c: (t, i) => i + 1 },
      { h: 'Nama Balita', c: (t) => { const j = DB().jadwal.find((x) => x.id === t.jadwalId); return `<b>${esc(balitaById(j.balitaId).nama)}</b>`; } },
      { h: 'Imunisasi', c: (t) => esc(labelDosis(DB().jadwal.find((x) => x.id === t.jadwalId))) },
      { h: 'Jadwal Awal', c: (t) => tglAngka(t.tanggalAsal) },
      { h: 'Alasan', cls: 'wrap', c: (t) => esc(t.alasan) },
      { h: 'Diajukan', c: (t) => tglAngka(t.tglAjukan) },
      { h: 'Status', c: (t) => t.status === 'Menunggu admin' ? badge('menunggu', 'Menunggu') : t.status === 'Disetujui' ? badge('selesai', 'Disetujui') : badge('terlambat', 'Ditolak') },
      { h: 'Aksi', cls: 'aksi', c: (t) => t.status === 'Menunggu admin' ? `<button class="btn btn-primary btn-sm" onclick="prosesTukarA(${t.id})">Proses</button>` : `<button class="act" onclick="prosesTukarA(${t.id})" aria-label="Lihat detail">${icon('eye')}</button>` }
    ]
  });
}
function jdTukarRefresh() { const h = $('#tbl'); h.innerHTML = jdTukarTabel(); pasangTabel(h, jadwalState, jdTukarRefresh); }
function jdTukarHtml() {
  return `<div class="chips"><button class="chip ${jadwalState.tukarSemua ? '' : 'active'}" data-tf="menunggu">Menunggu</button><button class="chip ${jadwalState.tukarSemua ? 'active' : ''}" data-tf="semua">Semua</button></div>
    <section class="card panel flush" id="tbl">${jdTukarTabel()}</section>`;
}

function prosesTukarA(id) {
  const t = DB().tukar.find((x) => x.id === id), j = DB().jadwal.find((x) => x.id === t.jadwalId), b = balitaById(j.balitaId);
  const menunggu = t.status === 'Menunggu admin';
  const usul = toISO(hariKerja(addDays(parseTgl(t.tanggalAsal) > hariIni() ? parseTgl(t.tanggalAsal) : hariIni(), 7)));
  bukaModal(`
    <div class="modal-head"><h3>${menunggu ? 'Proses Tukar Jadwal' : 'Detail Tukar Jadwal'}</h3><button class="icon-btn sm" onclick="tutupModal()" aria-label="Tutup">${icon('x')}</button></div>
    <div class="detail-row"><span>Balita</span><b>${esc(b.nama)}</b></div>
    <div class="detail-row"><span>Orang tua</span><b>${esc(namaOrtu(b))}</b></div>
    <div class="detail-row"><span>Imunisasi</span><b>${esc(labelDosis(j))}</b></div>
    <div class="detail-row"><span>Jadwal awal</span><b>${tglPanjang(t.tanggalAsal)}</b></div>
    <div class="detail-row"><span>Diajukan</span><b>${tglPanjang(t.tglAjukan)}</b></div>
    <div class="detail-row"><span>Alasan orang tua</span><b>${esc(t.alasan)}</b></div>
    ${menunggu ? `
    <form id="form-tukar" novalidate style="margin-top:14px">
      <div class="field"><label for="t-tgl">Tanggal baru (jika disetujui)</label><input id="t-tgl" type="date" min="${hariIniISO()}" value="${usul}" />
        <div class="hint" id="t-info"></div></div>
      <div class="field"><label for="t-cat">Catatan untuk orang tua</label><textarea id="t-cat" placeholder="Wajib diisi jika menolak"></textarea></div>
      <div class="error" id="err" role="alert"></div>
      <div class="btns"><button type="button" class="btn btn-danger" id="tolak">Tolak</button><button class="btn btn-primary" type="submit">Setujui</button></div>
    </form>`
    : `<div class="detail-row"><span>Status</span><b>${esc(t.status)}</b></div>
       ${t.tanggalBaru ? `<div class="detail-row"><span>Jadwal baru</span><b>${tglPanjang(t.tanggalBaru)}</b></div>` : ''}
       ${t.catatan ? `<div class="detail-row"><span>Catatan admin</span><b>${esc(t.catatan)}</b></div>` : ''}
       <div class="btns" style="margin-top:14px"><button class="btn btn-outline" onclick="tutupModal()">Tutup</button></div>`}`);
  if (!menunggu) return;
  const info = () => {
    const tg = $('#t-tgl').value, sl = tg ? cariSlot(tg, j.jenisId) : null;
    $('#t-info').textContent = !tg ? '' : sl ? `Slot tersedia: ${jamPendek(sl.jam)} dengan ${sl.dokter}.` : `Belum ada slot ${getJenis(j.jenisId).nama} di tanggal ini; jam layanan default ${JAM_LAYANAN}.`;
  };
  info(); $('#t-tgl').addEventListener('input', info);
  const selesaiTukar = async (setuju) => {
    const tgl = $('#t-tgl').value, cat = $('#t-cat').value.trim();
    if (setuju) {
      if (!tgl) return galat('Pilih tanggal baru.');
      if (parseTgl(tgl) < hariIni()) return galat('Tanggal baru tidak boleh sebelum hari ini.');
      const hr = parseTgl(tgl).getDay(); if (hr === 0 || hr === 6) return galat('Layanan imunisasi hanya pada hari kerja (Senin-Jumat).');
    } else if (cat.length < 3) return galat('Isi catatan alasan penolakan untuk orang tua.');
    try {
      await Api.patch(`/admin/tukar-jadwal/${id}`, {
        action: setuju ? 'setujui' : 'tolak',
        ...(setuju ? { tanggalBaru: tgl } : {}),
        catatan: cat
      }, 'admin');
      await Api.refreshAdminState();
    } catch (error) { return galat(error.message); }
    render(); toast(setuju ? 'Permintaan disetujui, orang tua diberi tahu' : 'Permintaan ditolak, orang tua diberi tahu');
  };
  $('#form-tukar').addEventListener('submit', (e) => { e.preventDefault(); selesaiTukar(true); });
  $('#tolak').addEventListener('click', () => selesaiTukar(false));
}
