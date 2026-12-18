// DigitalNetCare@copyright
// ===== BLOK: DNC_CONFIG =====
const IS_PREVIEW = false; // Ubah menjadi false SAAT DEPLOY PRODUKSI agar terhubung murni ke Supabase tanpa data dummy

// PASTE KREDENSIAL SUPABASE ANDA DI SINI (HANYA URL & ANON PUBLIC KEY, JANGAN PERNAH SERVICE_ROLE KEY)
const SUPABASE_URL = "https://oumfsveujtiprssgozge.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_frdjOgGPrIll5Dx334Z4QQ_kiqkoBnE";

const OPSI_CUACA_BMKG = [
  '-', 'Cerah', 'Cerah Berawan', 'Berawan', 'Berawan Tebal',
  'Udara Kabur', 'Asap', 'Kabut', 'Hujan Ringan', 'Hujan Sedang',
  'Hujan Lebat', 'Hujan Lokal', 'Hujan Petir'
];

const DAFTAR_KABUPATEN = [
  'Kota Yogyakarta', 'Sleman', 'Bantul', 'Kulon Progo', 'Gunungkidul'
];

const NAMA_MENU = {
  'DNC-M1': 'Beranda Prakiraan Cuaca Publik',
  'DNC-M3': 'Dashboard & Sinkronisasi BMKG',
  'DNC-M4': 'Overlay Kalurahan & Destinasi',
  'DNC-M5': 'Input Cuaca & Override',
  'DNC-M6': 'Pengaturan & Manajemen Akun'
};
// ===== AKHIR BLOK: DNC_CONFIG =====

// ===== BLOK: DNC_PWA =====
function initPwa() {
  try {
    const manifestObj = {
      name: 'Sistem Prakiraan Cuaca Destinasi DIY',
      short_name: 'Cuaca DIY',
      start_url: location.href,
      scope: './',
      display: 'standalone',
      background_color: '#0f172a',
      theme_color: '#2563eb',
      icons: [
        { src: new URL('./favicon.png', location.href).href, sizes: '192x192', type: 'image/png' }
      ]
    };
    const manifestUrl = 'data:application/manifest+json;charset=utf-8,' + encodeURIComponent(JSON.stringify(manifestObj));
    const link = document.createElement('link');
    link.rel = 'manifest';
    link.href = manifestUrl;
    document.head.appendChild(link);

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      const swCode = `
        self.addEventListener('install', e => self.skipWaiting());
        self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
        self.addEventListener('fetch', () => {});
      `;
      const blob = new Blob([swCode], { type: 'application/javascript' });
      navigator.serviceWorker.register(URL.createObjectURL(blob), { scope: './' }).catch(() => {});
    }
  } catch (_) {}
}
// ===== AKHIR BLOK: DNC_PWA =====

// ===== BLOK: DNC_CORE =====
const esc = v => String(v === null || v === undefined ? '' : v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const teks = v => String(v === null || v === undefined ? '' : v).toLowerCase();

const $ = id => document.getElementById(id);

async function hashTeks(nilai) {
  const buf = new TextEncoder().encode(String(nilai || ''));
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function denganLoading(btn, teksProses, kerja) {
  if (!btn) return await kerja();
  const asliHtml = btn.innerHTML;
  btn.disabled = true;
  btn.textContent = teksProses;
  try { return await kerja(); }
  catch (e) { tampilkanToast(e.message || 'Terjadi kesalahan.', 'error'); return null; }
  finally { btn.disabled = false; btn.innerHTML = asliHtml; }
}

function togglePassword(idInput, btn) {
  const inp = $(idInput);
  if (!inp) return;
  const isPass = inp.type === 'password';
  inp.type = isPass ? 'text' : 'password';
  const iconUse = btn.querySelector('use');
  if (iconUse) iconUse.setAttribute('href', isPass ? '#icon-eye-off' : '#icon-eye');
}

function todayWibISO() {
  const now = new Date();
  const utcMs = now.getTime() + (now.getTimezoneOffset() * 60000);
  const wib = new Date(utcMs + (7 * 3600000));
  const y = wib.getFullYear();
  const m = String(wib.getMonth() + 1).padStart(2, '0');
  const d = String(wib.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function tambahHariISO(isoDate, deltaHari) {
  const [y, m, d] = String(isoDate || todayWibISO()).split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaHari, 12, 0, 0);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function formatTanggalLengkap(isoDate) {
  if (!isoDate) return 'Belum diatur';
  const bulan = ['JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'];
  const parts = String(isoDate).slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parseInt(parts[2], 10)} ${bulan[parseInt(parts[1], 10) - 1] || parts[1]} ${parts[0]}`;
}

function formatTanggalPendek(isoDate) {
  if (!isoDate) return '-';
  const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const parts = String(isoDate).slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parseInt(parts[2], 10)} ${bulan[parseInt(parts[1], 10) - 1] || parts[1]}`;
}

function formatWaktuWib(isoTimestamp) {
  if (!isoTimestamp) return '-';
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) return String(isoTimestamp);
  const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const jam = String(dt.getHours()).padStart(2, '0');
  const mnt = String(dt.getMinutes()).padStart(2, '0');
  return `${dt.getDate()} ${bulan[dt.getMonth()]} ${dt.getFullYear()}, ${jam}:${mnt} WIB`;
}

function generateRentangTanggal(startISO, endISO) {
  if (!startISO || !endISO) return [];
  const hasil = [];
  let curr = startISO;
  let guard = 0;
  while (curr <= endISO && guard < 31) {
    hasil.push(curr);
    curr = tambahHariISO(curr, 1);
    guard++;
  }
  return hasil;
}

function formatRegionTitle(r) {
  if (!r || r === 'Semua') return 'SELURUH WILAYAH DIY';
  const upper = String(r).toUpperCase();
  if (upper.includes('KOTA') || upper.includes('KABUPATEN')) return upper;
  if (upper === 'YOGYAKARTA') return 'KOTA YOGYAKARTA';
  return 'KABUPATEN ' + upper;
}

function petakanCuaca(weatherText) {
  const t = teks(weatherText || '-');
  if (t.includes('petir')) return { icon: 'icon-cloud-bolt', cls: 'dnc-cuaca-petir', hex: '#ef4444', text: weatherText || '-' };
  if (t.includes('lebat')) return { icon: 'icon-cloud-heavy', cls: 'dnc-cuaca-lebat', hex: '#3b82f6', text: weatherText || '-' };
  if (t.includes('hujan')) return { icon: 'icon-cloud-rain', cls: 'dnc-cuaca-hujan', hex: '#3b82f6', text: weatherText || '-' };
  if (t.includes('cerah berawan')) return { icon: 'icon-cloud-sun', cls: 'dnc-cuaca-cerah-berawan', hex: '#eab308', text: weatherText || '-' };
  if (t.includes('cerah')) return { icon: 'icon-sun', cls: 'dnc-cuaca-cerah', hex: '#facc15', text: weatherText || '-' };
  if (t.includes('tebal')) return { icon: 'icon-cloud', cls: 'dnc-cuaca-tebal', hex: '#475569', text: weatherText || '-' };
  if (t.includes('berawan')) return { icon: 'icon-cloud', cls: 'dnc-cuaca-berawan', hex: '#94a3b8', text: weatherText || '-' };
  if (t.includes('kabut') || t.includes('kabur') || t.includes('asap')) return { icon: 'icon-smog', cls: 'dnc-cuaca-kabut', hex: '#94a3b8', text: weatherText || '-' };
  return { icon: 'icon-minus', cls: 'dnc-cuaca-kosong', hex: '#cbd5e1', text: weatherText || '-' };
}

function svgMarkup(id, extraStyle = '') {
  return `<svg class="dnc-svg" ${extraStyle ? `style="${extraStyle}"` : ''}><use href="#${id}"></use></svg>`;
}

function tampilkanToast(pesan, tipe = 'info') {
  const wrap = $('dnc-toast-wrap');
  if (!wrap) return;
  const el = document.createElement('div');
  el.className = `dnc-toast dnc-toast-${tipe}`;
  el.innerHTML = `<span>${esc(pesan)}</span><button type="button" class="dnc-modal-close" style="width:26px;height:26px;font-size:14px;" aria-label="Tutup">${svgMarkup('icon-close')}</button>`;
  const tutup = () => { if (el.parentNode) el.parentNode.removeChild(el); };
  el.querySelector('button').addEventListener('click', tutup);
  wrap.appendChild(el);
  setTimeout(tutup, 3600);
}

function tampilkanLoader(pesan = 'Memuat...') {
  const el = $('dnc-full-loader');
  const msg = $('dnc-full-loader-msg');
  if (msg) msg.textContent = pesan;
  if (el) el.classList.remove('dnc-disembunyikan');
}

function sembunyikanLoader() {
  const el = $('dnc-full-loader');
  if (el) el.classList.add('dnc-disembunyikan');
}

let _konfirmasiResolver = null;
function bukaKonfirmasi(judul, pesan, teksYa = 'Ya, Lanjutkan') {
  $('dnc-konfirmasi-judul').textContent = judul;
  $('dnc-konfirmasi-pesan').textContent = pesan;
  $('dnc-konfirmasi-ya').textContent = teksYa;
  $('dnc-konfirmasi').classList.remove('dnc-disembunyikan');
  return new Promise(resolve => { _konfirmasiResolver = resolve; });
}

function selesaikanKonfirmasi(hasil) {
  $('dnc-konfirmasi').classList.add('dnc-disembunyikan');
  if (_konfirmasiResolver) {
    const fn = _konfirmasiResolver;
    _konfirmasiResolver = null;
    fn(hasil);
  }
}

const _skripDimuat = {};
function muatSkripDinamis(url, cekGlobal) {
  if (cekGlobal && window[cekGlobal]) return Promise.resolve(window[cekGlobal]);
  if (_skripDimuat[url]) return _skripDimuat[url];
  _skripDimuat[url] = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = url;
    s.crossOrigin = 'anonymous';
    s.onload = () => resolve(cekGlobal ? window[cekGlobal] : true);
    s.onerror = () => {
      delete _skripDimuat[url];
      reject(new Error('Gagal memuat pustaka eksternal. Periksa koneksi internet Anda.'));
    };
    document.head.appendChild(s);
  });
  return _skripDimuat[url];
}

function muatChartJs() {
  return muatSkripDinamis('https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js', 'Chart');
}

function muatHtml2Canvas() {
  return muatSkripDinamis('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', 'html2canvas');
}

function initTheme() {
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  terapkanTema(prefersDark ? 'dark' : 'light');
}

function terapkanTema(mode) {
  const html = document.documentElement;
  const iconUse = document.querySelector('#dnc-theme-icon use');
  if (mode === 'dark') {
    html.classList.add('dark');
    if (iconUse) iconUse.setAttribute('href', '#icon-sun');
  } else {
    html.classList.remove('dark');
    if (iconUse) iconUse.setAttribute('href', '#icon-moon');
  }
}

function toggleTema() {
  terapkanTema(document.documentElement.classList.contains('dark') ? 'light' : 'dark');
}

