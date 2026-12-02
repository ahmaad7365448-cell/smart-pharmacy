import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

const globalForSupabase = globalThis as unknown as {
  __smartPharmacySupabase?: SupabaseClient;
};

export function getSupabaseBrowserClient(): SupabaseClient {
  if (globalForSupabase.__smartPharmacySupabase) {
    return globalForSupabase.__smartPharmacySupabase;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    '';

  const client = createBrowserClient(url, key);
  if (typeof window !== 'undefined') {
    globalForSupabase.__smartPharmacySupabase = client;
  }

  return client;
}