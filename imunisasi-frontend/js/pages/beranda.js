/* ===== Halaman: Beranda ===== */

// Kotak peringatan untuk jadwal yang terlambat (dipakai di Beranda & Riwayat)
function alertTerlambat(daftar) {
  if (!daftar.length) return '';
  return `<div class="alert danger">${icon('alert')}<div><b>${daftar.length} imunisasi terlambat</b>
    ${daftar.map((j) => `<div>${esc(labelDosis(j))} - ${esc(getBalita(j.balitaId).nama)} (sejak ${tglPendek(j.tanggal)})</div>`).join('')}
    <a onclick="go('jadwal')">Lihat jadwal & ajukan tukar jadwal</a></div></div>`;
}

Pages.beranda = {
  render() {
    const user = me(), balita = myBalita(), jadwal = myJadwal();
    const upcoming = jadwal.filter(jadwalAktif).sort((a, c) => a.tanggal.localeCompare(c.tanggal));
    const terlambat = upcoming.filter((j) => statusEfektif(j) === 'terlambat');
    const selesai = jadwal.filter((j) => j.status === 'selesai').length;

    const totalDosis = JENIS_IMUNISASI.reduce((n, jn) => n + jn.dosis.length, 0);
    const pk = DB().puskesmas || { nama: lokasiPkm(), alamat: 'Jl. Duri Kosambi No. 10, Cengkareng, Jakarta Barat', telepon: '021-1234567', email: '' };
    const progres = balita.map((b) => {
      const k = jadwal.filter((j) => j.balitaId === b.id && j.status === 'selesai').length, pr = Math.round((k / totalDosis) * 100);
      return `<div><div class="row between"><b class="pg-nama">${esc(b.nama)}</b><small class="hint" style="margin:0">${k} dari ${totalDosis} dosis</small></div>
        <div class="progress sm"><i style="width:${pr}%"></i></div></div>`;
    }).join('');

    return `
      <h1 class="title">Selamat datang, ${esc(user.nama)}</h1>
      <p class="subtitle">Pantau jadwal imunisasi buah hati Anda di sini.</p>

      <div class="beranda-layout">
        <div class="stack col-main" style="margin-top:14px">
          ${alertTerlambat(terlambat)}
          ${balita.length ? balita.map((b) => `<div class="card balita-hero">${avatar(b)}
            <div class="info"><b>${esc(b.nama)}</b><small>${umur(b.tanggalLahir)}</small></div>
            <button class="btn btn-primary btn-sm" onclick="pilihJenis(${b.id})">${icon('plus')} Daftar Imunisasi</button></div>`).join('')
          : `<div class="card empty"><b style="color:var(--navy)">Belum ada balita terdaftar</b><br>
              <span style="display:block;margin:6px 0 14px">Daftarkan data balita terlebih dahulu untuk bisa mendaftar imunisasi.</span>
              <button class="btn btn-primary btn-sm" onclick="go('balita')">${icon('plus')} Daftarkan Balita</button></div>`}

          <div class="row between" style="margin-top:6px">
            <h2 class="section">Jadwal Imunisasi Berikutnya</h2><a style="font-size:12px" onclick="go('jadwal')">Lihat Semua</a>
          </div>
          ${upcoming.length ? upcoming.slice(0, 4).map((j, i) => `<div class="${i >= 2 ? 'only-desktop' : ''}">${jadwalCard(j, { showNama: balita.length > 1 })}</div>`).join('')
            : `<div class="card empty">Belum ada jadwal imunisasi.${balita.length ? '' : '<br>Jadwal muncul setelah balita terdaftar dan imunisasi didaftarkan.'}</div>`}
        </div>

        <aside class="stack col-side">
          <div class="stats">
            <div class="card stat"><div class="ic blue">${icon('smile')}</div><b>${balita.length}</b><small>Balita Terdaftar</small></div>
            <div class="card stat"><div class="ic orange">${icon('calendar')}</div><b>${upcoming.length}</b><small>Jadwal Mendatang</small></div>
            <div class="card stat"><div class="ic green">${icon('check')}</div><b>${selesai}</b><small>Dosis Selesai</small></div>
          </div>
          ${balita.length ? `<div class="card"><h2 class="section" style="margin-bottom:10px">Progres Imunisasi</h2><div class="pg-list">${progres}</div>
            <a style="font-size:12px;display:inline-block;margin-top:10px" onclick="go('riwayat')">Lihat riwayat lengkap</a></div>` : ''}
          <div class="card info-pkm"><h2 class="section" style="margin-bottom:8px">Puskesmas Anda</h2>
            <b>${esc(pk.nama)}</b>
            <div class="meta">${icon('pin')} ${esc(pk.alamat)}</div>
            ${pk.telepon ? `<div class="meta">${icon('phone')} ${esc(pk.telepon)}</div>` : ''}
            ${pk.email ? `<div class="meta">${icon('mail')} ${esc(pk.email)}</div>` : ''}</div>
        </aside>
      </div>`;
  }
};