function buatUuid() {
  if (crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}
// ===== AKHIR BLOK: DNC_CORE =====

// ===== BLOK: DNC_DATA_LAYER =====
let sb = null;

const stateMemori = {
  user: null,
  menuAktif: 'DNC-M1',
  pengaturan: null,
  kalurahan: [],
  destinasi: [],
  cuacaPublik: [],
  cacheCuacaPublik: {},
  offsetHariPublik: 0,
  cuacaAdmin: [],
  logBmkg: [],
  pengguna: [],
  sudahDimuat: {
    pengaturan: false,
    publik: false,
    dashboard: false,
    master: false,
    cuacaAdmin: false,
    pengguna: false
  }
};

// Data simulasi minimalis (maksimal 2 baris per tabel krusial) - HANYA AKTIF JIKA IS_PREVIEW === true
const memoriPreview = IS_PREVIEW ? (() => {
  const hariIni = todayWibISO();
  const besok = tambahHariISO(hariIni, 1);
  return {
    pengaturan: {
      id: 'cfg-1',
      kunci_konfigurasi: 'utama',
      judul_utama: 'Prakiraan Cuaca Di Kawasan Destinasi DIY',
      sub_judul: 'Layanan Informasi Cuaca Wisata Berbasis BMKG',
      mode_tanggal_publik: 'otomatis_besok',
      tanggal_publik_aktif: besok,
      periode_mulai: hariIni,
      periode_selesai: besok,
      sinkron_bmkg_otomatis: true,
      jam_sinkron_1: '05:30',
      jam_sinkron_2: '17:30',
      diperbarui_pada: new Date().toISOString()
    },
    kalurahan: [
      { id: 'kal-1', dibuat_pada: new Date().toISOString(), kode_adm4: '34.03.09.2001', nama_kalurahan: 'Kemadang', nama_kecamatan: 'Tanjungsari', nama_kabupaten: 'Gunungkidul', kode_perairan_bmkg: 'I.05' },
      { id: 'kal-2', dibuat_pada: new Date().toISOString(), kode_adm4: '34.02.03.2003', nama_kalurahan: 'Parangtritis', nama_kecamatan: 'Kretek', nama_kabupaten: 'Bantul', kode_perairan_bmkg: 'I.05' }
    ],
    destinasi: [
      { id: 'dst-1', dibuat_pada: new Date().toISOString(), kalurahan_id: 'kal-1', nama_destinasi: 'Pantai Baron', is_pantai: true, tampil_publik: true, urutan_tampil: 1 },
      { id: 'dst-2', dibuat_pada: new Date().toISOString(), kalurahan_id: 'kal-2', nama_destinasi: 'Pantai Parangtritis', is_pantai: true, tampil_publik: true, urutan_tampil: 2 }
    ],
    cuacaKalurahan: [
      { id: 'ck-1', kalurahan_id: 'kal-1', tanggal_prakiraan: hariIni, cuaca_08: 'Cerah', cuaca_12: 'Cerah Berawan', cuaca_16: 'Berawan', tinggi_gelombang_bmkg: '1.5 - 2.5 m', suhu_min: 24, suhu_max: 31, waktu_tarik_bmkg: new Date().toISOString() },
      { id: 'ck-2', kalurahan_id: 'kal-2', tanggal_prakiraan: hariIni, cuaca_08: 'Berawan', cuaca_12: 'Hujan Petir', cuaca_16: 'Hujan Ringan', tinggi_gelombang_bmkg: '2.0 - 3.0 m', suhu_min: 24, suhu_max: 30, waktu_tarik_bmkg: new Date().toISOString() }
    ],
    prakiraan: [
      { id: 'prk-1', dibuat_pada: new Date().toISOString(), destinasi_id: 'dst-1', tanggal_prakiraan: hariIni, cuaca_08: 'Cerah', cuaca_12: 'Cerah Berawan', cuaca_16: 'Berawan', tinggi_gelombang: '1.5 - 2.5 m', sumber_data: 'BMKG_OTOMATIS', is_manual_override: false, diperbarui_pada: new Date().toISOString() },
      { id: 'prk-2', dibuat_pada: new Date().toISOString(), destinasi_id: 'dst-2', tanggal_prakiraan: hariIni, cuaca_08: 'Berawan', cuaca_12: 'Hujan Petir', cuaca_16: 'Hujan Ringan', tinggi_gelombang: '2.0 - 3.0 m', sumber_data: 'BMKG_OTOMATIS', is_manual_override: false, diperbarui_pada: new Date().toISOString() },
      { id: 'prk-3', dibuat_pada: new Date().toISOString(), destinasi_id: 'dst-1', tanggal_prakiraan: besok, cuaca_08: 'Cerah Berawan', cuaca_12: 'Cerah', cuaca_16: 'Cerah Berawan', tinggi_gelombang: '1.25 - 2.0 m', sumber_data: 'BMKG_OTOMATIS', is_manual_override: false, diperbarui_pada: new Date().toISOString() },
      { id: 'prk-4', dibuat_pada: new Date().toISOString(), destinasi_id: 'dst-2', tanggal_prakiraan: besok, cuaca_08: 'Berawan', cuaca_12: 'Hujan Ringan', cuaca_16: 'Berawan', tinggi_gelombang: '1.5 - 2.5 m', sumber_data: 'BMKG_OTOMATIS', is_manual_override: false, diperbarui_pada: new Date().toISOString() }
    ],
    logBmkg: [
      { id: 'log-1', dibuat_pada: new Date().toISOString(), pemicu: 'CRON_OTOMATIS', status: 'BERHASIL', jumlah_kalurahan: 2, jumlah_destinasi_diperbarui: 4, pesan_ringkas: 'Sinkronisasi simulasi 2 kalurahan berhasil.' }
    ],
    pengguna: [
      { id: 'usr-admin-1', dibuat_pada: new Date().toISOString(), email: 'admin@diy.go.id', nama_lengkap: 'Administrator Dispar DIY', role: 'admin', aktif: true, password_hash: '' },
      { id: 'usr-op-1', dibuat_pada: new Date().toISOString(), email: 'operator@diy.go.id', nama_lengkap: 'Operator Piket Cuaca', role: 'operator', aktif: true, password_hash: '' }
    ]
  };
})() : null;

async function initSupabase() {
  if (IS_PREVIEW) return null;
  if (sb) return sb;
  if (!SUPABASE_URL || SUPABASE_URL.includes('PROJECT_REF_ANDA') || !SUPABASE_ANON_KEY || SUPABASE_ANON_KEY.includes('ANON_PUBLIC_KEY_ANDA')) {
    throw new Error('Kredensial SUPABASE_URL dan SUPABASE_ANON_KEY di app.js belum diisi.');
  }
  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
  sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return sb;
}

function terjemahkanErrorPg(error, konteks = 'operasi database') {
  if (!error) return 'Terjadi kesalahan tidak dikenal.';
  const code = String(error.code || '');
  if (code === '23505') return `Data sudah terdaftar (duplikat) pada ${konteks}. Periksa kolom unik seperti kode adm4 atau email.`;
  if (code === '23503') return `Data tidak dapat dihapus atau disimpan karena masih terhubung dengan data lain (${konteks}).`;
  if (code === '42501') return 'Akses ditolak oleh kebijakan keamanan (RLS). Pastikan Anda sudah login dengan peran yang sesuai.';
  return error.message || `Gagal menjalankan ${konteks}.`;
}

function dapatkanTanggalPublikAktif() {
  const cfg = stateMemori.pengaturan;
  if (!cfg) return tambahHariISO(todayWibISO(), 1);
  if (cfg.mode_tanggal_publik === 'kunci_manual' && cfg.tanggal_publik_aktif) {
    return String(cfg.tanggal_publik_aktif).slice(0, 10);
  }
  if (cfg.mode_tanggal_publik === 'otomatis_hari_ini') {
    return todayWibISO();
  }
  return tambahHariISO(todayWibISO(), 1);
}

function dapatkanOpsiTanggalPublik() {
  const cfg = stateMemori.pengaturan || {};
  const tglDasar = dapatkanTanggalPublikAktif();
  const tglBerikut = tambahHariISO(tglDasar, 1);
  const mode = cfg.mode_tanggal_publik || 'otomatis_besok';

  if (mode === 'otomatis_hari_ini') {
    return [
      { offset: 0, tanggal: tglDasar, label: 'Hari Ini', sub: formatTanggalPendek(tglDasar) },
      { offset: 1, tanggal: tglBerikut, label: 'Besok', sub: formatTanggalPendek(tglBerikut) }
    ];
  }
  if (mode === 'kunci_manual') {
    return [
      { offset: 0, tanggal: tglDasar, label: formatTanggalPendek(tglDasar), sub: 'Hari 1' },
      { offset: 1, tanggal: tglBerikut, label: formatTanggalPendek(tglBerikut), sub: 'Hari 2' }
    ];
  }
  return [
    { offset: 0, tanggal: tglDasar, label: 'Besok', sub: formatTanggalPendek(tglDasar) },
    { offset: 1, tanggal: tglBerikut, label: 'Lusa', sub: formatTanggalPendek(tglBerikut) }
  ];
}

function dapatkanTanggalPublikTerpilih() {
  const opsi = dapatkanOpsiTanggalPublik();
  const idx = stateMemori.offsetHariPublik === 1 ? 1 : 0;
  return opsi[idx].tanggal;
}

function gabungDestinasiKalurahan(destList, kalList) {
  const mapKal = new Map((kalList || []).map(k => [k.id, k]));
  return (destList || []).map(d => {
    const kal = d.master_kalurahan || mapKal.get(d.kalurahan_id) || {};
    return {
      ...d,
      kode_adm4: kal.kode_adm4 || '-',
      nama_kalurahan: kal.nama_kalurahan || '-',
      nama_kecamatan: kal.nama_kecamatan || '-',
      nama_kabupaten: kal.nama_kabupaten || '-',
      kode_perairan_bmkg: kal.kode_perairan_bmkg || ''
    };
  });
}

// --- API DATA LAYER ---
async function muatPengaturanAplikasi() {
  if (IS_PREVIEW) {
    stateMemori.pengaturan = { ...memoriPreview.pengaturan };
    stateMemori.sudahDimuat.pengaturan = true;
    return stateMemori.pengaturan;
  }
  await initSupabase();
  const { data, error } = await sb
    .from('pengaturan_aplikasi')
    .select('*')
    .eq('kunci_konfigurasi', 'utama')
    .maybeSingle();
  if (error) throw new Error(terjemahkanErrorPg(error, 'pengaturan aplikasi'));
  const defaultCfg = {
    kunci_konfigurasi: 'utama',
    judul_utama: 'Prakiraan Cuaca Di Kawasan Destinasi DIY',
    sub_judul: 'Dinas Pariwisata Daerah Istimewa Yogyakarta',
    mode_tanggal_publik: 'otomatis_besok',
    tanggal_publik_aktif: tambahHariISO(todayWibISO(), 1),
    periode_mulai: todayWibISO(),
    periode_selesai: tambahHariISO(todayWibISO(), 2),
    sinkron_bmkg_otomatis: true,
    jam_sinkron_1: '05:30',
    jam_sinkron_2: '17:30'
  };
  stateMemori.pengaturan = data
    ? { ...defaultCfg, ...data, jam_sinkron_1: data.jam_sinkron_1 || '05:30', jam_sinkron_2: data.jam_sinkron_2 ?? '17:30' }
    : defaultCfg;
  stateMemori.sudahDimuat.pengaturan = true;
  return stateMemori.pengaturan;
}

async function simpanPengaturanAplikasi(payload) {
  if (IS_PREVIEW) {
    memoriPreview.pengaturan = { ...memoriPreview.pengaturan, ...payload, diperbarui_pada: new Date().toISOString() };
    stateMemori.pengaturan = { ...memoriPreview.pengaturan };
    return stateMemori.pengaturan;
  }
  await initSupabase();
  const prev = stateMemori.pengaturan || {};
  const row = {
    kunci_konfigurasi: 'utama',
    judul_utama: prev.judul_utama || 'Prakiraan Cuaca Di Kawasan Destinasi DIY',
    sub_judul: prev.sub_judul || 'Dinas Pariwisata Daerah Istimewa Yogyakarta',
    mode_tanggal_publik: prev.mode_tanggal_publik || 'otomatis_besok',
    tanggal_publik_aktif: prev.tanggal_publik_aktif || null,
    periode_mulai: prev.periode_mulai || null,
    periode_selesai: prev.periode_selesai || null,
    sinkron_bmkg_otomatis: prev.sinkron_bmkg_otomatis !== false,
    jam_sinkron_1: prev.jam_sinkron_1 || '05:30',
    jam_sinkron_2: prev.jam_sinkron_2 || null,
    ...payload,
    diperbarui_pada: new Date().toISOString()
  };
  const { data, error } = await sb
    .from('pengaturan_aplikasi')
    .upsert(row, { onConflict: 'kunci_konfigurasi' })
    .select()
    .single();
  if (error) throw new Error(terjemahkanErrorPg(error, 'pengaturan aplikasi'));
  stateMemori.pengaturan = data;
  return data;
}

async function muatMasterKalurahan() {
  if (IS_PREVIEW) {
    stateMemori.kalurahan = memoriPreview.kalurahan.map(k => ({ ...k }));
    return stateMemori.kalurahan;
  }
  await initSupabase();
  const { data, error } = await sb
    .from('master_kalurahan')
    .select('*')
    .order('nama_kabupaten', { ascending: true })
    .order('nama_kecamatan', { ascending: true })
    .order('nama_kalurahan', { ascending: true });
  if (error) throw new Error(terjemahkanErrorPg(error, 'master kalurahan'));
  stateMemori.kalurahan = data || [];
  return stateMemori.kalurahan;
}

async function muatMasterDestinasi(hanyaPublik = false) {
  if (IS_PREVIEW) {
    const list = memoriPreview.destinasi
      .filter(d => !hanyaPublik || d.tampil_publik)
      .sort((a, b) => (a.urutan_tampil || 0) - (b.urutan_tampil || 0));
    const hasil = gabungDestinasiKalurahan(list, memoriPreview.kalurahan);
    if (!hanyaPublik) stateMemori.destinasi = hasil;
    return hasil;
  }
  await initSupabase();
  let q = sb
    .from('destinasi_wisata')
    .select('*, master_kalurahan(id, kode_adm4, nama_kalurahan, nama_kecamatan, nama_kabupaten, kode_perairan_bmkg)')
    .order('urutan_tampil', { ascending: true })
    .order('nama_destinasi', { ascending: true });
  if (hanyaPublik) q = q.eq('tampil_publik', true);
  const { data, error } = await q;
  if (error) throw new Error(terjemahkanErrorPg(error, 'master destinasi'));
  const hasil = gabungDestinasiKalurahan(data || [], stateMemori.kalurahan);
  if (!hanyaPublik) stateMemori.destinasi = hasil;
  return hasil;
}

async function muatPrakiraanByTanggal(tanggalISO, hanyaPublik = true) {
  const destList = await muatMasterDestinasi(hanyaPublik);
  if (IS_PREVIEW) {
    const prkList = memoriPreview.prakiraan.filter(p => p.tanggal_prakiraan === tanggalISO);
    const mapPrk = new Map(prkList.map(p => [p.destinasi_id, p]));
    return destList.map(d => {
      const p = mapPrk.get(d.id) || {};
      return {
        ...d,
        prakiraan_id: p.id || null,
        tanggal_prakiraan: tanggalISO,
        cuaca_08: p.cuaca_08 || '-',
        cuaca_12: p.cuaca_12 || '-',
        cuaca_16: p.cuaca_16 || '-',
        tinggi_gelombang: d.is_pantai ? (p.tinggi_gelombang || '') : '-',
        sumber_data: p.sumber_data || 'BMKG_OTOMATIS',
        is_manual_override: Boolean(p.is_manual_override),
        diperbarui_pada: p.diperbarui_pada || ''
      };
    });
  }
  await initSupabase();
  const { data, error } = await sb
    .from('prakiraan_cuaca_destinasi')
    .select('*')
    .eq('tanggal_prakiraan', tanggalISO);
  if (error) throw new Error(terjemahkanErrorPg(error, 'prakiraan cuaca'));
  const mapPrk = new Map((data || []).map(p => [p.destinasi_id, p]));
  return destList.map(d => {
    const p = mapPrk.get(d.id) || {};
    return {
      ...d,
      prakiraan_id: p.id || null,
      tanggal_prakiraan: tanggalISO,
      cuaca_08: p.cuaca_08 || '-',
      cuaca_12: p.cuaca_12 || '-',
      cuaca_16: p.cuaca_16 || '-',
      tinggi_gelombang: d.is_pantai ? (p.tinggi_gelombang || '') : '-',
      sumber_data: p.sumber_data || 'BMKG_OTOMATIS',
      is_manual_override: Boolean(p.is_manual_override),
      diperbarui_pada: p.diperbarui_pada || ''
    };
  });
}

async function muatDataSlideshow(daftarTanggal, filterKabupaten) {
  const destList = (await muatMasterDestinasi(true)).filter(d =>
    filterKabupaten === 'Semua' || teks(d.nama_kabupaten) === teks(filterKabupaten)
  );
  if (destList.length === 0) return [];

  let semuaPrk = [];
  if (IS_PREVIEW) {
    semuaPrk = memoriPreview.prakiraan.filter(p => daftarTanggal.includes(p.tanggal_prakiraan));
  } else {
    await initSupabase();
    const { data, error } = await sb
      .from('prakiraan_cuaca_destinasi')
      .select('*')
      .in('tanggal_prakiraan', daftarTanggal);
    if (error) throw new Error(terjemahkanErrorPg(error, 'data slideshow'));
    semuaPrk = data || [];
  }

  return daftarTanggal.map(tgl => {
    const mapPrk = new Map(semuaPrk.filter(p => p.tanggal_prakiraan === tgl).map(p => [p.destinasi_id, p]));
    const items = destList.map(d => {
      const p = mapPrk.get(d.id) || {};
      return {
        ...d,
        cuaca_08: p.cuaca_08 || '-',
        cuaca_12: p.cuaca_12 || '-',
        cuaca_16: p.cuaca_16 || '-',
        tinggi_gelombang: d.is_pantai ? (p.tinggi_gelombang || '') : '-'
      };
    });
    return { tanggal: tgl, data: items };
  });
}

async function simpanKalurahan(payload, idEdit = null) {
  if (IS_PREVIEW) {
    const duplikat = memoriPreview.kalurahan.find(k => k.kode_adm4 === payload.kode_adm4 && k.id !== idEdit);
    if (duplikat) throw new Error('Kode adm4 tersebut sudah terdaftar.');
    if (idEdit) {
      const idx = memoriPreview.kalurahan.findIndex(k => k.id === idEdit);
      if (idx > -1) memoriPreview.kalurahan[idx] = { ...memoriPreview.kalurahan[idx], ...payload };
    } else {
      memoriPreview.kalurahan.push({ id: buatUuid(), dibuat_pada: new Date().toISOString(), ...payload });
    }
    return true;
  }
  await initSupabase();
  if (idEdit) {
    const { error } = await sb.from('master_kalurahan').update(payload).eq('id', idEdit);
    if (error) throw new Error(terjemahkanErrorPg(error, 'ubah kalurahan'));
  } else {
    const { error } = await sb.from('master_kalurahan').insert(payload);
    if (error) throw new Error(terjemahkanErrorPg(error, 'tambah kalurahan'));
  }
  return true;
}

async function imporMassalKalurahan(daftarBaris) {
  if (!daftarBaris.length) throw new Error('Tidak ada baris kalurahan valid untuk diimpor.');
  if (IS_PREVIEW) {
    let masuk = 0;
    daftarBaris.forEach(item => {
      const idx = memoriPreview.kalurahan.findIndex(k => k.kode_adm4 === item.kode_adm4);
      if (idx > -1) memoriPreview.kalurahan[idx] = { ...memoriPreview.kalurahan[idx], ...item };
      else memoriPreview.kalurahan.push({ id: buatUuid(), dibuat_pada: new Date().toISOString(), ...item });
      masuk++;
    });
    return masuk;
  }
  await initSupabase();
  const { error } = await sb.from('master_kalurahan').upsert(daftarBaris, { onConflict: 'kode_adm4' });
  if (error) throw new Error(terjemahkanErrorPg(error, 'impor massal kalurahan'));
  return daftarBaris.length;
}

async function hapusKalurahan(id) {
  if (IS_PREVIEW) {
    const dipakai = memoriPreview.destinasi.some(d => d.kalurahan_id === id);
    if (dipakai) throw new Error('Kalurahan tidak dapat dihapus karena masih dipakai oleh destinasi wisata.');
    memoriPreview.kalurahan = memoriPreview.kalurahan.filter(k => k.id !== id);
    return true;
  }
  await initSupabase();
  const { error } = await sb.from('master_kalurahan').delete().eq('id', id);
  if (error) throw new Error(terjemahkanErrorPg(error, 'hapus kalurahan'));
  return true;
}

async function simpanDestinasi(payload, idEdit = null) {
  if (IS_PREVIEW) {
    if (idEdit) {
      const idx = memoriPreview.destinasi.findIndex(d => d.id === idEdit);
      if (idx > -1) memoriPreview.destinasi[idx] = { ...memoriPreview.destinasi[idx], ...payload };
    } else {
      memoriPreview.destinasi.push({ id: buatUuid(), dibuat_pada: new Date().toISOString(), ...payload });
    }
    return true;
  }
  await initSupabase();
  if (idEdit) {
    const { error } = await sb.from('destinasi_wisata').update(payload).eq('id', idEdit);
    if (error) throw new Error(terjemahkanErrorPg(error, 'ubah destinasi'));
  } else {
    const { error } = await sb.from('destinasi_wisata').insert(payload);
    if (error) throw new Error(terjemahkanErrorPg(error, 'tambah destinasi'));
  }
  return true;
}

async function hapusDestinasi(id) {
  if (IS_PREVIEW) {
    memoriPreview.destinasi = memoriPreview.destinasi.filter(d => d.id !== id);
    memoriPreview.prakiraan = memoriPreview.prakiraan.filter(p => p.destinasi_id !== id);
    return true;
  }
  await initSupabase();
  const { error } = await sb.from('destinasi_wisata').delete().eq('id', id);
  if (error) throw new Error(terjemahkanErrorPg(error, 'hapus destinasi'));
  return true;
}

async function simpanPrakiraanMassal(tanggalISO, rowsPayload) {
  const nowIso = new Date().toISOString();
  const userId = stateMemori.user ? stateMemori.user.id : null;
  if (IS_PREVIEW) {
    rowsPayload.forEach(item => {
      const idx = memoriPreview.prakiraan.findIndex(p => p.destinasi_id === item.destinasi_id && p.tanggal_prakiraan === tanggalISO);
      const baris = {
        id: idx > -1 ? memoriPreview.prakiraan[idx].id : buatUuid(),
        dibuat_pada: idx > -1 ? memoriPreview.prakiraan[idx].dibuat_pada : nowIso,
        destinasi_id: item.destinasi_id,
        tanggal_prakiraan: tanggalISO,
        cuaca_08: item.cuaca_08,
        cuaca_12: item.cuaca_12,
        cuaca_16: item.cuaca_16,
        tinggi_gelombang: item.tinggi_gelombang,
        sumber_data: item.is_manual_override ? 'MANUAL_OVERRIDE' : 'BMKG_OTOMATIS',
        is_manual_override: item.is_manual_override,
        diperbarui_oleh: userId,
        diperbarui_pada: nowIso
      };
      if (idx > -1) memoriPreview.prakiraan[idx] = baris;
      else memoriPreview.prakiraan.push(baris);
    });
    return true;
  }
  await initSupabase();
  const upsertRows = rowsPayload.map(item => ({
    destinasi_id: item.destinasi_id,
    tanggal_prakiraan: tanggalISO,
    cuaca_08: item.cuaca_08,
    cuaca_12: item.cuaca_12,
    cuaca_16: item.cuaca_16,
    tinggi_gelombang: item.tinggi_gelombang,
    sumber_data: item.is_manual_override ? 'MANUAL_OVERRIDE' : 'BMKG_OTOMATIS',
    is_manual_override: item.is_manual_override,
    diperbarui_oleh: userId,
    diperbarui_pada: nowIso
  }));
  const { error } = await sb
    .from('prakiraan_cuaca_destinasi')
    .upsert(upsertRows, { onConflict: 'destinasi_id,tanggal_prakiraan' });
  if (error) throw new Error(terjemahkanErrorPg(error, 'simpan prakiraan cuaca'));
  return true;
}

async function resetOverrideKeBmkg(destinasiObj, tanggalISO) {
  const nowIso = new Date().toISOString();
  if (IS_PREVIEW) {
    const ck = memoriPreview.cuacaKalurahan.find(c => c.kalurahan_id === destinasiObj.kalurahan_id && c.tanggal_prakiraan === tanggalISO);
    const idx = memoriPreview.prakiraan.findIndex(p => p.destinasi_id === destinasiObj.id && p.tanggal_prakiraan === tanggalISO);
    const baru = {
      id: idx > -1 ? memoriPreview.prakiraan[idx].id : buatUuid(),
      dibuat_pada: nowIso,
      destinasi_id: destinasiObj.id,
      tanggal_prakiraan: tanggalISO,
      cuaca_08: ck ? ck.cuaca_08 : '-',
      cuaca_12: ck ? ck.cuaca_12 : '-',
      cuaca_16: ck ? ck.cuaca_16 : '-',
      tinggi_gelombang: destinasiObj.is_pantai ? (ck ? ck.tinggi_gelombang_bmkg || '' : '') : '-',
      sumber_data: 'BMKG_OTOMATIS',
      is_manual_override: false,
      diperbarui_pada: nowIso
    };
    if (idx > -1) memoriPreview.prakiraan[idx] = baru;
    else memoriPreview.prakiraan.push(baru);
    return true;
  }
  await initSupabase();
  const { data: ck, error: errCk } = await sb
    .from('cuaca_kalurahan_bmkg')
    .select('*')
    .eq('kalurahan_id', destinasiObj.kalurahan_id)
    .eq('tanggal_prakiraan', tanggalISO)
    .maybeSingle();
  if (errCk) throw new Error(terjemahkanErrorPg(errCk, 'baca cache cuaca BMKG'));
  const payload = {
    destinasi_id: destinasiObj.id,
    tanggal_prakiraan: tanggalISO,
    cuaca_08: ck ? ck.cuaca_08 : '-',
    cuaca_12: ck ? ck.cuaca_12 : '-',
    cuaca_16: ck ? ck.cuaca_16 : '-',
    tinggi_gelombang: destinasiObj.is_pantai ? (ck && ck.tinggi_gelombang_bmkg ? ck.tinggi_gelombang_bmkg : '') : '-',
    sumber_data: 'BMKG_OTOMATIS',
    is_manual_override: false,
    diperbarui_oleh: stateMemori.user ? stateMemori.user.id : null,
    diperbarui_pada: nowIso
  };
  const { error } = await sb
    .from('prakiraan_cuaca_destinasi')
    .upsert(payload, { onConflict: 'destinasi_id,tanggal_prakiraan' });
  if (error) throw new Error(terjemahkanErrorPg(error, 'reset override ke BMKG'));
  return true;
}

async function muatLogSinkronisasi() {
  if (IS_PREVIEW) {
    stateMemori.logBmkg = [...memoriPreview.logBmkg].sort((a, b) => b.dibuat_pada.localeCompare(a.dibuat_pada));
    return stateMemori.logBmkg;
  }
  await initSupabase();
  const { data, error } = await sb
    .from('log_sinkronisasi_bmkg')
    .select('*')
    .order('dibuat_pada', { ascending: false })
    .limit(100);
  if (error) throw new Error(terjemahkanErrorPg(error, 'riwayat sinkronisasi BMKG'));
  stateMemori.logBmkg = data || [];
  return stateMemori.logBmkg;
}

async function muatPengguna() {
  if (IS_PREVIEW) {
    stateMemori.pengguna = memoriPreview.pengguna.map(u => ({ ...u }));
    return stateMemori.pengguna;
  }
  await initSupabase();
  const { data, error } = await sb
    .from('pengguna')
    .select('id, dibuat_pada, email, nama_lengkap, role, aktif')
    .order('dibuat_pada', { ascending: false })
    .limit(100);
  if (error) throw new Error(terjemahkanErrorPg(error, 'daftar pengguna'));
  stateMemori.pengguna = data || [];
  return stateMemori.pengguna;
}

// Helper Normalisasi Deskripsi Cuaca API BMKG ke 13 Opsi Resmi
function normalisasiCuacaBmkg(desc) {
  const s = teks(desc || '');
  if (!s || s === '-') return '-';
  if (s.includes('petir') || s.includes('kilat')) return 'Hujan Petir';
  if (s.includes('sangat lebat') || s.includes('lebat')) return 'Hujan Lebat';
  if (s.includes('sedang')) return 'Hujan Sedang';
  if (s.includes('lokal')) return 'Hujan Lokal';
  if (s.includes('hujan') || s.includes('gerimis')) return 'Hujan Ringan';
  if (s.includes('cerah berawan')) return 'Cerah Berawan';
  if (s.includes('cerah')) return 'Cerah';
  if (s.includes('berawan tebal') || s.includes('mendung')) return 'Berawan Tebal';
  if (s.includes('berawan')) return 'Berawan';
  if (s.includes('udara kabur')) return 'Udara Kabur';
  if (s.includes('asap')) return 'Asap';
  if (s.includes('kabut')) return 'Kabut';
  return 'Berawan';
}

function petakanSlotHarianBmkg(slots) {
  // Grup per tanggal YYYY-MM-DD dan ambil jam terdekat untuk 08.00, 12.00, 16.00 WIB
  const perHari = {};
  (slots || []).forEach(item => {
    const dtStr = String(item.local_datetime || item.datetime || '');
    const tgl = dtStr.slice(0, 10);
    const jam = parseInt(dtStr.slice(11, 13), 10);
    if (!tgl || Number.isNaN(jam)) return;
    if (!perHari[tgl]) perHari[tgl] = { items: [] };
    perHari[tgl].items.push({ jam, desc: normalisasiCuacaBmkg(item.weather_desc), suhu: Number(item.t) });
  });

  const pilihSlot = (arr, targetJam) => {
    if (!arr.length) return '-';
    let best = arr[0];
    let minDiff = Math.abs(arr[0].jam - targetJam);
    for (let i = 1; i < arr.length; i++) {
      const diff = Math.abs(arr[i].jam - targetJam);
      if (diff < minDiff) { best = arr[i]; minDiff = diff; }
    }
    return best.desc;
  };

  return Object.keys(perHari).sort().map(tgl => {
    const arr = perHari[tgl].items;
    const suhus = arr.map(x => x.suhu).filter(n => !Number.isNaN(n));
    return {
      tanggal_prakiraan: tgl,
      cuaca_08: pilihSlot(arr, 8),
      cuaca_12: pilihSlot(arr, 12),
      cuaca_16: pilihSlot(arr, 16),
      suhu_min: suhus.length ? Math.min(...suhus) : null,
      suhu_max: suhus.length ? Math.max(...suhus) : null
    };
  });
}

async function ambilJsonBmkgDenganRetry(kodeAdm4, maksCoba = 3) {
  const url = `https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4=${encodeURIComponent(kodeAdm4)}`;
  let errorTerakhir = null;
  for (let coba = 1; coba <= maksCoba; coba++) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 12000) : null;
    try {
      const resp = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
      if (timer) clearTimeout(timer);
      if (resp.status === 429 || resp.status >= 500) {
        throw new Error(`HTTP ${resp.status} (pembatasan server BMKG)`);
      }
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      return await resp.json();
    } catch (e) {
      if (timer) clearTimeout(timer);
      errorTerakhir = e && e.name === 'AbortError' ? new Error('Timeout 12 detik') : e;
      if (coba < maksCoba) {
        const jedaMs = 2500 * Math.pow(2, coba - 1);
        await new Promise(r => setTimeout(r, jedaMs));
      }
    }
  }
  throw errorTerakhir || new Error('Gagal mengambil data BMKG');
}

async function prosesSatuKalurahanBmkg(itemKal, nowIso) {
  const json = await ambilJsonBmkgDenganRetry(itemKal.kode_adm4, 3);
  const blokCuaca = json && json.data && json.data[0] && Array.isArray(json.data[0].cuaca)
    ? json.data[0].cuaca.flat()
    : [];
  const harian = petakanSlotHarianBmkg(blokCuaca);
  if (!harian.length) throw new Error('Data slot BMKG kosong');

  const ckRows = harian.map(h => ({
    kalurahan_id: itemKal.kalurahan_id,
    tanggal_prakiraan: h.tanggal_prakiraan,
    cuaca_08: h.cuaca_08,
    cuaca_12: h.cuaca_12,
    cuaca_16: h.cuaca_16,
    suhu_min: h.suhu_min,
    suhu_max: h.suhu_max,
    waktu_tarik_bmkg: nowIso
  }));
  const { error: errCk } = await sb.from('cuaca_kalurahan_bmkg').upsert(ckRows, { onConflict: 'kalurahan_id,tanggal_prakiraan' });
  if (errCk) throw new Error(terjemahkanErrorPg(errCk, 'cache kalurahan BMKG'));

  // Cek baris override agar tidak tertimpa
  const destIds = itemKal.destinasi.map(d => d.id);
  const tglList = harian.map(h => h.tanggal_prakiraan);
  const { data: eksisting, error: errEks } = await sb
    .from('prakiraan_cuaca_destinasi')
    .select('destinasi_id, tanggal_prakiraan, is_manual_override, tinggi_gelombang')
    .in('destinasi_id', destIds)
    .in('tanggal_prakiraan', tglList);
  if (errEks) throw new Error(terjemahkanErrorPg(errEks, 'cek override cuaca'));

  const mapEks = new Map((eksisting || []).map(e => [`${e.destinasi_id}|${e.tanggal_prakiraan}`, e]));
  const prkUpsert = [];

  itemKal.destinasi.forEach(dest => {
    harian.forEach(h => {
      const prev = mapEks.get(`${dest.id}|${h.tanggal_prakiraan}`);
      if (prev && prev.is_manual_override) return;
      prkUpsert.push({
        destinasi_id: dest.id,
        tanggal_prakiraan: h.tanggal_prakiraan,
        cuaca_08: h.cuaca_08,
        cuaca_12: h.cuaca_12,
        cuaca_16: h.cuaca_16,
        tinggi_gelombang: dest.is_pantai ? (prev ? prev.tinggi_gelombang || '' : '') : '-',
        sumber_data: 'BMKG_OTOMATIS',
        is_manual_override: false,
        diperbarui_oleh: stateMemori.user ? stateMemori.user.id : null,
        diperbarui_pada: nowIso
      });
    });
  });

  if (prkUpsert.length) {
    const { error: errPrk } = await sb.from('prakiraan_cuaca_destinasi').upsert(prkUpsert, { onConflict: 'destinasi_id,tanggal_prakiraan' });
    if (errPrk) throw new Error(terjemahkanErrorPg(errPrk, 'simpan prakiraan BMKG'));
  }
  return prkUpsert.length;
}

