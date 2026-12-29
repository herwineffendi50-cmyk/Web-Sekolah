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
  activeAdminTab: 'ringkasan'
};

// ============================================================================
// KONFIGURASI MODUL CRUD ADMIN (DINAMIS & TERHUBUNG KE SUPABASE)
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
// UTILITY & NAVBAR PUBLIK
// ============================================================================
function togglePublicBars(show) {
  document.querySelectorAll('.topbar-info, .header-identity, .navbar-main').forEach(el => {
  el.style.display = show ? '' : 'none';
  });
}
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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
  const navDesktop = document.getElementById('desktopMenuList');
  const navMobile = document.getElementById('mobileMenuList');
  if (!navDesktop || !navMobile) return;

  const maxVisible = 8;
  const visible = state.menus.slice(0, maxVisible);
  const overflow = state.menus.slice(maxVisible);

  let desktopHtml = visible.map(m =>
    `<li class="nav-item"><a class="nav-link ${state.currentPage === m.slug ? 'active' : ''}" href="#${m.slug}">${escapeHtml(m.label)}</a></li>`
  ).join('');

  if (overflow.length > 0) {
    desktopHtml += `
      <li class="nav-item dropdown">
        <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown">Lainnya</a>
        <ul class="dropdown-menu dropdown-menu-end shadow-sm">
          ${overflow.map(m => `<li><a class="dropdown-item" href="#${m.slug}">${escapeHtml(m.label)}</a></li>`).join('')}
        </ul>
      </li>`;
  }
  navDesktop.innerHTML = desktopHtml;

  navMobile.innerHTML = state.menus.map(m =>
    `<a class="list-group-item list-group-item-action border-0 py-2 ${state.currentPage === m.slug ? 'active' : ''}" href="#${m.slug}" data-bs-dismiss="offcanvas">${escapeHtml(m.label)}</a>`
  ).join('');
}

