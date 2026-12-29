import { supabase, getCurrentUserProfile } from './supabaseClient.js';
import { CONFIG } from './config.js';

const state = {
  school: {
    name: 'SMA Negeri 1 Nusantara',
    level: 'SMA',
    npsn: '20100123',
    accreditation: 'A',
    email: 'info@sman1nusantara.sch.id',
    phone: '(021) 555-0199',
    address: 'Jl. Pendidikan No. 1, Indonesia'
  },
  menus: [
    { label: 'Beranda', slug: 'beranda' },
    { label: 'Profil', slug: 'profil' },
    { label: 'Guru & Tendik', slug: 'guru' },
    { label: 'Statistik Siswa', slug: 'statistik' },
    { label: 'Akademik', slug: 'akademik' },
    { label: 'Prestasi', slug: 'prestasi' },
    { label: 'Berita', slug: 'berita' },
    { label: 'Pengumuman', slug: 'pengumuman' },
    { label: 'Galeri', slug: 'galeri' },
    { label: 'Dokumen', slug: 'dokumen' },
    { label: 'PPDB Online', slug: 'ppdb' },
    { label: 'Kontak', slug: 'kontak' }
  ],
  user: null,
  currentPage: 'beranda',
  activeAdminTab: localStorage.getItem('admin_active_tab') || 'ringkasan',
  openSidebarGroups: (() => {
    try {
      const saved = localStorage.getItem('admin_open_groups');
      return saved ? JSON.parse(saved) : { utama: true, cms: true, data: false, media: false, sistem: false };
    } catch {
      return { utama: true, cms: true, data: false, media: false, sistem: false };
    }
  })()
};

// ============================================================================
// KONFIGURASI MODUL CRUD ADMIN (TERHUBUNG KE SUPABASE)
// ============================================================================
const ADMIN_MODULES = {
  profiles: {
    title: 'Profil Sekolah',
    table: 'school_profiles',
    columns: ['section', 'title'],
    fields: [
      { name: 'section', label: 'Bagian (sejarah/visi/misi/sambutan)', required: true },
      { name: 'title', label: 'Judul', required: true },
      { name: 'content', label: 'Isi Konten', type: 'textarea' },
      { name: 'image_url', label: 'URL Gambar' }
    ]
  },
  pages: {
    title: 'Manajemen Halaman',
    table: 'pages',
    columns: ['title', 'slug', 'status'],
    fields: [
      { name: 'title', label: 'Judul Halaman', required: true },
      { name: 'slug', label: 'Slug URL', required: true },
      { name: 'status', label: 'Status', type: 'select', options: ['Published', 'Draft'] },
      { name: 'content', label: 'Isi Halaman', type: 'textarea' }
    ]
  },
  menus: {
    title: 'Manajemen Menu',
    table: 'menus',
    columns: ['title', 'url', 'sort_order', 'is_active'],
    fields: [
      { name: 'title', label: 'Nama Menu', required: true },
      { name: 'url', label: 'Link (#beranda, #profil, dll)', required: true },
      { name: 'sort_order', label: 'Urutan', type: 'number', default: 1 },
      { name: 'is_active', label: 'Aktif', type: 'select', options: ['true', 'false'] }
    ]
  },
  sliders: {
    title: 'Slider / Banner',
    table: 'sliders',
    columns: ['title', 'sort_order', 'is_active'],
    fields: [
      { name: 'title', label: 'Judul Banner', required: true },
      { name: 'subtitle', label: 'Subjudul' },
      { name: 'image_url', label: 'URL Gambar', required: true },
      { name: 'sort_order', label: 'Urutan', type: 'number', default: 1 }
    ]
  },
  news_categories: {
    title: 'Kategori Berita',
    table: 'news_categories',
    columns: ['name', 'slug'],
    fields: [
      { name: 'name', label: 'Nama Kategori', required: true },
      { name: 'slug', label: 'Slug', required: true }
    ]
  },
  news: {
    title: 'Berita Sekolah',
    table: 'news',
    columns: ['title', 'status', 'created_at'],
    fields: [
      { name: 'title', label: 'Judul Berita', required: true },
      { name: 'slug', label: 'Slug URL (otomatis jika kosong)' },
      { name: 'status', label: 'Status', type: 'select', options: ['Published', 'Draft'] },
      { name: 'summary', label: 'Ringkasan', type: 'textarea' },
      { name: 'content', label: 'Isi Berita Lengkap', type: 'textarea' },
      { name: 'thumbnail_url', label: 'URL Thumbnail' }
    ]
  },
  announcements: {
    title: 'Pengumuman',
    table: 'announcements',
    columns: ['title', 'is_pinned', 'created_at'],
    fields: [
      { name: 'title', label: 'Judul Pengumuman', required: true },
      { name: 'content', label: 'Isi Pengumuman', type: 'textarea', required: true },
      { name: 'is_pinned', label: 'Sematkan', type: 'select', options: ['false', 'true'] }
    ]
  },
  agendas: {
    title: 'Agenda & Kalender Pendidikan',
    table: 'agendas',
    columns: ['title', 'location', 'start_date'],
    fields: [
      { name: 'title', label: 'Nama Kegiatan', required: true },
      { name: 'location', label: 'Lokasi' },
      { name: 'start_date', label: 'Tanggal Mulai', type: 'date', required: true },
      { name: 'end_date', label: 'Tanggal Selesai', type: 'date' },
      { name: 'description', label: 'Keterangan', type: 'textarea' }
    ]
  },
  teachers: {
    title: 'Data Guru',
    table: 'teachers',
    columns: ['nip', 'name', 'subject', 'gender'],
    fields: [
      { name: 'nip', label: 'NIP / NUPTK' },
      { name: 'name', label: 'Nama Lengkap', required: true },
      { name: 'subject', label: 'Mata Pelajaran' },
      { name: 'gender', label: 'L/P', type: 'select', options: ['L', 'P'] }
    ]
  },
  staff: {
    title: 'Tenaga Kependidikan',
    table: 'staff',
    columns: ['nip', 'name', 'position', 'gender'],
    fields: [
      { name: 'nip', label: 'NIP' },
      { name: 'name', label: 'Nama Lengkap', required: true },
      { name: 'position', label: 'Jabatan', required: true },
      { name: 'gender', label: 'L/P', type: 'select', options: ['L', 'P'] }
    ]
  },
  classes: {
    title: 'Data Kelas / Rombel',
    table: 'classes',
    columns: ['name', 'grade_level', 'capacity'],
    fields: [
      { name: 'name', label: 'Nama Kelas (mis: X-A)', required: true },
      { name: 'grade_level', label: 'Tingkat (10/11/12)', required: true },
      { name: 'capacity', label: 'Kapasitas', type: 'number', default: 36 }
    ]
  },
  students: {
    title: 'Data Siswa',
    table: 'students',
    columns: ['nisn', 'name', 'gender', 'status'],
    fields: [
      { name: 'nisn', label: 'NISN', required: true },
      { name: 'nis', label: 'NIS' },
      { name: 'name', label: 'Nama Lengkap', required: true },
      { name: 'gender', label: 'L/P', type: 'select', options: ['L', 'P'] },
      { name: 'status', label: 'Status', type: 'select', options: ['Aktif', 'Lulus', 'Pindah'] }
    ]
  },
  achievements: {
    title: 'Prestasi',
    table: 'achievements',
    columns: ['title', 'level', 'year', 'recipient'],
    fields: [
      { name: 'title', label: 'Nama Prestasi', required: true },
      { name: 'category', label: 'Kategori' },
      { name: 'level', label: 'Tingkat (Kabupaten/Provinsi/Nasional)' },
      { name: 'year', label: 'Tahun', type: 'number', default: 2026 },
      { name: 'recipient', label: 'Penerima' }
    ]
  },
  extracurriculars: {
    title: 'Ekstrakurikuler',
    table: 'extracurriculars',
    columns: ['name', 'mentor', 'schedule'],
    fields: [
      { name: 'name', label: 'Nama Ekskul', required: true },
      { name: 'mentor', label: 'Pembina' },
      { name: 'schedule', label: 'Jadwal' },
      { name: 'description', label: 'Deskripsi', type: 'textarea' }
    ]
  },
  facilities: {
    title: 'Sarana & Prasarana',
    table: 'facilities',
    columns: ['name', 'condition', 'quantity'],
    fields: [
      { name: 'name', label: 'Nama Sarpras', required: true },
      { name: 'condition', label: 'Kondisi', type: 'select', options: ['Baik', 'Rusak Ringan', 'Rusak Berat'] },
      { name: 'quantity', label: 'Jumlah', type: 'number', default: 1 }
    ]
  },
  galleries: {
    title: 'Galeri Foto & Video',
    table: 'galleries',
    columns: ['title', 'type', 'created_at'],
    fields: [
      { name: 'title', label: 'Judul Galeri', required: true },
      { name: 'type', label: 'Tipe', type: 'select', options: ['photo', 'video'] },
      { name: 'video_url', label: 'URL YouTube (khusus video)' },
      { name: 'description', label: 'Deskripsi', type: 'textarea' }
    ]
  },
  documents: {
    title: 'Dokumen Download',
    table: 'documents',
    columns: ['title', 'category', 'download_count'],
    fields: [
      { name: 'title', label: 'Judul Dokumen', required: true },
      { name: 'category', label: 'Kategori' },
      { name: 'file_url', label: 'URL File', required: true }
    ]
  }
};

