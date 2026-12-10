/* ===== Halaman: Jadwal Imunisasi, detail jadwal, balasan WhatsApp (simulasi), Tukar Jadwal ===== */

let jadwalTab = 'mendatang';

Pages.jadwal = {
  render() {
    const upcoming = myJadwal().filter(jadwalAktif).sort((a, c) => a.tanggal.localeCompare(c.tanggal));
    let body;
    if (jadwalTab === 'mendatang') {
      body = upcoming.length
        ? upcoming.map((j) => jadwalCard(j, { showNama: true })).join('')
        : '<div class="card empty">Tidak ada jadwal mendatang.' + (myBalita().length ? '<br><br><button class="btn btn-primary btn-sm" onclick="go(\'imunisasi\')">Daftar Imunisasi</button>' : '<br>Daftarkan balita terlebih dahulu.') + '</div>';
    } else {
      const list = myTukar().sort((a, c) => c.id - a.id);
      body = (list.length ? list.map((t) => {
        const j = DB().jadwal.find((x) => x.id === t.jadwalId), b = getBalita(j.balitaId);
        const cls = t.status === 'Disetujui' ? 'disetujui' : t.status === 'Ditolak' ? 'ditolak' : 'menunggu';
        return `<div class="card">
          <div class="row between"><b style="color:var(--navy);font-size:13.5px">${icon('swap')} ${esc(labelDosis(j))}</b><span class="badge ${cls}">${esc(t.status)}</span></div>
          <div class="meta">${icon('smile')} ${esc(b.nama)}</div>
          <div class="meta">${icon('calendar')} Jadwal awal: ${tglPendek(t.tanggalAsal)}</div>
          <div class="meta">${icon('clock')} Diajukan: ${tglPendek(t.tglAjukan)}</div>
          <div class="meta" style="align-items:flex-start">${icon('edit')} <span>Alasan: ${esc(t.alasan)}</span></div>
          ${t.tanggalBaru ? `<div class="meta" style="color:var(--green)">${icon('check')} Jadwal baru: ${tglPendek(t.tanggalBaru)}</div>` : ''}
          ${t.catatan ? `<div class="hint">Catatan admin: ${esc(t.catatan)}</div>` : ''}
          ${t.status === 'Menunggu admin' ? `<div class="hint" style="margin-top:8px">Sedang diproses admin Puskesmas. Hasilnya muncul di Notifikasi.</div>` : ''}
        </div>`;
      }).join('') : '<div class="card empty">Belum ada permintaan tukar jadwal.</div>')
        + `<div class="note">Tukar jadwal diajukan dengan membalas <b>3</b> pada pesan pengingat WhatsApp (buka detail jadwal untuk mencoba simulasinya). Admin memprosesnya sesuai ketersediaan dokter.</div>`;
    }
    return `
      <h1 class="title">Jadwal Imunisasi</h1>
      <p class="subtitle">Pantau jadwal imunisasi mendatang dan permintaan tukar jadwal.</p>
      <div class="tabs" style="margin-top:14px">
        <button data-tab="mendatang" class="${jadwalTab === 'mendatang' ? 'active' : ''}">Jadwal Mendatang</button>
        <button data-tab="tukar" class="${jadwalTab === 'tukar' ? 'active' : ''}">Tukar Jadwal</button>
      </div>
      <div class="stack">${body}
        <div class="card demo-card"><span class="demo-tag">WAKTU SERVER</span>
          <div class="hint" style="margin:6px 0 8px">Jadwal dan status mengikuti tanggal server. Simulasi pergeseran waktu hanya tersedia pada lingkungan demo lokal.</div></div>
      </div>`;
  },
  mount() {
    $$('.tabs button').forEach((btn) => btn.addEventListener('click', () => { jadwalTab = btn.dataset.tab; render(); }));
  }
};

