import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Legacy project hostname yqujbgeeffixoprfqevq.supabase.co no longer resolves;
// portal persistence now uses Cloudflare D1 + KV (/api/cms/* and /api/banner-media).
const isDeadLegacyHost =
  !supabaseUrl || supabaseUrl.includes('yqujbgeeffixoprfqevq.supabase.co');

export const isSupabaseConfigured = Boolean(!isDeadLegacyHost && supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export function getSupabaseClient() {
  return supabase;
}