// ============================================================================
// STRUKTUR GRUP SIDEBAR DROPDOWN KIRI
// ============================================================================
const SIDEBAR_GROUPS = [
  {
    id: 'utama',
    label: 'Utama',
    icon: 'bi-grid-1x2-fill',
    items: [
      { key: 'ringkasan', icon: 'bi-speedometer2', text: 'Dashboard' },
      { key: 'identitas', icon: 'bi-building', text: 'Identitas Sekolah' }
    ]
  },
  {
    id: 'cms',
    label: 'CMS & Konten',
    icon: 'bi-layout-text-window-reverse',
    items: [
      { key: 'profiles', icon: 'bi-file-earmark-person', text: 'Profil Sekolah' },
      { key: 'pages', icon: 'bi-file-earmark-text', text: 'Halaman' },
      { key: 'menus', icon: 'bi-list-nested', text: 'Manajemen Menu' },
      { key: 'sliders', icon: 'bi-images', text: 'Slider / Banner' },
      { key: 'news', icon: 'bi-newspaper', text: 'Berita' },
      { key: 'news_categories', icon: 'bi-tags', text: 'Kategori Berita' },
      { key: 'announcements', icon: 'bi-megaphone', text: 'Pengumuman' },
      { key: 'agendas', icon: 'bi-calendar-event', text: 'Agenda' }
    ]
  },
  {
    id: 'data',
    label: 'Data Sekolah',
    icon: 'bi-database-fill',
    items: [
      { key: 'teachers', icon: 'bi-person-badge', text: 'Data Guru' },
      { key: 'staff', icon: 'bi-people', text: 'Tendik' },
      { key: 'students', icon: 'bi-mortarboard', text: 'Data Siswa' },
      { key: 'classes', icon: 'bi-door-open', text: 'Kelas / Rombel' },
      { key: 'achievements', icon: 'bi-trophy', text: 'Prestasi' },
      { key: 'extracurriculars', icon: 'bi-dribbble', text: 'Ekstrakurikuler' },
      { key: 'facilities', icon: 'bi-buildings', text: 'Sarpras' }
    ]
  },
  {
    id: 'media',
    label: 'Media & PPDB',
    icon: 'bi-collection-play-fill',
    items: [
      { key: 'galleries', icon: 'bi-images', text: 'Galeri Foto/Video' },
      { key: 'documents', icon: 'bi-folder2-open', text: 'Dokumen' },
      { key: 'ppdb', icon: 'bi-person-plus', text: 'PPDB Online' }
    ]
  },
  {
    id: 'sistem',
    label: 'Sistem',
    icon: 'bi-gear-fill',
    items: [
      { key: 'users', icon: 'bi-shield-check', text: 'Pengguna & Role' },
      { key: 'logs', icon: 'bi-clock-history', text: 'Log Aktivitas' }
    ]
  }
];

// ============================================================================
// UTILITY & INJEKSI STYLE MODERN (TANPA REGEX)
// ============================================================================
function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function makeSlug(text) {
  const s = String(text || 'berita').toLowerCase().trim();
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    const isAZ = ch >= 'a' && ch <= 'z';
    const is09 = ch >= '0' && ch <= '9';
    if (isAZ || is09) {
      out += ch;
    } else if (out.length > 0 && out[out.length - 1] !== '-') {
      out += '-';
    }
  }
  while (out.endsWith('-')) out = out.slice(0, -1);
  return (out || 'berita') + '-' + String(Date.now()).slice(-4);
}

function injectModernNavbarStyles() {
  if (document.getElementById('modernNavbarStyles')) return;
  const style = document.createElement('style');
  style.id = 'modernNavbarStyles';
  style.textContent = `
    body:not(.admin-mode) .navbar-main,
    body:not(.admin-mode) nav.navbar {
      background: rgba(255, 255, 255, 0.88) !important;
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border-bottom: 1px solid rgba(226, 232, 240, 0.9) !important;
      box-shadow: 0 8px 24px -18px rgba(15, 23, 42, 0.25) !important;
      padding-top: 0.55rem !important;
      padding-bottom: 0.55rem !important;
      position: sticky;
      top: 0;
      z-index: 1030;
      transition: all 0.2s ease;
    }
    #desktopMenuList {
      gap: 0.25rem;
      align-items: center;
    }
    #desktopMenuList .nav-link {
      color: #334155 !important;
      font-weight: 500;
      font-size: 0.88rem;
      padding: 0.45rem 0.9rem !important;
      border-radius: 999px;
      transition: all 0.2s ease;
      white-space: nowrap;
    }
    #desktopMenuList .nav-link:hover {
      background: #eff6ff;
      color: #1d4ed8 !important;
      transform: translateY(-1px);
    }
    #desktopMenuList .nav-link.active {
      background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%) !important;
      color: #ffffff !important;
      font-weight: 600;
      box-shadow: 0 6px 16px -6px rgba(37, 99, 235, 0.65);
    }
    #desktopMenuList .dropdown-menu {
      border: 1px solid #e2e8f0;
      border-radius: 1rem;
      padding: 0.45rem;
      box-shadow: 0 18px 38px -12px rgba(15, 23, 42, 0.18) !important;
      margin-top: 0.5rem !important;
      min-width: 210px;
    }
    #desktopMenuList .dropdown-item {
      border-radius: 0.65rem;
      padding: 0.5rem 0.85rem;
      font-size: 0.86rem;
      font-weight: 500;
      color: #334155;
      transition: all 0.15s ease;
    }
    #desktopMenuList .dropdown-item:hover,
    #desktopMenuList .dropdown-item.active {
      background: #eff6ff;
      color: #1d4ed8;
    }
    #mobileMenuList {
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
      padding: 0.5rem 0;
    }
    #mobileMenuList .list-group-item {
      border-radius: 0.85rem !important;
      font-weight: 500;
      font-size: 0.92rem;
      color: #334155;
      padding: 0.65rem 1rem !important;
      transition: all 0.18s ease;
    }
    #mobileMenuList .list-group-item:hover {
      background: #eff6ff;
      color: #1d4ed8;
    }
    #mobileMenuList .list-group-item.active {
      background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%) !important;
      color: #ffffff !important;
      font-weight: 600;
      box-shadow: 0 6px 14px -6px rgba(37, 99, 235, 0.55);
    }
    .nav-cta-login {
      background: #0f172a !important;
      color: #ffffff !important;
      font-weight: 600 !important;
      padding: 0.45rem 1rem !important;
      border-radius: 999px;
      margin-left: 0.35rem;
      box-shadow: 0 4px 12px -4px rgba(15, 23, 42, 0.4);
    }
    .nav-cta-login:hover {
      background: #1e293b !important;
      color: #ffffff !important;
      transform: translateY(-1px);
    }
  `;
  document.head.appendChild(style);
}

function injectModernHomeStyles() {
  if (document.getElementById('modernHomeStyles')) return;
  const style = document.createElement('style');
  style.id = 'modernHomeStyles';
  style.textContent = `
    .home-hero {
      background-color: #0f172a;
      background-image:
        linear-gradient(135deg, rgba(15, 23, 42, 0.86) 0%, rgba(30, 58, 138, 0.72) 55%, rgba(37, 99, 235, 0.62) 100%),
        var(--school-bg-url, url('https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=1600&q=80'));
      background-size: cover;
      background-position: center;
      background-repeat: no-repeat;
      color: #ffffff;
      border-radius: 1.5rem;
      padding: 3.5rem 2.5rem;
      position: relative;
      overflow: hidden;
      box-shadow: 0 20px 40px -20px rgba(15, 23, 42, 0.55);
    }
    .home-page-bg {
      position: relative;
      border-radius: 1.5rem;
      padding: 0.25rem;
    }
    .home-hero::after {
      content: '';
      position: absolute;
      top: -60px;
      right: -60px;
      width: 260px;
      height: 260px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 70%);
      pointer-events: none;
    }
    .home-hero-badge {
      background: rgba(255, 255, 255, 0.14);
      border: 1px solid rgba(255, 255, 255, 0.24);
      backdrop-filter: blur(6px);
      color: #e0f2fe;
      font-size: 0.78rem;
      font-weight: 600;
      padding: 0.38rem 0.9rem;
      border-radius: 999px;
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
    }
    .home-stat-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 1.15rem;
      padding: 1.25rem;
      box-shadow: 0 8px 20px -12px rgba(15, 23, 42, 0.1);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .home-stat-card:hover {
      transform: translateY(-3px);
      box-shadow: 0 14px 28px -12px rgba(15, 23, 42, 0.16);
    }
    .home-stat-icon {
      width: 46px;
      height: 46px;
      border-radius: 0.9rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.3rem;
      flex-shrink: 0;
    }
    .home-feature-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 1.15rem;
      padding: 1.25rem;
      text-decoration: none;
      color: inherit;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      transition: all 0.2s ease;
      height: 100%;
    }
    .home-feature-card:hover {
      border-color: #93c5fd;
      transform: translateY(-3px);
      box-shadow: 0 12px 24px -12px rgba(37, 99, 235, 0.2);
      color: inherit;
    }
    .home-news-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 1.15rem;
      overflow: hidden;
      height: 100%;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      box-shadow: 0 6px 18px -12px rgba(15, 23, 42, 0.1);
    }
    .home-news-card:hover {
      transform: translateY(-3px);
      box-shadow: 0 14px 26px -12px rgba(15, 23, 42, 0.16);
    }
    .home-news-thumb {
      height: 160px;
      background: linear-gradient(135deg, #e0e7ff, #dbeafe);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #1d4ed8;
      font-size: 2rem;
    }
    .home-cta-band {
      background: linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%);
      border: 1px solid #bfdbfe;
      border-radius: 1.25rem;
      padding: 2rem;
    }
    @media (max-width: 767.98px) {
      .home-hero {
        padding: 2rem 1.35rem;
      }
    }
  `;
  document.head.appendChild(style);
}