async function eksekusiSinkronisasiBmkg(onProgress = null, pemicu = 'MANUAL_ADMIN') {
  const nowIso = new Date().toISOString();

  if (IS_PREVIEW) {
    await new Promise(r => setTimeout(r, 700));
    const hariIni = todayWibISO();
    const variasi = ['Cerah', 'Cerah Berawan', 'Berawan', 'Hujan Ringan', 'Hujan Petir'];
    const destAktif = memoriPreview.destinasi.filter(d => d.tampil_publik);
    const kalUnik = [...new Set(destAktif.map(d => d.kalurahan_id))];
    let countUpdate = 0;

    kalUnik.forEach((kid, idx) => {
      const c08 = variasi[idx % variasi.length];
      const c12 = variasi[(idx + 1) % variasi.length];
      const c16 = variasi[(idx + 2) % variasi.length];
      const idxCk = memoriPreview.cuacaKalurahan.findIndex(c => c.kalurahan_id === kid && c.tanggal_prakiraan === hariIni);
      const ckBaru = { id: idxCk > -1 ? memoriPreview.cuacaKalurahan[idxCk].id : buatUuid(), kalurahan_id: kid, tanggal_prakiraan: hariIni, cuaca_08: c08, cuaca_12: c12, cuaca_16: c16, tinggi_gelombang_bmkg: '1.5 - 2.5 m', suhu_min: 24, suhu_max: 31, waktu_tarik_bmkg: nowIso };
      if (idxCk > -1) memoriPreview.cuacaKalurahan[idxCk] = ckBaru;
      else memoriPreview.cuacaKalurahan.push(ckBaru);

      destAktif.filter(d => d.kalurahan_id === kid).forEach(d => {
        const idxP = memoriPreview.prakiraan.findIndex(p => p.destinasi_id === d.id && p.tanggal_prakiraan === hariIni);
        if (idxP > -1 && memoriPreview.prakiraan[idxP].is_manual_override) return;
        const pBaru = {
          id: idxP > -1 ? memoriPreview.prakiraan[idxP].id : buatUuid(),
          dibuat_pada: nowIso,
          destinasi_id: d.id,
          tanggal_prakiraan: hariIni,
          cuaca_08: c08,
          cuaca_12: c12,
          cuaca_16: c16,
          tinggi_gelombang: d.is_pantai ? '1.5 - 2.5 m' : '-',
          sumber_data: 'BMKG_OTOMATIS',
          is_manual_override: false,
          diperbarui_pada: nowIso
        };
        if (idxP > -1) memoriPreview.prakiraan[idxP] = pBaru;
        else memoriPreview.prakiraan.push(pBaru);
        countUpdate++;
      });
    });

    memoriPreview.logBmkg.unshift({
      id: buatUuid(),
      dibuat_pada: nowIso,
      pemicu: 'MANUAL_ADMIN',
      status: 'BERHASIL',
      jumlah_kalurahan: kalUnik.length,
      jumlah_destinasi_diperbarui: countUpdate,
      pesan_ringkas: `Simulasi tarik BMKG selesai (${kalUnik.length} kalurahan, ${countUpdate} destinasi).`
    });
    return { jumlah_kalurahan: kalUnik.length, total_kalurahan: kalUnik.length, gagal_kalurahan: 0, jumlah_destinasi_diperbarui: countUpdate, mode: 'preview' };
  }

  await initSupabase();

  // 1. Prioritas utama: Panggil Supabase Edge Function 'sync-bmkg' (server-side, bebas CORS browser)
  try {
    if (typeof onProgress === 'function') onProgress('Menghubungi server sync-bmkg...');
    const { data, error } = await sb.functions.invoke('sync-bmkg', {
      body: {
        pemicu: pemicu || 'MANUAL_ADMIN',
        user_id: stateMemori.user ? stateMemori.user.id : null,
        force: true
      }
    });
    if (!error && data && typeof data.jumlah_kalurahan === 'number') {
      if (data.status === 'GAGAL') {
        throw new Error(data.pesan_ringkas || 'Sinkronisasi server BMKG gagal.');
      }
      return {
        jumlah_kalurahan: data.jumlah_kalurahan || 0,
        total_kalurahan: data.total_kalurahan || data.jumlah_kalurahan || 0,
        gagal_kalurahan: data.gagal_kalurahan || 0,
        jumlah_destinasi_diperbarui: data.jumlah_destinasi_diperbarui || 0,
        pesan_ringkas: data.pesan_ringkas || '',
        mode: 'edge_function'
      };
    }
  } catch (edgeErr) {
    if (edgeErr && edgeErr.message && edgeErr.message.includes('Sinkronisasi server BMKG gagal')) {
      throw edgeErr;
    }
  }

  // 2. Fallback langsung dari browser ke API Terbuka BMKG adm4 (jeda aman anti-rate-limit + auto-retry + putaran ulang)
  const destAktif = await muatMasterDestinasi(true);
  if (!destAktif.length) throw new Error('Belum ada destinasi aktif (tampil_publik) untuk ditarik data BMKG-nya.');

  const kalMap = new Map();
  destAktif.forEach(d => {
    if (d.kalurahan_id && d.kode_adm4 && d.kode_adm4 !== '-') {
      if (!kalMap.has(d.kalurahan_id)) {
        kalMap.set(d.kalurahan_id, {
          kalurahan_id: d.kalurahan_id,
          kode_adm4: d.kode_adm4,
          kode_perairan_bmkg: d.kode_perairan_bmkg || '',
          destinasi: []
        });
      }
      kalMap.get(d.kalurahan_id).destinasi.push(d);
    }
  });

  const daftarKal = Array.from(kalMap.values());
  let suksesKal = 0;
  let totalDestDiperbarui = 0;
  const gagalPutaran1 = [];

  for (let i = 0; i < daftarKal.length; i++) {
    const itemKal = daftarKal[i];
    if (typeof onProgress === 'function') onProgress(`Menarik BMKG (${i + 1}/${daftarKal.length})...`);
    try {
      totalDestDiperbarui += await prosesSatuKalurahanBmkg(itemKal, nowIso);
      suksesKal++;
    } catch (e) {
      gagalPutaran1.push({ itemKal, pesan: e.message });
    }
    // Jeda 1.5 detik antar adm4 agar tidak memicu burst rate-limit server BMKG
    if (i < daftarKal.length - 1) await new Promise(r => setTimeout(r, 1500));
  }

  // Putaran ulang otomatis (Second Pass) khusus kalurahan yang sempat terkena batas akses
  const catatanGalat = [];
  let gagalAkhir = 0;
  if (gagalPutaran1.length > 0) {
    if (typeof onProgress === 'function') onProgress(`Jeda ulang ${gagalPutaran1.length} kalurahan...`);
    await new Promise(r => setTimeout(r, 4000));
    for (let j = 0; j < gagalPutaran1.length; j++) {
      const { itemKal } = gagalPutaran1[j];
      if (typeof onProgress === 'function') onProgress(`Ulang BMKG (${j + 1}/${gagalPutaran1.length})...`);
      try {
        totalDestDiperbarui += await prosesSatuKalurahanBmkg(itemKal, nowIso);
        suksesKal++;
      } catch (e) {
        gagalAkhir++;
        catatanGalat.push(`${itemKal.kode_adm4}: ${e.message}`);
      }
      if (j < gagalPutaran1.length - 1) await new Promise(r => setTimeout(r, 2000));
    }
  }

  const statusLog = gagalAkhir === 0 ? 'BERHASIL' : (suksesKal > 0 ? 'SEBAGIAN_GAGAL' : 'GAGAL');
  const pesanRingkas = gagalAkhir === 0
    ? `Sinkronisasi browser berhasil untuk ${suksesKal} kalurahan (${totalDestDiperbarui} baris prakiraan).`
    : `Berhasil ${suksesKal}, gagal ${gagalAkhir} (Fallback Browser — deploy Edge Function sync-bmkg untuk bebas CORS). Gagal: ${catatanGalat.join('; ')}`;

  await sb.from('log_sinkronisasi_bmkg').insert({
    pemicu: pemicu || 'MANUAL_ADMIN',
    status: statusLog,
    jumlah_kalurahan: suksesKal,
    jumlah_destinasi_diperbarui: totalDestDiperbarui,
    pesan_ringkas: pesanRingkas,
    dieksekusi_oleh: stateMemori.user ? stateMemori.user.id : null
  });

  if (statusLog === 'GAGAL') throw new Error(pesanRingkas);
  return {
    jumlah_kalurahan: suksesKal,
    total_kalurahan: daftarKal.length,
    gagal_kalurahan: gagalAkhir,
    jumlah_destinasi_diperbarui: totalDestDiperbarui,
    mode: 'direct_bmkg'
  };
}
// ===== AKHIR BLOK: DNC_DATA_LAYER =====

// ===== BLOK: DNC_AUTH =====
let peranLoginTerpilih = 'admin';

function renderBannerPreview() {
  const slotLogin = $('dnc-preview-login-slot');
  const slotApp = $('dnc-preview-app-slot');
  if (!IS_PREVIEW) {
    if (slotLogin) slotLogin.innerHTML = '';
    if (slotApp) slotApp.innerHTML = '';
    return;
  }
  if (slotLogin) {
    slotLogin.innerHTML = `
      <div class="dnc-preview-banner">
        <div><strong>Mode Preview Aktif:</strong> Simulasi tanpa koneksi Supabase.<br>
        Admin: <code>admin@diy.go.id</code> / <code>admin123</code> &bull; Operator: <code>operator@diy.go.id</code> / <code>operator123</code></div>
      </div>`;
  }
  if (slotApp) {
    slotApp.innerHTML = `
      <div class="dnc-preview-banner">
        <div><strong>Mode Preview:</strong> Aplikasi berjalan dengan data simulasi lokal sementara. Ubah <code>IS_PREVIEW = false</code> di <code>app.js</code> saat deploy produksi Supabase.</div>
      </div>`;
  }
}

function setTabPeranLogin(role) {
  peranLoginTerpilih = role;
  $('dnc-tab-role-admin').classList.toggle('aktif', role === 'admin');
  $('dnc-tab-role-operator').classList.toggle('aktif', role === 'operator');
  $('dnc-label-login-id').textContent = role === 'admin' ? 'Email Administrator' : 'Email / Username Operator';
  $('dnc-login-email').placeholder = role === 'admin' ? 'admin@pariwisata.jogjaprov.go.id' : 'operator@pariwisata.jogjaprov.go.id';
}

function bukaHalamanLogin() {
  if (stateMemori.user) {
    pindahMenu('DNC-M3');
    return;
  }
  $('dnc-shell-utama').classList.add('dnc-disembunyikan');
  $('dnc-halaman-login').classList.remove('dnc-disembunyikan');
  $('dnc-login-email').focus();
}

function tutupHalamanLogin() {
  $('dnc-halaman-login').classList.add('dnc-disembunyikan');
  $('dnc-shell-utama').classList.remove('dnc-disembunyikan');
}

function terapkanStatusSesiUI() {
  const user = stateMemori.user;
  const isLogin = Boolean(user);
  const isAdmin = isLogin && user.role === 'admin';

  $('dnc-admin-strip').classList.toggle('dnc-disembunyikan', !isLogin);
  $('dnc-bilah-atas-hp').classList.toggle('dnc-disembunyikan', !isLogin);
  $('dnc-tabbar-hp').classList.toggle('dnc-disembunyikan', !isLogin);
  document.body.classList.toggle('dnc-mode-admin-hp', isLogin);

  if (isLogin) {
    $('dnc-admin-user-label').textContent = user.nama_lengkap || user.email;
    $('dnc-admin-role-pill').textContent = user.role === 'admin' ? 'ADMINISTRATOR' : 'OPERATOR';
    $('dnc-hp-nama-user').textContent = user.nama_lengkap || user.email;
  }

  document.querySelectorAll('[data-admin-only="true"]').forEach(el => {
    el.classList.toggle('dnc-disembunyikan', !isAdmin);
  });
}

async function prosesLogin(e) {
  e.preventDefault();
  const email = $('dnc-login-email').value.trim().toLowerCase();
  const password = $('dnc-login-password').value;
  if (!email || !password) {
    tampilkanToast('Email dan kata sandi wajib diisi.', 'warning');
    return;
  }

  const btn = $('dnc-btn-submit-login');
  await denganLoading(btn, 'Memverifikasi...', async () => {
    if (IS_PREVIEW) {
      if (peranLoginTerpilih === 'admin' && email === 'admin@diy.go.id' && password === 'admin123') {
        stateMemori.user = { ...memoriPreview.pengguna[0] };
      } else if (peranLoginTerpilih === 'operator' && email === 'operator@diy.go.id' && password === 'operator123') {
        stateMemori.user = { ...memoriPreview.pengguna[1] };
      } else {
        throw new Error('Kredensial preview tidak cocok. Cek petunjuk login di kotak Mode Preview.');
      }
      tutupHalamanLogin();
      terapkanStatusSesiUI();
      tampilkanToast(`Selamat datang, ${stateMemori.user.nama_lengkap}.`, 'success');
      await pindahMenu('DNC-M3');
      return;
    }

    await initSupabase();

    if (peranLoginTerpilih === 'admin') {
      // Admin: Login murni via Supabase Authentication
      const { data: authData, error: authErr } = await sb.auth.signInWithPassword({ email, password });
      if (authErr) throw new Error('Email atau kata sandi Administrator salah.');

      const { data: profil, error: profErr } = await sb
        .from('pengguna')
        .select('id, email, nama_lengkap, role, aktif')
        .eq('id', authData.user.id)
        .maybeSingle();

      if (profErr) throw new Error(terjemahkanErrorPg(profErr, 'verifikasi profil admin'));
      if (profil && !profil.aktif) {
        await sb.auth.signOut();
        throw new Error('Akun Administrator Anda sedang dinonaktifkan.');
      }

      stateMemori.user = profil || {
        id: authData.user.id,
        email: authData.user.email,
        nama_lengkap: authData.user.email.split('@')[0],
        role: 'admin',
        aktif: true
      };
    } else {
      // Operator (Non-Admin): Validasi hash SHA-256 ke tabel pengguna PostgreSQL
      const pwdHash = await hashTeks(password);
      const { data: opData, error: opErr } = await sb.rpc('login_operator_dnc', {
        p_email: email,
        p_password_hash: pwdHash
      });

      let akun = null;
      if (!opErr && opData && opData.length) {
        akun = opData[0];
      } else {
        // Fallback jika RPC belum dibuat: query langsung
        const { data: qData, error: qErr } = await sb
          .from('pengguna')
          .select('id, email, nama_lengkap, role, aktif')
          .eq('email', email)
          .eq('role', 'operator')
          .eq('password_hash', pwdHash)
          .eq('aktif', true)
          .maybeSingle();
        if (qErr) throw new Error(terjemahkanErrorPg(qErr, 'login operator'));
        akun = qData;
      }

      if (!akun) throw new Error('Email atau kata sandi Operator salah, atau akun tidak aktif.');
      stateMemori.user = akun;
    }

    $('dnc-form-login').reset();
    tutupHalamanLogin();
    terapkanStatusSesiUI();
    tampilkanToast(`Selamat datang, ${stateMemori.user.nama_lengkap}.`, 'success');
    await pindahMenu('DNC-M3');
  });
}

async function cekSesiAwal() {
  if (IS_PREVIEW) return;
  try {
    await initSupabase();
    const { data } = await sb.auth.getSession();
    if (data && data.session && data.session.user) {
      const uid = data.session.user.id;
      const { data: profil } = await sb
        .from('pengguna')
        .select('id, email, nama_lengkap, role, aktif')
        .eq('id', uid)
        .maybeSingle();
      if (!profil || profil.aktif !== false) {
        stateMemori.user = profil || {
          id: uid,
          email: data.session.user.email,
          nama_lengkap: data.session.user.email.split('@')[0],
          role: 'admin',
          aktif: true
        };
        terapkanStatusSesiUI();
      }
    }
    sb.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT' && stateMemori.user && stateMemori.user.role === 'admin') {
        stateMemori.user = null;
        terapkanStatusSesiUI();
        pindahMenu('DNC-M1');
      }
    });
  } catch (_) {}
}

async function prosesKeluar() {
  const ya = await bukaKonfirmasi('Keluar dari Panel Pengelola', 'Anda akan kembali ke tampilan beranda prakiraan cuaca publik. Lanjutkan?', 'Ya, Keluar');
  if (!ya) return;
  if (!IS_PREVIEW && sb && stateMemori.user && stateMemori.user.role === 'admin') {
    await sb.auth.signOut().catch(() => {});
  }
  stateMemori.user = null;
  stateMemori.sudahDimuat.dashboard = false;
  stateMemori.sudahDimuat.master = false;
  stateMemori.sudahDimuat.cuacaAdmin = false;
  stateMemori.sudahDimuat.pengguna = false;
  terapkanStatusSesiUI();
  tampilkanToast('Berhasil keluar dari mode pengelola.', 'info');
  await pindahMenu('DNC-M1');
}
// ===== AKHIR BLOK: DNC_AUTH =====

// ===== BLOK: DNC_MODAL_DINAMIS =====
function bukaModal({ judul, isiHtml, aksiHtml = '' }) {
  $('dnc-modal-judul').textContent = judul;
  $('dnc-modal-isi').innerHTML = isiHtml;
  $('dnc-modal-aksi').innerHTML = aksiHtml;
  $('dnc-modal').classList.remove('dnc-disembunyikan');
}

function tutupModal() {
  $('dnc-modal').classList.add('dnc-disembunyikan');
  $('dnc-modal-isi').innerHTML = '';
  $('dnc-modal-aksi').innerHTML = '';
}

function bukaSheetLainnya() {
  const list = $('dnc-sheet-list');
  const isAdmin = stateMemori.user && stateMemori.user.role === 'admin';
  list.innerHTML = `
    ${isAdmin ? `<button type="button" class="dnc-btn dnc-btn-secondary dnc-btn-full" data-sheet-menu="DNC-M6">${svgMarkup('icon-sliders')} Pengaturan &amp; Manajemen Akun</button>` : ''}
    <button type="button" class="dnc-btn dnc-btn-secondary dnc-btn-full" id="dnc-sheet-studio">${svgMarkup('icon-play')} Studio Animasi / Video Cuaca</button>
    <button type="button" class="dnc-btn dnc-btn-danger dnc-btn-full" id="dnc-sheet-keluar">${svgMarkup('icon-logout')} Keluar dari Panel Pengelola</button>
  `;
  list.querySelectorAll('[data-sheet-menu]').forEach(btn => {
    btn.addEventListener('click', () => {
      tutupSheetLainnya();
      pindahMenu(btn.getAttribute('data-sheet-menu'));
    });
  });
  $('dnc-sheet-studio').addEventListener('click', () => {
    tutupSheetLainnya();
    bukaModalStudioVideo();
  });
  $('dnc-sheet-keluar').addEventListener('click', () => {
    tutupSheetLainnya();
    prosesKeluar();
  });
  $('dnc-sheet-lainnya').classList.remove('dnc-disembunyikan');
}

function tutupSheetLainnya() {
  $('dnc-sheet-lainnya').classList.add('dnc-disembunyikan');
}
// ===== AKHIR BLOK: DNC_MODAL_DINAMIS =====
// ===== BLOK: DNC_M1_BERANDA_PUBLIK =====
let _clockTimer = null;

function initJamPublik() {
  const update = () => {
    const now = new Date();
    const hari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const str = `${hari[now.getDay()]}, ${String(now.getDate()).padStart(2, '0')} ${bulan[now.getMonth()]} ${now.getFullYear()} — ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')} WIB`;
    const el = $('dnc-live-clock');
    if (el) el.textContent = str;
  };
  update();
  if (_clockTimer) clearInterval(_clockTimer);
  _clockTimer = setInterval(update, 1000);
}

function renderPemilihTanggalPublik() {
  const opsi = dapatkanOpsiTanggalPublik();
  const aktifOffset = stateMemori.offsetHariPublik === 1 ? 1 : 0;
  const pasangan = [
    { btn: $('dnc-btn-tgl-h1'), sub: $('dnc-sub-tgl-h1'), data: opsi[0] },
    { btn: $('dnc-btn-tgl-h2'), sub: $('dnc-sub-tgl-h2'), data: opsi[1] }
  ];
  pasangan.forEach(({ btn, sub, data }) => {
    if (!btn || !data) return;
    const isAktif = aktifOffset === data.offset;
    const lblEl = btn.querySelector('.dnc-date-pill-label');
    if (lblEl) lblEl.textContent = data.label;
    if (sub) sub.textContent = data.sub;
    btn.classList.toggle('aktif', isAktif);
    btn.setAttribute('aria-pressed', isAktif ? 'true' : 'false');
    btn.setAttribute('title', `Prakiraan cuaca ${formatTanggalLengkap(data.tanggal)}`);
  });
}

function terapkanHeaderAplikasi() {
  const cfg = stateMemori.pengaturan;
  if (!cfg) return;
  $('dnc-main-title').textContent = cfg.judul_utama || 'Prakiraan Cuaca Di Kawasan Destinasi DIY';
  $('dnc-sub-title').textContent = cfg.sub_judul || 'Dinas Pariwisata DIY';
  $('dnc-public-target-date').textContent = formatTanggalLengkap(dapatkanTanggalPublikTerpilih());
  renderPemilihTanggalPublik();
}

function tampilkanSkeletonPublik() {
  const grid = $('dnc-data-grid');
  if (!grid) return;
  let html = '';
  for (let i = 0; i < 6; i++) {
    html += `
      <div class="dnc-skeleton-card">
        <div class="dnc-skeleton-line" style="width:65%; height:22px;"></div>
        <div class="dnc-skeleton-line" style="width:45%; height:13px; margin-bottom:20px;"></div>
        <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:8px;">
          <div class="dnc-skeleton-line" style="height:68px;"></div>
          <div class="dnc-skeleton-line" style="height:68px;"></div>
          <div class="dnc-skeleton-line" style="height:68px;"></div>
        </div>
      </div>`;
  }
  grid.innerHTML = html;
  $('dnc-empty-public').classList.add('dnc-disembunyikan');
}

