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
  currentPage: 'beranda'
};

function renderNavbar() {
  const navDesktop = document.getElementById('desktopMenuList');
  const navMobile = document.getElementById('mobileMenuList');
  if (!navDesktop || !navMobile) return;

  const maxVisible = 8;
  const visible = state.menus.slice(0, maxVisible);
  const overflow = state.menus.slice(maxVisible);

  let desktopHtml = visible.map(m =>
    `<li class="nav-item"><a class="nav-link ${state.currentPage === m.slug ? 'active' : ''}" href="#${m.slug}" data-page="${m.slug}">${m.label}</a></li>`
  ).join('');

  if (overflow.length > 0) {
    desktopHtml += `
      <li class="nav-item dropdown">
        <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown">Lainnya</a>
        <ul class="dropdown-menu dropdown-menu-end shadow-sm">
          ${overflow.map(m => `<li><a class="dropdown-item" href="#${m.slug}" data-page="${m.slug}">${m.label}</a></li>`).join('')}
        </ul>
      </li>`;
  }
  navDesktop.innerHTML = desktopHtml;

  navMobile.innerHTML = state.menus.map(m =>
    `<a class="list-group-item list-group-item-action border-0 py-2 ${state.currentPage === m.slug ? 'active' : ''}" href="#${m.slug}" data-page="${m.slug}" data-bs-dismiss="offcanvas">${m.label}</a>`
  ).join('');
}