function injectModernAdminStyles() {
  if (document.getElementById('modernAdminStyles')) return;
  const style = document.createElement('style');
  style.id = 'modernAdminStyles';
  style.textContent = `
    body.admin-mode .topbar-info,
    body.admin-mode .header-identity,
    body.admin-mode .navbar-main,
    body.admin-mode header,
    body.admin-mode nav.navbar,
    body.admin-mode .navbar,
    body.admin-mode .top-bar,
    body.admin-mode .topbar,
    body.admin-mode .offcanvas,
    body.admin-mode .offcanvas-backdrop,
    body.admin-mode .breadcrumb,
    body.admin-mode footer,
    body.admin-mode > :not(main):not(script):not(style):not(link) {
      display: none !important;
    }
    body.admin-mode {
      margin: 0 !important;
      padding: 0 !important;
      background: #f1f5f9 !important;
    }
    body.admin-mode main,
    body.admin-mode main.container,
    body.admin-mode main.container-fluid,
    body.admin-mode .container {
      padding: 0 !important;
      margin: 0 !important;
      max-width: 100% !important;
      width: 100% !important;
    }
    .modern-admin-shell {
      display: flex;
      gap: 0;
      align-items: stretch;
      min-height: 100vh;
      width: 100%;
    }
    .modern-sidebar {
      width: 265px;
      flex-shrink: 0;
      background: #0f172a;
      color: #e2e8f0;
      border-radius: 0;
      padding: 1rem;
      position: sticky;
      top: 0;
      height: 100vh;
      overflow-y: auto;
      box-shadow: 4px 0 24px -12px rgba(15, 23, 42, 0.45);
      z-index: 20;
    }
    .modern-clock-badge {
      background: rgba(255, 255, 255, 0.14);
      border: 1px solid rgba(255, 255, 255, 0.22);
      backdrop-filter: blur(6px);
      border-radius: 0.85rem;
      padding: 0.45rem 0.9rem;
      color: #ffffff;
      text-align: right;
      line-height: 1.25;
      min-width: 175px;
    }
    .modern-clock-time {
      font-size: 1.05rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      letter-spacing: 0.04em;
    }
    .modern-clock-date {
      font-size: 0.72rem;
      color: rgba(255, 255, 255, 0.82);
    }
    .modern-sidebar-brand {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.25rem 0.25rem 1rem 0.25rem;
      margin-bottom: 0.75rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }
    .modern-brand-badge {
      width: 40px;
      height: 40px;
      border-radius: 0.85rem;
      background: linear-gradient(135deg, #3b82f6, #1d4ed8);
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.15rem;
      flex-shrink: 0;
    }
    .modern-group-btn {
      width: 100%;
      background: rgba(255, 255, 255, 0.04);
      color: #cbd5e1;
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 0.75rem;
      padding: 0.6rem 0.75rem;
      font-size: 0.84rem;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: space-between;
      transition: all 0.18s ease;
      cursor: pointer;
    }
    .modern-group-btn:hover {
      background: rgba(255, 255, 255, 0.09);
      color: #ffffff;
    }
    .modern-group-btn .chevron {
      transition: transform 0.2s ease;
      font-size: 0.75rem;
    }
    .modern-group-btn[aria-expanded="true"] .chevron {
      transform: rotate(180deg);
    }
    .modern-submenu {
      display: none;
      padding: 0.35rem 0 0.25rem 0.5rem;
      margin-bottom: 0.35rem;
    }
    .modern-submenu.show {
      display: block;
    }
    .modern-nav-item {
      width: 100%;
      background: transparent;
      border: 0;
      color: #94a3b8;
      border-radius: 0.65rem;
      padding: 0.48rem 0.7rem;
      font-size: 0.82rem;
      display: flex;
      align-items: center;
      gap: 0.6rem;
      text-align: left;
      transition: all 0.16s ease;
      margin-bottom: 0.15rem;
      cursor: pointer;
    }
    .modern-nav-item:hover {
      background: rgba(59, 130, 246, 0.16);
      color: #e2e8f0;
    }
    .modern-nav-item.active {
      background: linear-gradient(135deg, #2563eb, #1d4ed8);
      color: #ffffff;
      font-weight: 600;
      box-shadow: 0 6px 14px -6px rgba(37, 99, 235, 0.7);
    }
    .modern-main-area {
      flex: 1;
      min-width: 0;
      min-height: 100vh;
      background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
      border-radius: 0;
      padding: 1.35rem 1.5rem;
      border: 0;
    }
    .modern-hero-header {
      background: linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #1d4ed8 100%);
      color: #ffffff;
      border-radius: 1.15rem;
      padding: 1.25rem 1.4rem;
      box-shadow: 0 12px 30px -12px rgba(29, 78, 216, 0.42);
    }
    .modern-kpi-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 1.1rem;
      padding: 1.1rem 1.2rem;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      box-shadow: 0 4px 14px -6px rgba(15, 23, 42, 0.08);
    }
    .modern-kpi-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 12px 24px -10px rgba(15, 23, 42, 0.14);
    }
    .modern-kpi-icon {
      width: 42px;
      height: 42px;
      border-radius: 0.85rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.2rem;
    }
    .modern-panel {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 1.15rem;
      padding: 1.25rem;
      box-shadow: 0 4px 16px -8px rgba(15, 23, 42, 0.08);
    }
    @media (max-width: 991.98px) {
      .modern-admin-shell {
        flex-direction: column;
      }
      .modern-sidebar {
        width: 100%;
        height: auto;
        position: static;
        max-height: none;
      }
    }
  `;
  document.head.appendChild(style);
}

let adminClockTimer = null;
function startAdminClock() {
  if (adminClockTimer) clearInterval(adminClockTimer);
  const update = () => {
    const timeEl = document.getElementById('adminRealtimeClock');
    const dateEl = document.getElementById('adminRealtimeDate');
    if (!timeEl || !dateEl) return;
    const now = new Date();
    const jam = String(now.getHours()).padStart(2, '0');
    const menit = String(now.getMinutes()).padStart(2, '0');
    const detik = String(now.getSeconds()).padStart(2, '0');
    timeEl.textContent = `${jam}:${menit}:${detik}`;
    dateEl.textContent = now.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  };
  update();
  adminClockTimer = setInterval(update, 1000);
}

function stopAdminClock() {
  if (adminClockTimer) {
    clearInterval(adminClockTimer);
    adminClockTimer = null;
  }
}

function togglePublicBars(show) {
  document.body.classList.toggle('admin-mode', !show);
  const selectors = [
    '.topbar-info',
    '.header-identity',
    '.navbar-main',
    'header',
    'nav.navbar',
    '.navbar',
    '.top-bar',
    '.topbar',
    '#desktopMenuList',
    '#mobileMenuList',
    'footer'
  ];
  selectors.forEach(sel => {
    document.querySelectorAll(sel).forEach(el => {
      if (el.closest('#modernSidebar') || el.closest('#adminContent')) return;
      el.style.setProperty('display', show ? '' : 'none', 'important');
    });
  });
  // Sembunyikan juga semua elemen langsung di dalam body selain <main>
  Array.from(document.body.children).forEach(el => {
    const tag = el.tagName.toLowerCase();
    if (tag === 'main' || tag === 'script' || tag === 'style' || tag === 'link') return;
    el.style.setProperty('display', show ? '' : 'none', 'important');
  });
}

function updateHeaderIdentity() {
  const nameEl = document.getElementById('schoolNameDisplay');
  const npsnEl = document.getElementById('npsnDisplay');
  const accEl = document.getElementById('accreditationDisplay');
  if (nameEl) nameEl.textContent = state.school.name || 'School Portal CMS';
  if (npsnEl) npsnEl.textContent = state.school.npsn || '-';
  if (accEl) accEl.textContent = state.school.accreditation || '-';
}

