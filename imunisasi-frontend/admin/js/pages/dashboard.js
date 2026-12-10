/* ===== Halaman: Dashboard ===== */

Pages.dashboard = {
  render() {
    const d = DB(), hari = hariIniISO(), r = ringkasan();
    const hariIniList = d.jadwal.filter((j) => j.tanggal === hari && j.status !== 'berhenti')
      .sort((a, c) => String(a.jam).localeCompare(String(c.jam)));
    const selesai = d.jadwal.filter((j) => j.status === 'selesai').length;
    const kartu = [
      { n: d.balita.length, l: 'Balita Terdaftar', ic: 'smile', w: 'blue' },
      { n: hariIniList.length, l: 'Jadwal Hari Ini', ic: 'calendar', w: 'orange' },
      { n: selesai, l: 'Imunisasi Selesai', ic: 'check', w: 'green' },
      { n: r.tukar, l: 'Permintaan Perubahan', ic: 'calx', w: 'red', aksi: "jadwalState.tab='tukar';go('jadwal')" }
    ];
    return `
      <h1 class="title">Dashboard</h1>
      <p class="subtitle">Ringkasan data imunisasi di ${esc(d.puskesmas.nama)}. Hari ini: ${tglPanjang(hari)}.</p>
      <div class="stat-grid">${kartu.map((k) => `
        <${k.aksi ? 'button' : 'div'} class="card stat ${k.aksi ? 'clickable' : ''}" ${k.aksi ? `onclick="${k.aksi}"` : ''}>
          <div><b>${k.n}</b><small>${k.l}</small></div><span class="ic ${k.w}">${icon(k.ic)}</span>
        </${k.aksi ? 'button' : 'div'}>`).join('')}</div>
      <section class="card panel">
        <div class="panel-head"><h2>Jadwal Imunisasi Hari Ini</h2><a class="link" onclick="go('jadwal')">Lihat Semua</a></div>
        ${tabelHtml({
          state: {}, rows: hariIniList, kosong: 'Belum ada jadwal imunisasi hari ini.',
          cols: [
            { h: 'No', cls: 'narrow', c: (j, i) => i + 1 },
            { h: 'Nama Balita', c: (j) => `<b>${esc((balitaById(j.balitaId) || {}).nama)}</b>` },
            { h: 'Jenis Imunisasi', c: (j) => esc(labelDosis(j)) },
            { h: 'Waktu', c: (j) => esc(jamPendek(j.jam)) },
            { h: 'Status', c: (j) => badgeJadwal(j) },
            { h: 'Aksi', cls: 'aksi', c: (j) => `<button class="act" onclick="detailJadwalA(${j.id})" aria-label="Lihat detail">${icon('eye')}</button>` }
          ], per: 50 })}
      </section>`;
  }
};