function buatHtmlKartuPublik(item) {
  const bahaya = [item.cuaca_08, item.cuaca_12, item.cuaca_16].some(v => teks(v).includes('petir'));
  const m08 = petakanCuaca(item.cuaca_08);
  const m12 = petakanCuaca(item.cuaca_12);
  const m16 = petakanCuaca(item.cuaca_16);

  const badgeBahaya = bahaya
    ? `<div class="dnc-waspada-badge">${svgMarkup('icon-warn')} WASPADA</div>`
    : '';

  const blokGelombang = (item.is_pantai && item.tinggi_gelombang && item.tinggi_gelombang !== '-')
    ? `<div class="dnc-wave-row">
         <span class="dnc-wave-label">Tinggi Gelombang</span>
         <div class="dnc-wave-badge">${svgMarkup('icon-water')} ${esc(item.tinggi_gelombang)}</div>
       </div>`
    : '';

  // Sesuai DNC-F1: Nama Kalurahan disembunyikan dari publik, hanya Kabupaten & Kecamatan yang tampil
  return `
    <article class="dnc-weather-card dnc-neon-box">
      ${badgeBahaya}
      <div class="dnc-card-head">
        <h3 class="dnc-card-title">${esc(item.nama_destinasi)}</h3>
        <p class="dnc-card-loc">
          ${svgMarkup('icon-pin')}
          <span>${esc(item.nama_kabupaten)}</span>
          <span class="dnc-card-loc-dot">&bull;</span>
          <span class="dnc-card-loc-sub">${esc(item.nama_kecamatan)}</span>
        </p>
      </div>
      <div class="dnc-slots-wrap">
        ${bahaya ? '<div class="dnc-weather-box-glow"></div>' : ''}
        <div class="dnc-slots-grid ${bahaya ? 'bahaya' : ''}">
          <div class="dnc-slot-item">
            <span class="dnc-slot-time">08:00</span>
            <div class="dnc-slot-icon ${m08.cls}">${svgMarkup(m08.icon)}</div>
            <span class="dnc-slot-text ${m08.cls}" title="${esc(m08.text)}">${esc(m08.text)}</span>
          </div>
          <div class="dnc-slot-item tengah">
            <span class="dnc-slot-time">12:00</span>
            <div class="dnc-slot-icon ${m12.cls}">${svgMarkup(m12.icon)}</div>
            <span class="dnc-slot-text ${m12.cls}" title="${esc(m12.text)}">${esc(m12.text)}</span>
          </div>
          <div class="dnc-slot-item">
            <span class="dnc-slot-time">16:00</span>
            <div class="dnc-slot-icon ${m16.cls}">${svgMarkup(m16.icon)}</div>
            <span class="dnc-slot-text ${m16.cls}" title="${esc(m16.text)}">${esc(m16.text)}</span>
          </div>
        </div>
      </div>
      ${blokGelombang}
    </article>`;
}

function renderGridPublik() {
  const q = teks($('dnc-search-destinasi').value.trim());
  const kab = $('dnc-filter-kabupaten').value;
  const tersaring = stateMemori.cuacaPublik.filter(item => {
    const cocokKab = kab === 'Semua' || teks(item.nama_kabupaten) === teks(kab);
    const cocokTeks = !q || teks(item.nama_destinasi).includes(q) || teks(item.nama_kecamatan).includes(q) || teks(item.nama_kabupaten).includes(q);
    return cocokKab && cocokTeks;
  });

  $('dnc-public-count').textContent = `${tersaring.length} destinasi tayang`;
  const grid = $('dnc-data-grid');
  const empty = $('dnc-empty-public');

  if (!tersaring.length) {
    grid.innerHTML = '';
    empty.classList.remove('dnc-disembunyikan');
    return;
  }
  empty.classList.add('dnc-disembunyikan');
  grid.innerHTML = tersaring.map(buatHtmlKartuPublik).join('');
}

let _reqPublikSeq = 0;

async function pilihOffsetTanggalPublik(offset) {
  const targetOffset = offset === 1 ? 1 : 0;
  if (stateMemori.offsetHariPublik === targetOffset && stateMemori.sudahDimuat.publik) {
    return;
  }
  stateMemori.offsetHariPublik = targetOffset;
  terapkanHeaderAplikasi();
  const tgl = dapatkanTanggalPublikTerpilih();

  if (stateMemori.sudahDimuat.publik && Array.isArray(stateMemori.cacheCuacaPublik[tgl])) {
    stateMemori.cuacaPublik = stateMemori.cacheCuacaPublik[tgl];
    renderGridPublik();
    return;
  }

  const seq = ++_reqPublikSeq;
  tampilkanSkeletonPublik();
  try {
    const hasil = await muatPrakiraanByTanggal(tgl, true);
    if (seq !== _reqPublikSeq) return;
    stateMemori.cacheCuacaPublik[tgl] = hasil;
    stateMemori.cuacaPublik = hasil;
    stateMemori.sudahDimuat.publik = true;
    renderGridPublik();
  } catch (e) {
    if (seq !== _reqPublikSeq) return;
    $('dnc-data-grid').innerHTML = '';
    $('dnc-empty-public').classList.remove('dnc-disembunyikan');
    tampilkanToast(e.message || 'Gagal memuat prakiraan cuaca tanggal terpilih.', 'error');
  }
}

async function muatBerandaPublik(paksa = false) {
  if (paksa || !stateMemori.sudahDimuat.publik) {
    stateMemori.cacheCuacaPublik = {};
  }
  const tglCek = dapatkanTanggalPublikTerpilih();
  if (!paksa && stateMemori.sudahDimuat.publik && Array.isArray(stateMemori.cacheCuacaPublik[tglCek])) {
    terapkanHeaderAplikasi();
    stateMemori.cuacaPublik = stateMemori.cacheCuacaPublik[tglCek];
    renderGridPublik();
    return;
  }
  const seq = ++_reqPublikSeq;
  tampilkanSkeletonPublik();
  try {
    if (!stateMemori.sudahDimuat.pengaturan || paksa) {
      await muatPengaturanAplikasi();
    }
    terapkanHeaderAplikasi();
    const tgl = dapatkanTanggalPublikTerpilih();
    const hasil = await muatPrakiraanByTanggal(tgl, true);
    if (seq !== _reqPublikSeq) return;
    stateMemori.cacheCuacaPublik[tgl] = hasil;
    stateMemori.cuacaPublik = hasil;
    stateMemori.sudahDimuat.publik = true;
    renderGridPublik();
  } catch (e) {
    if (seq !== _reqPublikSeq) return;
    $('dnc-data-grid').innerHTML = '';
    $('dnc-empty-public').classList.remove('dnc-disembunyikan');
    tampilkanToast(e.message || 'Gagal memuat prakiraan cuaca publik.', 'error');
  }
}
// ===== AKHIR BLOK: DNC_M1_BERANDA_PUBLIK =====

// ===== BLOK: DNC_M2_STUDIO_VIDEO =====
const SLIDE_SVG_PATHS = {
  'icon-cloud-bolt': '<path d="M6.5 16h3.2l1.6-3.4a1 1 0 0 1 .9-.6h3.1l-1.1 2.3h2.1L12.5 22l.8-4.5h-2.1L12.3 15H6.5a4.3 4.3 0 0 1 1.5-8.4 5.3 5.3 0 0 1 10.3 1.5A3.7 3.7 0 0 1 17.8 16h-1.1l1.7-3.2a1 1 0 0 0-.9-1.5h-4.7l-.5 1H6.5z"/><path d="M13 11.5 9.5 17h3l-1.2 5 4.9-6.5h-3.1l1.5-4h-1.6z"/>',
  'icon-cloud-heavy': '<path d="M6.5 15.5h11.3a3.7 3.7 0 0 0 .5-7.4A5.3 5.3 0 0 0 8 6.5a4.3 4.3 0 0 0-1.5 9zm1.2 2a1 1 0 0 1 .9 1.4l-1 2.2a1 1 0 1 1-1.8-.8l1-2.2a1 1 0 0 1 .9-.6zm3.6 0a1 1 0 0 1 .9 1.4l-1 2.2a1 1 0 1 1-1.8-.8l1-2.2a1 1 0 0 1 .9-.6zm3.6 0a1 1 0 0 1 .9 1.4l-1 2.2a1 1 0 1 1-1.8-.8l1-2.2a1 1 0 0 1 .9-.6zm3.6 0a1 1 0 0 1 .9 1.4l-1 2.2a1 1 0 1 1-1.8-.8l1-2.2a1 1 0 0 1 .9-.6z"/>',
  'icon-cloud-rain': '<path d="M6.5 16h11.3a3.7 3.7 0 0 0 .5-7.4A5.3 5.3 0 0 0 8 7a4.3 4.3 0 0 0-1.5 9zm2 2a1 1 0 0 1 .9 1.4l-.8 1.8a1 1 0 1 1-1.8-.8l.8-1.8A1 1 0 0 1 8.5 18zm4 0a1 1 0 0 1 .9 1.4l-.8 1.8a1 1 0 1 1-1.8-.8l.8-1.8a1 1 0 0 1 .9-.6zm4 0a1 1 0 0 1 .9 1.4l-.8 1.8a1 1 0 1 1-1.8-.8l.8-1.8a1 1 0 0 1 .9-.6z"/>',
  'icon-cloud-sun': '<path d="M7.5 3a.9.9 0 0 1 .9.9v1.3a.9.9 0 1 1-1.8 0V3.9A.9.9 0 0 1 7.5 3zM3 7.5a.9.9 0 0 1 .9-.9h1.3a.9.9 0 1 1 0 1.8H3.9A.9.9 0 0 1 3 7.5zm1.3-3.2a.9.9 0 0 1 1.3 0l.9.9a.9.9 0 1 1-1.3 1.3l-.9-.9a.9.9 0 0 1 0-1.3zm7.4 0a.9.9 0 0 1 0 1.3l-.9.9a.9.9 0 1 1-1.3-1.3l.9-.9a.9.9 0 0 1 1.3 0zM7.5 6.4a3.3 3.3 0 0 1 3 2A5 5 0 0 1 14 7a5 5 0 0 1 4.8 3.7A3.8 3.8 0 0 1 22 14.5 3.7 3.7 0 0 1 18.3 18H7a3.8 3.8 0 0 1-.8-7.5 3.3 3.3 0 0 1 1.3-4.1z"/>',
  'icon-sun': '<path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0-5a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0V3a1 1 0 0 1 1-1zm0 16a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0v-2a1 1 0 0 1 1-1zM4.2 5.6a1 1 0 0 1 1.4-1.4L7 5.6A1 1 0 0 1 5.6 7L4.2 5.6zm12.8 12.8a1 1 0 0 1 1.4-1.4l1.4 1.4a1 1 0 0 1-1.4 1.4L17 18.4zM2 12a1 1 0 0 1 1-1h2a1 1 0 1 1 0 2H3a1 1 0 0 1-1-1zm16 0a1 1 0 0 1 1-1h2a1 1 0 1 1 0 2h-2a1 1 0 0 1-1-1zM4.2 18.4 5.6 17A1 1 0 0 1 7 18.4l-1.4 1.4a1 1 0 0 1-1.4-1.4zM17 5.6l1.4-1.4a1 1 0 0 1 1.4 1.4L18.4 7A1 1 0 0 1 17 5.6z"/>',
  'icon-cloud': '<path d="M6.5 19h11.3a4.2 4.2 0 0 0 .6-8.4A5.8 5.8 0 0 0 7.2 8.7 4.8 4.8 0 0 0 6.5 19z"/>',
  'icon-smog': '<path d="M6.5 14h11.3a3.5 3.5 0 0 0 .5-7A5 5 0 0 0 8.2 5.6 4.1 4.1 0 0 0 6.5 14zM3 16.5a1 1 0 0 1 1-1h13a1 1 0 1 1 0 2H4a1 1 0 0 1-1-1zm3 3.5a1 1 0 0 1 1-1h13a1 1 0 1 1 0 2H7a1 1 0 0 1-1-1z"/>',
  'icon-minus': '<path d="M5 11h14a1 1 0 1 1 0 2H5a1 1 0 1 1 0-2z"/>',
  'icon-pin': '<path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/>',
  'icon-water': '<path d="M2 10.5c1.5 0 2.5-1.5 4-1.5s2.5 1.5 4 1.5 2.5-1.5 4-1.5 2.5 1.5 4 1.5 2.5-1.5 4-1.5v2c-1.5 0-2.5 1.5-4 1.5s-2.5-1.5-4-1.5-2.5 1.5-4 1.5-2.5-1.5-4-1.5-2.5 1.5-4 1.5v-2zm0 5c1.5 0 2.5-1.5 4-1.5s2.5 1.5 4 1.5 2.5-1.5 4-1.5 2.5 1.5 4 1.5 2.5-1.5 4-1.5v2c-1.5 0-2.5 1.5-4 1.5s-2.5-1.5-4-1.5-2.5 1.5-4 1.5-2.5-1.5-4-1.5-2.5 1.5-4 1.5v-2z"/>',
  'icon-warn': '<path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/>'
};

function inlineSvgSlide(iconKey, sizePx, colorHex) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${sizePx}" height="${sizePx}" fill="${colorHex}" style="display:inline-block;vertical-align:middle;">${SLIDE_SVG_PATHS[iconKey] || SLIDE_SVG_PATHS['icon-cloud']}</svg>`;
}

const ssState = {
  interval: null,
  slides: [],
  idx: 0,
  wilayah: 'Semua',
  tema: 'dark',
  durasiSlide: 5,
  audioMode: 'off',
  customAudioFile: null,
  customAudioBlobUrl: null,
  previewAudioEl: null
};

const _slidePathCache = new Map();

function dapatkanPaletSlide(tema) {
  const isDark = tema === 'dark';
  if (isDark) {
    return {
      isDark: true,
      bgTop: '#0b1224',
      bgBottom: '#13203d',
      frameBorder: '#334155',
      titleCol: '#60a5fa',
      subCol: '#f8fafc',
      sideTxt: '#94a3b8',
      pillBg: '#1e3a8a',
      pillBorder: '#60a5fa',
      pillTxt: '#eff6ff',
      cardBg: '#1e293b',
      cardBorder: '#334155',
      cardShadow: 'rgba(2, 6, 23, 0.48)',
      cardTitle: '#ffffff',
      locCol: '#60a5fa',
      kecCol: '#94a3b8',
      dotCol: '#64748b',
      innerBg: '#0f172a',
      innerBorder: '#334155',
      dividerCol: '#334155',
      timeBg: '#1e293b',
      timeBorder: '#475569',
      timeTxt: '#cbd5e1',
      waveBg: '#172554',
      waveBorder: '#1d4ed8',
      waveTxt: '#93c5fd',
      footerLine: '#334155',
      progTrack: '#1e293b',
      progFill: '#3b82f6'
    };
  }
  return {
    isDark: false,
    bgTop: '#f1f5f9',
    bgBottom: '#e2e8f0',
    frameBorder: '#cbd5e1',
    titleCol: '#1d4ed8',
    subCol: '#0f172a',
    sideTxt: '#475569',
    pillBg: '#dbeafe',
    pillBorder: '#2563eb',
    pillTxt: '#1e3a8a',
    cardBg: '#ffffff',
    cardBorder: '#cbd5e1',
    cardShadow: 'rgba(15, 23, 42, 0.12)',
    cardTitle: '#0f172a',
    locCol: '#1d4ed8',
    kecCol: '#475569',
    dotCol: '#94a3b8',
    innerBg: '#f8fafc',
    innerBorder: '#cbd5e1',
    dividerCol: '#cbd5e1',
    timeBg: '#e2e8f0',
    timeBorder: '#cbd5e1',
    timeTxt: '#1e293b',
    waveBg: '#eff6ff',
    waveBorder: '#93c5fd',
    waveTxt: '#1d4ed8',
    footerLine: '#cbd5e1',
    progTrack: '#cbd5e1',
    progFill: '#2563eb'
  };
}

function warnaCuacaSlide(cuacaObj, isDark) {
  const c = cuacaObj ? cuacaObj.cls : '';
  if (isDark) {
    if (c === 'dnc-cuaca-petir') return '#f87171';
    if (c === 'dnc-cuaca-lebat' || c === 'dnc-cuaca-hujan') return '#60a5fa';
    if (c === 'dnc-cuaca-cerah-berawan') return '#fbbf24';
    if (c === 'dnc-cuaca-cerah') return '#fde047';
    if (c === 'dnc-cuaca-tebal') return '#94a3b8';
    if (c === 'dnc-cuaca-berawan' || c === 'dnc-cuaca-kabut') return '#cbd5e1';
    return '#94a3b8';
  }
  if (c === 'dnc-cuaca-petir') return '#dc2626';
  if (c === 'dnc-cuaca-lebat' || c === 'dnc-cuaca-hujan') return '#2563eb';
  if (c === 'dnc-cuaca-cerah-berawan') return '#d97706';
  if (c === 'dnc-cuaca-cerah') return '#ea580c';
  if (c === 'dnc-cuaca-tebal') return '#334155';
  if (c === 'dnc-cuaca-berawan' || c === 'dnc-cuaca-kabut') return '#475569';
  return '#64748b';
}

function dapatkanPathsIkon(iconKey) {
  if (_slidePathCache.has(iconKey)) return _slidePathCache.get(iconKey);
  const rawSvg = SLIDE_SVG_PATHS[iconKey] || SLIDE_SVG_PATHS['icon-cloud'];
  const paths = [];
  const regex = /d="([^"]+)"/g;
  let m;
  while ((m = regex.exec(rawSvg)) !== null) {
    paths.push(new Path2D(m[1]));
  }
  _slidePathCache.set(iconKey, paths);
  return paths;
}

function gambarRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function gambarIkonKanvas(ctx, iconKey, x, y, sizePx, colorHex) {
  const paths = dapatkanPathsIkon(iconKey);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sizePx / 24, sizePx / 24);
  ctx.fillStyle = colorHex;
  for (let i = 0; i < paths.length; i++) {
    ctx.fill(paths[i]);
  }
  ctx.restore();
}

function bungkusTeksKanvas(ctx, str, maxWidth, maxLines = 2) {
  const words = String(str || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return ['-'];
  const lines = [];
  let curr = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = curr + ' ' + words[i];
    if (ctx.measureText(test).width <= maxWidth) {
      curr = test;
    } else {
      lines.push(curr);
      curr = words[i];
      if (lines.length === maxLines - 1) {
        const sisa = [curr].concat(words.slice(i + 1)).join(' ');
        let clipped = sisa;
        while (clipped.length > 3 && ctx.measureText(clipped + '…').width > maxWidth) {
          clipped = clipped.slice(0, -1);
        }
        lines.push(clipped === sisa ? clipped : clipped.trimEnd() + '…');
        return lines;
      }
    }
  }
  if (ctx.measureText(curr).width > maxWidth) {
    let clipped = curr;
    while (clipped.length > 3 && ctx.measureText(clipped + '…').width > maxWidth) {
      clipped = clipped.slice(0, -1);
    }
    curr = clipped.trimEnd() + '…';
  }
  lines.push(curr);
  return lines;
}

