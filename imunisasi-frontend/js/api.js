/* ===== Penghubung frontend dengan REST API backend =====
   Data utama disimpan di MySQL. sessionStorage hanya menyimpan token sesi.
   Alamat backend otomatis menyesuaikan lingkungan lokal atau online.
*/

// Mendeteksi apakah frontend dijalankan di komputer lokal.
const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);

// Menentukan alamat backend yang digunakan.
const API_BASE = window.API_BASE_URL || (
  isLocal
    ? 'http://localhost:3000/api'
    : 'https://sistem-imunisasi-balita.vercel.app/api'
);

const Api = {
  tokenKey(role = 'parent') {
    return role === 'admin' ? 'imunisasi_admin_token' : 'imunisasi_parent_token';
  },

  token(role = 'parent') {
    try {
      return sessionStorage.getItem(this.tokenKey(role)) || '';
    } catch {
      return '';
    }
  },

  setToken(token, role = 'parent') {
    try {
      token
        ? sessionStorage.setItem(this.tokenKey(role), token)
        : sessionStorage.removeItem(this.tokenKey(role));
    } catch {}
  },

  clearToken(role = 'parent') {
    this.setToken('', role);
  },

  async request(path, options = {}, role = 'parent') {
    const headers = {
      Accept: 'application/json',
      ...(options.headers || {})
    };

    if (options.body !== undefined && !(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    const token = this.token(role);

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    let response;

    try {
      response = await fetch(`${API_BASE}${path}`, {
        ...options,
        cache: 'no-store',
        headers,
        body: options.body instanceof FormData
          ? options.body
          : (
              options.body === undefined || typeof options.body === 'string'
                ? options.body
                : JSON.stringify(options.body)
            )
      });
    } catch {
      throw new Error(
        `Tidak dapat terhubung ke backend (${API_BASE}). Pastikan server Node.js sedang berjalan.`
      );
    }

    let payload = {};

    try {
      payload = await response.json();
    } catch {}

    if (!response.ok || payload.success === false) {
      if (response.status === 401 && token) {
        this.clearToken(role);
      }

      throw new Error(
        payload.message || `Permintaan gagal (${response.status}).`
      );
    }

    return payload;
  },

  get(path, role = 'parent') {
    return this.request(path, { method: 'GET' }, role);
  },

  post(path, body, role = 'parent') {
    return this.request(path, { method: 'POST', body }, role);
  },

  put(path, body, role = 'parent') {
    return this.request(path, { method: 'PUT', body }, role);
  },

  patch(path, body, role = 'parent') {
    return this.request(path, { method: 'PATCH', body }, role);
  },

  delete(path, role = 'parent') {
    return this.request(path, { method: 'DELETE' }, role);
  },

  async loadParentState(user = null) {
    const [
      profile,
      balita,
      pendaftaran,
      jadwal,
      tukar,
      riwayat,
      notifikasi,
      jenis,
      puskesmas
    ] = await Promise.all([
      this.get('/user/profile'),
      this.get('/user/balita'),
      this.get('/user/pendaftaran'),
      this.get('/user/jadwal'),
      this.get('/user/tukar-jadwal'),
      this.get('/user/riwayat'),
      this.get('/user/notifikasi'),
      this.get('/user/jenis-imunisasi'),
      this.get('/user/puskesmas')
    ]);

    const account = user || profile.data;
    const accountId = Number(account.id);

    const children = (balita.data || []).map((item) => ({
      ...item,
      id: Number(item.id),
      userId: Number(item.userId)
    }));

    const appointments = (jadwal.data || []).map((item) => ({
      ...item,
      id: Number(item.id),
      pendaftaranId: Number(item.pendaftaranId),
      balitaId: Number(item.balitaId),
      jenisId: Number(item.jenisId),
      slotId: item.slotId == null ? null : Number(item.slotId),
      dosisKe: Number(item.dosisKe),
      catchUp: Boolean(item.catchUp)
    }));

    Store.db = {
      ...emptyDB(),

      users: [
        {
          id: accountId,
          nama: account.nama,
          wa: account.wa,
          email: account.email || ''
        }
      ],

      balita: children,

      pendaftaran: (pendaftaran.data || []).map((item) => ({
        ...item,
        id: Number(item.id),
        balitaId: Number(item.balitaId),
        jenisId: Number(item.jenisId),
        jadwalId: item.jadwalId == null ? null : Number(item.jadwalId)
      })),

      jadwal: appointments,

      tukar: (tukar.data || []).map((item) => ({
        ...item,
        id: Number(item.id),
        jadwalId: Number(item.jadwalId)
      })),

      notifikasi: (notifikasi.data || []).map((item) => ({
        ...item,
        id: Number(item.id),
        userId: accountId,
        baca: Boolean(item.baca)
      })),

      riwayat: (riwayat.data || []).map((item) => ({
        ...item,
        id: Number(item.id),
        balitaId: Number(item.balitaId),
        jenisId: Number(item.jenisId)
      })),

      puskesmas: puskesmas.data || null,
      demoHari: 0
    };

    JENIS_IMUNISASI = (jenis.data || []).map((item) => ({
      ...item,
      id: Number(item.id),
      dosis: Array.isArray(item.dosis) ? item.dosis : [],
      jarakHari: Number(item.jarakHari || 0),
      usiaMaksBulan: item.usiaMaksBulan == null
        ? null
        : Number(item.usiaMaksBulan)
    }));

    Store.uid = accountId;

    return Store.db;
  },

  async restoreParentSession() {
    if (!this.token('parent')) return false;

    try {
      const response = await this.get('/auth/me');
      await this.loadParentState(response.data);
      return true;
    } catch (error) {
      this.clearToken('parent');
      Store.uid = 0;
      Store.db = emptyDB();

      console.warn(
        'Sesi pengguna tidak dapat dipulihkan:',
        error.message
      );

      return false;
    }
  },

  async refreshParentState() {
    if (!this.token('parent')) {
      throw new Error('Sesi pengguna berakhir. Silakan masuk kembali.');
    }

    return this.loadParentState();
  },

  async loadAdminState(admin = null) {
    const [
      account,
      users,
      children,
      registrations,
      appointments,
      exchanges,
      doctors,
      slots,
      vaccines,
      puskesmas
    ] = await Promise.all([
      admin
        ? Promise.resolve({ data: admin })
        : this.get('/auth/admin/me', 'admin'),

      this.get('/admin/users', 'admin'),
      this.get('/admin/balita', 'admin'),
      this.get('/admin/pendaftaran', 'admin'),
      this.get('/admin/jadwal', 'admin'),
      this.get('/admin/tukar-jadwal', 'admin'),
      this.get('/admin/dokter', 'admin'),
      this.get('/admin/slot', 'admin'),
      this.get('/admin/jenis-imunisasi', 'admin'),
      this.get('/admin/puskesmas', 'admin')
    ]);

    const childRows = (children.data || []).map((item) => ({
      ...item,
      id: Number(item.id),
      userId: item.userId == null ? null : Number(item.userId),
      imunisasiSelesai: Number(item.imunisasiSelesai || 0),
      jadwalAktif: Number(item.jadwalAktif || 0)
    }));

    const accountMap = new Map(
      (users.data || []).map((item) => [
        Number(item.id),
        {
          id: Number(item.id),
          nama: item.nama,
          wa: item.wa,
          email: item.email || ''
        }
      ])
    );

    Store.db = {
      ...emptyDB(),

      admin: {
        id: Number(account.data.id),
        username: account.data.username,
        nama: account.data.nama
      },

      users: [...accountMap.values()],

      balita: childRows,

      pendaftaran: (registrations.data || []).map((item) => ({
        ...item,
        id: Number(item.id),
        balitaId: Number(item.balitaId),
        jenisId: Number(item.jenisId),
        userId: item.userId == null ? null : Number(item.userId),
        jadwalId: item.jadwalId == null ? null : Number(item.jadwalId)
      })),

      jadwal: (appointments.data || []).map((item) => ({
        ...item,
        id: Number(item.id),
        pendaftaranId: Number(item.pendaftaranId),
        balitaId: Number(item.balitaId),
        jenisId: Number(item.jenisId),
        slotId: item.slotId == null ? null : Number(item.slotId),
        dokterId: item.dokterId == null ? null : Number(item.dokterId),
        dosisKe: Number(item.dosisKe),
        catchUp: Boolean(item.catchUp)
      })),

      tukar: (exchanges.data || []).map((item) => ({
        ...item,
        id: Number(item.id),
        jadwalId: Number(item.jadwalId),
        balitaId: Number(item.balitaId),
        jenisId: Number(item.jenisId)
      })),

      dokter: (doctors.data || []).map((item) => ({
        ...item,
        id: Number(item.id),
        hari: item.hari || [],
        aktif: Boolean(item.aktif)
      })),

      slot: (slots.data || []).map((item) => ({
        ...item,
        id: Number(item.id),
        jenisId: Number(item.jenisId),
        dokterId: Number(item.dokterId),
        kuota: Number(item.kuota),
        terisi: Number(item.terisi || 0),
        sisa: Number(item.sisa ?? item.kuota)
      })),

      puskesmas: puskesmas.data || null,
      notifikasi: [],
      demoHari: 0
    };

    JENIS_IMUNISASI = (vaccines.data || []).map((item) => ({
      ...item,
      id: Number(item.id),
      dosis: Array.isArray(item.dosis) ? item.dosis : [],
      jarakHari: Number(item.jarakHari || 0),
      usiaMaksBulan: item.usiaMaksBulan == null
        ? null
        : Number(item.usiaMaksBulan)
    }));

    return Store.db;
  },

  async restoreAdminSession() {
    if (!this.token('admin')) return false;

    try {
      const account = await this.get('/auth/admin/me', 'admin');
      await this.loadAdminState(account.data);
      return true;
    } catch (error) {
      this.clearToken('admin');
      Store.db = emptyDB();

      console.warn(
        'Sesi admin tidak dapat dipulihkan:',
        error.message
      );

      return false;
    }
  },

  async refreshAdminState() {
    if (!this.token('admin')) {
      throw new Error('Sesi admin berakhir. Silakan masuk kembali.');
    }

    return this.loadAdminState();
  }
};