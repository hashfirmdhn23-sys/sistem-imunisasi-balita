/* ===== Halaman: Laporan Imunisasi (rekap per bulan dari data jadwal) ===== */

const lapState = { bulan: null, tahun: null };
let lapServerData = null;
let lapLoading = false;
let lapAttemptedMonth = null;

function lapPeriode() {
  const n = hariIni();
  return { bulan: lapState.bulan ?? n.getMonth(), tahun: lapState.tahun ?? n.getFullYear() };
}
const lapDalam = (iso, p) => { if (!iso) return false; const d = parseTgl(iso); return d.getMonth() === p.bulan && d.getFullYear() === p.tahun; };

function lapHitung(p) {
  const monthKey = `${p.tahun}-${String(p.bulan + 1).padStart(2, '0')}`;
  if (lapServerData && lapServerData.bulan === monthKey) {
    const perJenis = (lapServerData.perJenisImunisasi || []).map((item) => ({
      jenis: item.jenisImunisasi,
      selesai: Number(item.selesai || 0),
      mendatang: Number(item.mendatang || 0),
      belum: Number(item.belumHadir || 0)
    }));
    return {
      selesai: Number(lapServerData.ringkasan?.selesai || 0),
      mendatang: Number(lapServerData.ringkasan?.mendatang || 0),
      belumHadir: Number(lapServerData.ringkasan?.belumHadir || 0),
      perJenis
    };
  }
  return { selesai: 0, mendatang: 0, belumHadir: 0, perJenis: JENIS_IMUNISASI.map((j) => ({ jenis: j.nama, selesai: 0, mendatang: 0, belum: 0 })) };
}

async function lapMuatServer() {
  const p = lapPeriode();
  const bulan = `${p.tahun}-${String(p.bulan + 1).padStart(2, '0')}`;
  lapAttemptedMonth = bulan;
  lapLoading = true;
  try {
    const result = await Api.get(`/admin/laporan?bulan=${bulan}`, 'admin');
    lapServerData = result.data;
  } catch (error) {
    lapServerData = null;
    toast(`Laporan gagal dimuat: ${error.message}`);
  } finally {
    lapLoading = false;
    render();
  }
}

function lapGrafik(perJenis) {
  const maks = Math.max(...perJenis.map((x) => x.selesai), 0);
  const atas = Math.max(4, Math.ceil(maks / 4) * 4), ticks = [4, 3, 2, 1, 0].map((i) => Math.round((atas / 4) * i));
  return `<div class="chart" role="img" aria-label="Diagram batang jumlah imunisasi selesai per jenis">
    <div class="y">${ticks.map((t) => `<span>${t}</span>`).join('')}</div>
    <div class="plot"><div class="grid-lines">${ticks.map(() => '<i></i>').join('')}</div>
      <div class="bars">${perJenis.map((x) => `<div class="bar-col"><span class="val">${x.selesai}</span><div class="bar" style="height:${(x.selesai / atas) * 100}%"></div><span class="lbl">${esc(x.jenis)}</span></div>`).join('')}</div></div></div>`;
}

Pages.laporan = {
  render() {
    const p = lapPeriode(), h = lapHitung(p), thnSkr = hariIni().getFullYear();
    const tahun = []; for (let t = thnSkr - 4; t <= thnSkr + 1; t++) tahun.push(t);
    const kartu = [
      { n: DB().balita.length, l: 'Total Balita', ic: 'smile', w: 'blue' },
      { n: h.selesai, l: 'Imunisasi Selesai', ic: 'check', w: 'green' },
      { n: h.mendatang, l: 'Jadwal Mendatang', ic: 'calendar', w: 'blue' },
      { n: h.belumHadir, l: 'Belum Hadir', ic: 'alert', w: 'red' }
    ];
    return `
      <div class="page-head"><div><h1 class="title">Laporan Imunisasi</h1><p class="subtitle">Rekap imunisasi periode ${BULAN_PANJANG[p.bulan]} ${p.tahun}.</p></div>
        <form class="period" id="form-periode"><label>Bulan <select id="l-bln">${BULAN_PANJANG.map((b, i) => `<option value="${i}" ${i === p.bulan ? 'selected' : ''}>${b}</option>`).join('')}</select></label>
          <label>Tahun <select id="l-thn">${tahun.map((t) => `<option ${t === p.tahun ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          <button class="btn btn-primary btn-sm" type="submit">Tampilkan</button></form></div>
      <div class="stat-grid">${kartu.map((k) => `<div class="card stat"><div><b>${k.n}</b><small>${k.l}</small></div><span class="ic ${k.w}">${icon(k.ic)}</span></div>`).join('')}</div>
      <section class="card panel">
        <div class="panel-head"><h2>Jumlah Imunisasi per Jenis</h2><button class="btn btn-outline btn-sm" id="unduh">${icon('download')} Unduh CSV</button></div>
        ${lapLoading ? '<div class="hint" style="margin:-4px 0 8px">Memuat laporan dari database...</div>' : (h.selesai || h.mendatang || h.belumHadir) ? '' : '<div class="hint" style="margin:-4px 0 8px">Belum ada imunisasi tercatat pada periode ini.</div>'}
        ${lapGrafik(h.perJenis)}
      </section>
      <section class="card panel flush" style="margin-top:14px">
        <div class="panel-head pad"><h2>Rincian per Jenis</h2></div>
        ${tabelHtml({ state: {}, rows: h.perJenis, per: 50, cols: [
          { h: 'Jenis Imunisasi', c: (x) => `<b>${esc(x.jenis)}</b>` },
          { h: 'Selesai', c: (x) => x.selesai }, { h: 'Jadwal Mendatang', c: (x) => x.mendatang }, { h: 'Belum Hadir', c: (x) => x.belum }] })}
      </section>`;
  },
  mount() {
    $('#form-periode').addEventListener('submit', async (e) => { e.preventDefault(); lapState.bulan = +$('#l-bln').value; lapState.tahun = +$('#l-thn').value; await lapMuatServer(); });
    $('#unduh').addEventListener('click', () => {
      const p = lapPeriode(), h = lapHitung(p);
      const baris = [['Jenis Imunisasi', 'Selesai', 'Jadwal Mendatang', 'Belum Hadir'], ...h.perJenis.map((x) => [x.jenis, x.selesai, x.mendatang, x.belum])];
      const csv = '\ufeff' + baris.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      a.download = `laporan-imunisasi-${p.tahun}-${String(p.bulan + 1).padStart(2, '0')}.csv`; a.click(); URL.revokeObjectURL(a.href);
    });
    const currentMonth = `${lapPeriode().tahun}-${String(lapPeriode().bulan + 1).padStart(2, '0')}`;
    if (lapAttemptedMonth !== currentMonth) lapMuatServer();
  }
};