// ============================================================================
// RENDER HALAMAN PUBLIK & ROUTER
// ============================================================================
async function renderPage(slug) {
  state.currentPage = slug || 'beranda';
  renderNavbar();
  const main = document.querySelector('main');
  if (!main) return;

  if (slug === 'login') {
    if (state.user) return (window.location.hash = '#admin');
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
                <label class="form-label small fw-semibold">Email</label>
                <input type="email" id="loginEmail" class="form-control" required placeholder="admin@sekolah.sch.id">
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
  if (slug === 'admin') {
    togglePublicBars(false); // sembunyikan semua bar publik di dashboard admin
    if (!state.user) {
      window.location.hash = '#login';
      return;
    }
    renderAdminDashboard(main);
    return;
  }
  togglePublicBars(true); // tampilkan kembali di halaman publik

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

  main.innerHTML = `
    <div class="p-5 mb-4 bg-white rounded-4 shadow-sm border">
      <span class="badge bg-primary-subtle text-primary mb-2">Mode Supabase + GitHub Pages</span>
      <h1 class="display-6 fw-bold text-dark">${escapeHtml(titleMap[slug] || 'School Portal CMS v1.0 Fix')}</h1>
      <p class="lead text-secondary mb-0">
        Portal resmi ${escapeHtml(state.school.name)} (NPSN: ${escapeHtml(state.school.npsn || '-')} | Akreditasi: ${escapeHtml(state.school.accreditation || '-')}).
      </p>
    </div>`;
}

// ============================================================================
// FULL DASHBOARD ADMIN SAAS
// ============================================================================
function renderAdminDashboard(main) {
  const navGroups = [
    {
      label: 'Utama',
      items: [
        { key: 'ringkasan', icon: 'bi-speedometer2', text: 'Dashboard' },
        { key: 'identitas', icon: 'bi-building', text: 'Identitas Sekolah' }
      ]
    },
    {
      label: 'CMS & Konten',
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
      label: 'Data Sekolah',
      items: [
        { key: 'teachers', icon: 'bi-person-badge', text: 'Data Guru' },
        { key: 'staff', icon: 'bi-people', text: 'Tenaga Kependidikan' },
        { key: 'students', icon: 'bi-mortarboard', text: 'Data Siswa' },
        { key: 'classes', icon: 'bi-door-open', text: 'Kelas / Rombel' },
        { key: 'achievements', icon: 'bi-trophy', text: 'Prestasi' },
        { key: 'extracurriculars', icon: 'bi-dribbble', text: 'Ekstrakurikuler' },
        { key: 'facilities', icon: 'bi-buildings', text: 'Sarana & Prasarana' }
      ]
    },
    {
      label: 'Media & PPDB',
      items: [
        { key: 'galleries', icon: 'bi-collection-play', text: 'Galeri Foto/Video' },
        { key: 'documents', icon: 'bi-folder2-open', text: 'Dokumen' },
        { key: 'ppdb', icon: 'bi-person-plus', text: 'PPDB Online' }
      ]
    },
    {
      label: 'Sistem',
      items: [
        { key: 'users', icon: 'bi-shield-check', text: 'Pengguna & Role' },
        { key: 'logs', icon: 'bi-clock-history', text: 'Log Aktivitas' }
      ]
    }
  ];

  const sidebarHtml = navGroups.map(g => `
    <div class="small text-uppercase text-muted fw-bold px-2 pt-3 pb-1" style="font-size:0.7rem;">${g.label}</div>
    ${g.items.map(it => `
      <button type="button" class="list-group-item list-group-item-action border-0 rounded py-2 small d-flex align-items-center gap-2 ${state.activeAdminTab === it.key ? 'active' : ''}" data-tab="${it.key}">
        <i class="bi ${it.icon}"></i><span>${it.text}</span>
      </button>
    `).join('')}
  `).join('');

  main.innerHTML = `
    <div class="row g-3">
      <div class="col-lg-3">
        <div class="card border-0 shadow-sm rounded-4 p-3">
          <div class="d-flex align-items-center gap-2 pb-2 mb-1 border-bottom">
            <div class="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center" style="width:40px;height:40px;">
              <i class="bi bi-person-fill-gear"></i>
            </div>
            <div class="overflow-hidden">
              <div class="fw-bold text-truncate small">${escapeHtml(state.user.name || state.user.email)}</div>
              <span class="badge bg-primary-subtle text-primary" style="font-size:0.68rem;">${escapeHtml(state.user.roles?.slug || 'super_admin')}</span>
            </div>
          </div>
          <div class="list-group list-group-flush" id="adminSidebar" style="max-height:62vh;overflow-y:auto;">
            ${sidebarHtml}
          </div>
          <button id="btnLogout" class="btn btn-outline-danger btn-sm w-100 mt-3">
            <i class="bi bi-box-arrow-right me-1"></i>Logout
          </button>
        </div>
      </div>
      <div class="col-lg-9">
        <div id="adminContent" class="card border-0 shadow-sm rounded-4 p-4">
          <div class="text-center py-4 text-muted">Memuat dashboard...</div>
        </div>
      </div>
    </div>`;

  document.getElementById('btnLogout').addEventListener('click', handleLogout);
  document.querySelectorAll('#adminSidebar button').forEach(btn => {
    btn.addEventListener('click', () => loadAdminTab(btn.dataset.tab));
  });

  loadAdminTab(state.activeAdminTab);
}

async function loadAdminTab(tab) {
  state.activeAdminTab = tab;
  document.querySelectorAll('#adminSidebar button').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === tab);
  });
  const box = document.getElementById('adminContent');
  if (!box) return;
  box.innerHTML = '<div class="text-center py-4 text-muted">Memuat data...</div>';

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
        <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
          <h4 class="fw-bold mb-0">Ringkasan Dashboard</h4>
          <a href="#beranda" class="btn btn-outline-primary btn-sm"><i class="bi bi-globe me-1"></i>Lihat Website</a>
        </div>
        <div class="row g-3 mb-4">
          <div class="col-6 col-md-3"><div class="p-3 rounded-3 bg-primary-subtle border"><div class="small text-primary fw-semibold">Berita</div><div class="fs-3 fw-bold">${newsCount ?? 0}</div></div></div>
          <div class="col-6 col-md-3"><div class="p-3 rounded-3 bg-success-subtle border"><div class="small text-success fw-semibold">PPDB</div><div class="fs-3 fw-bold">${ppdbCount ?? 0}</div></div></div>
          <div class="col-6 col-md-3"><div class="p-3 rounded-3 bg-info-subtle border"><div class="small text-info fw-semibold">Guru</div><div class="fs-3 fw-bold">${teacherCount ?? 0}</div></div></div>
          <div class="col-6 col-md-3"><div class="p-3 rounded-3 bg-warning-subtle border"><div class="small text-warning fw-semibold">Siswa</div><div class="fs-3 fw-bold">${studentCount ?? 0}</div></div></div>
        </div>
        <div class="p-3 border rounded-3 bg-light">
          <canvas id="adminSummaryChart" height="100"></canvas>
        </div>`;

      const ctx = document.getElementById('adminSummaryChart');
      if (ctx && window.Chart) {
        new window.Chart(ctx, {
          type: 'bar',
          data: {
            labels: ['Berita', 'Pendaftar PPDB', 'Guru', 'Siswa'],
            datasets: [{
              label: 'Total Data di Supabase',
              data: [newsCount ?? 0, ppdbCount ?? 0, teacherCount ?? 0, studentCount ?? 0],
              backgroundColor: ['#1d4ed8', '#16a34a', '#0284c7', '#ca8a04'],
              borderRadius: 6
            }]
          },
          options: { responsive: true, plugins: { legend: { display: false } } }
        });
      }
      return;
    }

    if (tab === 'identitas') {
      box.innerHTML = `
        <h4 class="fw-bold mb-3">Identitas Sekolah</h4>
        <div id="schoolAlert"></div>
        <form id="schoolForm" class="row g-3">
          <div class="col-md-8"><label class="form-label">Nama Sekolah</label><input type="text" name="name" class="form-control" value="${escapeHtml(state.school.name)}" required></div>
          <div class="col-md-4"><label class="form-label">Jenjang</label><input type="text" name="level" class="form-control" value="${escapeHtml(state.school.level || 'SMA')}"></div>
          <div class="col-md-6"><label class="form-label">NPSN</label><input type="text" name="npsn" class="form-control" value="${escapeHtml(state.school.npsn || '')}"></div>
          <div class="col-md-6"><label class="form-label">Akreditasi</label><input type="text" name="accreditation" class="form-control" value="${escapeHtml(state.school.accreditation || '')}"></div>
          <div class="col-md-6"><label class="form-label">Email</label><input type="email" name="email" class="form-control" value="${escapeHtml(state.school.email || '')}"></div>
          <div class="col-md-6"><label class="form-label">Telepon</label><input type="text" name="phone" class="form-control" value="${escapeHtml(state.school.phone || '')}"></div>
          <div class="col-12"><label class="form-label">Alamat</label><textarea name="address" class="form-control" rows="2">${escapeHtml(state.school.address || '')}</textarea></div>
          <div class="col-12"><button type="submit" class="btn btn-primary"><i class="bi bi-save me-1"></i>Simpan Perubahan</button></div>
        </form>`;

      document.getElementById('schoolForm').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const payload = Object.fromEntries(new FormData(ev.target).entries());
        const { error } = await supabase.from('schools').update(payload).eq('id', CONFIG.SCHOOL_ID);
        const alertBox = document.getElementById('schoolAlert');
        if (error) return (alertBox.innerHTML = `<div class="alert alert-danger py-2">${escapeHtml(error.message)}</div>`);
        state.school = { ...state.school, ...payload };
        updateHeaderIdentity();
        alertBox.innerHTML = '<div class="alert alert-success py-2">Identitas sekolah berhasil disimpan!</div>';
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
        <h4 class="fw-bold mb-3">PPDB Online — Daftar Pendaftar</h4>
        <div class="table-responsive">
          <table class="table table-hover align-middle small">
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
                    <select class="form-select form-select-sm ppdb-status" data-id="${a.id}">
                      ${['Menunggu verifikasi', 'Perlu perbaikan dokumen', 'Terverifikasi', 'Lulus seleksi', 'Tidak lulus', 'Daftar ulang']
                        .map(s => `<option value="${s}" ${a.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                    </select>
                  </td>
                  <td>
                    <button class="btn btn-outline-danger btn-sm btn-del-ppdb" data-id="${a.id}"><i class="bi bi-trash"></i></button>
                  </td>
                </tr>`).join('') || '<tr><td colspan="7" class="text-center text-muted py-3">Belum ada pendaftar.</td></tr>'}
            </tbody>
          </table>
        </div>`;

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
        <h4 class="fw-bold mb-3">Pengguna & Hak Akses</h4>
        <div class="table-responsive">
          <table class="table table-hover align-middle small">
            <thead class="table-light"><tr><th>Nama</th><th>Email</th><th>Role</th><th>Status</th></tr></thead>
            <tbody>
              ${(users || []).map(u => `
                <tr>
                  <td>${escapeHtml(u.name)}</td>
                  <td>${escapeHtml(u.email)}</td>
                  <td><span class="badge bg-primary-subtle text-primary">${escapeHtml(u.roles?.slug || '-')}</span></td>
                  <td>${u.is_active ? '<span class="badge bg-success">Aktif</span>' : '<span class="badge bg-secondary">Nonaktif</span>'}</td>
                </tr>`).join('') || '<tr><td colspan="4" class="text-center text-muted">Belum ada pengguna.</td></tr>'}
            </tbody>
          </table>
        </div>`;
      return;
    }

    if (tab === 'logs') {
      const { data: logs } = await supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(50);
      box.innerHTML = `
        <h4 class="fw-bold mb-3">Log Aktivitas</h4>
        <div class="table-responsive">
          <table class="table table-hover align-middle small">
            <thead class="table-light"><tr><th>Waktu</th><th>Aksi</th><th>Entitas</th></tr></thead>
            <tbody>
              ${(logs || []).map(l => `<tr><td>${escapeHtml((l.created_at || '').slice(0, 19).replace('T', ' '))}</td><td>${escapeHtml(l.action)}</td><td>${escapeHtml(l.entity || '-')}</td></tr>`).join('') || '<tr><td colspan="3" class="text-center text-muted">Belum ada log aktivitas.</td></tr>'}
            </tbody>
          </table>
        </div>`;
      return;
    }

    // MODUL CRUD DINAMIS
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
          return `<div class="col-12"><label class="form-label small fw-semibold">${f.label}</label><textarea name="${f.name}" class="form-control form-control-sm" rows="2" ${f.required ? 'required' : ''}></textarea></div>`;
        }
        if (f.type === 'select') {
          return `<div class="col-md-4"><label class="form-label small fw-semibold">${f.label}</label><select name="${f.name}" class="form-select form-select-sm">${f.options.map(o => `<option value="${o}">${o}</option>`).join('')}</select></div>`;
        }
        return `<div class="col-md-6"><label class="form-label small fw-semibold">${f.label}</label><input type="${f.type || 'text'}" name="${f.name}" class="form-control form-control-sm" value="${f.default ?? ''}" ${f.required ? 'required' : ''}></div>`;
      }).join('');

      box.innerHTML = `
        <h4 class="fw-bold mb-3">${mod.title}</h4>
        <div id="crudAlert"></div>
        <form id="crudForm" class="row g-2 p-3 bg-light rounded-3 border mb-4">
          ${formFieldsHtml}
          <div class="col-12 pt-1">
            <button type="submit" class="btn btn-primary btn-sm"><i class="bi bi-plus-circle me-1"></i>Tambah Data</button>
          </div>
        </form>
        <div class="table-responsive">
          <table class="table table-hover align-middle small">
            <thead class="table-light">
              <tr>${mod.columns.map(c => `<th class="text-uppercase">${c}</th>`).join('')}<th>Aksi</th></tr>
            </thead>
            <tbody>
              ${(rows || []).map(r => `
                <tr>
                  ${mod.columns.map(c => `<td>${escapeHtml(String(r[c] ?? '-').slice(0, 50))}</td>`).join('')}
                  <td><button class="btn btn-outline-danger btn-sm btn-del-row" data-id="${r.id}"><i class="bi bi-trash"></i></button></td>
                </tr>`).join('') || `<tr><td colspan="${mod.columns.length + 1}" class="text-center text-muted py-3">Belum ada data.</td></tr>`}
            </tbody>
          </table>
        </div>`;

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
          payload.slug = (payload.title || 'berita').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString().slice(-4);
          payload.published_at = new Date().toISOString();
        }
        const { error: insErr } = await supabase.from(mod.table).insert(payload);
        if (insErr) {
          document.getElementById('crudAlert').innerHTML = `<div class="alert alert-danger py-2">${escapeHtml(insErr.message)}</div>`;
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
    box.innerHTML = `<div class="alert alert-danger">Gagal memuat data: ${escapeHtml(err.message)}</div>`;
  }
}

// ============================================================================
// HANDLER LOGIN, LOGOUT & PPDB
// ============================================================================
async function handleLogin(e) {
  e.preventDefault();
  const alertBox = document.getElementById('loginAlert');
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  alertBox.innerHTML = '<div class="alert alert-info py-2">Memproses login...</div>';

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    alertBox.innerHTML = `<div class="alert alert-danger py-2">${escapeHtml(error.message)}</div>`;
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
  await supabase.auth.signOut();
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