function gambarSlideKeKanvas(ctx, slideObj, wilayah, tema, flashAlpha = 0) {
  const W = 1920;
  const H = 1080;
  const pal = dapatkanPaletSlide(tema);
  const fontFam = 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, pal.bgTop);
  bgGrad.addColorStop(1, pal.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = pal.frameBorder;
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, W - 2, H - 2);

  // Header kiri & kanan
  ctx.font = `800 18px ${fontFam}`;
  ctx.fillStyle = pal.sideTxt;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText('SUMBER: HTTPS://WWW.BMKG.GO.ID/', 96, 68);
  ctx.textAlign = 'right';
  ctx.fillText('DINAS PARIWISATA DIY', W - 96, 68);

  // Judul & Wilayah Tengah
  ctx.textAlign = 'center';
  ctx.font = `900 54px ${fontFam}`;
  ctx.fillStyle = pal.titleCol;
  ctx.fillText('INFO PRAKIRAAN CUACA', W / 2, 74);

  ctx.font = `800 38px ${fontFam}`;
  ctx.fillStyle = pal.subCol;
  ctx.fillText(String(formatRegionTitle(wilayah)).toUpperCase(), W / 2, 144);

  // Pill Tanggal (dijamin kontras & terlihat jelas di mode terang maupun gelap)
  const teksTanggal = (formatTanggalLengkap(slideObj.tanggal) + (slideObj.bagian ? ` • ${slideObj.bagian}` : '')).toUpperCase();
  ctx.font = `900 26px ${fontFam}`;
  const pillTextW = ctx.measureText(teksTanggal).width;
  const pillW = Math.min(Math.max(pillTextW + 88, 360), 1560);
  const pillH = 60;
  const pillX = (W - pillW) / 2;
  const pillY = 208;

  gambarRoundedRect(ctx, pillX, pillY, pillW, pillH, 30);
  ctx.fillStyle = pal.pillBg;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = pal.pillBorder;
  ctx.stroke();

  ctx.fillStyle = pal.pillTxt;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(teksTanggal, W / 2, pillY + pillH / 2 + 1);

  // Area Kartu Destinasi (1 s.d. 3 kartu)
  const items = slideObj.data || [];
  const count = items.length;
  const cardW = 524;
  const gap = 38;
  const hasAnyWave = items.some(it => it.is_pantai && it.tinggi_gelombang && it.tinggi_gelombang !== '-');
  const cardH = hasAnyWave ? 560 : 480;
  const totalW = count * cardW + Math.max(0, count - 1) * gap;
  const startX = (W - totalW) / 2;
  const areaTop = 296;
  const areaBottom = 972;
  const cardY = areaTop + Math.round((areaBottom - areaTop - cardH) / 2);

  items.forEach((item, idx) => {
    const cx = startX + idx * (cardW + gap);
    const cy = cardY;
    const bahaya = [item.cuaca_08, item.cuaca_12, item.cuaca_16].some(v => teks(v).includes('petir'));

    // Kartu utama dengan bayangan lembut
    ctx.save();
    ctx.shadowColor = pal.cardShadow;
    ctx.shadowBlur = 28;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 12;
    gambarRoundedRect(ctx, cx, cy, cardW, cardH, 24);
    ctx.fillStyle = pal.cardBg;
    ctx.fill();
    ctx.restore();

    gambarRoundedRect(ctx, cx, cy, cardW, cardH, 24);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = pal.cardBorder;
    ctx.stroke();

    // Badge WASPADA jika ada petir
    if (bahaya) {
      const bw = 166;
      const bh = 40;
      const bx = cx - 12;
      const by = cy - 18;
      gambarRoundedRect(ctx, bx, by, bw, bh, 20);
      ctx.fillStyle = '#ef4444';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = pal.cardBg;
      ctx.stroke();
      gambarIkonKanvas(ctx, 'icon-warn', bx + 18, by + 10, 20, '#ffffff');
      ctx.font = `800 16px ${fontFam}`;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('WASPADA', bx + 46, by + bh / 2 + 1);
    }

    // Judul Destinasi (maks 2 baris rapi)
    const padX = 36;
    const innerW = cardW - padX * 2;
    ctx.font = `900 28px ${fontFam}`;
    ctx.fillStyle = pal.cardTitle;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const titleLines = bungkusTeksKanvas(ctx, item.nama_destinasi, innerW, 2);
    titleLines.forEach((line, lIdx) => {
      ctx.fillText(line, cx + padX, cy + 38 + lIdx * 34);
    });

    // Lokasi (Kabupaten • Kecamatan)
    const locY = cy + (titleLines.length > 1 ? 114 : 84);
    gambarIkonKanvas(ctx, 'icon-pin', cx + padX, locY + 1, 18, pal.locCol);
    ctx.font = `700 17px ${fontFam}`;
    ctx.textBaseline = 'top';
    const kabTxt = String(item.nama_kabupaten || '');
    const kecTxt = String(item.nama_kecamatan || '');
    ctx.fillStyle = pal.locCol;
    ctx.fillText(kabTxt, cx + padX + 24, locY);
    const kabW = ctx.measureText(kabTxt).width;
    ctx.fillStyle = pal.dotCol;
    ctx.fillText(' • ', cx + padX + 24 + kabW, locY);
    const dotW = ctx.measureText(' • ').width;
    const kecX = cx + padX + 24 + kabW + dotW;
    const kecMaxW = Math.max(40, cx + cardW - padX - kecX);
    ctx.font = `600 17px ${fontFam}`;
    ctx.fillStyle = pal.kecCol;
    const kecLine = bungkusTeksKanvas(ctx, kecTxt, kecMaxW, 1)[0];
    ctx.fillText(kecLine, kecX, locY);

    // Kotak 3 Slot Waktu Cuaca
    const boxX = cx + padX;
    const boxY = cy + 162;
    const boxW = innerW;
    const boxH = 266;

    if (bahaya && flashAlpha > 0.02) {
      ctx.save();
      ctx.shadowColor = `rgba(239, 68, 68, ${(0.62 * flashAlpha).toFixed(3)})`;
      ctx.shadowBlur = 32;
      gambarRoundedRect(ctx, boxX, boxY, boxW, boxH, 18);
      ctx.fillStyle = pal.innerBg;
      ctx.fill();
      ctx.restore();
    } else {
      gambarRoundedRect(ctx, boxX, boxY, boxW, boxH, 18);
      ctx.fillStyle = pal.innerBg;
      ctx.fill();
    }

    gambarRoundedRect(ctx, boxX, boxY, boxW, boxH, 18);
    ctx.lineWidth = (bahaya && flashAlpha > 0.05) ? 2.5 : 1.5;
    ctx.strokeStyle = (bahaya && flashAlpha > 0.05)
      ? `rgba(239, 68, 68, ${(0.35 + 0.65 * flashAlpha).toFixed(3)})`
      : pal.innerBorder;
    ctx.stroke();

    const slots = [
      { jam: '08:00 WIB', meta: petakanCuaca(item.cuaca_08) },
      { jam: '12:00 WIB', meta: petakanCuaca(item.cuaca_12) },
      { jam: '16:00 WIB', meta: petakanCuaca(item.cuaca_16) }
    ];
    const colW = boxW / 3;

    slots.forEach((sl, sIdx) => {
      const sx = boxX + sIdx * colW;
      const centerColX = sx + colW / 2;

      if (sIdx > 0) {
        ctx.beginPath();
        ctx.moveTo(sx, boxY + 22);
        ctx.lineTo(sx, boxY + boxH - 22);
        ctx.strokeStyle = pal.dividerCol;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Badge Jam
      const tbW = 104;
      const tbH = 30;
      const tbX = centerColX - tbW / 2;
      const tbY = boxY + 22;
      gambarRoundedRect(ctx, tbX, tbY, tbW, tbH, 8);
      ctx.fillStyle = pal.timeBg;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = pal.timeBorder;
      ctx.stroke();

      ctx.font = `700 13px ${fontFam}`;
      ctx.fillStyle = pal.timeTxt;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sl.jam, centerColX, tbY + tbH / 2 + 0.5);

      // Ikon Vektor Cuaca Tajam
      const cColor = warnaCuacaSlide(sl.meta, pal.isDark);
      gambarIkonKanvas(ctx, sl.meta.icon, centerColX - 28, boxY + 76, 56, cColor);

      // Teks Kondisi Cuaca (maks 2 baris, anti-tabrakan)
      ctx.font = `800 16px ${fontFam}`;
      ctx.fillStyle = cColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const wLines = bungkusTeksKanvas(ctx, sl.meta.text, colW - 18, 2);
      const startTextY = wLines.length > 1 ? boxY + 158 : boxY + 170;
      wLines.forEach((wl, wIdx) => {
        ctx.fillText(wl, centerColX, startTextY + wIdx * 23);
      });
    });

    // Baris Tinggi Gelombang (khusus destinasi pantai)
    if (item.is_pantai && item.tinggi_gelombang && item.tinggi_gelombang !== '-') {
      const waveTopY = cy + 454;
      ctx.beginPath();
      ctx.moveTo(boxX, waveTopY);
      ctx.lineTo(boxX + boxW, waveTopY);
      ctx.strokeStyle = pal.cardBorder;
      ctx.lineWidth = 1;
      ctx.stroke();

      const waveMidY = waveTopY + 46;
      ctx.font = `800 15px ${fontFam}`;
      ctx.fillStyle = pal.locCol;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('TINGGI GELOMBANG', boxX, waveMidY);

      const waveVal = String(item.tinggi_gelombang);
      ctx.font = `800 18px ${fontFam}`;
      const valW = ctx.measureText(waveVal).width;
      const wbW = Math.min(valW + 64, 230);
      const wbH = 42;
      const wbX = boxX + boxW - wbW;
      const wbY = waveMidY - wbH / 2;

      gambarRoundedRect(ctx, wbX, wbY, wbW, wbH, 10);
      ctx.fillStyle = pal.waveBg;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = pal.waveBorder;
      ctx.stroke();

      gambarIkonKanvas(ctx, 'icon-water', wbX + 14, wbY + 11, 20, pal.waveTxt);
      ctx.fillStyle = pal.waveTxt;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(waveVal, wbX + 42, waveMidY + 1);
    }
  });

  // Footer
  ctx.beginPath();
  ctx.moveTo(96, 984);
  ctx.lineTo(W - 96, 984);
  ctx.strokeStyle = pal.footerLine;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = `800 20px ${fontFam}`;
  ctx.fillStyle = pal.sideTxt;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SUMBER DATA: BMKG (BMKG.GO.ID)  •  DINAS PARIWISATA DIY', W / 2, 1028);

  ctx.restore();
}

function bukaModalStudioVideo() {
  const cfg = stateMemori.pengaturan || {};
  const tglMulai = cfg.periode_mulai || dapatkanTanggalPublikAktif();
  const tglSelesai = cfg.periode_selesai || tambahHariISO(tglMulai, 2);

  const isiHtml = `
    <p class="dnc-hint" style="margin:0 0 14px; font-size:0.8rem;">Atur rentang tanggal, filter wilayah, tema layar, durasi slide, dan audio latar untuk presentasi &amp; ekspor video Full HD 1080p.</p>
    <form id="dnc-form-studio" novalidate>
      <div class="dnc-grid-2" style="gap:12px;">
        <div class="dnc-form-group">
          <label for="dnc-dl-start" class="dnc-label">Mulai Tanggal</label>
          <input type="date" id="dnc-dl-start" class="dnc-input" value="${esc(tglMulai)}" required>
        </div>
        <div class="dnc-form-group">
          <label for="dnc-dl-end" class="dnc-label">Sampai Tanggal</label>
          <input type="date" id="dnc-dl-end" class="dnc-input" value="${esc(tglSelesai)}" required>
        </div>
      </div>
      <div class="dnc-grid-2" style="gap:12px;">
        <div class="dnc-form-group">
          <label for="dnc-dl-region" class="dnc-label">Filter Wilayah</label>
          <select id="dnc-dl-region" class="dnc-select">
            <option value="Semua">Semua Wilayah</option>
            ${DAFTAR_KABUPATEN.map(k => `<option value="${esc(k)}">${esc(k)}</option>`).join('')}
          </select>
        </div>
        <div class="dnc-form-group">
          <label for="dnc-dl-theme" class="dnc-label">Tema Layar</label>
          <select id="dnc-dl-theme" class="dnc-select">
            <option value="dark">Mode Gelap</option>
            <option value="light">Mode Terang</option>
          </select>
        </div>
      </div>
      <div class="dnc-form-group">
        <label for="dnc-dl-duration" class="dnc-label">Durasi per Slide (Mempengaruhi Kecepatan Render)</label>
        <select id="dnc-dl-duration" class="dnc-select">
          <option value="4">4 Detik / Slide (Cepat)</option>
          <option value="5" selected>5 Detik / Slide (Direkomendasikan)</option>
          <option value="6">6 Detik / Slide (Standar)</option>
          <option value="8">8 Detik / Slide (Santai)</option>
          <option value="10">10 Detik / Slide (Lama)</option>
          <option value="15">15 Detik / Slide (Sangat Lama)</option>
          <option value="20">20 Detik / Slide (Ekstra Lama)</option>
        </select>
      </div>
      <div style="background:var(--dnc-primary-soft); border:1px solid var(--dnc-primary-soft-border); border-radius:10px; padding:12px;">
        <div class="dnc-form-group" style="margin-bottom:8px;">
          <label for="dnc-dl-audio-mode" class="dnc-label">${svgMarkup('icon-music')} Musik / Audio Latar</label>
          <select id="dnc-dl-audio-mode" class="dnc-select">
            <option value="off">Tanpa Audio</option>
            <option value="custom">Pakai Audio Lokal (.mp3 / .ogg)</option>
          </select>
        </div>
        <div id="dnc-dl-audio-file-wrap" class="dnc-disembunyikan">
          <input type="file" id="dnc-dl-audio-file" accept="audio/*" class="dnc-input dnc-input-sm">
          <p class="dnc-hint" style="margin-bottom:0;">File audio lokal tidak diunggah ke server; hanya digunakan saat render video di browser.</p>
        </div>
      </div>
    </form>
  `;

  const aksiHtml = `
    <button type="button" id="dnc-studio-batal" class="dnc-btn dnc-btn-secondary dnc-btn-sm">Batal</button>
    <button type="button" id="dnc-studio-mulai" class="dnc-btn dnc-btn-primary dnc-btn-sm">${svgMarkup('icon-play')} Buka Presentasi</button>
  `;

  bukaModal({ judul: 'Studio Presentasi & Ekspor Video Cuaca', isiHtml, aksiHtml });

  $('dnc-dl-audio-mode').addEventListener('change', (ev) => {
    $('dnc-dl-audio-file-wrap').classList.toggle('dnc-disembunyikan', ev.target.value !== 'custom');
  });
  $('dnc-studio-batal').addEventListener('click', tutupModal);
  $('dnc-studio-mulai').addEventListener('click', prosesBukaPresentasi);
}

async function prosesBukaPresentasi() {
  if (!window.MediaRecorder) {
    tampilkanToast('Browser Anda belum mendukung perekaman video. Gunakan Chrome/Edge terbaru.', 'error');
    return;
  }
  const startStr = $('dnc-dl-start').value;
  const endStr = $('dnc-dl-end').value;
  const wilayah = $('dnc-dl-region').value;
  const tema = $('dnc-dl-theme').value;
  const durasiEl = $('dnc-dl-duration');
  const durasiSlide = Math.max(3, Math.min(20, parseInt(durasiEl ? durasiEl.value : '5', 10) || 5));
  const audioMode = $('dnc-dl-audio-mode').value;
  const fileInput = $('dnc-dl-audio-file');

  if (!startStr || !endStr || startStr > endStr) {
    tampilkanToast('Pilih rentang tanggal yang valid (Mulai <= Sampai).', 'warning');
    return;
  }

  ssState.durasiSlide = durasiSlide;
  ssState.audioMode = audioMode;
  ssState.customAudioFile = (audioMode === 'custom' && fileInput && fileInput.files && fileInput.files[0]) ? fileInput.files[0] : null;
  if (audioMode === 'custom' && !ssState.customAudioFile) {
    tampilkanToast('Pilih file audio lokal terlebih dahulu atau pilih Tanpa Audio.', 'warning');
    return;
  }

  const daftarTanggal = generateRentangTanggal(startStr, endStr);
  tutupModal();
  tampilkanLoader('Mempersiapkan slide presentasi 1080p...');

  try {
    const harian = await muatDataSlideshow(daftarTanggal, wilayah);
    const slides = [];
    harian.forEach(hari => {
      const items = hari.data || [];
      if (!items.length) return;
      const totalBagian = Math.ceil(items.length / 3);
      for (let i = 0; i < items.length; i += 3) {
        slides.push({
          tanggal: hari.tanggal,
          bagian: totalBagian > 1 ? `Bagian ${Math.floor(i / 3) + 1}/${totalBagian}` : '',
          data: items.slice(i, i + 3)
        });
      }
    });

    sembunyikanLoader();
    if (!slides.length) {
      tampilkanToast('Tidak ada data destinasi aktif untuk rentang tanggal dan wilayah tersebut.', 'info');
      return;
    }

    mulaiSlideshow(slides, wilayah, tema);
  } catch (e) {
    sembunyikanLoader();
    tampilkanToast(e.message || 'Gagal mempersiapkan presentasi.', 'error');
  }
}

function buatHtmlKartuSlide(item, tema, marginStyle, flashState) {
  const pal = dapatkanPaletSlide(tema);
  const bahaya = [item.cuaca_08, item.cuaca_12, item.cuaca_16].some(v => teks(v).includes('petir'));
  const m08 = petakanCuaca(item.cuaca_08);
  const m12 = petakanCuaca(item.cuaca_12);
  const m16 = petakanCuaca(item.cuaca_16);
  const c08 = warnaCuacaSlide(m08, pal.isDark);
  const c12 = warnaCuacaSlide(m12, pal.isDark);
  const c16 = warnaCuacaSlide(m16, pal.isDark);

  const waveHtml = (item.is_pantai && item.tinggi_gelombang && item.tinggi_gelombang !== '-')
    ? `<div style="margin-top:24px;padding-top:20px;border-top:1px solid ${pal.cardBorder};display:flex;justify-content:space-between;align-items:center;">
         <span style="font-size:15px;font-weight:800;color:${pal.locCol};text-transform:uppercase;">Tinggi Gelombang</span>
         <div style="display:flex;align-items:center;gap:8px;font-weight:800;background:${pal.waveBg};color:${pal.waveTxt};padding:8px 16px;font-size:18px;border-radius:10px;border:1.5px solid ${pal.waveBorder};">${inlineSvgSlide('icon-water', 20, pal.waveTxt)} ${esc(item.tinggi_gelombang)}</div>
       </div>`
    : '';

  const innerBorder = (bahaya && flashState) ? '#ef4444' : pal.innerBorder;
  const innerShadow = (bahaya && flashState) ? 'box-shadow:0 0 28px rgba(239,68,68,0.55);' : '';

  return `
    <div style="background:${pal.cardBg};border-radius:24px;padding:36px;width:524px;min-width:524px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;position:relative;border:1.5px solid ${pal.cardBorder};box-shadow:0 12px 28px ${pal.cardShadow};flex-shrink:0;${marginStyle}">
      ${bahaya ? `<div style="position:absolute;top:-18px;left:-12px;background:#ef4444;color:#ffffff;font-size:16px;padding:8px 20px;font-weight:800;border-radius:20px;border:3px solid ${pal.cardBg};z-index:20;display:inline-flex;align-items:center;gap:8px;">${inlineSvgSlide('icon-warn', 18, '#ffffff')} WASPADA</div>` : ''}
      <div style="margin-bottom:24px;">
        <h2 style="font-size:28px;font-weight:900;color:${pal.cardTitle};line-height:1.22;margin:0 0 10px 0;">${esc(item.nama_destinasi)}</h2>
        <p style="font-size:17px;font-weight:700;color:${pal.locCol};margin:0;display:flex;align-items:center;gap:8px;">${inlineSvgSlide('icon-pin', 18, pal.locCol)} <span>${esc(item.nama_kabupaten)}</span> <span style="color:${pal.dotCol};">&bull;</span> <span style="color:${pal.kecCol};font-weight:600;">${esc(item.nama_kecamatan)}</span></p>
      </div>
      <div style="display:flex;justify-content:space-between;text-align:center;background:${pal.innerBg};border-radius:18px;padding:22px 14px;border:1.5px solid ${innerBorder};width:100%;box-sizing:border-box;${innerShadow}">
        <div style="display:flex;flex-direction:column;align-items:center;flex:1;padding:0 8px;">
          <span style="font-size:13px;padding:5px 12px;font-weight:700;margin-bottom:18px;background:${pal.timeBg};color:${pal.timeTxt};border-radius:8px;border:1px solid ${pal.timeBorder};">08:00 WIB</span>
          <div style="margin-bottom:16px;">${inlineSvgSlide(m08.icon, 54, c08)}</div>
          <span style="font-size:16px;font-weight:800;line-height:1.28;color:${c08};">${esc(m08.text)}</span>
        </div>
        <div style="display:flex;flex-direction:column;align-items:center;border-left:1px solid ${pal.dividerCol};border-right:1px solid ${pal.dividerCol};padding:0 10px;flex:1;">
          <span style="font-size:13px;padding:5px 12px;font-weight:700;margin-bottom:18px;background:${pal.timeBg};color:${pal.timeTxt};border-radius:8px;border:1px solid ${pal.timeBorder};">12:00 WIB</span>
          <div style="margin-bottom:16px;">${inlineSvgSlide(m12.icon, 54, c12)}</div>
          <span style="font-size:16px;font-weight:800;line-height:1.28;color:${c12};">${esc(m12.text)}</span>
        </div>
        <div style="display:flex;flex-direction:column;align-items:center;flex:1;padding:0 8px;">
          <span style="font-size:13px;padding:5px 12px;font-weight:700;margin-bottom:18px;background:${pal.timeBg};color:${pal.timeTxt};border-radius:8px;border:1px solid ${pal.timeBorder};">16:00 WIB</span>
          <div style="margin-bottom:16px;">${inlineSvgSlide(m16.icon, 54, c16)}</div>
          <span style="font-size:16px;font-weight:800;line-height:1.28;color:${c16};">${esc(m16.text)}</span>
        </div>
      </div>
      ${waveHtml}
    </div>`;
}

function buatHtmlSlide(slideObj, wilayah, tema, flashState = false) {
  const pal = dapatkanPaletSlide(tema);
  const kartuHtml = (slideObj.data || []).map((item, idx) =>
    buatHtmlKartuSlide(item, tema, idx > 0 ? 'margin-left:38px;' : '', flashState)
  ).join('');

  return `
    <div style="position:relative;overflow:hidden;border-radius:20px;margin:0 auto;background:linear-gradient(180deg,${pal.bgTop} 0%,${pal.bgBottom} 100%);width:1920px;height:1080px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;padding:56px 96px;border:2px solid ${pal.frameBorder};font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
      <div style="position:absolute;top:68px;left:96px;font-size:18px;font-weight:800;color:${pal.sideTxt};text-transform:uppercase;letter-spacing:0.04em;">
        SUMBER: HTTPS://WWW.BMKG.GO.ID/
      </div>
      <div style="position:absolute;top:68px;right:96px;font-size:18px;font-weight:800;color:${pal.sideTxt};text-transform:uppercase;letter-spacing:0.04em;">
        DINAS PARIWISATA DIY
      </div>
      <div style="text-align:center;padding-top:14px;flex-shrink:0;">
        <h2 style="font-size:54px;line-height:1.05;font-weight:900;color:${pal.titleCol};letter-spacing:0.05em;text-transform:uppercase;margin:0;">INFO PRAKIRAAN CUACA</h2>
        <h3 style="font-size:38px;line-height:1.15;font-weight:800;color:${pal.subCol};text-transform:uppercase;margin:12px 0 0 0;">${esc(formatRegionTitle(wilayah))}</h3>
        <div style="margin-top:20px;">
          <span style="display:inline-block;background:${pal.pillBg};border:2.5px solid ${pal.pillBorder};border-radius:40px;padding:13px 44px;font-size:26px;line-height:1.2;font-weight:900;color:${pal.pillTxt};text-transform:uppercase;">${esc(formatTanggalLengkap(slideObj.tanggal))}${slideObj.bagian ? ` &bull; ${esc(slideObj.bagian)}` : ''}</span>
        </div>
      </div>
      <div style="flex:1;display:flex;align-items:center;justify-content:center;padding-top:10px;">
        <div style="display:flex;flex-direction:row;justify-content:center;align-items:stretch;width:100%;">
          ${kartuHtml}
        </div>
      </div>
      <div style="margin-top:16px;padding-top:22px;border-top:2px solid ${pal.footerLine};text-align:center;color:${pal.sideTxt};font-size:20px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;">
        SUMBER DATA: BMKG (BMKG.GO.ID) &bull; DINAS PARIWISATA DIY
      </div>
    </div>`;
}

function updateScaleSlideshow() {
  const wrap = $('dnc-ss-scale-wrap');
  const overlay = $('dnc-slideshow-overlay');
  if (!wrap || !overlay || overlay.classList.contains('dnc-disembunyikan')) return;
  const availW = overlay.clientWidth - 28;
  const availH = overlay.clientHeight - 90;
  const scale = Math.min(availW / 1920, availH / 1080, 1);
  wrap.style.width = '1920px';
  wrap.style.height = '1080px';
  wrap.style.transform = `scale(${scale})`;
}

function renderSlideAktif() {
  const cont = $('dnc-ss-content');
  const bar = $('dnc-ss-progress-bar');
  const durDetik = Math.max(4, ssState.durasiSlide || 5);
  cont.classList.remove('dnc-slide-enter');
  bar.style.transition = 'none';
  bar.style.width = '0%';
  void cont.offsetWidth;
  bar.style.transition = `width ${durDetik}s linear`;
  bar.style.width = '100%';
  cont.innerHTML = buatHtmlSlide(ssState.slides[ssState.idx], ssState.wilayah, ssState.tema, false);
  updateScaleSlideshow();
  cont.classList.add('dnc-slide-enter');
}

function mulaiAudioPreview() {
  hentiAudioPreview();
  if (ssState.audioMode !== 'custom' || !ssState.customAudioFile) return;
  if (ssState.customAudioBlobUrl) URL.revokeObjectURL(ssState.customAudioBlobUrl);
  ssState.customAudioBlobUrl = URL.createObjectURL(ssState.customAudioFile);
  ssState.previewAudioEl = new Audio(ssState.customAudioBlobUrl);
  ssState.previewAudioEl.loop = true;
  ssState.previewAudioEl.volume = 0.6;
  ssState.previewAudioEl.play().catch(() => {});
}

function hentiAudioPreview() {
  if (ssState.previewAudioEl) {
    ssState.previewAudioEl.pause();
    ssState.previewAudioEl.currentTime = 0;
    ssState.previewAudioEl = null;
  }
}

function mulaiSlideshow(slides, wilayah, tema) {
  ssState.slides = slides;
  ssState.wilayah = wilayah;
  ssState.tema = tema;
  ssState.idx = 0;
  const durDetik = Math.max(4, ssState.durasiSlide || 5);
  $('dnc-ss-subtitle').textContent = `Wilayah: ${formatRegionTitle(wilayah)} (${tema === 'dark' ? 'Gelap' : 'Terang'}) — ${slides.length} Slide (${durDetik} dtk/slide)`;
  $('dnc-slideshow-overlay').classList.remove('dnc-disembunyikan');
  renderSlideAktif();
  mulaiAudioPreview();
  if (ssState.interval) clearInterval(ssState.interval);
  ssState.interval = setInterval(() => {
    ssState.idx = (ssState.idx + 1) % ssState.slides.length;
    renderSlideAktif();
  }, (durDetik + 0.4) * 1000);
}

function hentikanSlideshow() {
  if (ssState.interval) clearInterval(ssState.interval);
  ssState.interval = null;
  hentiAudioPreview();
  $('dnc-slideshow-overlay').classList.add('dnc-disembunyikan');
}

