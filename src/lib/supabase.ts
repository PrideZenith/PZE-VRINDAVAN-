import { createClient, SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const rawKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();

const isPlaceholder = (val: string) =>
  !val ||
  val.includes('your-project-ref') ||
  val.includes('your-supabase-') ||
  val === 'MY_SUPABASE_URL';

export const isSupabaseConfigured = !isPlaceholder(rawUrl) && !isPlaceholder(rawKey);
export const supabaseUrl = rawUrl;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
