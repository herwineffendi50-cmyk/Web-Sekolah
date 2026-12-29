import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { CONFIG } from './config.js';

export const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

export async function getCurrentUserProfile() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  const { data: profile } = await supabase
    .from('users')
    .select('*, roles(name, slug)')
    .eq('auth_user_id', user.id)
    .single();
  return profile || null;
}

export async function getSignedPpdbUrl(filePath, expiresInSeconds = 300) {
  const { data, error } = await supabase
    .storage
    .from(CONFIG.STORAGE_PRIVATE_BUCKET)
    .createSignedUrl(filePath, expiresInSeconds);
  if (error) throw error;
  return data.signedUrl;
}