async function eksporVideoSlideshow() {
  if (ssState.interval) clearInterval(ssState.interval);
  hentiAudioPreview();
  tampilkanLoader('Menyiapkan mesin render Native HD 1080p...');

  let renderAudioEl = null;
  let audioCtx = null;

  try {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 500))]);
    }

    const pal = dapatkanPaletSlide(ssState.tema);
    const slideCanvases = [];
    for (let i = 0; i < ssState.slides.length; i++) {
      const sObj = ssState.slides[i];
      const hasPetir = (sObj.data || []).some(it => [it.cuaca_08, it.cuaca_12, it.cuaca_16].some(v => teks(v).includes('petir')));

      const cNorm = document.createElement('canvas');
      cNorm.width = 1920;
      cNorm.height = 1080;
      gambarSlideKeKanvas(cNorm.getContext('2d'), sObj, ssState.wilayah, ssState.tema, 0);

      let cFlash = null;
      if (hasPetir) {
        cFlash = document.createElement('canvas');
        cFlash.width = 1920;
        cFlash.height = 1080;
        gambarSlideKeKanvas(cFlash.getContext('2d'), sObj, ssState.wilayah, ssState.tema, 1);
      }
      slideCanvases.push({ normal: cNorm, flash: cFlash, hasPetir });
    }

    const vCanvas = document.createElement('canvas');
    vCanvas.width = 1920;
    vCanvas.height = 1080;
    const ctx = vCanvas.getContext('2d', { alpha: false });
    const fps = 30;
    const vStream = vCanvas.captureStream ? vCanvas.captureStream(fps) : null;
    if (!vStream) throw new Error('Browser tidak mendukung perekaman kanvas.');

    const combinedStream = new MediaStream(vStream.getVideoTracks());
    let hasAudio = false;

    if (ssState.audioMode === 'custom' && ssState.customAudioBlobUrl) {
      renderAudioEl = new Audio(ssState.customAudioBlobUrl);
      renderAudioEl.loop = true;
      renderAudioEl.volume = 1.0;
      await new Promise(res => {
        renderAudioEl.oncanplaythrough = res;
        renderAudioEl.onerror = res;
        renderAudioEl.load();
        setTimeout(res, 3000);
      });
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        audioCtx = new AC();
        if (audioCtx.state === 'suspended') await audioCtx.resume();
        const dest = audioCtx.createMediaStreamDestination();
        const src = audioCtx.createMediaElementSource(renderAudioEl);
        src.connect(dest);
        src.connect(audioCtx.destination);
        const tracks = dest.stream.getAudioTracks();
        if (tracks.length) {
          combinedStream.addTrack(tracks[0]);
          hasAudio = true;
        }
      }
    }

    const kandidat = hasAudio
      ? ['video/mp4;codecs="avc1.42E01E, mp4a.40.2"', 'video/mp4;codecs="avc1.424028, mp4a.40.2"', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
      : ['video/mp4;codecs="avc1.42E01E"', 'video/mp4;codecs="avc1.424028"', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];

    let mimeType = '';
    let ext = 'webm';
    for (const t of kandidat) {
      if (MediaRecorder.isTypeSupported(t)) {
        mimeType = t;
        ext = t.includes('mp4') ? 'mp4' : 'webm';
        break;
      }
    }

    const recOpts = { videoBitsPerSecond: 10000000 };
    if (mimeType) recOpts.mimeType = mimeType;
    if (hasAudio) recOpts.audioBitsPerSecond = 128000;

    let recorder;
    try {
      recorder = new MediaRecorder(combinedStream, recOpts);
    } catch (_) {
      recorder = new MediaRecorder(combinedStream);
      ext = (recorder.mimeType || '').includes('mp4') ? 'mp4' : 'webm';
    }

    const chunks = [];
    recorder.ondataavailable = ev => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };

    const selesaiRekam = new Promise(resolve => {
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: recorder.mimeType || mimeType || 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Prakiraan_Cuaca_${ssState.wilayah.replace(/\s+/g, '_')}_${ssState.slides[0].tanggal}.${ext}`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        resolve();
      };
    });

    if (renderAudioEl) {
      renderAudioEl.currentTime = 0;
      renderAudioEl.play().catch(() => {});
    }

    // Gambar frame pertama sebelum start agar frame awal tidak hitam
    ctx.drawImage(slideCanvases[0].normal, 0, 0, 1920, 1080);
    recorder.start(250);

    const durasiSlideMs = Math.max(3, ssState.durasiSlide || 5) * 1000;
    const totalDurationMs = durasiSlideMs * slideCanvases.length;
    const crossfadeMs = 550;
    const startTime = performance.now();
    let lastUiPct = -1;

    await new Promise(resolveDraw => {
      const renderLoop = () => {
        const elapsed = performance.now() - startTime;
        if (elapsed >= totalDurationMs) {
          if (recorder.state !== 'inactive') recorder.stop();
          resolveDraw();
          return;
        }

        const sIdx = Math.min(Math.floor(elapsed / durasiSlideMs), slideCanvases.length - 1);
        const slideElapsed = elapsed - sIdx * durasiSlideMs;
        const curr = slideCanvases[sIdx];
        const pulseAlpha = curr.hasPetir ? (Math.sin((slideElapsed / 500) * Math.PI) + 1) / 2 : 0;

        ctx.globalAlpha = 1;
        if (sIdx > 0 && slideElapsed < crossfadeMs) {
          const tFade = slideElapsed / crossfadeMs;
          const easeFade = tFade * tFade * (3 - 2 * tFade);
          ctx.drawImage(slideCanvases[sIdx - 1].normal, 0, 0, 1920, 1080);
          ctx.globalAlpha = easeFade;
          ctx.drawImage(curr.normal, 0, 0, 1920, 1080);
          if (curr.hasPetir && curr.flash) {
            ctx.globalAlpha = easeFade * pulseAlpha;
            ctx.drawImage(curr.flash, 0, 0, 1920, 1080);
          }
          ctx.globalAlpha = 1;
        } else {
          ctx.drawImage(curr.normal, 0, 0, 1920, 1080);
          if (curr.hasPetir && curr.flash) {
            ctx.globalAlpha = pulseAlpha;
            ctx.drawImage(curr.flash, 0, 0, 1920, 1080);
            ctx.globalAlpha = 1;
          }
        }

        // Progress bar tipis di bagian atas
        const prog = Math.min(slideElapsed / durasiSlideMs, 1);
        ctx.fillStyle = pal.progTrack;
        ctx.fillRect(0, 0, 1920, 10);
        ctx.fillStyle = pal.progFill;
        ctx.fillRect(0, 0, 1920 * prog, 10);

        const pct = Math.min(99, Math.round((elapsed / totalDurationMs) * 100));
        if (pct !== lastUiPct) {
          lastUiPct = pct;
          const sisaDetik = Math.max(1, Math.ceil((totalDurationMs - elapsed) / 1000));
          tampilkanLoader(`Merekam video HD 1080p... ${pct}% (sisa ±${sisaDetik} dtk)`);
        }

        if (document.hidden) {
          setTimeout(renderLoop, 33);
        } else {
          requestAnimationFrame(renderLoop);
        }
      };
      renderLoop();
    });

    await selesaiRekam;
    sembunyikanLoader();
    tampilkanToast(`Video HD 1080p (${ext.toUpperCase()}, 10 Mbps) berhasil diunduh.`, 'success');
  } catch (e) {
    sembunyikanLoader();
    tampilkanToast(`Gagal merender video: ${e.message}`, 'error');
  } finally {
    if (renderAudioEl) { renderAudioEl.pause(); renderAudioEl = null; }
    if (audioCtx && audioCtx.state !== 'closed') audioCtx.close().catch(() => {});
    if (!$('dnc-slideshow-overlay').classList.contains('dnc-disembunyikan')) {
      const durDetik = Math.max(4, ssState.durasiSlide || 5);
      mulaiAudioPreview();
      ssState.interval = setInterval(() => {
        ssState.idx = (ssState.idx + 1) % ssState.slides.length;
        renderSlideAktif();
      }, (durDetik + 0.4) * 1000);
    }
  }
}
// ===== AKHIR BLOK: DNC_M2_STUDIO_VIDEO =====

// ===== BLOK: DNC_M3_DASHBOARD_BMKG =====
let _chartCuacaInst = null;

async function renderGrafikDistribusiCuaca(daftarPrakiraan) {
  try {
    const ChartLib = await muatChartJs();
    const ctx = $('dnc-chart-cuaca');
    if (!ctx) return;

    const kategori = {
      cerah: DAFTAR_KABUPATEN.map(() => 0),
      berawan: DAFTAR_KABUPATEN.map(() => 0),
      hujan: DAFTAR_KABUPATEN.map(() => 0),
      petir: DAFTAR_KABUPATEN.map(() => 0)
    };

    (daftarPrakiraan || []).forEach(item => {
      const idxKab = DAFTAR_KABUPATEN.findIndex(k => teks(k) === teks(item.nama_kabupaten));
      if (idxKab === -1) return;
      [item.cuaca_08, item.cuaca_12, item.cuaca_16].forEach(c => {
        const s = teks(c);
        if (s.includes('petir')) kategori.petir[idxKab]++;
        else if (s.includes('hujan')) kategori.hujan[idxKab]++;
        else if (s.includes('cerah')) kategori.cerah[idxKab]++;
        else if (s.includes('berawan') || s.includes('kabut')) kategori.berawan[idxKab]++;
      });
    });

    if (_chartCuacaInst) _chartCuacaInst.destroy();
    const isDark = document.documentElement.classList.contains('dark');
    const txtCol = isDark ? '#cbd5e1' : '#475569';
    const gridCol = isDark ? 'rgba(148,163,184,0.16)' : 'rgba(148,163,184,0.25)';

    _chartCuacaInst = new ChartLib(ctx, {
      type: 'bar',
      data: {
        labels: DAFTAR_KABUPATEN,
        datasets: [
          { label: 'Cerah', data: kategori.cerah, backgroundColor: '#facc15', borderRadius: 4 },
          { label: 'Berawan / Kabut', data: kategori.berawan, backgroundColor: '#94a3b8', borderRadius: 4 },
          { label: 'Hujan', data: kategori.hujan, backgroundColor: '#3b82f6', borderRadius: 4 },
          { label: 'Hujan Petir', data: kategori.petir, backgroundColor: '#ef4444', borderRadius: 4 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { color: txtCol, boxWidth: 12, font: { size: 11, weight: 'bold' } } }
        },
        scales: {
          x: { stacked: true, ticks: { color: txtCol, font: { size: 11 } }, grid: { display: false } },
          y: { stacked: true, beginAtZero: true, ticks: { stepSize: 1, color: txtCol }, grid: { color: gridCol } }
        }
      }
    });
  } catch (e) {
    tampilkanToast(e.message, 'warning');
  }
}

function renderTabelLogBmkg(logs) {
  const tbody = $('dnc-tabel-log-bmkg');
  if (!logs || !logs.length) {
    tbody.innerHTML = '<tr><td colspan="4" class="dnc-tabel-kosong">Belum ada riwayat sinkronisasi BMKG.</td></tr>';
    return;
  }
  tbody.innerHTML = logs.slice(0, 12).map(l => {
    const clsStatus = l.status === 'BERHASIL' ? 'dnc-badge-green' : (l.status === 'SEBAGIAN_GAGAL' ? 'dnc-badge-amber' : 'dnc-badge-red');
    return `
      <tr>
        <td data-label="Waktu">${esc(formatWaktuWib(l.dibuat_pada))}</td>
        <td data-label="Pemicu"><span class="dnc-badge dnc-badge-blue">${esc(l.pemicu)}</span></td>
        <td data-label="Status"><span class="dnc-badge ${clsStatus}">${esc(l.status)}</span></td>
        <td data-label="Ringkasan">
          <strong>${esc(l.jumlah_kalurahan)} adm4</strong> &rarr; ${esc(l.jumlah_destinasi_diperbarui)} baris
          ${l.pesan_ringkas ? `<div class="dnc-hint" style="margin:2px 0 0;">${esc(l.pesan_ringkas)}</div>` : ''}
        </td>
      </tr>`;
  }).join('');
}

async function muatDashboardBmkg(paksa = false) {
  if (!paksa && stateMemori.sudahDimuat.dashboard) return;
  try {
    const tgl = dapatkanTanggalPublikAktif();
    const [prkAktif, logs] = await Promise.all([
      muatPrakiraanByTanggal(tgl, true),
      muatLogSinkronisasi()
    ]);

    const kalUnik = new Set(prkAktif.map(d => d.kalurahan_id).filter(Boolean));
    const jmlWaspada = prkAktif.filter(it => [it.cuaca_08, it.cuaca_12, it.cuaca_16].some(v => teks(v).includes('petir'))).length;

    $('dnc-kpi-destinasi').textContent = String(prkAktif.length);
    $('dnc-kpi-kalurahan').textContent = String(kalUnik.size);
    $('dnc-kpi-waspada').textContent = String(jmlWaspada);
    $('dnc-kpi-waspada-card').classList.toggle('bahaya', jmlWaspada > 0);

    renderStatusAutoSyncUI();
    if (logs.length) {
      $('dnc-kpi-sync-terakhir').textContent = formatWaktuWib(logs[0].dibuat_pada);
      const jadwalInfo = formatRingkasJadwalSync();
      $('dnc-kpi-sync-status').textContent = `${logs[0].status} (${logs[0].jumlah_kalurahan} kalurahan) • ${jadwalInfo}`;
    } else {
      $('dnc-kpi-sync-terakhir').textContent = 'Belum pernah';
      $('dnc-kpi-sync-status').textContent = formatRingkasJadwalSync();
    }

    renderTabelLogBmkg(logs);
    await renderGrafikDistribusiCuaca(prkAktif);
    stateMemori.sudahDimuat.dashboard = true;
  } catch (e) {
    tampilkanToast(e.message || 'Gagal memuat dashboard.', 'error');
  }
}

function jamWibSekarangHHMM() {
  const now = new Date();
  const utcMs = now.getTime() + (now.getTimezoneOffset() * 60000);
  const wib = new Date(utcMs + (7 * 3600000));
  return `${String(wib.getHours()).padStart(2, '0')}:${String(wib.getMinutes()).padStart(2, '0')}`;
}

function formatRingkasJadwalSync() {
  const cfg = stateMemori.pengaturan || {};
  if (cfg.sinkron_bmkg_otomatis === false) return 'Auto-Tarik: NONAKTIF';
  const daftarJam = [cfg.jam_sinkron_1 || '05:30', cfg.jam_sinkron_2 || ''].filter(Boolean);
  return `Auto-Tarik: ${daftarJam.join(' & ')} WIB`;
}

function renderStatusAutoSyncUI() {
  const cfg = stateMemori.pengaturan || {};
  const aktif = cfg.sinkron_bmkg_otomatis !== false;
  const btn = $('dnc-btn-toggle-auto-sync');
  const lbl = $('dnc-label-auto-sync');
  if (!btn || !lbl) return;
  const daftarJam = [cfg.jam_sinkron_1 || '05:30', cfg.jam_sinkron_2 || ''].filter(Boolean);
  lbl.textContent = aktif ? `Tarik Otomatis: AKTIF (${daftarJam.join(', ')})` : 'Tarik Otomatis: NONAKTIF';
  btn.classList.toggle('dnc-btn-success', aktif);
  btn.classList.toggle('dnc-btn-secondary', !aktif);
}

async function toggleAutoSync(btn) {
  if (!stateMemori.user || stateMemori.user.role !== 'admin') {
    tampilkanToast('Hanya Administrator yang dapat mengubah status Tarik Otomatis.', 'warning');
    return;
  }
  const cfg = stateMemori.pengaturan || {};
  const statusBaru = cfg.sinkron_bmkg_otomatis === false;
  await denganLoading(btn, 'Menyimpan...', async () => {
    await simpanPengaturanAplikasi({ sinkron_bmkg_otomatis: statusBaru });
    renderStatusAutoSyncUI();
    isiFormPengaturan();
    if (stateMemori.menuAktif === 'DNC-M3') await muatDashboardBmkg(true);
    tampilkanToast(statusBaru ? 'Tarik Otomatis BMKG diaktifkan.' : 'Tarik Otomatis BMKG dinonaktifkan.', 'success');
  });
}

function bukaModalAturJadwalSync() {
  if (!stateMemori.user || stateMemori.user.role !== 'admin') {
    tampilkanToast('Hanya Administrator yang dapat mengatur jadwal penarikan.', 'warning');
    return;
  }
  const cfg = stateMemori.pengaturan || {};
  const aktif = cfg.sinkron_bmkg_otomatis !== false;
  const jam1 = cfg.jam_sinkron_1 || '05:30';
  const jam2 = cfg.jam_sinkron_2 || '';

  const isiHtml = `
    <p class="dnc-hint" style="margin:0 0 14px; font-size:0.82rem;">
      Atur waktu penarikan prakiraan cuaca otomatis dari BMKG (zona waktu WIB). Jadwal ini dijalankan otomatis oleh server Supabase (Edge Function + Cron) sekaligus dipantau saat panel pengelola terbuka.
    </p>
    <form id="dnc-form-jadwal-sync" novalidate>
      <div class="dnc-form-group">
        <label class="dnc-check-row">
          <input type="checkbox" id="dnc-mod-cron-aktif" ${aktif ? 'checked' : ''}>
          <span>Aktifkan Tarik Data BMKG Otomatis</span>
        </label>
      </div>
      <div class="dnc-grid-2" style="gap:12px;">
        <div class="dnc-form-group">
          <label for="dnc-mod-jam-1" class="dnc-label">Waktu Tarik 1 (WIB) *</label>
          <input type="time" id="dnc-mod-jam-1" class="dnc-input" value="${esc(jam1)}" required>
        </div>
        <div class="dnc-form-group">
          <label for="dnc-mod-jam-2" class="dnc-label">Waktu Tarik 2 (WIB, Opsional)</label>
          <input type="time" id="dnc-mod-jam-2" class="dnc-input" value="${esc(jam2)}">
          <p class="dnc-hint">Kosongkan bila hanya ingin menarik 1 kali sehari.</p>
        </div>
      </div>
    </form>
  `;
  const aksiHtml = `
    <button type="button" id="dnc-mod-jadwal-batal" class="dnc-btn dnc-btn-secondary dnc-btn-sm">Batal</button>
    <button type="button" id="dnc-mod-jadwal-simpan" class="dnc-btn dnc-btn-primary dnc-btn-sm">${svgMarkup('icon-check')} Simpan Jadwal</button>
  `;
  bukaModal({ judul: 'Pengaturan Waktu Tarik Otomatis BMKG', isiHtml, aksiHtml });

  $('dnc-mod-jadwal-batal').addEventListener('click', tutupModal);
  $('dnc-mod-jadwal-simpan').addEventListener('click', async () => {
    const j1 = $('dnc-mod-jam-1').value.trim();
    const j2 = $('dnc-mod-jam-2').value.trim();
    const isAktif = $('dnc-mod-cron-aktif').checked;
    if (!j1) {
      tampilkanToast('Waktu Tarik 1 (WIB) wajib diisi.', 'warning');
      return;
    }
    await denganLoading($('dnc-mod-jadwal-simpan'), 'Menyimpan...', async () => {
      await simpanPengaturanAplikasi({
        sinkron_bmkg_otomatis: isAktif,
        jam_sinkron_1: j1,
        jam_sinkron_2: j2 || null
      });
      tutupModal();
      renderStatusAutoSyncUI();
      isiFormPengaturan();
      if (stateMemori.menuAktif === 'DNC-M3') await muatDashboardBmkg(true);
      tampilkanToast(`Jadwal tarik otomatis disimpan (${j1}${j2 ? ' & ' + j2 : ''} WIB).`, 'success');
    });
  });
}

let _autoSyncWatcher = null;
let _autoSyncRunning = false;
let _lastAutoSlotKey = '';

function initAutoSyncTimer() {
  if (_autoSyncWatcher) clearInterval(_autoSyncWatcher);
  _autoSyncWatcher = setInterval(async () => {
    if (_autoSyncRunning || !stateMemori.user) return;
    const cfg = stateMemori.pengaturan;
    if (!cfg || cfg.sinkron_bmkg_otomatis === false) return;
    const nowHHMM = jamWibSekarangHHMM();
    const daftarJam = [cfg.jam_sinkron_1 || '05:30', cfg.jam_sinkron_2 || ''].filter(Boolean);
    if (!daftarJam.includes(nowHHMM)) return;
    const slotKey = `${todayWibISO()} ${nowHHMM}`;
    if (_lastAutoSlotKey === slotKey) return;
    _lastAutoSlotKey = slotKey;
    _autoSyncRunning = true;
    try {
      tampilkanToast(`Menjalankan tarik otomatis BMKG jadwal ${nowHHMM} WIB...`, 'info');
      await eksekusiSinkronisasiBmkg(null, 'CRON_OTOMATIS');
      stateMemori.sudahDimuat.publik = false;
      stateMemori.sudahDimuat.dashboard = false;
      stateMemori.sudahDimuat.cuacaAdmin = false;
      if (stateMemori.menuAktif === 'DNC-M3') await muatDashboardBmkg(true);
      else if (stateMemori.menuAktif === 'DNC-M5') await muatFormCuacaAdmin(true);
      else await muatBerandaPublik(true);
      tampilkanToast(`Tarik otomatis BMKG jadwal ${nowHHMM} WIB selesai.`, 'success');
    } catch (e) {
      tampilkanToast(`Tarik otomatis ${nowHHMM} WIB gagal: ${e.message}`, 'error');
    } finally {
      _autoSyncRunning = false;
    }
  }, 30000);
}

async function jalankanTarikBmkg(btn) {
  await denganLoading(btn, 'Menarik BMKG...', async () => {
    const res = await eksekusiSinkronisasiBmkg((statusTeks) => {
      if (btn) btn.textContent = statusTeks;
    }, 'MANUAL_ADMIN');
    stateMemori.sudahDimuat.publik = false;
    stateMemori.sudahDimuat.dashboard = false;
    stateMemori.sudahDimuat.cuacaAdmin = false;
    const labelMode = res && res.mode === 'edge_function' ? 'via Server Edge Function' : 'via Browser';
    if (res && res.gagal_kalurahan > 0) {
      tampilkanToast(`Sinkronisasi BMKG (${labelMode}) selesai sebagian: ${res.jumlah_kalurahan}/${res.total_kalurahan} kalurahan berhasil (${res.gagal_kalurahan} gagal).`, 'warning');
    } else {
      tampilkanToast(`Sinkronisasi BMKG (${labelMode}) selesai: ${res.jumlah_kalurahan} kalurahan, ${res.jumlah_destinasi_diperbarui} baris prakiraan diperbarui.`, 'success');
    }
    if (stateMemori.menuAktif === 'DNC-M3') await muatDashboardBmkg(true);
    if (stateMemori.menuAktif === 'DNC-M5') await muatFormCuacaAdmin(true);
    await muatBerandaPublik(true);
  });
}
// ===== AKHIR BLOK: DNC_M3_DASHBOARD_BMKG =====

// ===== BLOK: DNC_M4_OVERLAY_KALURAHAN =====
let _subtabM4 = 'destinasi';

function setSubtabM4(tab) {
  _subtabM4 = tab;
  $('dnc-subtab-destinasi').classList.toggle('aktif', tab === 'destinasi');
  $('dnc-subtab-kalurahan').classList.toggle('aktif', tab === 'kalurahan');
  $('dnc-wrap-destinasi').classList.toggle('dnc-disembunyikan', tab !== 'destinasi');
  $('dnc-wrap-kalurahan').classList.toggle('dnc-disembunyikan', tab !== 'kalurahan');
}

function renderTabelDestinasiM4() {
  const q = teks($('dnc-cari-m4-dest').value.trim());
  const list = stateMemori.destinasi.filter(d =>
    !q || teks(d.nama_destinasi).includes(q) || teks(d.nama_kalurahan).includes(q) || teks(d.kode_adm4).includes(q) || teks(d.nama_kabupaten).includes(q)
  );
  const tbody = $('dnc-tabel-destinasi');
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="dnc-tabel-kosong">Belum ada data destinasi wisata.</td></tr>';
    return;
  }
  tbody.innerHTML = list.map(d => `
    <tr>
      <td data-label="Urutan"><strong>#${esc(d.urutan_tampil)}</strong></td>
      <td data-label="Nama Destinasi"><strong>${esc(d.nama_destinasi)}</strong></td>
      <td data-label="Overlay Kalurahan">
        <div>${esc(d.nama_kalurahan)}</div>
        <span class="dnc-select-all">${esc(d.kode_adm4)}</span>
      </td>
      <td data-label="Wilayah">${esc(d.nama_kabupaten)}<div class="dnc-hint" style="margin:2px 0 0;">Kec. ${esc(d.nama_kecamatan)}</div></td>
      <td data-label="Kategori">${d.is_pantai ? '<span class="dnc-badge dnc-badge-blue">Area Pantai</span>' : '<span class="dnc-badge dnc-badge-slate">Non-Pantai</span>'}</td>
      <td data-label="Status Tayang">${d.tampil_publik ? '<span class="dnc-badge dnc-badge-green">Aktif Tayang</span>' : '<span class="dnc-badge dnc-badge-amber">Disembunyikan</span>'}</td>
      <td data-label="Aksi">
        <div class="dnc-aksi-sel">
          <button type="button" class="dnc-btn dnc-btn-secondary dnc-btn-sm" data-edit-dest="${esc(d.id)}">Ubah</button>
          <button type="button" class="dnc-btn dnc-btn-danger dnc-btn-sm" data-hapus-dest="${esc(d.id)}">Hapus</button>
        </div>
      </td>
    </tr>
  `).join('');

  tbody.querySelectorAll('[data-edit-dest]').forEach(btn => {
    btn.addEventListener('click', () => {
      const obj = stateMemori.destinasi.find(x => x.id === btn.getAttribute('data-edit-dest'));
      if (obj) bukaModalFormDestinasi(obj);
    });
  });
  tbody.querySelectorAll('[data-hapus-dest]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const obj = stateMemori.destinasi.find(x => x.id === btn.getAttribute('data-hapus-dest'));
      if (!obj) return;
      const ya = await bukaKonfirmasi('Hapus Destinasi Wisata', `Hapus "${obj.nama_destinasi}" beserta seluruh riwayat prakiraan cuacanya?`, 'Ya, Hapus');
      if (!ya) return;
      await denganLoading(btn, '...', async () => {
        await hapusDestinasi(obj.id);
        stateMemori.sudahDimuat.publik = false;
        stateMemori.sudahDimuat.dashboard = false;
        stateMemori.sudahDimuat.cuacaAdmin = false;
        await muatMasterM4(true);
        tampilkanToast('Destinasi berhasil dihapus dari database.', 'success');
      });
    });
  });
}

function renderTabelKalurahanM4() {
  const q = teks($('dnc-cari-m4-kal').value.trim());
  const list = stateMemori.kalurahan.filter(k =>
    !q || teks(k.kode_adm4).includes(q) || teks(k.nama_kalurahan).includes(q) || teks(k.nama_kecamatan).includes(q) || teks(k.nama_kabupaten).includes(q)
  );
  const tbody = $('dnc-tabel-kalurahan');
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="dnc-tabel-kosong">Belum ada data master kalurahan (adm4).</td></tr>';
    return;
  }
  tbody.innerHTML = list.map(k => `
    <tr>
      <td data-label="Kode adm4"><span class="dnc-select-all">${esc(k.kode_adm4)}</span></td>
      <td data-label="Kalurahan"><strong>${esc(k.nama_kalurahan)}</strong></td>
      <td data-label="Kecamatan">${esc(k.nama_kecamatan)}</td>
      <td data-label="Kabupaten / Kota">${esc(k.nama_kabupaten)}</td>
      <td data-label="Kode Perairan">${k.kode_perairan_bmkg ? `<span class="dnc-badge dnc-badge-blue">${esc(k.kode_perairan_bmkg)}</span>` : '<span class="dnc-hint">-</span>'}</td>
      <td data-label="Aksi">
        <div class="dnc-aksi-sel">
          <button type="button" class="dnc-btn dnc-btn-secondary dnc-btn-sm" data-edit-kal="${esc(k.id)}">Ubah</button>
          <button type="button" class="dnc-btn dnc-btn-danger dnc-btn-sm" data-hapus-kal="${esc(k.id)}">Hapus</button>
        </div>
      </td>
    </tr>
  `).join('');

  tbody.querySelectorAll('[data-edit-kal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const obj = stateMemori.kalurahan.find(x => x.id === btn.getAttribute('data-edit-kal'));
      if (obj) bukaModalFormKalurahan(obj);
    });
  });
  tbody.querySelectorAll('[data-hapus-kal]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const obj = stateMemori.kalurahan.find(x => x.id === btn.getAttribute('data-hapus-kal'));
      if (!obj) return;
      const ya = await bukaKonfirmasi('Hapus Master Kalurahan', `Hapus kalurahan "${obj.nama_kalurahan}" (${obj.kode_adm4})? Penghapusan ditolak jika masih dipakai destinasi.`, 'Ya, Hapus');
      if (!ya) return;
      await denganLoading(btn, '...', async () => {
        await hapusKalurahan(obj.id);
        await muatMasterM4(true);
        tampilkanToast('Master kalurahan berhasil dihapus.', 'success');
      });
    });
  });
}

function bukaModalFormKalurahan(editObj = null) {
  const isiHtml = `
    <form id="dnc-form-kalurahan" novalidate>
      <div class="dnc-form-group">
        <label for="dnc-fkal-adm4" class="dnc-label">Kode Wilayah Tingkat IV BMKG (adm4) *</label>
        <input type="text" id="dnc-fkal-adm4" class="dnc-input" placeholder="Contoh: 34.03.09.2001" value="${esc(editObj ? editObj.kode_adm4 : '')}" required>
        <p class="dnc-hint">Format kode Kepmendagri / BMKG untuk wilayah DIY (diawali 34.xx.xx.xxxx).</p>
      </div>
      <div class="dnc-grid-2" style="gap:12px;">
        <div class="dnc-form-group">
          <label for="dnc-fkal-nama" class="dnc-label">Nama Kalurahan / Kelurahan *</label>
          <input type="text" id="dnc-fkal-nama" class="dnc-input" placeholder="Contoh: Kemadang" value="${esc(editObj ? editObj.nama_kalurahan : '')}" required>
        </div>
        <div class="dnc-form-group">
          <label for="dnc-fkal-kec" class="dnc-label">Kecamatan / Kapanewon *</label>
          <input type="text" id="dnc-fkal-kec" class="dnc-input" placeholder="Contoh: Tanjungsari" value="${esc(editObj ? editObj.nama_kecamatan : '')}" required>
        </div>
      </div>
      <div class="dnc-grid-2" style="gap:12px;">
        <div class="dnc-form-group">
          <label for="dnc-fkal-kab" class="dnc-label">Kabupaten / Kota *</label>
          <select id="dnc-fkal-kab" class="dnc-select">
            ${DAFTAR_KABUPATEN.map(k => `<option value="${esc(k)}" ${editObj && editObj.nama_kabupaten === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}
          </select>
        </div>
        <div class="dnc-form-group">
          <label for="dnc-fkal-maritim" class="dnc-label">Kode Perairan BMKG (Opsional)</label>
          <input type="text" id="dnc-fkal-maritim" class="dnc-input" placeholder="Contoh: I.05 (Perairan DIY)" value="${esc(editObj ? (editObj.kode_perairan_bmkg || '') : '')}">
        </div>
      </div>
    </form>
  `;
  const aksiHtml = `
    <button type="button" id="dnc-fkal-batal" class="dnc-btn dnc-btn-secondary dnc-btn-sm">Batal</button>
    <button type="button" id="dnc-fkal-simpan" class="dnc-btn dnc-btn-primary dnc-btn-sm">Simpan Kalurahan</button>
  `;
  bukaModal({ judul: editObj ? 'Ubah Master Kalurahan' : 'Tambah Master Kalurahan (adm4)', isiHtml, aksiHtml });

  $('dnc-fkal-batal').addEventListener('click', tutupModal);
  $('dnc-fkal-simpan').addEventListener('click', async () => {
    const payload = {
      kode_adm4: $('dnc-fkal-adm4').value.trim(),
      nama_kalurahan: $('dnc-fkal-nama').value.trim(),
      nama_kecamatan: $('dnc-fkal-kec').value.trim(),
      nama_kabupaten: $('dnc-fkal-kab').value,
      kode_perairan_bmkg: $('dnc-fkal-maritim').value.trim() || null
    };
    if (!payload.kode_adm4 || !payload.nama_kalurahan || !payload.nama_kecamatan) {
      tampilkanToast('Kode adm4, nama kalurahan, dan kecamatan wajib diisi.', 'warning');
      return;
    }
    await denganLoading($('dnc-fkal-simpan'), 'Menyimpan...', async () => {
      await simpanKalurahan(payload, editObj ? editObj.id : null);
      tutupModal();
      await muatMasterM4(true);
      tampilkanToast('Master kalurahan berhasil disimpan.', 'success');
    });
  });
}

function bukaModalImporKalurahan() {
  const isiHtml = `
    <p class="dnc-hint" style="margin:0 0 10px; font-size:0.8rem;">
      Tempel daftar Kalurahan (1 baris per Kalurahan) dipisah koma atau titik koma:<br>
      <code>kode_adm4, nama_kalurahan, nama_kecamatan, nama_kabupaten, kode_perairan_opsional</code>
    </p>
    <div class="dnc-form-group">
      <textarea id="dnc-impor-kal-teks" class="dnc-textarea" rows="7" placeholder="34.03.09.2001, Kemadang, Tanjungsari, Gunungkidul, I.05&#10;34.04.16.2004, Hargobinangun, Pakem, Sleman,"></textarea>
    </div>
  `;
  const aksiHtml = `
    <button type="button" id="dnc-imp-batal" class="dnc-btn dnc-btn-secondary dnc-btn-sm">Batal</button>
    <button type="button" id="dnc-imp-proses" class="dnc-btn dnc-btn-primary dnc-btn-sm">Proses Impor</button>
  `;
  bukaModal({ judul: 'Impor Massal Master Kalurahan (adm4)', isiHtml, aksiHtml });
  $('dnc-imp-batal').addEventListener('click', tutupModal);
  $('dnc-imp-proses').addEventListener('click', async () => {
    const mentah = $('dnc-impor-kal-teks').value.trim();
    if (!mentah) return tampilkanToast('Masukkan minimal 1 baris data kalurahan.', 'warning');
    const baris = mentah.split(/\r?\n/).map(b => b.trim()).filter(Boolean);
    const parsed = [];
    baris.forEach(line => {
      const sep = line.includes(';') ? ';' : ',';
      const cols = line.split(sep).map(c => c.trim());
      if (cols.length >= 4 && cols[0] && cols[1] && cols[2]) {
        const kabValid = DAFTAR_KABUPATEN.find(k => teks(k) === teks(cols[3])) || 'Sleman';
        parsed.push({
          kode_adm4: cols[0],
          nama_kalurahan: cols[1],
          nama_kecamatan: cols[2],
          nama_kabupaten: kabValid,
          kode_perairan_bmkg: cols[4] || null
        });
      }
    });
    if (!parsed.length) return tampilkanToast('Format baris tidak valid. Gunakan 4-5 kolom dipisah koma.', 'error');
    await denganLoading($('dnc-imp-proses'), 'Mengimpor...', async () => {
      const jml = await imporMassalKalurahan(parsed);
      tutupModal();
      await muatMasterM4(true);
      tampilkanToast(`${jml} data master kalurahan berhasil diimpor.`, 'success');
    });
  });
}

function bukaModalFormDestinasi(editObj = null) {
  if (!stateMemori.kalurahan.length) {
    tampilkanToast('Tambahkan minimal 1 Master Kalurahan (adm4) terlebih dahulu.', 'warning');
    return;
  }
  const opsiKal = stateMemori.kalurahan.map(k =>
    `<option value="${esc(k.id)}" ${editObj && editObj.kalurahan_id === k.id ? 'selected' : ''}>${esc(k.nama_kalurahan)} — Kec. ${esc(k.nama_kecamatan)}, ${esc(k.nama_kabupaten)} (${esc(k.kode_adm4)})</option>`
  ).join('');

  const isiHtml = `
    <form id="dnc-form-destinasi" novalidate>
      <div class="dnc-form-group">
        <label for="dnc-fdst-nama" class="dnc-label">Nama Destinasi Wisata (DTW) *</label>
        <input type="text" id="dnc-fdst-nama" class="dnc-input" placeholder="Contoh: Pantai Baron / Kaliurang" value="${esc(editObj ? editObj.nama_destinasi : '')}" required>
      </div>
      <div class="dnc-form-group">
        <label for="dnc-fdst-kal" class="dnc-label">Overlay Wilayah Kalurahan BMKG (adm4) *</label>
        <select id="dnc-fdst-kal" class="dnc-select">${opsiKal}</select>
        <p class="dnc-hint">Data cuaca destinasi ini ditarik otomatis berdasarkan kode adm4 Kalurahan terpilih.</p>
      </div>
      <div class="dnc-form-group">
        <label for="dnc-fdst-urutan" class="dnc-label">Urutan Tampil</label>
        <input type="number" id="dnc-fdst-urutan" class="dnc-input" min="0" value="${esc(editObj ? editObj.urutan_tampil : stateMemori.destinasi.length + 1)}">
      </div>
      <div class="dnc-form-group">
        <label class="dnc-check-row">
          <input type="checkbox" id="dnc-fdst-pantai" ${editObj && editObj.is_pantai ? 'checked' : ''}>
          <span>Area Pantai (tampilkan informasi &amp; input Tinggi Gelombang)</span>
        </label>
      </div>
      <div class="dnc-form-group" style="margin-bottom:0;">
        <label class="dnc-check-row">
          <input type="checkbox" id="dnc-fdst-publik" ${!editObj || editObj.tampil_publik ? 'checked' : ''}>
          <span>Aktif Tayang di Beranda Publik &amp; Slideshow Video</span>
        </label>
      </div>
    </form>
  `;
  const aksiHtml = `
    <button type="button" id="dnc-fdst-batal" class="dnc-btn dnc-btn-secondary dnc-btn-sm">Batal</button>
    <button type="button" id="dnc-fdst-simpan" class="dnc-btn dnc-btn-primary dnc-btn-sm">Simpan Destinasi</button>
  `;
  bukaModal({ judul: editObj ? 'Ubah Destinasi Wisata' : 'Tambah Destinasi Wisata (Overlay)', isiHtml, aksiHtml });

  $('dnc-fdst-batal').addEventListener('click', tutupModal);
  $('dnc-fdst-simpan').addEventListener('click', async () => {
    const payload = {
      nama_destinasi: $('dnc-fdst-nama').value.trim(),
      kalurahan_id: $('dnc-fdst-kal').value,
      urutan_tampil: parseInt($('dnc-fdst-urutan').value, 10) || 0,
      is_pantai: $('dnc-fdst-pantai').checked,
      tampil_publik: $('dnc-fdst-publik').checked
    };
    if (!payload.nama_destinasi || !payload.kalurahan_id) {
      tampilkanToast('Nama destinasi dan wilayah kalurahan wajib diisi.', 'warning');
      return;
    }
    await denganLoading($('dnc-fdst-simpan'), 'Menyimpan...', async () => {
      await simpanDestinasi(payload, editObj ? editObj.id : null);
      tutupModal();
      stateMemori.sudahDimuat.publik = false;
      stateMemori.sudahDimuat.dashboard = false;
      stateMemori.sudahDimuat.cuacaAdmin = false;
      await muatMasterM4(true);
      tampilkanToast('Data destinasi overlay berhasil disimpan.', 'success');
    });
  });
}

async function muatMasterM4(paksa = false) {
  if (!paksa && stateMemori.sudahDimuat.master) return;
  try {
    await muatMasterKalurahan();
    await muatMasterDestinasi(false);
    renderTabelDestinasiM4();
    renderTabelKalurahanM4();
    stateMemori.sudahDimuat.master = true;
  } catch (e) {
    tampilkanToast(e.message || 'Gagal memuat master overlay.', 'error');
  }
}
// ===== AKHIR BLOK: DNC_M4_OVERLAY_KALURAHAN =====

// ===== BLOK: DNC_M5_INPUT_CUACA =====
function buatDropdownCuaca(selectedVal, destId, slot) {
  const opts = OPSI_CUACA_BMKG.map(op =>
    `<option value="${esc(op)}" ${selectedVal === op ? 'selected' : ''}>${esc(op)}</option>`
  ).join('');
  return `<select class="dnc-select dnc-select-sm dnc-sel-${slot}" data-dest-id="${esc(destId)}" data-asal="${esc(selectedVal)}">${opts}</select>`;
}

function renderTabelCuacaAdmin() {
  const kab = $('dnc-m5-filter-kab').value;
  const rows = stateMemori.cuacaAdmin.filter(r => kab === 'Semua' || teks(r.nama_kabupaten) === teks(kab));
  const tbody = $('dnc-tabel-cuaca-admin');

  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="dnc-tabel-kosong">Belum ada destinasi untuk filter wilayah ini.</td></tr>';
    return;
  }

  tbody.innerHTML = rows.map(item => {
    const waveEl = item.is_pantai
      ? `<input type="text" class="dnc-input dnc-input-sm dnc-wave-input dnc-inp-wave" data-dest-id="${esc(item.id)}" data-asal="${esc(item.tinggi_gelombang || '')}" value="${esc(item.tinggi_gelombang && item.tinggi_gelombang !== '-' ? item.tinggi_gelombang : '')}" placeholder="1.5 - 2.5 m">`
      : `<input type="hidden" class="dnc-inp-wave" data-dest-id="${esc(item.id)}" data-asal="-" value="-"><span class="dnc-badge dnc-badge-slate">Non-pantai</span>`;

    const badgeSumber = item.is_manual_override
      ? '<span class="dnc-badge dnc-badge-amber">MANUAL OVERRIDE</span>'
      : '<span class="dnc-badge dnc-badge-green">BMKG OTOMATIS</span>';

    const btnReset = item.is_manual_override
      ? `<button type="button" class="dnc-btn dnc-btn-secondary dnc-btn-sm" data-reset-bmkg="${esc(item.id)}" title="Kembalikan ke hasil BMKG terakhir">Reset BMKG</button>`
      : '';

    return `
      <tr data-row-dest="${esc(item.id)}">
        <td data-label="Lokasi Destinasi">
          <strong>${esc(item.nama_destinasi)}</strong>
          <div class="dnc-hint" style="margin:2px 0 0;">${esc(item.nama_kabupaten)} &bull; ${esc(item.nama_kecamatan)}</div>
        </td>
        <td data-label="Kalurahan & adm4">
          <div style="font-weight:700;">${esc(item.nama_kalurahan)}</div>
          <span class="dnc-select-all" title="Klik untuk menyalin kode adm4 BMKG">${esc(item.kode_adm4)}</span>
        </td>
        <td data-label="08.00 WIB">${buatDropdownCuaca(item.cuaca_08, item.id, 'w08')}</td>
        <td data-label="12.00 WIB">${buatDropdownCuaca(item.cuaca_12, item.id, 'w12')}</td>
        <td data-label="16.00 WIB">${buatDropdownCuaca(item.cuaca_16, item.id, 'w16')}</td>
        <td data-label="Gelombang">${waveEl}</td>
        <td data-label="Sumber & Aksi">
          <div style="display:flex; flex-direction:column; gap:5px; align-items:flex-start;">
            ${badgeSumber}
            <span class="dnc-hint" style="margin:0;">${item.diperbarui_pada ? esc(formatWaktuWib(item.diperbarui_pada)) : 'Belum diupdate'}</span>
            ${btnReset}
          </div>
        </td>
      </tr>`;
  }).join('');

  tbody.querySelectorAll('[data-reset-bmkg]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const destId = btn.getAttribute('data-reset-bmkg');
      const obj = stateMemori.cuacaAdmin.find(x => x.id === destId);
      const tgl = $('dnc-m5-tanggal').value;
      if (!obj || !tgl) return;
      await denganLoading(btn, 'Reset...', async () => {
        await resetOverrideKeBmkg(obj, tgl);
        stateMemori.sudahDimuat.publik = false;
        stateMemori.sudahDimuat.dashboard = false;
        await muatFormCuacaAdmin(true);
        tampilkanToast(`"${obj.nama_destinasi}" dikembalikan ke nilai BMKG otomatis.`, 'success');
      });
    });
  });
}

