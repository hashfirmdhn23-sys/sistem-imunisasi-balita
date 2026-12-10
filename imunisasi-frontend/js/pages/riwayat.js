/* ===== Halaman: Riwayat & Progres Imunisasi (UC-08) ===== */

Pages.riwayat = {
  render(param) {
    const bl = myBalita();
    if (!bl.length) return `<h1 class="title">Riwayat Imunisasi</h1><div class="card empty" style="margin-top:14px">Belum ada balita terdaftar.<br><br><button class="btn btn-primary btn-sm" onclick="go('balita')">Daftarkan Balita</button></div>`;

    const b = getBalita(+param) || bl[0];
    const semua = myJadwal().filter((j) => j.balitaId === b.id);
    const terlambat = semua.filter((j) => statusEfektif(j) === 'terlambat');
    const riwayat = semua.filter((j) => j.status === 'selesai' || j.status === 'berhenti').sort((a, c) => (c.tglSelesai || c.tanggal).localeCompare(a.tglSelesai || a.tanggal));
    const totalDosis = JENIS_IMUNISASI.reduce((s, jn) => s + jn.dosis.length, 0);
    const totalSelesai = semua.filter((j) => j.status === 'selesai').length;
    const persen = Math.round((totalSelesai / totalDosis) * 100);

    const perJenis = JENIS_IMUNISASI.map((jn) => {
      const k = selesaiList(b.id, jn.id).length, n = jn.dosis.length, aktif = jadwalAktifJenis(b.id, jn.id);
      let info;
      if (k >= n) info = `<span class="badge selesai">Lengkap</span>`;
      else if (aktif) info = `<div class="meta">${icon('calendar')} Jadwal berikutnya: Dosis ${aktif.dosisKe}, ${tglPendek(aktif.tanggal)} ${badge(statusEfektif(aktif))}</div>`;
      else if (jn.usiaMaksBulan != null && umurBulan(b.tanggalLahir) > jn.usiaMaksBulan) info = `<div class="meta">Melewati batas usia pemberian</div>`;
      else {
        const h = hitungJadwal(b, jn);
        info = `<div class="meta">${icon('calendar')} Perkiraan Dosis ${h.dosisKe}: ${tglPendek(toISO(h.tanggal))}</div>
          <a style="font-size:12px" onclick="pilihJenis(${b.id},${jn.id})">Daftarkan sekarang</a>`;
      }
      return `<div class="card jenis-row">
        <div class="row between"><b style="color:var(--navy);font-size:13.5px">${esc(jn.nama)}</b><small class="hint" style="margin:0">${k} dari ${n} dosis</small></div>
        <div class="progress sm"><i style="width:${Math.round((k / n) * 100)}%"></i></div>${info}</div>`;
    }).join('');

    return `
      <h1 class="title">Riwayat Imunisasi</h1>
      <p class="subtitle">Progres tiap jenis imunisasi dan catatan yang telah selesai.</p>
      <div class="chips" style="margin-top:14px">
        ${bl.map((x) => `<button class="chip ${x.id === b.id ? 'active' : ''}" onclick="go('riwayat/${x.id}')">${esc(x.nama)}</button>`).join('')}
      </div>
      <div class="riwayat-layout">
        <div class="stack col-side">
          ${alertTerlambat(terlambat)}
          <div class="card">
            <div class="row between"><b style="color:var(--navy);font-size:14px">Progres Imunisasi ${esc(b.nama)}</b><b style="color:var(--blue)">${persen}%</b></div>
            <div class="progress"><i style="width:${persen}%"></i></div>
            <small class="hint">${totalSelesai} dari ${totalDosis} dosis program imunisasi sudah selesai</small>
          </div>
          <div class="note">Buku KIA tetap menjadi catatan resmi imunisasi. Riwayat di sini membantu memantau jadwal dan tidak menggantikan Buku KIA.</div>
        </div>
        <div class="stack col-main">
          <h2 class="section">Progres per Jenis Imunisasi</h2>
          ${perJenis}
          <h2 class="section" style="margin-top:6px">Catatan Imunisasi</h2>
          ${riwayat.length ? riwayat.map((j) => `
            <div class="card vac-row">
              <div class="vac-ic">${icon('syringe')}</div>
              <div class="info"><b>${esc(labelDosis(j))}</b><small>${tglPendek(j.tglSelesai || j.tanggal)}</small></div>
              ${badge(j.status)}
            </div>`).join('') : '<div class="card empty">Belum ada imunisasi yang tercatat.</div>'}
        </div>
      </div>`;
  }
};
