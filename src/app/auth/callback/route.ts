import { NextRequest, NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';

const PRIMARY_ADMIN_EMAIL = 'aborame5230200@icloud.com';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const providerError = searchParams.get('error');
  const rawNext = searchParams.get('next');
  const requestedRole = searchParams.get('role');

  const safeNext =
    rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') && rawNext !== '/'
      ? rawNext
      : '/hub';

  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto') || 'https';
  const isLocalEnv = process.env.NODE_ENV === 'development';

  const targetBase =
    !isLocalEnv && forwardedHost ? `${forwardedProto}://${forwardedHost}` : origin;

  if (providerError || !code) {
    return NextResponse.redirect(new URL('/login?error=oauth_callback', targetBase));
  }

  const pendingCookies: { name: string; value: string; options: CookieOptions }[] = [];

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach((cookie) => {
            pendingCookies.push(cookie);
          });
        },
      },
    }
  );

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    return NextResponse.redirect(new URL('/login?error=oauth_callback', targetBase));
  }

  const authUser = data.user;
  const normalizedEmail = (authUser.email || '').trim().toLowerCase();
  const envAdmin = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || '').trim().toLowerCase();

  let { data: profile } = await supabase
    .from('profiles')
    .select('role, is_admin, approval_status')
    .eq('id', authUser.id)
    .maybeSingle();

  // إنشاء ملف شخصي مبدئي عند أول دخول عبر Google أو Facebook
  if (!profile) {
    const isInitialAdmin =
      normalizedEmail === PRIMARY_ADMIN_EMAIL ||
      (envAdmin !== '' && normalizedEmail === envAdmin);
    const initialRole = isInitialAdmin
      ? 'admin'
      : requestedRole === 'courier'
        ? 'courier'
        : 'patient';
    const fullName =
      (authUser.user_metadata?.full_name as string) ||
      (authUser.user_metadata?.name as string) ||
      authUser.email?.split('@')[0] ||
      'User';

    const { data: createdProfile } = await supabase
      .from('profiles')
      .upsert(
        {
          id: authUser.id,
          full_name: fullName,
          role: initialRole,
          is_admin: isInitialAdmin,
          approval_status: initialRole === 'courier' ? 'pending' : 'approved',
        },
        { onConflict: 'id' }
      )
      .select('role, is_admin, approval_status')
      .maybeSingle();

    profile = createdProfile;
  }

  const profileRole = String(profile?.role || '').toLowerCase();
  const isAdmin =
    normalizedEmail === PRIMARY_ADMIN_EMAIL ||
    (envAdmin !== '' && normalizedEmail === envAdmin) ||
    profile?.is_admin === true ||
    profileRole === 'admin' ||
    profileRole === 'super_admin';

  let finalPath = safeNext;
  if (isAdmin) {
    finalPath = '/admin';
  } else if (profileRole === 'courier' && profile?.approval_status !== 'approved') {
    finalPath = '/auth/courier';
  }

  const response = NextResponse.redirect(new URL(finalPath, targetBase));
  pendingCookies.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });

  return response;
}