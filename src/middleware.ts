import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const PROTECTED_PREFIXES = ['/requests', '/account', '/courier', '/admin', '/messages'];

export async function middleware(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;

  // التقاط رمز OAuth وتوجيهه فوراً لمسار تبديل الجلسة
  const code = searchParams.get('code');
  if (code && pathname !== '/auth/callback') {
    const callbackUrl = new URL('/auth/callback', request.url);
    callbackUrl.searchParams.set('code', code);
    callbackUrl.searchParams.set('next', pathname === '/' ? '/hub' : pathname);
    return NextResponse.redirect(callbackUrl);
  }

  const isRootPath = pathname === '/';
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isRootPath && !isProtected) {
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: { headers: request.headers },
  });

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
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // إذا كان المستخدم مسجّل الدخول وفتح الصفحة الرئيسية، انقله فوراً من السيرفر وتخطَّ شاشة الاختيار
  if (isRootPath) {
    if (!user) {
      return response;
    }

    let resolvedRole = String(
      user.app_metadata?.role || user.user_metadata?.role || ''
    ).toLowerCase();

    if (resolvedRole !== 'admin' && resolvedRole !== 'super_admin') {
      try {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .maybeSingle();
        if (profile?.role) {
          resolvedRole = String(profile.role).toLowerCase();
        }
      } catch {
        // تجاهل واستخدم الدور الافتراضي
      }
    }

    const targetPath =
      resolvedRole === 'admin' || resolvedRole === 'super_admin' ? '/admin' : '/hub';
    const redirectResponse = NextResponse.redirect(new URL(targetPath, request.url));

    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value);
    });

    return redirectResponse;
  }

  if (!user) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirectTo', `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: [
    '/',
    '/requests/:path*',
    '/account/:path*',
    '/courier/:path*',
    '/admin/:path*',
    '/messages/:path*',
  ],
};