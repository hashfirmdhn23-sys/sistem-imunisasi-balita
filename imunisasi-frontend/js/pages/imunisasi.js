/* ===== Halaman: Daftar Imunisasi Online (UC-05) =====
   Alur: isi form -> API backend memvalidasi aturan dosis/usia -> status "Jadwal Terbit" atau "Ditolak". */

let presetImun = null; // { balitaId, jenisId } dari tombol di Beranda / Riwayat
let hasilImun = null;  // hasil pendaftaran terakhir, ditampilkan di atas form
function pilihJenis(balitaId, jenisId) { presetImun = { balitaId, jenisId }; go('imunisasi'); }

function infoDosis(balita, jn) {
  const k = selesaiList(balita.id, jn.id).length, n = jn.dosis.length;
  return `<b>${esc(jn.nama)}</b>: ${n} dosis. ${jn.dosis.map((m, i) => `Dosis ${i + 1} (${fUsia(m)})`).join(' • ')}.<br>
    Riwayat ${esc(balita.nama)}: <b>${k} dari ${n}</b> dosis selesai. ${k < n ? `Yang akan didaftarkan: <b>Dosis ${k + 1}</b>.` : 'Dosis sudah lengkap.'}`;
}

Pages.imunisasi = {
  nav: 'beranda',
  render() {
    const bl = myBalita();
    if (!bl.length) {
      return `<h1 class="title">Daftar Imunisasi</h1>
        <div class="card empty" style="margin-top:14px">${icon('alert')}<br><b style="color:var(--navy)">Pendaftaran belum bisa dilakukan</b><br>
        <span style="display:block;margin:6px 0 14px">Daftarkan data balita terlebih dahulu sebelum mendaftar imunisasi.</span>
        <button class="btn btn-primary btn-sm" onclick="go('balita')">Ke Data Balita</button></div>`;
    }
    const pre = presetImun || {}, b = getBalita(pre.balitaId) || bl[0];
    const h = hasilImun, pj = h && h.jadwalId ? DB().jadwal.find((x) => x.id === h.jadwalId) : null;
    const hasil = !h ? '' : pj ? `
      <div class="card result ok"><div class="row between"><b style="color:var(--green)">${icon('check')} Pendaftaran berhasil</b>${badge('terbit')}</div>
        <div style="margin-top:8px"><b style="color:var(--navy)">${esc(labelDosis(pj))}</b> - ${esc(getBalita(pj.balitaId).nama)}</div>
        <div class="meta">${icon('calendar')} ${tglPanjang(pj.tanggal)}, ${esc(pj.jam)}</div>
        <div class="meta">${icon('pin')} ${esc(pj.lokasi)}</div>
        <div class="meta">${icon('bell')} Pengingat WhatsApp: H-3 (${tglPendek(toISO(addDays(parseTgl(pj.tanggal), -3)))}) dan H-1 (${tglPendek(toISO(addDays(parseTgl(pj.tanggal), -1)))})</div>
        ${pj.catchUp ? '<div class="hint">Usia balita sudah melewati usia ideal dosis ini, jadwal dimajukan ke tanggal terdekat.</div>' : ''}
        <button class="btn btn-soft btn-sm" style="margin-top:10px" onclick="go('jadwal')">Lihat Jadwal</button></div>`
      : `<div class="card result bad"><div class="row between"><b style="color:var(--red)">${icon('alert')} Pendaftaran ditolak</b>${badge('ditolak')}</div>
        <p style="font-size:13px;margin-top:8px;line-height:1.5">${esc(h.alasanTolak)}</p></div>`;
    const riwayatDaftar = myPendaftaran().slice().reverse().slice(0, 5);

    const daftarSaya = riwayatDaftar.map((p) => `
        <div class="card"><div class="row between"><b style="color:var(--navy);font-size:13.5px">${esc(getJenis(p.jenisId).nama)}</b>${badge(p.status_pendaftaran === 'Ditolak' ? 'ditolak' : 'terbit')}</div>
          <div class="meta">${icon('smile')} ${esc(getBalita(p.balitaId).nama)} • diajukan ${tglPendek(p.tanggalDaftar)}</div>
          ${p.alasanTolak ? `<div class="hint" style="color:var(--red)">${esc(p.alasanTolak)}</div>` : ''}</div>`).join('');
    const alur = [
      ['Isi formulir', 'Pilih balita dan jenis imunisasi, lalu kirim.'],
      ['Jadwal terbit otomatis', 'Dihitung dari tanggal lahir dan riwayat imunisasi.'],
      ['Terima pengingat', 'Pesan WhatsApp dikirim pada H-3 dan H-1.'],
      ['Datang ke Puskesmas', 'Imunisasi dilakukan langsung pada tanggal jadwal.']];

    return `
      <h1 class="title">Daftar Imunisasi</h1>
      <p class="subtitle">Ajukan pendaftaran imunisasi. Jadwal ditentukan otomatis dari tanggal lahir dan riwayat imunisasi.</p>
      <div class="imun-layout" style="margin-top:14px">
        <div class="imun-hasil">${hasil}</div>
        <form class="card form-grid" id="form-imun" novalidate>
          <h2 class="section fg-head">Formulir Pendaftaran</h2>
          <div class="field f-ortu"><label>Nama Orang Tua/Wali</label><input id="i-ortu" readonly value="${esc(me().nama)}" /></div>
          <div class="field f-balita"><label>Pilih Balita</label>
            <select id="i-balita">${bl.map((x) => `<option value="${x.id}" ${x.id === b.id ? 'selected' : ''}>${esc(x.nama)} (${umur(x.tanggalLahir)})</option>`).join('')}</select></div>
          <div class="field f-kia"><label>Nomor Buku KIA</label><input id="i-kia" readonly value="${esc(b.noKia)}" />
            <div class="hint">Diambil dari data balita.</div></div>
          <div class="field f-jenis"><label>Jenis Imunisasi</label>
            <select id="i-jenis">${JENIS_IMUNISASI.map((j) => `<option value="${j.id}" ${j.id === pre.jenisId ? 'selected' : ''}>${esc(j.nama)} - ${j.dosis.length} dosis</option>`).join('')}</select>
            <div class="info-box" id="i-info" style="margin-top:8px"></div></div>
          <div class="field f-wa"><label>Nomor WhatsApp (untuk pengingat)</label>
            <div class="input-wrap">${icon('phone')}<input id="i-wa" type="tel" inputmode="numeric" value="${esc(me().wa)}" /></div>
            <div class="hint">Pengingat dikirim pada H-3 dan H-1 sebelum jadwal.</div></div>
          <div class="error" id="err"></div>
          <button class="btn btn-primary btn-block" type="submit">Kirim Pendaftaran</button>
        </form>
        <div class="imun-info stack">
          <div class="card alur only-desktop"><h2 class="section" style="margin-bottom:12px">Alur Pendaftaran</h2>
            <ol class="steps">${alur.map((x, i) => `<li><span>${i + 1}</span><div><b>${x[0]}</b><small>${x[1]}</small></div></li>`).join('')}</ol></div>
          <div class="note">Imunisasi tetap dilaksanakan langsung di Puskesmas. Pencatatan resmi tetap di Buku KIA.</div>
        </div>
        <div class="imun-riwayat stack">${daftarSaya ? `<h2 class="section">Pendaftaran Saya</h2>${daftarSaya}` : ''}</div>
      </div>`;
  },
  mount() {
    const sel = $('#i-balita');
    if (!sel) return;
    presetImun = null; hasilImun = null;
    const refresh = () => { const b = getBalita(+sel.value); $('#i-kia').value = b.noKia; $('#i-info').innerHTML = infoDosis(b, getJenis(+$('#i-jenis').value)); };
    sel.addEventListener('change', refresh); $('#i-jenis').addEventListener('change', refresh); refresh();
    $('#form-imun').addEventListener('submit', async (e) => {
      e.preventDefault();
      const wa = $('#i-wa').value.trim();
      const errorBox = $('#err');
      errorBox.classList.remove('show');
      if (!waValid(wa)) { errorBox.textContent = 'Nomor WhatsApp tidak valid (contoh: 081234567890).'; errorBox.classList.add('show'); return; }
      const jenisId = Number($('#i-jenis').value);
      const balitaId = Number(sel.value);
      const button = $('#form-imun button[type="submit"]');
      button.disabled = true;
      button.textContent = 'Mengirim...';
      try {
        const response = await Api.post('/user/pendaftaran', { balitaId, jenisId, wa: normWa(wa) });
        hasilImun = response.data;
        presetImun = { balitaId, jenisId };
        await Api.refreshParentState();
        const ok = hasilImun.status_pendaftaran === 'Jadwal Terbit';
        render();
        toast(ok ? 'Pendaftaran berhasil, jadwal sudah terbit' : 'Pendaftaran ditolak');
      } catch (error) {
        errorBox.textContent = error.message;
        errorBox.classList.add('show');
      } finally {
        button.disabled = false;
        button.textContent = 'Kirim Pendaftaran';
      }
    });
  }
};