async function muatFormCuacaAdmin(paksa = false) {
  const inpTgl = $('dnc-m5-tanggal');
  if (!inpTgl.value) inpTgl.value = dapatkanTanggalPublikAktif();
  if (!paksa && stateMemori.sudahDimuat.cuacaAdmin) return;
  try {
    stateMemori.cuacaAdmin = await muatPrakiraanByTanggal(inpTgl.value, false);
    stateMemori.sudahDimuat.cuacaAdmin = true;
    renderTabelCuacaAdmin();
  } catch (e) {
    tampilkanToast(e.message || 'Gagal memuat form cuaca admin.', 'error');
  }
}

async function prosesSimpanCuacaMassal() {
  const tgl = $('dnc-m5-tanggal').value;
  if (!tgl) return tampilkanToast('Pilih tanggal prakiraan terlebih dahulu.', 'warning');

  const rowsEl = document.querySelectorAll('#dnc-tabel-cuaca-admin tr[data-row-dest]');
  if (!rowsEl.length) return tampilkanToast('Tidak ada baris data untuk disimpan.', 'info');

  const payload = [];
  rowsEl.forEach(tr => {
    const destId = tr.getAttribute('data-row-dest');
    const asalObj = stateMemori.cuacaAdmin.find(x => x.id === destId);
    const s08 = tr.querySelector('.dnc-sel-w08');
    const s12 = tr.querySelector('.dnc-sel-w12');
    const s16 = tr.querySelector('.dnc-sel-w16');
    const inpW = tr.querySelector('.dnc-inp-wave');

    const v08 = s08 ? s08.value : '-';
    const v12 = s12 ? s12.value : '-';
    const v16 = s16 ? s16.value : '-';
    const vWave = inpW ? (inpW.value.trim() || (asalObj && asalObj.is_pantai ? '' : '-')) : '-';

    const berubah =
      (s08 && s08.getAttribute('data-asal') !== v08) ||
      (s12 && s12.getAttribute('data-asal') !== v12) ||
      (s16 && s16.getAttribute('data-asal') !== v16) ||
      (inpW && inpW.getAttribute('data-asal') !== vWave);

    payload.push({
      destinasi_id: destId,
      cuaca_08: v08,
      cuaca_12: v12,
      cuaca_16: v16,
      tinggi_gelombang: vWave,
      is_manual_override: berubah ? true : Boolean(asalObj && asalObj.is_manual_override)
    });
  });

  await denganLoading($('dnc-btn-simpan-cuaca'), 'Menyimpan...', async () => {
    await simpanPrakiraanMassal(tgl, payload);
    stateMemori.sudahDimuat.publik = false;
    stateMemori.sudahDimuat.dashboard = false;
    await muatFormCuacaAdmin(true);
    tampilkanToast(`Prakiraan cuaca tanggal ${formatTanggalLengkap(tgl)} berhasil disimpan.`, 'success');
  });
}
// ===== AKHIR BLOK: DNC_M5_INPUT_CUACA =====

