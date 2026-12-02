'use client';

import { useCallback, useEffect, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

export type UserRole = 'guest' | 'patient' | 'courier' | 'admin' | 'super_admin';

export interface ActiveUserSession {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string;
  role: UserRole;
  approvalStatus: string;
  city: string;
  district: string;
}

const PRIMARY_ADMIN_EMAIL = 'aborame5230200@icloud.com';

let sharedBrowserClient: SupabaseClient | null = null;

function getSupabaseBrowser(): SupabaseClient {
  if (sharedBrowserClient) return sharedBrowserClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    '';

  sharedBrowserClient = createBrowserClient(url, key);
  return sharedBrowserClient;
}

function resolveStrictRole(
  email?: string | null,
  profile?: Record<string, any> | null,
  metadataRole?: unknown
): UserRole {
  const normalizedEmail = (email || '').trim().toLowerCase();
  const envAdminEmail = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || '').trim().toLowerCase();
  const rawRole = String(profile?.role || metadataRole || 'patient')
    .trim()
    .toLowerCase();

  if (rawRole === 'super_admin') return 'super_admin';

  const isAdmin =
    normalizedEmail === PRIMARY_ADMIN_EMAIL ||
    (envAdminEmail !== '' && normalizedEmail === envAdminEmail) ||
    profile?.is_admin === true ||
    rawRole === 'admin';

  if (isAdmin) return 'admin';
  if (rawRole === 'courier') return 'courier';
  return 'patient';
}

export function useUserRole() {
  const supabase = getSupabaseBrowser();
  const [user, setUser] = useState<ActiveUserSession | null>(null);
  const [loading, setLoading] = useState(true);

  const syncSession = useCallback(async () => {
    try {
      if (typeof window !== 'undefined' && window.location.hash.includes('access_token')) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      const authUser = session?.user;
      if (!authUser) {
        setUser(null);
        setLoading(false);
        return;
      }

      // جلب كافة حقول الملف الشخصي بأمان لتجنب فشل الاستعلام عند اختلاف أسماء الأعمدة
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();

      const strictRole = resolveStrictRole(
        authUser.email,
        profile,
        authUser.user_metadata?.role
      );

      setUser({
        id: authUser.id,
        email: authUser.email || '',
        fullName:
          profile?.full_name ||
          authUser.user_metadata?.full_name ||
          authUser.email?.split('@')[0] ||
          'مستخدم',
        avatarUrl: profile?.avatar_url || '',
        role: strictRole,
        approvalStatus: profile?.approval_status || 'approved',
        city: profile?.city || 'Bursa',
        district: profile?.district || '',
      });
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    let mounted = true;

    async function runInitialSync() {
      if (mounted) await syncSession();
    }

    runInitialSync();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (event === 'SIGNED_OUT' || !session?.user) {
        setUser(null);
        setLoading(false);
        return;
      }

      syncSession();
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, syncSession]);

  const role: UserRole = user?.role ?? 'guest';

  return {
    user,
    role,
    loading,
    isGuest: !loading && role === 'guest',
    isPatient: !loading && role === 'patient',
    isCourier: !loading && role === 'courier',
    isAdmin: !loading && (role === 'admin' || role === 'super_admin'),
    refreshSession: syncSession,
  };
}