function renderNavbar() {
  injectModernNavbarStyles();
  const navDesktop = document.getElementById('desktopMenuList');
  const navMobile = document.getElementById('mobileMenuList');
  if (!navDesktop || !navMobile) return;

  const maxVisible = 7;
  const visible = state.menus.slice(0, maxVisible);
  const overflow = state.menus.slice(maxVisible);
  const overflowActive = overflow.some(m => state.currentPage === m.slug);

  let desktopHtml = visible.map(m =>
    `<li class="nav-item"><a class="nav-link ${state.currentPage === m.slug ? 'active' : ''}" href="#${m.slug}">${escapeHtml(m.label)}</a></li>`
  ).join('');

  if (overflow.length > 0) {
    desktopHtml += `
      <li class="nav-item dropdown">
        <a class="nav-link dropdown-toggle ${overflowActive ? 'active' : ''}" href="#" role="button" data-bs-toggle="dropdown">Lainnya</a>
        <ul class="dropdown-menu dropdown-menu-end shadow-sm">
          ${overflow.map(m => `<li><a class="dropdown-item ${state.currentPage === m.slug ? 'active' : ''}" href="#${m.slug}">${escapeHtml(m.label)}</a></li>`).join('')}
        </ul>
      </li>`;
  }

  desktopHtml += `
    <li class="nav-item">
      <a class="nav-link nav-cta-login" href="${state.user ? '#admin' : '#login'}">
        <i class="bi ${state.user ? 'bi-speedometer2' : 'bi-box-arrow-in-right'} me-1"></i>${state.user ? 'Dashboard' : 'Login'}
      </a>
    </li>`;

  navDesktop.innerHTML = desktopHtml;

  navMobile.innerHTML = state.menus.map(m =>
    `<a class="list-group-item list-group-item-action border-0 py-2 ${state.currentPage === m.slug ? 'active' : ''}" href="#${m.slug}" data-bs-dismiss="offcanvas">${escapeHtml(m.label)}</a>`
  ).join('') + `
    <a class="list-group-item list-group-item-action border-0 py-2 mt-2 text-center fw-semibold bg-dark text-white rounded-pill" href="${state.user ? '#admin' : '#login'}" data-bs-dismiss="offcanvas">
      <i class="bi ${state.user ? 'bi-speedometer2' : 'bi-box-arrow-in-right'} me-1"></i>${state.user ? 'Dashboard Admin' : 'Login Admin'}
    </a>`;
}

