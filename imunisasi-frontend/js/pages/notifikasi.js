/* ===== Halaman: Notifikasi (ikon lonceng) ===== */

Pages.notifikasi = {
  nav: 'beranda',
  render() {
    const list = myNotif().sort((a, c) => c.id - a.id);
    const ic = { info: ['blue', 'bell'], tukar: ['orange', 'swap'], ok: ['green', 'check'], warn: ['red', 'alert'] };
    const tgl = (iso) => (iso === toISO(hariIni()) ? 'Hari ini' : tglPendek(iso));
    return `
      <div class="page-head">
        <div><h1 class="title">Notifikasi</h1><p class="subtitle">Pengingat dan status permintaan Anda.</p></div>
        ${list.some((n) => !n.baca) ? '<button class="btn btn-soft btn-sm" id="baca-semua">Tandai dibaca</button>' : ''}
      </div>
      <div class="stack">
        ${list.length ? list.map((n) => {
          const [warna, ikon] = ic[n.tipe] || ic.info;
          return `<div class="card notif ${n.baca ? '' : 'unread'}">
            <div class="ic ${warna}">${icon(ikon)}</div>
            <div><b>${esc(n.judul)}</b><p>${esc(n.isi)}</p><small>${tgl(n.tgl)}</small></div></div>`;
        }).join('') : '<div class="card empty">Belum ada notifikasi.</div>'}
      </div>`;
  },
  mount() {
    const btn = $('#baca-semua');
    if (btn) btn.addEventListener('click', async () => {
      btn.disabled = true;
      try { await Api.patch('/user/notifikasi/baca-semua', {}); await Api.refreshParentState(); render(); }
      catch (error) { toast(error.message); btn.disabled = false; }
    });
  }
};