/* ---------- Detail jadwal (pengingat H-3 / H-1, simulasi balasan WhatsApp 1/2/3) ---------- */
function detailJadwal(id) {
  const j = DB().jadwal.find((x) => x.id === id), b = j && getBalita(j.balitaId);
  if (!b) return;
  const st = statusEfektif(j), aktif = jadwalAktif(j), t0 = parseTgl(j.tanggal), now = hariIni();
  const p = DB().pendaftaran.find((x) => x.id === j.pendaftaranId);
  const rem = (d) => `${tglPendek(toISO(d))}<br><small style="color:var(--muted);font-weight:500">${now >= d ? 'sudah dikirim' : 'akan dikirim'}</small>`;
  const konf = { hadir: 'Hadir (balasan 1)', berhenti: 'Berhenti (balasan 2)', tukar: 'Minta tukar jadwal (balasan 3)' }[j.konfirmasi] || 'Belum ada balasan';
  const tag = now >= addDays(t0, -1) ? 'H-1' : 'H-3';
  const pesan = `Halo ${esc(me().nama)}, mengingatkan imunisasi <b>${esc(labelDosis(j))}</b> untuk <b>${esc(b.nama)}</b> pada ${tglPanjang(j.tanggal)}, pukul ${esc(j.jam)}, di ${esc(j.lokasi)}.`;
  const kunci = j.status === 'menunggu';
  openModal(`
    <h3>Detail Jadwal</h3>
    <div class="detail-row"><span>Balita</span><b>${esc(b.nama)}</b></div>
    <div class="detail-row"><span>Imunisasi</span><b>${esc(labelDosis(j))}</b></div>
    <div class="detail-row"><span>Tanggal</span><b>${tglPanjang(j.tanggal)}</b></div>
    <div class="detail-row"><span>Jam</span><b>${esc(j.jam)}</b></div>
    <div class="detail-row"><span>Lokasi</span><b>${esc(j.lokasi)}</b></div>
    ${j.dokter ? `<div class="detail-row"><span>Dokter</span><b>${esc(j.dokter)}</b></div>` : ''}
    <div class="detail-row"><span>Status</span>${badge(st)}</div>
    ${aktif ? `<div class="detail-row"><span>Pengingat H-3</span><b>${rem(addDays(t0, -3))}</b></div>
    <div class="detail-row"><span>Pengingat H-1</span><b>${rem(addDays(t0, -1))}</b></div>
    <div class="detail-row"><span>Dikirim ke WhatsApp</span><b>${esc(p ? p.wa : me().wa)}</b></div>
    <div class="detail-row"><span>Balasan terakhir</span><b>${konf}</b></div>` : ''}
    ${j.tglSelesai ? `<div class="detail-row"><span>Tercatat selesai</span><b>${tglPanjang(j.tglSelesai)}</b></div>` : ''}
    ${aktif ? `
    <div class="wa-box"><div class="wa-head"><span>${icon('phone')} WhatsApp</span><span class="demo-tag">SIMULASI</span></div>
      <div class="wa-bubble"><b>Pengingat ${tag}</b><br>${pesan}<br><br>Balas: <b>1</b> = hadir, <b>2</b> = berhenti, <b>3</b> = tukar jadwal</div>
      <div class="wa-actions">
        <button ${kunci ? 'disabled' : ''} onclick="balasWa(${j.id},1)">1 • Hadir</button>
        <button ${kunci ? 'disabled' : ''} onclick="balasWa(${j.id},2)">2 • Berhenti</button>
        <button ${kunci ? 'disabled' : ''} onclick="balasWa(${j.id},3)">3 • Tukar</button></div>
      ${kunci ? '<div class="hint">Permintaan tukar jadwal sedang diproses admin.</div>' : ''}
      <div class="hint">Aslinya balasan dikirim lewat WhatsApp; tombol ini hanya untuk demo.</div></div>
    <div class="hint" style="margin-top:8px">Status selesai dicatat oleh petugas Puskesmas setelah balita diimunisasi.</div>` : ''}
    <div class="btns" style="margin-top:14px"><button class="btn btn-outline" onclick="closeModal()">Tutup</button></div>`);
}

async function balasWa(id, kode) {
  const j = DB().jadwal.find((x) => x.id === id), b = j && getBalita(j.balitaId);
  if (!j || !b) return;
  const nm = `${labelDosis(j)} untuk ${b.nama}`;

  if (kode === 1) {
    try {
      await Api.post(`/user/jadwal/${id}/konfirmasi`, { action: 'hadir' });
      await Api.refreshParentState();
      render();
      detailJadwal(id);
      toast('Kehadiran dikonfirmasi');
    } catch (error) { toast(error.message); }
  } else if (kode === 2) {
    konfirmasi({ judul: 'Hentikan jadwal ini?', isi: `Dengan membalas 2, jadwal ${nm} dihentikan dan pengingat tidak dikirim lagi. Anda tetap bisa mendaftar ulang kapan saja.`, ya: 'Ya, Hentikan', bahaya: true }, async () => {
      try {
        await Api.post(`/user/jadwal/${id}/konfirmasi`, { action: 'berhenti' });
        await Api.refreshParentState();
        render();
        toast('Jadwal dihentikan');
      } catch (error) { toast(error.message); }
    });
  } else {
    openModal(`
      <h3>Tukar Jadwal (balasan 3)</h3>
      <p class="subtitle" style="margin:-6px 0 12px">${esc(nm)}<br>Jadwal saat ini: ${tglPanjang(j.tanggal)}</p>
      <form id="form-tukar" novalidate>
        <div class="field"><label>Alasan tukar jadwal</label><textarea id="t-alasan" placeholder="Contoh: balita sedang demam, orang tua ada keperluan"></textarea></div>
        <div class="error" id="err"></div>
        <div class="btns"><button type="button" class="btn btn-outline" onclick="detailJadwal(${id})">Batal</button><button class="btn btn-primary" type="submit">Kirim Permintaan</button></div>
      </form>`);
    $('#form-tukar').addEventListener('submit', async (e) => {
      e.preventDefault();
      const alasan = $('#t-alasan').value.trim();
      const errorBox = $('#err');
      if (alasan.length < 5) { errorBox.textContent = 'Alasan wajib diisi (minimal 5 karakter).'; errorBox.classList.add('show'); return; }
      const button = $('#form-tukar button[type="submit"]');
      button.disabled = true;
      button.textContent = 'Mengirim...';
      try {
        await Api.post(`/user/jadwal/${id}/tukar`, { alasan });
        await Api.refreshParentState();
        jadwalTab = 'tukar';
        closeModal();
        go('jadwal');
        toast('Permintaan tukar jadwal dikirim');
      } catch (error) {
        errorBox.textContent = error.message;
        errorBox.classList.add('show');
      } finally {
        button.disabled = false;
        button.textContent = 'Kirim Permintaan';
      }
    });
  }
}