// ============================================================================
// RENDER HALAMAN PUBLIK & ROUTER
// ============================================================================
async function renderPage(slug) {
  state.currentPage = slug || 'beranda';
  renderNavbar();
  const main = document.querySelector('main');
  if (!main) return;

  if (slug === 'admin') {
    injectModernAdminStyles();
    togglePublicBars(false);
    if (!state.user) {
      // Coba cek sesi auth Supabase sekali lagi sebelum redirect ke login
      main.innerHTML = `<div class="d-flex justify-content-center align-items-center" style="min-height:100vh;background:#f1f5f9;">
        <div class="text-center">
          <div class="spinner-border text-primary mb-2"></div>
          <div class="text-muted small">Memuat sesi admin...</div>
        </div>
      </div>`;
      try {
        const savedLocal = localStorage.getItem('admin_local_session');
        if (savedLocal) {
          state.user = JSON.parse(savedLocal);
        } else {
          const savedLocal = localStorage.getItem('admin_local_session');
      if (savedLocal) {
        state.user = JSON.parse(savedLocal);
      } else {
        state.user = await getCurrentUserProfile();
      }
        }
      } catch (e) {
        console.warn('Gagal cek sesi:', e.message);
      }
      if (!state.user) {
        window.location.hash = '#login';
        return;
      }
    }
    renderAdminDashboard(main);
    return;
  }

  stopAdminClock();
  togglePublicBars(true);

  if (slug === 'login') {
    if (state.user) {
      window.location.hash = '#admin';
      return;
    }
    main.innerHTML = `
      <div class="row justify-content-center py-4">
        <div class="col-md-5 col-lg-4">
          <div class="card border-0 shadow-sm rounded-4 p-4">
            <div class="text-center mb-3">
              <div class="rounded-circle bg-primary text-white d-inline-flex align-items-center justify-content-center mb-2" style="width:48px;height:48px;">
                <i class="bi bi-shield-lock-fill fs-4"></i>
              </div>
              <h3 class="fw-bold mb-1">Login Admin</h3>
              <p class="text-muted small mb-0">Masuk ke Dashboard ${escapeHtml(state.school.name)}</p>
            </div>
            <div id="loginAlert"></div>
            <form id="loginForm">
              <div class="mb-3">
                <label class="form-label small fw-semibold">Username / Email</label>
                <input type="text" id="loginEmail" class="form-control" required placeholder="admin" autocomplete="username">
              </div>
              <div class="mb-3">
                <label class="form-label small fw-semibold">Password</label>
                <input type="password" id="loginPassword" class="form-control" required placeholder="••••••••">
              </div>
              <button type="submit" class="btn btn-primary w-100 fw-semibold">Masuk ke Dashboard</button>
            </form>
          </div>
        </div>
      </div>`;
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    return;
  }

  if (slug === 'ppdb') {
    main.innerHTML = `
      <div class="card border-0 shadow-sm rounded-4 p-4">
        <h2 class="fw-bold mb-2">PPDB Online</h2>
        <p class="text-muted">Formulir pendaftaran peserta didik baru ${escapeHtml(state.school.name)}.</p>
        <div id="ppdbAlert"></div>
        <form id="ppdbForm" class="row g-3">
          <div class="col-md-6"><label class="form-label">Nama Lengkap</label><input type="text" name="full_name" class="form-control" required></div>
          <div class="col-md-6"><label class="form-label">NISN</label><input type="text" name="nisn" class="form-control" required></div>
          <div class="col-md-6"><label class="form-label">Asal Sekolah</label><input type="text" name="origin_school" class="form-control" required></div>
          <div class="col-md-6"><label class="form-label">No. HP / WhatsApp</label><input type="text" name="phone" class="form-control" required></div>
          <div class="col-12"><button type="submit" class="btn btn-primary">Daftar Sekarang</button></div>
        </form>
      </div>`;
    document.getElementById('ppdbForm').addEventListener('submit', handlePpdbSubmit);
    return;
  }

  if (slug === 'profil' || slug === 'kontak') {
    main.innerHTML = `
      <div class="card border-0 shadow-sm rounded-4 p-4">
        <h2 class="fw-bold mb-3">${slug === 'profil' ? 'Profil Sekolah' : 'Kontak Sekolah'}</h2>
        <ul class="list-group list-group-flush">
          <li class="list-group-item"><strong>Nama Sekolah:</strong> ${escapeHtml(state.school.name)}</li>
          <li class="list-group-item"><strong>Jenjang:</strong> ${escapeHtml(state.school.level || 'SMA')}</li>
          <li class="list-group-item"><strong>NPSN:</strong> ${escapeHtml(state.school.npsn || '-')}</li>
          <li class="list-group-item"><strong>Akreditasi:</strong> ${escapeHtml(state.school.accreditation || '-')}</li>
          <li class="list-group-item"><strong>Email:</strong> ${escapeHtml(state.school.email || '-')}</li>
          <li class="list-group-item"><strong>Telepon:</strong> ${escapeHtml(state.school.phone || '-')}</li>
          <li class="list-group-item"><strong>Alamat:</strong> ${escapeHtml(state.school.address || '-')}</li>
        </ul>
      </div>`;
    return;
  }

  if (slug === 'berita') {
    let rowsHtml = '<p class="text-muted">Belum ada berita yang dipublikasikan.</p>';
    try {
      const { data: news } = await supabase
        .from('news')
        .select('*')
        .eq('status', 'Published')
        .order('created_at', { ascending: false })
        .limit(12);
      if (news && news.length) {
        rowsHtml = `<div class="row g-3">` + news.map(n => `
          <div class="col-md-4">
            <div class="card h-100 border-0 shadow-sm rounded-3">
              <div class="card-body">
                <h5 class="card-title fw-bold">${escapeHtml(n.title)}</h5>
                <p class="card-text text-muted small">${escapeHtml(n.summary || '')}</p>
              </div>
            </div>
          </div>`).join('') + `</div>`;
      }
    } catch (e) {
      rowsHtml = `<div class="alert alert-warning">Gagal memuat berita: ${escapeHtml(e.message)}</div>`;
    }
    main.innerHTML = `<h2 class="fw-bold mb-3">Berita Sekolah</h2>${rowsHtml}`;
    return;
  }

  const titleMap = {
    beranda: `Selamat Datang di ${state.school.name}`,
    guru: 'Guru & Tenaga Kependidikan',
    statistik: 'Data Statistik Siswa',
    akademik: 'Akademik',
    prestasi: 'Prestasi Sekolah & Siswa',
    pengumuman: 'Pengumuman',
    galeri: 'Galeri Foto & Video',
    dokumen: 'Download Dokumen'
  };

  if (slug === 'beranda' || !slug) {
    injectModernHomeStyles();
    let stats = { news: 0, ppdb: 0, teachers: 0, students: 0 };
    let latestNews = [];
    let latestAnnouncements = [];
    let schoolBgUrl = 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=1600&q=80';

    try {
      const [
        { count: newsCount },
        { count: ppdbCount },
        { count: teacherCount },
        { count: studentCount },
        { data: newsData },
        { data: annData },
        { data: sliderData }
      ] = await Promise.all([
        supabase.from('news').select('*', { count: 'exact', head: true }),
        supabase.from('ppdb_applicants').select('*', { count: 'exact', head: true }),
        supabase.from('teachers').select('*', { count: 'exact', head: true }),
        supabase.from('students').select('*', { count: 'exact', head: true }),
        supabase.from('news').select('title, summary, thumbnail_url, created_at').eq('status', 'Published').order('created_at', { ascending: false }).limit(3),
        supabase.from('announcements').select('title, content, is_pinned, created_at').order('is_pinned', { ascending: false }).order('created_at', { ascending: false }).limit(3),
        supabase.from('sliders').select('image_url').eq('is_active', true).order('sort_order', { ascending: true }).limit(1)
      ]);
      stats = {
        news: newsCount ?? 0,
        ppdb: ppdbCount ?? 0,
        teachers: teacherCount ?? 0,
        students: studentCount ?? 0
      };
      latestNews = newsData || [];
      latestAnnouncements = annData || [];
      if (sliderData && sliderData.length && sliderData[0].image_url) {
        schoolBgUrl = sliderData[0].image_url;
      }
    } catch (e) {
      console.warn('Gagal memuat ringkasan beranda:', e.message);
    }

    const newsCardsHtml = latestNews.length
      ? latestNews.map(n => `
          <div class="col-md-4">
            <div class="home-news-card d-flex flex-column">
              ${n.thumbnail_url
                ? `<img src="${escapeHtml(n.thumbnail_url)}" alt="${escapeHtml(n.title)}" class="w-100" style="height:160px;object-fit:cover;">`
                : `<div class="home-news-thumb"><i class="bi bi-newspaper"></i></div>`}
              <div class="p-3 d-flex flex-column flex-grow-1">
                <div class="small text-muted mb-1"><i class="bi bi-calendar3 me-1"></i>${escapeHtml((n.created_at || '').slice(0, 10) || 'Terbaru')}</div>
                <h6 class="fw-bold text-dark mb-2">${escapeHtml(n.title)}</h6>
                <p class="text-secondary small mb-3 flex-grow-1">${escapeHtml((n.summary || 'Klik menu Berita untuk membaca informasi selengkapnya.').slice(0, 110))}</p>
                <a href="#berita" class="small fw-semibold text-primary text-decoration-none mt-auto">Baca selengkapnya <i class="bi bi-arrow-right ms-1"></i></a>
              </div>
            </div>
          </div>`).join('')
      : `<div class="col-12"><div class="bg-white border rounded-4 p-4 text-center text-muted small">Belum ada berita yang dipublikasikan.</div></div>`;

    const annListHtml = latestAnnouncements.length
      ? latestAnnouncements.map(a => `
          <div class="p-3 rounded-3 border bg-white mb-2">
            <div class="d-flex align-items-center gap-2 mb-1">
              ${a.is_pinned ? '<span class="badge bg-warning-subtle text-warning-emphasis rounded-pill"><i class="bi bi-pin-angle-fill me-1"></i>Penting</span>' : '<span class="badge bg-primary-subtle text-primary rounded-pill">Info</span>'}
              <span class="small text-muted">${escapeHtml((a.created_at || '').slice(0, 10))}</span>
            </div>
            <div class="fw-semibold text-dark small mb-1">${escapeHtml(a.title)}</div>
            <div class="text-secondary small">${escapeHtml((a.content || '').slice(0, 120))}</div>
          </div>`).join('')
      : `<div class="p-3 rounded-3 border bg-white text-muted small text-center">Belum ada pengumuman terbaru.</div>`;

    main.innerHTML = `
      <!-- HERO SECTION -->
      <section class="home-hero mb-4" style="--school-bg-url: url('${escapeHtml(schoolBgUrl)}');">
        <div class="row align-items-center g-4 position-relative" style="z-index:1;">
          <div class="col-lg-8">
            <div class="home-hero-badge mb-3">
              <i class="bi bi-patch-check-fill"></i>
              Portal Resmi &middot; Akreditasi ${escapeHtml(state.school.accreditation || 'A')}
            </div>
            <h1 class="display-5 fw-bold mb-3 lh-sm">${escapeHtml(state.school.name)}</h1>
            <p class="lead text-white-75 mb-4" style="max-width:620px;font-size:1.05rem;">
              Mewujudkan generasi unggul, berkarakter, dan berdaya saing global melalui pendidikan berkualitas dan layanan informasi digital terpadu.
            </p>
            <div class="d-flex flex-wrap gap-2">
              <a href="#ppdb" class="btn btn-light text-primary fw-semibold rounded-pill px-4 py-2">
                <i class="bi bi-person-plus-fill me-1"></i>Daftar PPDB Online
              </a>
              <a href="#profil" class="btn btn-outline-light fw-semibold rounded-pill px-4 py-2">
                <i class="bi bi-building me-1"></i>Profil Sekolah
              </a>
            </div>
          </div>
          <div class="col-lg-4">
            <div class="rounded-4 p-4" style="background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.2);backdrop-filter:blur(8px);">
              <div class="small text-white-50 text-uppercase fw-semibold mb-3" style="letter-spacing:0.06em;">Informasi Singkat</div>
              <div class="d-flex align-items-center gap-3 mb-3">
                <div class="rounded-3 bg-white bg-opacity-25 d-flex align-items-center justify-content-center" style="width:40px;height:40px;"><i class="bi bi-hash fs-5"></i></div>
                <div><div class="small text-white-50">NPSN</div><div class="fw-bold">${escapeHtml(state.school.npsn || '-')}</div></div>
              </div>
              <div class="d-flex align-items-center gap-3 mb-3">
                <div class="rounded-3 bg-white bg-opacity-25 d-flex align-items-center justify-content-center" style="width:40px;height:40px;"><i class="bi bi-award fs-5"></i></div>
                <div><div class="small text-white-50">Jenjang / Akreditasi</div><div class="fw-bold">${escapeHtml(state.school.level || 'SMA')} &middot; Akreditasi ${escapeHtml(state.school.accreditation || 'A')}</div></div>
              </div>
              <div class="d-flex align-items-center gap-3">
                <div class="rounded-3 bg-white bg-opacity-25 d-flex align-items-center justify-content-center" style="width:40px;height:40px;"><i class="bi bi-telephone fs-5"></i></div>
                <div><div class="small text-white-50">Kontak</div><div class="fw-bold small">${escapeHtml(state.school.phone || '-')}</div></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- STATISTIK CEPAT -->
      <section class="row g-3 mb-4">
        <div class="col-6 col-lg-3">
          <div class="home-stat-card d-flex align-items-center gap-3">
            <div class="home-stat-icon" style="background:#eff6ff;color:#1d4ed8;"><i class="bi bi-mortarboard-fill"></i></div>
            <div>
              <div class="fs-4 fw-bold text-dark lh-1">${stats.students}</div>
              <div class="small text-muted mt-1">Siswa Terdata</div>
            </div>
          </div>
        </div>
        <div class="col-6 col-lg-3">
          <div class="home-stat-card d-flex align-items-center gap-3">
            <div class="home-stat-icon" style="background:#e0f2fe;color:#0369a1;"><i class="bi bi-person-badge-fill"></i></div>
            <div>
              <div class="fs-4 fw-bold text-dark lh-1">${stats.teachers}</div>
              <div class="small text-muted mt-1">Guru & Pengajar</div>
            </div>
          </div>
        </div>
        <div class="col-6 col-lg-3">
          <div class="home-stat-card d-flex align-items-center gap-3">
            <div class="home-stat-icon" style="background:#dcfce7;color:#15803d;"><i class="bi bi-person-plus-fill"></i></div>
            <div>
              <div class="fs-4 fw-bold text-dark lh-1">${stats.ppdb}</div>
              <div class="small text-muted mt-1">Pendaftar PPDB</div>
            </div>
          </div>
        </div>
        <div class="col-6 col-lg-3">
          <div class="home-stat-card d-flex align-items-center gap-3">
            <div class="home-stat-icon" style="background:#fef3c7;color:#b45309;"><i class="bi bi-newspaper"></i></div>
            <div>
              <div class="fs-4 fw-bold text-dark lh-1">${stats.news}</div>
              <div class="small text-muted mt-1">Berita Sekolah</div>
            </div>
          </div>
        </div>
      </section>

      <!-- LAYANAN UTAMA -->
      <section class="mb-4">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <div>
            <h4 class="fw-bold mb-0 text-dark">Akses Cepat</h4>
            <div class="small text-muted">Temukan layanan dan informasi utama sekolah</div>
          </div>
        </div>
        <div class="row g-3">
          <div class="col-6 col-md-4 col-lg-2">
            <a href="#profil" class="home-feature-card text-center align-items-center">
              <div class="home-stat-icon" style="background:#eff6ff;color:#1d4ed8;"><i class="bi bi-building"></i></div>
              <div class="fw-semibold small mt-1">Profil Sekolah</div>
            </a>
          </div>
          <div class="col-6 col-md-4 col-lg-2">
            <a href="#guru" class="home-feature-card text-center align-items-center">
              <div class="home-stat-icon" style="background:#e0f2fe;color:#0369a1;"><i class="bi bi-people"></i></div>
              <div class="fw-semibold small mt-1">Guru & Tendik</div>
            </a>
          </div>
          <div class="col-6 col-md-4 col-lg-2">
            <a href="#akademik" class="home-feature-card text-center align-items-center">
              <div class="home-stat-icon" style="background:#f3e8ff;color:#7e22ce;"><i class="bi bi-book"></i></div>
              <div class="fw-semibold small mt-1">Akademik</div>
            </a>
          </div>
          <div class="col-6 col-md-4 col-lg-2">
            <a href="#prestasi" class="home-feature-card text-center align-items-center">
              <div class="home-stat-icon" style="background:#fef3c7;color:#b45309;"><i class="bi bi-trophy"></i></div>
              <div class="fw-semibold small mt-1">Prestasi</div>
            </a>
          </div>
          <div class="col-6 col-md-4 col-lg-2">
            <a href="#galeri" class="home-feature-card text-center align-items-center">
              <div class="home-stat-icon" style="background:#fce7f3;color:#be185d;"><i class="bi bi-images"></i></div>
              <div class="fw-semibold small mt-1">Galeri</div>
            </a>
          </div>
          <div class="col-6 col-md-4 col-lg-2">
            <a href="#kontak" class="home-feature-card text-center align-items-center">
              <div class="home-stat-icon" style="background:#dcfce7;color:#15803d;"><i class="bi bi-envelope"></i></div>
              <div class="fw-semibold small mt-1">Kontak</div>
            </a>
          </div>
        </div>
      </section>

      <!-- BERITA & PENGUMUMAN -->
      <section class="row g-4 mb-4">
        <div class="col-lg-8">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h4 class="fw-bold mb-0 text-dark">Berita Terbaru</h4>
            <a href="#berita" class="btn btn-outline-primary btn-sm rounded-pill px-3">Lihat Semua</a>
          </div>
          <div class="row g-3">
            ${newsCardsHtml}
          </div>
        </div>
        <div class="col-lg-4">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h4 class="fw-bold mb-0 text-dark">Pengumuman</h4>
            <a href="#pengumuman" class="small fw-semibold text-primary text-decoration-none">Semua</a>
          </div>
          ${annListHtml}
        </div>
      </section>

      <!-- CTA BAND -->
      <section class="home-cta-band d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-2">
        <div>
          <h4 class="fw-bold text-dark mb-1">Penerimaan Peserta Didik Baru (PPDB)</h4>
          <p class="text-secondary small mb-0">Daftarkan diri Anda secara online dengan mudah dan pantau status seleksi langsung dari portal sekolah.</p>
        </div>
        <div class="d-flex gap-2 flex-shrink-0">
          <a href="#ppdb" class="btn btn-primary rounded-pill px-4 fw-semibold">Daftar Sekarang</a>
          <a href="#login" class="btn btn-outline-secondary rounded-pill px-4">Login Admin</a>
        </div>
      </section>`;
    return;
  }

  main.innerHTML = `
    <div class="p-5 mb-4 bg-white rounded-4 shadow-sm border">
      <span class="badge bg-primary-subtle text-primary mb-2">Portal Resmi Sekolah</span>
      <h1 class="display-6 fw-bold text-dark">${escapeHtml(titleMap[slug] || 'School Portal CMS')}</h1>
      <p class="lead text-secondary mb-0">
        Portal resmi ${escapeHtml(state.school.name)} (NPSN: ${escapeHtml(state.school.npsn || '-')} | Akreditasi: ${escapeHtml(state.school.accreditation || '-')}).
      </p>
    </div>`;
}