async function renderPage(slug) {
  state.currentPage = slug || 'beranda';
  renderNavbar();
  const main = document.querySelector('main');
  if (!main) return;

  if (slug === 'login') {
    if (state.user) {
      return renderPage('admin');
    }
    main.innerHTML = `
      <div class="row justify-content-center">
        <div class="col-md-5">
          <div class="card border-0 shadow-sm rounded-4 p-4">
            <h3 class="fw-bold mb-1">Login Admin</h3>
            <p class="text-muted small mb-4">Masuk menggunakan akun Supabase Auth Anda.</p>
            <div id="loginAlert"></div>
            <form id="loginForm">
              <div class="mb-3">
                <label class="form-label">Email</label>
                <input type="email" id="loginEmail" class="form-control" required placeholder="admin@sekolah.sch.id">
              </div>
              <div class="mb-3">
                <label class="form-label">Password</label>
                <input type="password" id="loginPassword" class="form-control" required placeholder="••••••••">
              </div>
              <button type="submit" class="btn btn-primary w-100 fw-semibold">Masuk</button>
            </form>
          </div>
        </div>
      </div>`;
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    return;
  }

  if (slug === 'admin') {
    if (!state.user) {
      window.location.hash = '#login';
      return;
    }
    main.innerHTML = `
      <div class="card border-0 shadow-sm rounded-4 p-4">
        <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
          <div>
            <h3 class="fw-bold mb-0">Dashboard Admin</h3>
            <small class="text-muted">Login sebagai: <strong>${state.user.name || state.user.email}</strong> (${state.user.roles?.slug || 'admin'})</small>
          </div>
          <button id="btnLogout" class="btn btn-outline-danger btn-sm">Logout</button>
        </div>
        <div class="alert alert-success mb-0">
          Berhasil terhubung ke Supabase! Anda sudah dapat mengelola data sekolah.
        </div>
      </div>`;
    document.getElementById('btnLogout').addEventListener('click', handleLogout);
    return;
  }

  if (slug === 'ppdb') {
    main.innerHTML = `
      <div class="card border-0 shadow-sm rounded-4 p-4">
        <h2 class="fw-bold mb-2">PPDB Online</h2>
        <p class="text-muted">Formulir pendaftaran peserta didik baru ${state.school.name}.</p>
        <div id="ppdbAlert"></div>
        <form id="ppdbForm" class="row g-3">
          <div class="col-md-6">
            <label class="form-label">Nama Lengkap</label>
            <input type="text" name="full_name" class="form-control" required>
          </div>
          <div class="col-md-6">
            <label class="form-label">NISN</label>
            <input type="text" name="nisn" class="form-control" required>
          </div>
          <div class="col-md-6">
            <label class="form-label">Asal Sekolah</label>
            <input type="text" name="origin_school" class="form-control" required>
          </div>
          <div class="col-md-6">
            <label class="form-label">No. HP / WhatsApp</label>
            <input type="text" name="phone" class="form-control" required>
          </div>
          <div class="col-12">
            <button type="submit" class="btn btn-primary">Daftar Sekarang</button>
          </div>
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
          <li class="list-group-item"><strong>Nama Sekolah:</strong> ${state.school.name}</li>
          <li class="list-group-item"><strong>Jenjang:</strong> ${state.school.level || 'SMA'}</li>
          <li class="list-group-item"><strong>NPSN:</strong> ${state.school.npsn || '-'}</li>
          <li class="list-group-item"><strong>Akreditasi:</strong> ${state.school.accreditation || '-'}</li>
          <li class="list-group-item"><strong>Email:</strong> ${state.school.email || '-'}</li>
          <li class="list-group-item"><strong>Telepon:</strong> ${state.school.phone || '-'}</li>
          <li class="list-group-item"><strong>Alamat:</strong> ${state.school.address || '-'}</li>
        </ul>
      </div>`;
    return;
  }

  if (slug === 'berita') {
    let rowsHtml = '<p class="text-muted">Belum ada berita yang dipublikasikan.</p>';
    try {
      if (!CONFIG.SUPABASE_URL.includes('YOUR_PROJECT_ID')) {
        const { data: news } = await supabase
          .from('news')
          .select('*')
          .eq('status', 'Published')
          .order('created_at', { ascending: false })
          .limit(12);
        if (news && news.length) {
          rowsHtml = `<div class="row g-3">` + news.map(n => `
            <div class="col-md-4">
              <div class="card h-100 border-0 shadow-sm">
                <div class="card-body">
                  <h5 class="card-title fw-bold">${n.title}</h5>
                  <p class="card-text text-muted small">${n.summary || ''}</p>
                </div>
              </div>
            </div>`).join('') + `</div>`;
        }
      }
    } catch (e) {
      rowsHtml = `<div class="alert alert-warning">Gagal memuat berita: ${e.message}</div>`;
    }
    main.innerHTML = `<h2 class="fw-bold mb-3">Berita Sekolah</h2>${rowsHtml}`;
    return;
  }

  // Halaman beranda & halaman umum lainnya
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
      <h1 class="display-6 fw-bold text-dark">${titleMap[slug] || 'School Portal CMS v1.0 Fix'}</h1>
      <p class="lead text-secondary">
        Portal resmi ${state.school.name} (NPSN: ${state.school.npsn || '-'} | Akreditasi: ${state.school.accreditation || '-'}).
      </p>
      <div class="d-flex gap-2 flex-wrap">
        <a href="#ppdb" class="btn btn-primary">Daftar PPDB Online</a>
        <a href="#login" class="btn btn-outline-primary">Login Admin</a>
      </div>
    </div>`;
}

async function handleLogin(e) {
  e.preventDefault();
  const alertBox = document.getElementById('loginAlert');
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  alertBox.innerHTML = '<div class="alert alert-info py-2">Memproses login...</div>';

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    alertBox.innerHTML = `<div class="alert alert-danger py-2">${error.message}</div>`;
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
    alertBox.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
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
      const { data: school } = await supabase
        .from('schools')
        .select('*')
        .eq('id', CONFIG.SCHOOL_ID)
        .single();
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

  document.getElementById('schoolNameDisplay').textContent = state.school.name;
  document.getElementById('npsnDisplay').textContent = state.school.npsn;
  document.getElementById('accreditationDisplay').textContent = state.school.accreditation;
  handleRoute();
}

document.addEventListener('DOMContentLoaded', initApp);