import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const ADMIN_EMAIL = 'ahmaad7365448@gmail.com';

const globalForSupabase = globalThis as unknown as {
  supabaseClient?: SupabaseClient;
};

export const supabase =
  globalForSupabase.supabaseClient ??
  createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });

if (typeof window !== 'undefined') {
  globalForSupabase.supabaseClient = supabase;
}

export async function getUserWithProfile() {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const user = session?.user ?? null;

    if (!user) {
      return { user: null, profile: null };
    }

    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (existingProfile) {
      return { user, profile: existingProfile };
    }

    const defaultRole = user.user_metadata?.role === 'courier' ? 'courier' : 'patient';
    const defaultName =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split('@')[0] ||
      'مستخدم';

    const fallbackProfile = {
      id: user.id,
      full_name: defaultName,
      role: defaultRole,
      approval_status: defaultRole === 'courier' ? 'pending' : 'approved',
      is_admin: user.email === ADMIN_EMAIL,
    };

    const { data: createdProfile } = await supabase
      .from('profiles')
      .upsert(fallbackProfile, { onConflict: 'id' })
      .select('*')
      .maybeSingle();

    return { user, profile: createdProfile || fallbackProfile };
  } catch {
    return { user: null, profile: null };
  }
}