// ============================================================================
// DASHBOARD ADMIN MODERN + SIDEBAR KIRI DROPDOWN PER MENU
// ============================================================================
function renderAdminDashboard(main) {
  injectModernAdminStyles();

  const groupsHtml = SIDEBAR_GROUPS.map(g => {
    const isOpen = !!state.openSidebarGroups[g.id];
    const itemsHtml = g.items.map(it => `
      <button type="button" class="modern-nav-item ${state.activeAdminTab === it.key ? 'active' : ''}" data-tab="${it.key}">
        <i class="bi ${it.icon}"></i>
        <span class="text-truncate">${it.text}</span>
      </button>
    `).join('');

    return `
      <div class="mb-2">
        <button type="button" class="modern-group-btn" data-group="${g.id}" aria-expanded="${isOpen ? 'true' : 'false'}">
          <span class="d-flex align-items-center gap-2">
            <i class="bi ${g.icon}"></i>
            <span>${g.label}</span>
          </span>
          <i class="bi bi-chevron-down chevron"></i>
        </button>
        <div class="modern-submenu ${isOpen ? 'show' : ''}" id="submenu-${g.id}">
          ${itemsHtml}
        </div>
      </div>`;
  }).join('');

  main.innerHTML = `
    <div class="modern-admin-shell">
      <aside class="modern-sidebar" id="modernSidebar">
        <div class="modern-sidebar-brand">
          <div class="modern-brand-badge"><i class="bi bi-mortarboard-fill"></i></div>
          <div class="overflow-hidden">
            <div class="fw-bold text-white text-truncate small">${escapeHtml(state.school.name || 'School Portal')}</div>
            <div class="text-white-50 text-truncate" style="font-size:0.72rem;">${escapeHtml(state.user?.name || state.user?.email || 'Admin')} &middot; ${escapeHtml(state.user?.roles?.slug || 'super_admin')}</div>
          </div>
        </div>

        <nav id="sidebarDropdownNav">
          ${groupsHtml}
        </nav>

        <div class="pt-3 mt-3 border-top border-secondary border-opacity-25 d-grid gap-2">
          <a href="#beranda" class="btn btn-outline-light btn-sm rounded-pill">
            <i class="bi bi-globe me-1"></i>Lihat Website
          </a>
          <button type="button" id="btnSidebarLogout" class="btn btn-danger btn-sm rounded-pill">
            <i class="bi bi-box-arrow-right me-1"></i>Logout
          </button>
        </div>
      </aside>

      <section class="modern-main-area" id="adminContent">
        <div class="text-center py-5 text-muted">
          <div class="spinner-border spinner-border-sm text-primary me-2"></div>Memuat dashboard modern...
        </div>
      </section>
    </div>`;

  // Event dropdown per grup menu
  document.querySelectorAll('.modern-group-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const groupId = btn.dataset.group;
      const submenu = document.getElementById('submenu-' + groupId);
      const willOpen = !submenu.classList.contains('show');
      state.openSidebarGroups[groupId] = willOpen;
      try { localStorage.setItem('admin_open_groups', JSON.stringify(state.openSidebarGroups)); } catch {}
      submenu.classList.toggle('show', willOpen);
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });
  });

  // Event klik item menu
  document.querySelectorAll('#sidebarDropdownNav .modern-nav-item').forEach(btn => {
    btn.addEventListener('click', () => loadAdminTab(btn.dataset.tab));
  });

  document.getElementById('btnSidebarLogout').addEventListener('click', handleLogout);
  loadAdminTab(state.activeAdminTab);
}

