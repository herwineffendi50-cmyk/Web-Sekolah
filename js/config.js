// Konfigurasi Supabase untuk School Portal CMS v1.0 Fix (Mode GitHub Pages)
// Ambil nilai dari: Supabase Dashboard -> Project Settings -> API
export const CONFIG = {
  // 1. Project URL dari Supabase
  SUPABASE_URL: 'https://mgtvoinduamshdsgcwbt.supabase.co',

  // 2. Anon / Public Key dari Supabase
  SUPABASE_ANON_KEY: 'sb_publishable_4P6AxaH6eHW7NmZdNH7sKg_caPrEnpQ',

  // 3. ID Sekolah default (sesuai seed di schema_postgresql_fixed.sql)
  SCHOOL_ID: 'e6d06804-e516-4724-8fb1-bfbda46d4546',

  // 4. Nama Aplikasi
  APP_NAME: 'School Portal CMS v1.0 Fix',

  // 5. Nama Bucket Supabase Storage
  STORAGE_PUBLIC_BUCKET: 'public-media',
  STORAGE_PRIVATE_BUCKET: 'ppdb-documents'
};