// ===== BLOK: DNC_M6_PENGATURAN_PENGGUNA =====
function isiFormPengaturan() {
  const cfg = stateMemori.pengaturan;
  if (!cfg) return;
  $('dnc-set-judul').value = cfg.judul_utama || '';
  $('dnc-set-subjudul').value = cfg.sub_judul || '';
  $('dnc-set-mode-tgl').value = cfg.mode_tanggal_publik || 'otomatis_besok';
  $('dnc-set-tgl-aktif').value = cfg.tanggal_publik_aktif ? String(cfg.tanggal_publik_aktif).slice(0, 10) : tambahHariISO(todayWibISO(), 1);
  $('dnc-set-periode-mulai').value = cfg.periode_mulai ? String(cfg.periode_mulai).slice(0, 10) : '';
  $('dnc-set-periode-selesai').value = cfg.periode_selesai ? String(cfg.periode_selesai).slice(0, 10) : '';
  $('dnc-set-cron-aktif').checked = cfg.sinkron_bmkg_otomatis !== false;
  if ($('dnc-set-jam-1')) $('dnc-set-jam-1').value = cfg.jam_sinkron_1 || '05:30';
  if ($('dnc-set-jam-2')) $('dnc-set-jam-2').value = cfg.jam_sinkron_2 || '';
  $('dnc-set-tgl-wrap').classList.toggle('dnc-disembunyikan', $('dnc-set-mode-tgl').value !== 'kunci_manual');
}

async function prosesSimpanPengaturan(e) {
  e.preventDefault();
  const payload = {
    judul_utama: $('dnc-set-judul').value.trim(),
    sub_judul: $('dnc-set-subjudul').value.trim(),
    mode_tanggal_publik: $('dnc-set-mode-tgl').value,
    tanggal_publik_aktif: $('dnc-set-tgl-aktif').value || null,
    periode_mulai: $('dnc-set-periode-mulai').value || null,
    periode_selesai: $('dnc-set-periode-selesai').value || null,
    sinkron_bmkg_otomatis: $('dnc-set-cron-aktif').checked,
    jam_sinkron_1: $('dnc-set-jam-1') ? ($('dnc-set-jam-1').value.trim() || '05:30') : '05:30',
    jam_sinkron_2: $('dnc-set-jam-2') ? ($('dnc-set-jam-2').value.trim() || null) : null
  };
  if (!payload.judul_utama || !payload.sub_judul) {
    tampilkanToast('Judul utama dan sub judul wajib diisi.', 'warning');
    return;
  }
  await denganLoading($('dnc-btn-simpan-pengaturan'), 'Menyimpan...', async () => {
    await simpanPengaturanAplikasi(payload);
    terapkanHeaderAplikasi();
    renderStatusAutoSyncUI();
    stateMemori.sudahDimuat.publik = false;
    stateMemori.sudahDimuat.dashboard = false;
    tampilkanToast('Pengaturan aplikasi berhasil diperbarui.', 'success');
  });
}

function renderTabelPengguna() {
  const tbody = $('dnc-tabel-pengguna');
  if (!stateMemori.pengguna.length) {
    tbody.innerHTML = '<tr><td colspan="4" class="dnc-tabel-kosong">Belum ada daftar pengguna pengelola.</td></tr>';
    return;
  }
  tbody.innerHTML = stateMemori.pengguna.map(u => {
    const diriSendiri = stateMemori.user && stateMemori.user.id === u.id;
    return `
      <tr>
        <td data-label="Nama & Email">
          <strong>${esc(u.nama_lengkap)}</strong>
          <div class="dnc-hint" style="margin:2px 0 0;">${esc(u.email)}</div>
        </td>
        <td data-label="Role"><span class="dnc-badge ${u.role === 'admin' ? 'dnc-badge-purple' : 'dnc-badge-blue'}">${esc(u.role.toUpperCase())}</span></td>
        <td data-label="Status"><span class="dnc-badge ${u.aktif ? 'dnc-badge-green' : 'dnc-badge-red'}">${u.aktif ? 'Aktif' : 'Nonaktif'}</span></td>
        <td data-label="Aksi">
          <div class="dnc-aksi-sel">
            <button type="button" class="dnc-btn dnc-btn-secondary dnc-btn-sm" data-edit-user="${esc(u.id)}">Ubah</button>
            ${!diriSendiri ? `<button type="button" class="dnc-btn ${u.aktif ? 'dnc-btn-danger' : 'dnc-btn-success'} dnc-btn-sm" data-toggle-user="${esc(u.id)}">${u.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button>` : '<span class="dnc-hint">Akun Anda</span>'}
          </div>
        </td>
      </tr>`;
  }).join('');

  tbody.querySelectorAll('[data-edit-user]').forEach(btn => {
    btn.addEventListener('click', () => {
      const obj = stateMemori.pengguna.find(x => x.id === btn.getAttribute('data-edit-user'));
      if (obj) bukaModalFormPengguna(obj);
    });
  });

  tbody.querySelectorAll('[data-toggle-user]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const obj = stateMemori.pengguna.find(x => x.id === btn.getAttribute('data-toggle-user'));
      if (!obj) return;
      const statusBaru = !obj.aktif;
      await denganLoading(btn, '...', async () => {
        if (IS_PREVIEW) {
          const idx = memoriPreview.pengguna.findIndex(x => x.id === obj.id);
          if (idx > -1) memoriPreview.pengguna[idx].aktif = statusBaru;
        } else {
          await initSupabase();
          const { error } = await sb.from('pengguna').update({ aktif: statusBaru }).eq('id', obj.id);
          if (error) throw new Error(terjemahkanErrorPg(error, 'ubah status pengguna'));
        }
        await muatM6Pengaturan(true);
        tampilkanToast(`Status akun "${obj.nama_lengkap}" diperbarui.`, 'success');
      });
    });
  });
}

function bukaModalFormPengguna(editObj = null) {
  const isiHtml = `
    <form id="dnc-form-user" novalidate>
      <div class="dnc-form-group">
        <label for="dnc-fusr-nama" class="dnc-label">Nama Lengkap *</label>
        <input type="text" id="dnc-fusr-nama" class="dnc-input" value="${esc(editObj ? editObj.nama_lengkap : '')}" required>
      </div>
      <div class="dnc-form-group">
        <label for="dnc-fusr-email" class="dnc-label">Email / Username *</label>
        <input type="email" id="dnc-fusr-email" class="dnc-input" value="${esc(editObj ? editObj.email : '')}" ${editObj ? 'disabled' : ''} required>
      </div>
      <div class="dnc-form-group">
        <label for="dnc-fusr-role" class="dnc-label">Peran (Role) *</label>
        <select id="dnc-fusr-role" class="dnc-select">
          <option value="operator" ${!editObj || editObj.role === 'operator' ? 'selected' : ''}>Operator (Input Cuaca &amp; Tarik BMKG)</option>
          <option value="admin" ${editObj && editObj.role === 'admin' ? 'selected' : ''}>Administrator (Akses Penuh)</option>
        </select>
        <p class="dnc-hint">Akun Operator langsung dapat login dengan hash SHA-256. Untuk akun Administrator baru, buat juga kredensialnya di Supabase Authentication.</p>
      </div>
      <div class="dnc-form-group" style="margin-bottom:0;">
        <label for="dnc-fusr-pass" class="dnc-label">${editObj ? 'Reset Kata Sandi Operator (Opsional)' : 'Kata Sandi Awal Operator *'}</label>
        <div class="dnc-pass-wrap">
          <input type="password" id="dnc-fusr-pass" class="dnc-input" placeholder="Minimal 6 karakter">
          <button type="button" id="dnc-fusr-toggle-pass" class="dnc-pass-toggle" aria-label="Intip kata sandi">${svgMarkup('icon-eye')}</button>
        </div>
      </div>
    </form>
  `;
  const aksiHtml = `
    <button type="button" id="dnc-fusr-batal" class="dnc-btn dnc-btn-secondary dnc-btn-sm">Batal</button>
    <button type="button" id="dnc-fusr-simpan" class="dnc-btn dnc-btn-primary dnc-btn-sm">Simpan Akun</button>
  `;
  bukaModal({ judul: editObj ? 'Ubah Akun Pengelola' : 'Tambah Akun Pengelola', isiHtml, aksiHtml });

  $('dnc-fusr-toggle-pass').addEventListener('click', (ev) => togglePassword('dnc-fusr-pass', ev.currentTarget));
  $('dnc-fusr-batal').addEventListener('click', tutupModal);
  $('dnc-fusr-simpan').addEventListener('click', async () => {
    const nama = $('dnc-fusr-nama').value.trim();
    const email = $('dnc-fusr-email').value.trim().toLowerCase();
    const role = $('dnc-fusr-role').value;
    const pass = $('dnc-fusr-pass').value;

    if (!nama || !email) return tampilkanToast('Nama lengkap dan email wajib diisi.', 'warning');
    if (!editObj && role === 'operator' && pass.length < 6) {
      return tampilkanToast('Kata sandi Operator minimal 6 karakter.', 'warning');
    }

    await denganLoading($('dnc-fusr-simpan'), 'Menyimpan...', async () => {
      const pwdHash = pass ? await hashTeks(pass) : null;
      if (IS_PREVIEW) {
        if (editObj) {
          const idx = memoriPreview.pengguna.findIndex(x => x.id === editObj.id);
          if (idx > -1) {
            memoriPreview.pengguna[idx].nama_lengkap = nama;
            memoriPreview.pengguna[idx].role = role;
            if (pwdHash) memoriPreview.pengguna[idx].password_hash = pwdHash;
          }
        } else {
          if (memoriPreview.pengguna.some(u => u.email === email)) throw new Error('Email sudah terdaftar.');
          memoriPreview.pengguna.push({ id: buatUuid(), dibuat_pada: new Date().toISOString(), email, nama_lengkap: nama, role, aktif: true, password_hash: pwdHash || '' });
        }
      } else {
        await initSupabase();
        if (editObj) {
          const upd = { nama_lengkap: nama, role };
          if (pwdHash) upd.password_hash = pwdHash;
          const { error } = await sb.from('pengguna').update(upd).eq('id', editObj.id);
          if (error) throw new Error(terjemahkanErrorPg(error, 'ubah akun pengguna'));
        } else {
          const ins = { id: buatUuid(), email, nama_lengkap: nama, role, aktif: true, password_hash: pwdHash || null };
          const { error } = await sb.from('pengguna').insert(ins);
          if (error) throw new Error(terjemahkanErrorPg(error, 'tambah akun pengguna'));
        }
      }
      tutupModal();
      await muatM6Pengaturan(true);
      tampilkanToast('Data akun pengelola berhasil disimpan.', 'success');
    });
  });
}

function bukaModalUbahSandi() {
  const isiHtml = `
    <form id="dnc-form-ganti-sandi" novalidate>
      <div class="dnc-form-group">
        <label for="dnc-gs-baru" class="dnc-label">Kata Sandi Baru *</label>
        <div class="dnc-pass-wrap">
          <input type="password" id="dnc-gs-baru" class="dnc-input" placeholder="Minimal 6 karakter" required>
          <button type="button" id="dnc-gs-toggle-1" class="dnc-pass-toggle" aria-label="Intip kata sandi">${svgMarkup('icon-eye')}</button>
        </div>
      </div>
      <div class="dnc-form-group" style="margin-bottom:0;">
        <label for="dnc-gs-konfirm" class="dnc-label">Konfirmasi Kata Sandi Baru *</label>
        <div class="dnc-pass-wrap">
          <input type="password" id="dnc-gs-konfirm" class="dnc-input" placeholder="Ulangi kata sandi baru" required>
          <button type="button" id="dnc-gs-toggle-2" class="dnc-pass-toggle" aria-label="Intip kata sandi">${svgMarkup('icon-eye')}</button>
        </div>
      </div>
    </form>
  `;
  const aksiHtml = `
    <button type="button" id="dnc-gs-batal" class="dnc-btn dnc-btn-secondary dnc-btn-sm">Batal</button>
    <button type="button" id="dnc-gs-simpan" class="dnc-btn dnc-btn-primary dnc-btn-sm">Perbarui Kata Sandi</button>
  `;
  bukaModal({ judul: 'Ubah Kata Sandi Akun Anda', isiHtml, aksiHtml });

  $('dnc-gs-toggle-1').addEventListener('click', (ev) => togglePassword('dnc-gs-baru', ev.currentTarget));
  $('dnc-gs-toggle-2').addEventListener('click', (ev) => togglePassword('dnc-gs-konfirm', ev.currentTarget));
  $('dnc-gs-batal').addEventListener('click', tutupModal);
  $('dnc-gs-simpan').addEventListener('click', async () => {
    const baru = $('dnc-gs-baru').value;
    const konf = $('dnc-gs-konfirm').value;
    if (baru.length < 6) return tampilkanToast('Kata sandi baru minimal 6 karakter.', 'warning');
    if (baru !== konf) return tampilkanToast('Konfirmasi kata sandi tidak cocok.', 'warning');

    await denganLoading($('dnc-gs-simpan'), 'Menyimpan...', async () => {
      if (IS_PREVIEW) {
        tutupModal();
        tampilkanToast('Kata sandi berhasil diperbarui (Mode Preview).', 'success');
        return;
      }
      await initSupabase();
      if (stateMemori.user && stateMemori.user.role === 'admin') {
        const { error } = await sb.auth.updateUser({ password: baru });
        if (error) throw new Error(error.message);
      } else if (stateMemori.user) {
        const pwdHash = await hashTeks(baru);
        const { error } = await sb.from('pengguna').update({ password_hash: pwdHash }).eq('id', stateMemori.user.id);
        if (error) throw new Error(terjemahkanErrorPg(error, 'ubah kata sandi'));
      }
      tutupModal();
      tampilkanToast('Kata sandi akun berhasil diperbarui.', 'success');
    });
  });
}

async function muatM6Pengaturan(paksa = false) {
  try {
    if (!stateMemori.sudahDimuat.pengaturan || paksa) await muatPengaturanAplikasi();
    isiFormPengaturan();
    if (!stateMemori.sudahDimuat.pengguna || paksa) {
      await muatPengguna();
      stateMemori.sudahDimuat.pengguna = true;
    }
    renderTabelPengguna();
  } catch (e) {
    tampilkanToast(e.message || 'Gagal memuat pengaturan dan pengguna.', 'error');
  }
}
// ===== AKHIR BLOK: DNC_M6_PENGATURAN_PENGGUNA =====

// ===== BLOK: DNC_BOOT =====
async function pindahMenu(kodeMenu) {
  const isAdmin = stateMemori.user && stateMemori.user.role === 'admin';
  if ((kodeMenu === 'DNC-M4' || kodeMenu === 'DNC-M6') && !isAdmin) {
    tampilkanToast('Menu ini hanya dapat diakses oleh Administrator.', 'warning');
    return;
  }
  if (kodeMenu !== 'DNC-M1' && !stateMemori.user) {
    bukaHalamanLogin();
    return;
  }

  stateMemori.menuAktif = kodeMenu;
  ['DNC-M1', 'DNC-M3', 'DNC-M4', 'DNC-M5', 'DNC-M6'].forEach(m => {
    const sec = $(`sec-${m.toLowerCase()}`);
    if (sec) sec.classList.toggle('dnc-disembunyikan', m !== kodeMenu);
  });

  document.querySelectorAll('[data-menu]').forEach(btn => {
    btn.classList.toggle('aktif', btn.getAttribute('data-menu') === kodeMenu);
  });

  $('dnc-hp-judul-menu').textContent = NAMA_MENU[kodeMenu] || 'Cuaca Destinasi DIY';
  $('dnc-cta-bar').classList.toggle('dnc-disembunyikan', kodeMenu !== 'DNC-M1');

  if (kodeMenu === 'DNC-M1') await muatBerandaPublik(false);
  else if (kodeMenu === 'DNC-M3') await muatDashboardBmkg(false);
  else if (kodeMenu === 'DNC-M4') await muatMasterM4(false);
  else if (kodeMenu === 'DNC-M5') await muatFormCuacaAdmin(false);
  else if (kodeMenu === 'DNC-M6') await muatM6Pengaturan(false);
}

async function segarkanMenuAktif() {
  tampilkanToast('Memperbarui data...', 'info');
  if (stateMemori.menuAktif === 'DNC-M1') await muatBerandaPublik(true);
  else if (stateMemori.menuAktif === 'DNC-M3') await muatDashboardBmkg(true);
  else if (stateMemori.menuAktif === 'DNC-M4') await muatMasterM4(true);
  else if (stateMemori.menuAktif === 'DNC-M5') await muatFormCuacaAdmin(true);
  else if (stateMemori.menuAktif === 'DNC-M6') await muatM6Pengaturan(true);
}

function pasangEventListeners() {
  // Tema & Refresh
  $('dnc-btn-theme').addEventListener('click', toggleTema);
  $('dnc-btn-refresh').addEventListener('click', segarkanMenuAktif);

  // Login & Logout
  $('dnc-btn-footer-admin').addEventListener('click', bukaHalamanLogin);
  $('dnc-btn-kembali-publik').addEventListener('click', tutupHalamanLogin);
  $('dnc-tab-role-admin').addEventListener('click', () => setTabPeranLogin('admin'));
  $('dnc-tab-role-operator').addEventListener('click', () => setTabPeranLogin('operator'));
  $('dnc-btn-toggle-pass').addEventListener('click', (ev) => togglePassword('dnc-login-password', ev.currentTarget));
  $('dnc-form-login').addEventListener('submit', prosesLogin);
  $('dnc-btn-keluar-desktop').addEventListener('click', prosesKeluar);
  $('dnc-btn-keluar-hp').addEventListener('click', prosesKeluar);

  // Navigasi Menu Desktop & HP
  document.querySelectorAll('[data-menu]').forEach(btn => {
    btn.addEventListener('click', () => pindahMenu(btn.getAttribute('data-menu')));
  });
  $('dnc-tabbar-lainnya').addEventListener('click', bukaSheetLainnya);
  $('dnc-sheet-lainnya').addEventListener('click', (ev) => {
    if (ev.target === $('dnc-sheet-lainnya')) tutupSheetLainnya();
  });

  // Modal & Konfirmasi
  $('dnc-modal-tutup').addEventListener('click', tutupModal);
  $('dnc-modal').addEventListener('click', (ev) => { if (ev.target === $('dnc-modal')) tutupModal(); });
  $('dnc-konfirmasi-batal').addEventListener('click', () => selesaikanKonfirmasi(false));
  $('dnc-konfirmasi-ya').addEventListener('click', () => selesaikanKonfirmasi(true));

  // DNC-M1 Filter, Pencarian & Pemilih Tanggal H+1 / H+2
  $('dnc-search-destinasi').addEventListener('input', renderGridPublik);
  $('dnc-filter-kabupaten').addEventListener('change', renderGridPublik);
  if ($('dnc-btn-tgl-h1')) $('dnc-btn-tgl-h1').addEventListener('click', () => pilihOffsetTanggalPublik(0));
  if ($('dnc-btn-tgl-h2')) $('dnc-btn-tgl-h2').addEventListener('click', () => pilihOffsetTanggalPublik(1));

  // DNC-M2 Studio Video
  $('dnc-btn-open-studio').addEventListener('click', bukaModalStudioVideo);
  $('dnc-btn-stop-ss').addEventListener('click', hentikanSlideshow);
  $('dnc-btn-download-video').addEventListener('click', eksporVideoSlideshow);
  window.addEventListener('resize', updateScaleSlideshow);

  // DNC-M3 Dashboard & Sync BMKG
  $('dnc-btn-toggle-auto-sync').addEventListener('click', (ev) => toggleAutoSync(ev.currentTarget));
  $('dnc-btn-atur-jadwal-sync').addEventListener('click', bukaModalAturJadwalSync);
  $('dnc-btn-sync-bmkg').addEventListener('click', (ev) => jalankanTarikBmkg(ev.currentTarget));

  // DNC-M4 Overlay Kalurahan & Master Destinasi
  $('dnc-subtab-destinasi').addEventListener('click', () => setSubtabM4('destinasi'));
  $('dnc-subtab-kalurahan').addEventListener('click', () => setSubtabM4('kalurahan'));
  $('dnc-btn-tambah-dest').addEventListener('click', () => bukaModalFormDestinasi(null));
  $('dnc-btn-tambah-kal').addEventListener('click', () => bukaModalFormKalurahan(null));
  $('dnc-btn-impor-kal').addEventListener('click', bukaModalImporKalurahan);
  $('dnc-cari-m4-dest').addEventListener('input', renderTabelDestinasiM4);
  $('dnc-cari-m4-kal').addEventListener('input', renderTabelKalurahanM4);

  // DNC-M5 Form Input Cuaca
  $('dnc-m5-tanggal').addEventListener('change', () => muatFormCuacaAdmin(true));
  $('dnc-m5-filter-kab').addEventListener('change', renderTabelCuacaAdmin);
  $('dnc-btn-sync-m5').addEventListener('click', (ev) => jalankanTarikBmkg(ev.currentTarget));
  $('dnc-btn-simpan-cuaca').addEventListener('click', prosesSimpanCuacaMassal);

  // DNC-M6 Pengaturan & Pengguna
  $('dnc-set-mode-tgl').addEventListener('change', (ev) => {
    $('dnc-set-tgl-wrap').classList.toggle('dnc-disembunyikan', ev.target.value !== 'kunci_manual');
  });
  $('dnc-form-pengaturan').addEventListener('submit', prosesSimpanPengaturan);
  $('dnc-btn-tambah-user').addEventListener('click', () => bukaModalFormPengguna(null));
  $('dnc-btn-ubah-sandi').addEventListener('click', bukaModalUbahSandi);
}

async function bootAplikasi() {
  initPwa();
  initTheme();
  initJamPublik();
  renderBannerPreview();
  pasangEventListeners();
  await cekSesiAwal();
  terapkanStatusSesiUI();
  await pindahMenu('DNC-M1');
  renderStatusAutoSyncUI();
  initAutoSyncTimer();
}

document.addEventListener('DOMContentLoaded', bootAplikasi);
// ===== AKHIR BLOK: DNC_BOOT =====