function syncActiveSidebarItem(tab) {
  document.querySelectorAll('#sidebarDropdownNav .modern-nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
}

async function loadAdminTab(tab) {
  const validTabs = ['ringkasan', 'identitas', 'ppdb', 'users', 'logs', ...Object.keys(ADMIN_MODULES)];
  if (!validTabs.includes(tab)) tab = 'ringkasan';
  state.activeAdminTab = tab;
  try { localStorage.setItem('admin_active_tab', tab); } catch {}
  syncActiveSidebarItem(tab);
  const box = document.getElementById('adminContent');
  if (!box) return;
  box.innerHTML = '<div class="text-center py-5 text-muted"><div class="spinner-border spinner-border-sm text-primary me-2"></div>Memuat data...</div>';

  const topActionBar = (title, subtitle) => `
    <div class="modern-hero-header d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
      <div>
        <div class="small text-white-50 text-uppercase fw-semibold mb-1" style="letter-spacing:0.06em;">
          ${escapeHtml(state.school.name || 'School Portal CMS')} &middot; Admin Panel
        </div>
        <h3 class="fw-bold mb-1 text-white">${escapeHtml(title)}</h3>
        <div class="small text-white-75">${escapeHtml(subtitle || 'Kelola data sekolah secara real-time melalui Supabase')}</div>
      </div>
      <div class="d-flex align-items-center gap-2 flex-wrap ms-auto">
        ${tab !== 'ringkasan' ? `<button type="button" class="btn btn-light btn-sm fw-semibold rounded-pill px-3" id="btnBackAdmin"><i class="bi bi-arrow-left me-1"></i>Kembali</button>` : ''}
        <div class="modern-clock-badge">
          <div class="modern-clock-time" id="adminRealtimeClock">--:--:--</div>
          <div class="modern-clock-date" id="adminRealtimeDate">Memuat tanggal...</div>
        </div>
      </div>
    </div>`;

  const bindTopActions = () => {
    const backBtn = document.getElementById('btnBackAdmin');
    if (backBtn) backBtn.addEventListener('click', () => loadAdminTab('ringkasan'));
    startAdminClock();
  };

  try {
    if (tab === 'ringkasan') {
      const [
        { count: newsCount },
        { count: ppdbCount },
        { count: teacherCount },
        { count: studentCount }
      ] = await Promise.all([
        supabase.from('news').select('*', { count: 'exact', head: true }),
        supabase.from('ppdb_applicants').select('*', { count: 'exact', head: true }),
        supabase.from('teachers').select('*', { count: 'exact', head: true }),
        supabase.from('students').select('*', { count: 'exact', head: true })
      ]);

      box.innerHTML = `
        ${topActionBar('Dashboard Admin', `Selamat datang, ${state.user?.name || state.user?.email || 'Admin'}`)}
        <div class="row g-3 mb-4">
          <div class="col-6 col-xl-3">
            <div class="modern-kpi-card d-flex align-items-center justify-content-between">
              <div>
                <div class="small text-muted fw-semibold">Total Berita</div>
                <div class="fs-2 fw-bold text-dark lh-1 mt-1">${newsCount ?? 0}</div>
              </div>
              <div class="modern-kpi-icon" style="background:#eff6ff;color:#1d4ed8;"><i class="bi bi-newspaper"></i></div>
            </div>
          </div>
          <div class="col-6 col-xl-3">
            <div class="modern-kpi-card d-flex align-items-center justify-content-between">
              <div>
                <div class="small text-muted fw-semibold">Pendaftar PPDB</div>
                <div class="fs-2 fw-bold text-dark lh-1 mt-1">${ppdbCount ?? 0}</div>
              </div>
              <div class="modern-kpi-icon" style="background:#dcfce7;color:#15803d;"><i class="bi bi-person-plus"></i></div>
            </div>
          </div>
          <div class="col-6 col-xl-3">
            <div class="modern-kpi-card d-flex align-items-center justify-content-between">
              <div>
                <div class="small text-muted fw-semibold">Data Guru</div>
                <div class="fs-2 fw-bold text-dark lh-1 mt-1">${teacherCount ?? 0}</div>
              </div>
              <div class="modern-kpi-icon" style="background:#e0f2fe;color:#0369a1;"><i class="bi bi-person-badge"></i></div>
            </div>
          </div>
          <div class="col-6 col-xl-3">
            <div class="modern-kpi-card d-flex align-items-center justify-content-between">
              <div>
                <div class="small text-muted fw-semibold">Data Siswa</div>
                <div class="fs-2 fw-bold text-dark lh-1 mt-1">${studentCount ?? 0}</div>
              </div>
              <div class="modern-kpi-icon" style="background:#fef3c7;color:#b45309;"><i class="bi bi-mortarboard"></i></div>
            </div>
          </div>
        </div>
        <div class="modern-panel">
          <h6 class="fw-bold mb-2">Akses Cepat</h6>
          <p class="text-muted small mb-0">
            Gunakan menu dropdown di sebelah kiri untuk membuka setiap modul: <strong>Utama</strong>, <strong>CMS & Konten</strong>, <strong>Data Sekolah</strong>, <strong>Media & PPDB</strong>, dan <strong>Sistem</strong>.
          </p>
        </div>`;
      bindTopActions();
      return;
    }

    if (tab === 'identitas') {
      box.innerHTML = `
        ${topActionBar('Identitas Sekolah', 'Perbarui informasi utama yang tampil di website publik')}
        <div class="modern-panel">
          <div id="schoolAlert"></div>
          <form id="schoolForm" class="row g-3">
            <div class="col-md-8"><label class="form-label small fw-semibold">Nama Sekolah</label><input type="text" name="name" class="form-control rounded-3" value="${escapeHtml(state.school.name)}" required></div>
            <div class="col-md-4"><label class="form-label small fw-semibold">Jenjang</label><input type="text" name="level" class="form-control rounded-3" value="${escapeHtml(state.school.level || 'SMA')}"></div>
            <div class="col-md-6"><label class="form-label small fw-semibold">NPSN</label><input type="text" name="npsn" class="form-control rounded-3" value="${escapeHtml(state.school.npsn || '')}"></div>
            <div class="col-md-6"><label class="form-label small fw-semibold">Akreditasi</label><input type="text" name="accreditation" class="form-control rounded-3" value="${escapeHtml(state.school.accreditation || '')}"></div>
            <div class="col-md-6"><label class="form-label small fw-semibold">Email</label><input type="email" name="email" class="form-control rounded-3" value="${escapeHtml(state.school.email || '')}"></div>
            <div class="col-md-6"><label class="form-label small fw-semibold">Telepon</label><input type="text" name="phone" class="form-control rounded-3" value="${escapeHtml(state.school.phone || '')}"></div>
            <div class="col-12"><label class="form-label small fw-semibold">Alamat</label><textarea name="address" class="form-control rounded-3" rows="2">${escapeHtml(state.school.address || '')}</textarea></div>
            <div class="col-12 pt-1"><button type="submit" class="btn btn-primary rounded-pill px-4"><i class="bi bi-save me-1"></i>Simpan Perubahan</button></div>
          </form>
        </div>`;

      bindTopActions();
      document.getElementById('schoolForm').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const alertBox = document.getElementById('schoolAlert');
        const submitBtn = ev.target.querySelector('button[type="submit"]');
        const payload = Object.fromEntries(new FormData(ev.target).entries());

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Menyimpan...';
        }
        alertBox.innerHTML = '';

        try {
          const targetId = state.school?.id || CONFIG.SCHOOL_ID;
          const { data, error } = await supabase
            .from('schools')
            .update(payload)
            .eq('id', targetId)
            .select();

          if (error) {
            alertBox.innerHTML = `<div class="alert alert-danger py-2 rounded-3">Gagal menyimpan: ${escapeHtml(error.message)}</div>`;
            return;
          }

          if (!data || data.length === 0) {
            alertBox.innerHTML = `<div class="alert alert-warning py-2 rounded-3">
              <strong>Tidak ada data yang diperbarui.</strong> Pastikan <code>CONFIG.SCHOOL_ID</code> (${escapeHtml(targetId)}) sesuai dengan kolom <code>id</code> di tabel <code>schools</code> dan policy RLS Supabase mengizinkan <code>UPDATE</code> untuk admin.
            </div>`;
            return;
          }

          state.school = { ...state.school, ...data[0] };
          updateHeaderIdentity();
          alertBox.innerHTML = '<div class="alert alert-success py-2 rounded-3">Identitas sekolah berhasil disimpan!</div>';
        } catch (err) {
          alertBox.innerHTML = `<div class="alert alert-danger py-2 rounded-3">Terjadi kesalahan: ${escapeHtml(err.message)}</div>`;
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="bi bi-save me-1"></i>Simpan Perubahan';
          }
        }
      });
      return;
    }

    if (tab === 'ppdb') {
      const { data: applicants } = await supabase
        .from('ppdb_applicants')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      box.innerHTML = `
        ${topActionBar('PPDB Online', 'Daftar pendaftar dan verifikasi status seleksi')}
        <div class="modern-panel">
          <div class="table-responsive">
            <table class="table table-hover align-middle small mb-0">
              <thead class="table-light">
                <tr><th>No. Reg</th><th>PIN</th><th>Nama</th><th>NISN</th><th>Asal Sekolah</th><th>Status</th><th>Aksi</th></tr>
              </thead>
              <tbody>
                ${(applicants || []).map(a => `
                  <tr>
                    <td class="fw-semibold">${escapeHtml(a.registration_no)}</td>
                    <td><code>${escapeHtml(a.access_pin)}</code></td>
                    <td>${escapeHtml(a.full_name)}</td>
                    <td>${escapeHtml(a.nisn || '-')}</td>
                    <td>${escapeHtml(a.origin_school || '-')}</td>
                    <td>
                      <select class="form-select form-select-sm rounded-3 ppdb-status" data-id="${a.id}">
                        ${['Menunggu verifikasi', 'Perlu perbaikan dokumen', 'Terverifikasi', 'Lulus seleksi', 'Tidak lulus', 'Daftar ulang']
                          .map(s => `<option value="${s}" ${a.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                      </select>
                    </td>
                    <td>
                      <button class="btn btn-outline-danger btn-sm rounded-pill btn-del-ppdb" data-id="${a.id}"><i class="bi bi-trash"></i></button>
                    </td>
                  </tr>`).join('') || '<tr><td colspan="7" class="text-center text-muted py-4">Belum ada pendaftar.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>`;

      bindTopActions();
      box.querySelectorAll('.ppdb-status').forEach(sel => {
        sel.addEventListener('change', async () => {
          await supabase.from('ppdb_applicants').update({ status: sel.value }).eq('id', sel.dataset.id);
        });
      });
      box.querySelectorAll('.btn-del-ppdb').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (!confirm('Hapus data pendaftar ini?')) return;
          await supabase.from('ppdb_applicants').delete().eq('id', btn.dataset.id);
          loadAdminTab('ppdb');
        });
      });
      return;
    }

    if (tab === 'users') {
      const { data: users } = await supabase.from('users').select('*, roles(name, slug)').order('created_at', { ascending: false });
      box.innerHTML = `
        ${topActionBar('Pengguna & Hak Akses', 'Daftar akun admin yang terhubung ke Supabase Auth')}
        <div class="modern-panel">
          <div class="table-responsive">
            <table class="table table-hover align-middle small mb-0">
              <thead class="table-light"><tr><th>Nama</th><th>Email</th><th>Role</th><th>Status</th></tr></thead>
              <tbody>
                ${(users || []).map(u => `
                  <tr>
                    <td class="fw-semibold">${escapeHtml(u.name)}</td>
                    <td>${escapeHtml(u.email)}</td>
                    <td><span class="badge bg-primary-subtle text-primary rounded-pill">${escapeHtml(u.roles?.slug || '-')}</span></td>
                    <td>${u.is_active ? '<span class="badge bg-success-subtle text-success rounded-pill">Aktif</span>' : '<span class="badge bg-secondary-subtle text-secondary rounded-pill">Nonaktif</span>'}</td>
                  </tr>`).join('') || '<tr><td colspan="4" class="text-center text-muted py-4">Belum ada pengguna.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>`;
      bindTopActions();
      return;
    }

    if (tab === 'logs') {
      const { data: logs } = await supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(50);
      box.innerHTML = `
        ${topActionBar('Log Aktivitas', 'Riwayat aktivitas terbaru di sistem')}
        <div class="modern-panel">
          <div class="table-responsive">
            <table class="table table-hover align-middle small mb-0">
              <thead class="table-light"><tr><th>Waktu</th><th>Aksi</th><th>Entitas</th></tr></thead>
              <tbody>
                ${(logs || []).map(l => `<tr><td>${escapeHtml((l.created_at || '').slice(0, 19).replace('T', ' '))}</td><td class="fw-semibold">${escapeHtml(l.action)}</td><td>${escapeHtml(l.entity || '-')}</td></tr>`).join('') || '<tr><td colspan="3" class="text-center text-muted py-4">Belum ada log aktivitas.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>`;
      bindTopActions();
      return;
    }

    const mod = ADMIN_MODULES[tab];
    if (mod) {
      const { data: rows, error } = await supabase
        .from(mod.table)
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;

      const formFieldsHtml = mod.fields.map(f => {
        if (f.type === 'textarea') {
          return `<div class="col-12"><label class="form-label small fw-semibold">${f.label}</label><textarea name="${f.name}" class="form-control form-control-sm rounded-3" rows="2" ${f.required ? 'required' : ''}></textarea></div>`;
        }
        if (f.type === 'select') {
          return `<div class="col-md-4"><label class="form-label small fw-semibold">${f.label}</label><select name="${f.name}" class="form-select form-select-sm rounded-3">${f.options.map(o => `<option value="${o}">${o}</option>`).join('')}</select></div>`;
        }
        return `<div class="col-md-6"><label class="form-label small fw-semibold">${f.label}</label><input type="${f.type || 'text'}" name="${f.name}" class="form-control form-control-sm rounded-3" value="${f.default ?? ''}" ${f.required ? 'required' : ''}></div>`;
      }).join('');

      box.innerHTML = `
        ${topActionBar(mod.title, `Kelola data tabel ${mod.table} secara real-time`)}
        <div class="modern-panel mb-3">
          <div id="crudAlert"></div>
          <form id="crudForm" class="row g-2">
            ${formFieldsHtml}
            <div class="col-12 pt-2">
              <button type="submit" class="btn btn-primary btn-sm rounded-pill px-4"><i class="bi bi-plus-circle me-1"></i>Tambah Data</button>
            </div>
          </form>
        </div>
        <div class="modern-panel">
          <div class="table-responsive">
            <table class="table table-hover align-middle small mb-0">
              <thead class="table-light">
                <tr>${mod.columns.map(c => `<th class="text-uppercase">${c}</th>`).join('')}<th>Aksi</th></tr>
              </thead>
              <tbody>
                ${(rows || []).map(r => `
                  <tr>
                    ${mod.columns.map(c => `<td>${escapeHtml(String(r[c] ?? '-').slice(0, 50))}</td>`).join('')}
                    <td><button class="btn btn-outline-danger btn-sm rounded-pill btn-del-row" data-id="${r.id}"><i class="bi bi-trash"></i></button></td>
                  </tr>`).join('') || `<tr><td colspan="${mod.columns.length + 1}" class="text-center text-muted py-4">Belum ada data.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>`;

      bindTopActions();
      document.getElementById('crudForm').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const payload = Object.fromEntries(new FormData(ev.target).entries());
        payload.school_id = CONFIG.SCHOOL_ID;
        if (payload.is_active !== undefined) payload.is_active = payload.is_active === 'true';
        if (payload.is_pinned !== undefined) payload.is_pinned = payload.is_pinned === 'true';
        if (payload.sort_order !== undefined) payload.sort_order = Number(payload.sort_order) || 0;
        if (payload.capacity !== undefined) payload.capacity = Number(payload.capacity) || 36;
        if (payload.quantity !== undefined) payload.quantity = Number(payload.quantity) || 1;
        if (payload.year !== undefined) payload.year = Number(payload.year) || 2026;
        if (mod.table === 'news' && !payload.slug) {
          payload.slug = makeSlug(payload.title);
          payload.published_at = new Date().toISOString();
        }
        const { error: insErr } = await supabase.from(mod.table).insert(payload);
        if (insErr) {
          document.getElementById('crudAlert').innerHTML = `<div class="alert alert-danger py-2 rounded-3">${escapeHtml(insErr.message)}</div>`;
          return;
        }
        loadAdminTab(tab);
      });

      box.querySelectorAll('.btn-del-row').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (!confirm('Hapus data ini?')) return;
          await supabase.from(mod.table).delete().eq('id', btn.dataset.id);
          loadAdminTab(tab);
        });
      });
    }
  } catch (err) {
    box.innerHTML = `${topActionBar('Terjadi Kesalahan')}<div class="modern-panel"><div class="alert alert-danger mb-0 rounded-3">Gagal memuat data: ${escapeHtml(err.message)}</div></div>`;
    bindTopActions();
  }
}

// ============================================================================
// HANDLER LOGIN, LOGOUT & PPDB
// ============================================================================
async function handleLogin(e) {
  e.preventDefault();
  const alertBox = document.getElementById('loginAlert');
  const userOrEmail = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  alertBox.innerHTML = '<div class="alert alert-info py-2">Memproses login...</div>';

  // Login langsung menggunakan username: admin & password: admin123
  if (userOrEmail.toLowerCase() === 'admin' && password === 'admin123') {
    const localAdmin = {
      id: 'local-admin',
      name: 'Administrator',
      email: 'admin@sekolah.sch.id',
      username: 'admin',
      is_local: true,
      roles: { name: 'Super Admin', slug: 'super_admin' }
    };
    state.user = localAdmin;
    try { localStorage.setItem('admin_local_session', JSON.stringify(localAdmin)); } catch {}
    window.location.hash = '#admin';
    return;
  }

  // Fallback: login menggunakan Supabase Auth (email & password)
  const { error } = await supabase.auth.signInWithPassword({ email: userOrEmail, password });
  if (error) {
    alertBox.innerHTML = `<div class="alert alert-danger py-2">Username/Email atau password salah.</div>`;
    return;
  }

  state.user = await getCurrentUserProfile();
  if (!state.user) {
    alertBox.innerHTML = `<div class="alert alert-warning py-2">Login Auth berhasil, tetapi akun belum terdaftar di tabel <code>public.users</code>.</div>`;
    return;
  }
  window.location.hash = '#admin';
}

async function handleLogout() {
  try { localStorage.removeItem('admin_local_session'); } catch {}
  try { await supabase.auth.signOut(); } catch {}
  state.user = null;
  window.location.hash = '#beranda';
}

async function handlePpdbSubmit(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const regNo = 'PPDB-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);
  const pin = String(Math.floor(100000 + Math.random() * 900000));
  const alertBox = document.getElementById('ppdbAlert');

  const { error } = await supabase.from('ppdb_applicants').insert({
    school_id: CONFIG.SCHOOL_ID,
    registration_no: regNo,
    access_pin: pin,
    full_name: fd.get('full_name'),
    nisn: fd.get('nisn'),
    origin_school: fd.get('origin_school'),
    phone: fd.get('phone'),
    status: 'Menunggu verifikasi'
  });

  if (error) {
    alertBox.innerHTML = `<div class="alert alert-danger">${escapeHtml(error.message)}</div>`;
    return;
  }
  alertBox.innerHTML = `<div class="alert alert-success">Pendaftaran berhasil! Nomor: <strong>${regNo}</strong> | PIN: <strong>${pin}</strong></div>`;
  e.target.reset();
}

function handleRoute() {
  const hash = (window.location.hash || '#beranda').replace('#', '').trim();
  renderPage(hash || 'beranda');
}

async function initApp() {
  renderNavbar();
  window.addEventListener('hashchange', handleRoute);

  try {
    if (!CONFIG.SUPABASE_URL.includes('YOUR_PROJECT_ID')) {
      const { data: school } = await supabase.from('schools').select('*').eq('id', CONFIG.SCHOOL_ID).single();
      if (school) state.school = school;

      const { data: menus } = await supabase
        .from('menus')
        .select('*')
        .eq('school_id', CONFIG.SCHOOL_ID)
        .eq('is_active', true)
        .order('sort_order');
      if (menus && menus.length) {
        state.menus = menus.map(m => ({ label: m.title, slug: m.url.replace('#', '') }));
      }
      state.user = await getCurrentUserProfile();
    }
  } catch (err) {
    console.warn('Mode demo / koneksi Supabase belum siap:', err.message);
  }

  updateHeaderIdentity();
  handleRoute();
}

document.addEventListener('DOMContentLoaded', initApp);
