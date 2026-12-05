'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import {
  Pill,
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  KeyRound,
  Activity,
  Truck,
  Clock,
  LockKeyhole,
  Hash,
  RefreshCw,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

const PRIMARY_ADMIN_EMAIL = 'aborame5230200@icloud.com';

function getSupabaseBrowser() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    '';
  return createBrowserClient(url, key);
}

function getSafeRedirectPath(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return null;
  if (trimmed === '/' || trimmed === '/login' || trimmed.startsWith('/login?')) return null;
  return trimmed;
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => getSupabaseBrowser(), []);
  const { dir, isRTL, t } = useLanguage();
  const hasRedirectedRef = useRef(false);

  const tr = useCallback(
    (key: string, arFallback: string, enFallback: string) => {
      const val = t(key);
      return val && val !== key ? val : isRTL ? arFallback : enFallback;
    },
    [isRTL, t]
  );

  const safeRedirectTo = useMemo(
    () => getSafeRedirectPath(searchParams.get('redirectTo')),
    [searchParams]
  );

  const roleParam = useMemo(() => {
    const r = searchParams.get('role');
    if (r === 'courier' || r === 'patient') return r;
    return null;
  }, [searchParams]);

  const [checkingSession, setCheckingSession] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);

  const [resetMode, setResetMode] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [verifyingReset, setVerifyingReset] = useState(false);

  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<'google' | 'facebook' | null>(null);
  const [resetLoading, setResetLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // التقاط أخطاء العودة من تسجيل الدخول الاجتماعي
  useEffect(() => {
    const oauthError = searchParams.get('error');
    if (oauthError === 'oauth_callback') {
      setFeedback({
        type: 'error',
        text: tr(
          'login.errOauthCallback',
          'تعذر إكمال تسجيل الدخول عبر الحساب الاجتماعي، يرجى المحاولة مرة أخرى.',
          'Could not complete social sign-in. Please try again.'
        ),
      });

      if (typeof window !== 'undefined') {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('error');
        window.history.replaceState(null, '', cleanUrl.pathname + cleanUrl.search);
      }
    }
  }, [searchParams, tr]);

  const routeUserByRole = useCallback(
    (userEmail?: string | null, profile?: Record<string, unknown> | null, metadataRole?: unknown) => {
      if (hasRedirectedRef.current) return;
      hasRedirectedRef.current = true;

      if (typeof window !== 'undefined' && window.location.hash === '#_=_') {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }

      const normalizedEmail = (userEmail || '').trim().toLowerCase();
      const envAdmin = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || '').trim().toLowerCase();

      let storedRole: string | null = null;
      try {
        storedRole = window.localStorage.getItem('sp_entry_role');
      } catch {
        // تجاهل
      }

      const profileRole = String(profile?.role || '')
        .trim()
        .toLowerCase();
      const metaRole = String(metadataRole || '')
        .trim()
        .toLowerCase();

      const resolvedRole =
        profileRole && profileRole !== 'guest'
          ? profileRole
          : metaRole && metaRole !== 'guest'
            ? metaRole
            : roleParam || storedRole || 'patient';

      const isAdmin =
        normalizedEmail === PRIMARY_ADMIN_EMAIL ||
        (envAdmin !== '' && normalizedEmail === envAdmin) ||
        profile?.is_admin === true ||
        resolvedRole === 'admin' ||
        resolvedRole === 'super_admin';

      let targetPath = safeRedirectTo || '/hub';
      if (isAdmin) {
        targetPath = '/admin';
      } else if (resolvedRole === 'courier') {
        const isApproved = profile?.approval_status === 'approved';
        targetPath = isApproved ? safeRedirectTo || '/hub' : '/auth/courier';
      }

      router.replace(targetPath);

      // انتقال احتياطي لضمان عدم تعليق التوجيه في Safari
      if (typeof window !== 'undefined') {
        setTimeout(() => {
          if (window.location.pathname === '/login') {
            window.location.replace(targetPath);
          }
        }, 350);
      }
    },
    [roleParam, router, safeRedirectTo]
  );

  useEffect(() => {
    let mounted = true;

    async function redirectAuthenticatedUser(authUser: {
      id: string;
      email?: string | null;
      user_metadata?: Record<string, unknown>;
    }) {
      try {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role, is_admin, approval_status')
          .eq('id', authUser.id)
          .maybeSingle();

        if (mounted) {
          routeUserByRole(authUser.email, profile, authUser.user_metadata?.role);
        }
      } catch {
        if (mounted) {
          routeUserByRole(authUser.email, null, authUser.user_metadata?.role);
        }
      }
    }

    async function checkActiveSession() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session?.user) {
          await redirectAuthenticatedUser(session.user);
          return;
        }

        const {
          data: { user: authUser },
        } = await supabase.auth.getUser();

        if (authUser) {
          await redirectAuthenticatedUser(authUser);
          return;
        }
      } finally {
        if (mounted && !hasRedirectedRef.current) {
          setCheckingSession(false);
        }
      }
    }

    checkActiveSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session?.user) {
        void redirectAuthenticatedUser(session.user);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [routeUserByRole, supabase]);

  async function handleSocialLogin(provider: 'google' | 'facebook') {
    setOauthLoading(provider);
    setFeedback(null);

    try {
      if (roleParam) {
        try {
          window.localStorage.setItem('sp_entry_role', roleParam);
        } catch {
          // تجاهل
        }
      }

      const callbackUrl = new URL('/auth/callback', window.location.origin);
      callbackUrl.searchParams.set('next', safeRedirectTo || '/hub');
      if (roleParam) {
        callbackUrl.searchParams.set('role', roleParam);
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: callbackUrl.toString(),
        },
      });

      if (error) {
        setFeedback({
          type: 'error',
          text:
            error.message ||
            tr(
              'login.errOauthCallback',
              'تعذر بدء تسجيل الدخول عبر الحساب الاجتماعي، يرجى المحاولة مرة أخرى.',
              'Could not start social login. Please try again.'
            ),
        });
        setOauthLoading(null);
      }
    } catch {
      setFeedback({ type: 'error', text: t('login.errNetwork') });
      setOauthLoading(null);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setFeedback({ type: 'error', text: t('login.errEmpty') });
      return;
    }

    setLoading(true);
    setFeedback(null);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        setFeedback({
          type: 'error',
          text:
            error?.message === 'Invalid login credentials'
              ? t('login.errInvalid')
              : error?.message || t('login.errGeneric'),
        });
        return;
      }

      const authUser = data.user;
      const { data: profile } = await supabase
        .from('profiles')
        .select('role, is_admin, approval_status')
        .eq('id', authUser.id)
        .maybeSingle();

      routeUserByRole(authUser.email, profile, authUser.user_metadata?.role);
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    if (!email.trim()) {
      setFeedback({ type: 'error', text: t('login.errEmailFirst') });
      return;
    }

    setResetLoading(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send',
          email: email.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        setFeedback({ type: 'error', text: data.error || t('login.errSendCode') });
        return;
      }

      setResetMode(true);
      setOtpCode('');
      setNewPassword('');
      setFeedback({ type: 'success', text: t('login.okCodeSent') });
    } catch {
      setFeedback({ type: 'error', text: t('login.errNetwork') });
    } finally {
      setResetLoading(false);
    }
  }

  async function handleVerifyAndResetPassword(e: React.FormEvent) {
    e.preventDefault();

    if (otpCode.trim().length !== 6) {
      setFeedback({ type: 'error', text: t('login.errOtpLen') });
      return;
    }

    if (newPassword.length < 6) {
      setFeedback({ type: 'error', text: t('login.errPassLen') });
      return;
    }

    setVerifyingReset(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify',
          code: otpCode.trim(),
          newPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        setFeedback({ type: 'error', text: data.error || t('login.errVerify') });
        return;
      }

      setResetMode(false);
      setOtpCode('');
      setNewPassword('');
      setPassword('');
      setFeedback({ type: 'success', text: t('login.okPassChanged') });
    } catch {
      setFeedback({ type: 'error', text: t('login.errNetwork') });
    } finally {
      setVerifyingReset(false);
    }
  }

  if (checkingSession) {
    return (
      <div
        dir={dir}
        className="min-h-screen bg-[#04070d] flex flex-col items-center justify-center gap-3"
      >
        <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
        <span className="text-xs font-bold text-slate-400">{t('common.checkingSession')}</span>
      </div>
    );
  }

  const registerParams = new URLSearchParams();
  if (roleParam) registerParams.set('role', roleParam);
  if (safeRedirectTo) registerParams.set('redirectTo', safeRedirectTo);
  const registerQuery = registerParams.toString();
  const registerHref = registerQuery ? `/register?${registerQuery}` : '/register';
  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  return (
    <div
      dir={dir}
      className="relative min-h-screen bg-[#04070d] text-white flex flex-col justify-center py-10 px-4 overflow-x-hidden"
    >
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #22d3ee 1px, transparent 1px), linear-gradient(to bottom, #22d3ee 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div className="absolute -top-32 right-1/4 w-96 h-96 rounded-full bg-cyan-500/12 blur-3xl" />
        <div className="absolute bottom-10 left-1/4 w-96 h-96 rounded-full bg-teal-500/10 blur-3xl" />
      </div>

      <div className="relative max-w-5xl w-full mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-cyan-300 transition"
          >
            <BackArrow className="w-4 h-4" />
            <span>{t('common.backHome')}</span>
          </Link>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 text-xs font-black">
            <Pill className="w-3.5 h-3.5" />
            <span>{t('brand.name')}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bg-[#0a101d]/85 backdrop-blur-2xl border border-white/[0.08] rounded-[2rem] p-6 sm:p-9 shadow-2xl space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800/80 border border-white/10 text-[11px] font-bold text-cyan-300">
                <LockKeyhole className="w-3.5 h-3.5" />
                <span>
                  {roleParam === 'courier'
                    ? t('login.portalCourier')
                    : roleParam === 'patient'
                      ? t('login.portalPatient')
                      : t('login.portalUnified')}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white">{t('login.title')}</h1>
              <p className="text-xs sm:text-sm text-slate-400">{t('login.subtitle')}</p>
            </div>

            {safeRedirectTo?.startsWith('/requests') && (
              <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-400/35 text-cyan-200 text-xs font-bold flex items-center gap-2.5">
                <Pill className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>{t('login.redirectNote')}</span>
              </div>
            )}

            {/* أزرار تسجيل الدخول الاجتماعي */}
            {!resetMode && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={oauthLoading !== null || loading}
                    onClick={() => handleSocialLogin('facebook')}
                    className="w-full py-3.5 px-4 rounded-2xl bg-[#1877F2] hover:bg-[#166fe5] text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2.5 shadow-lg shadow-[#1877F2]/20 transition cursor-pointer disabled:opacity-60"
                  >
                    {oauthLoading === 'facebook' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                      </svg>
                    )}
                    <span>Facebook</span>
                  </button>

                  <button
                    type="button"
                    disabled={oauthLoading !== null || loading}
                    onClick={() => handleSocialLogin('google')}
                    className="w-full py-3.5 px-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 font-black text-xs sm:text-sm flex items-center justify-center gap-2.5 shadow-lg transition cursor-pointer disabled:opacity-60"
                  >
                    {oauthLoading === 'google' ? (
                      <Loader2 className="w-4 h-4 animate-spin text-slate-800" />
                    ) : (
                      <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                        />
                      </svg>
                    )}
                    <span>Google</span>
                  </button>
                </div>

                <div className="relative flex items-center justify-center">
                  <div className="border-t border-white/10 w-full" />
                  <span className="px-3 bg-[#0a101d] text-[11px] font-bold text-slate-400 whitespace-nowrap">
                    {tr('login.orEmail', 'أو عبر البريد الإلكتروني', 'Or continue with email')}
                  </span>
                  <div className="border-t border-white/10 w-full" />
                </div>
              </div>
            )}

            {feedback && (
              <div
                className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2.5 ${
                  feedback.type === 'success'
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            {!resetMode ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-200">
                    {t('login.emailLabel')}
                  </label>
                  <div className="relative">
                    <Mail
                      className={`w-4 h-4 text-cyan-400 absolute ${
                        isRTL ? 'right-4' : 'left-4'
                      } top-1/2 -translate-y-1/2`}
                    />
                    <input
                      type="email"
                      dir="ltr"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className={`w-full bg-[#060a14] border border-slate-800 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 rounded-2xl py-3.5 ${
                        isRTL ? 'pr-11 pl-4' : 'pl-11 pr-4'
                      } text-base sm:text-sm text-white text-left outline-none transition`}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-200">
                      {t('login.passwordLabel')}
                    </label>
                    <button
                      type="button"
                      disabled={resetLoading}
                      onClick={handleForgotPassword}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-400 hover:text-cyan-300 transition cursor-pointer disabled:opacity-50"
                    >
                      <KeyRound className="w-3 h-3" />
                      <span>{resetLoading ? t('login.sendingCode') : t('login.forgotPassword')}</span>
                    </button>
                  </div>
                  <div className="relative">
                    <Lock
                      className={`w-4 h-4 text-cyan-400 absolute ${
                        isRTL ? 'right-4' : 'left-4'
                      } top-1/2 -translate-y-1/2`}
                    />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      dir="ltr"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyUp={(e) => setCapsLockOn(e.getModifierState('CapsLock'))}
                      placeholder="••••••••••••"
                      className="w-full bg-[#060a14] border border-slate-800 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 rounded-2xl py-3.5 pr-11 pl-11 text-base sm:text-sm text-white text-left outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className={`absolute ${
                        isRTL ? 'left-3.5' : 'right-3.5'
                      } top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition cursor-pointer`}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {capsLockOn && (
                    <p className="text-[11px] text-amber-300 font-bold flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{t('login.capsLock')}</span>
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading || oauthLoading !== null}
                  className="w-full py-4 rounded-2xl bg-gradient-to-l from-cyan-400 to-teal-400 hover:opacity-95 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-cyan-500/20 transition cursor-pointer disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{t('login.submittingBtn')}</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4" />
                      <span>{t('login.submitBtn')}</span>
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form
                onSubmit={handleVerifyAndResetPassword}
                className="p-4 sm:p-5 rounded-2xl bg-[#060a14]/90 border border-cyan-500/35 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-cyan-300 text-xs font-black">
                    <KeyRound className="w-4 h-4 shrink-0" />
                    <span>{t('login.resetTitle')}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setResetMode(false);
                      setFeedback(null);
                    }}
                    className="text-[11px] font-bold text-slate-400 hover:text-white transition cursor-pointer"
                  >
                    {t('login.cancelReturn')}
                  </button>
                </div>

                <p className="text-[11px] text-slate-400">
                  {t('login.resetSentTo')}{' '}
                  <span dir="ltr" className="text-cyan-300 font-bold">
                    {email.trim()}
                  </span>
                </p>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-200">
                    {t('login.otpLabel')}
                  </label>
                  <div className="relative">
                    <Hash
                      className={`w-4 h-4 text-cyan-400 absolute ${
                        isRTL ? 'right-4' : 'left-4'
                      } top-1/2 -translate-y-1/2`}
                    />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      dir="ltr"
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      className="w-full bg-[#0a101d] border border-slate-700 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 rounded-2xl py-3.5 pr-11 pl-4 text-base font-mono font-bold tracking-[0.45em] text-center text-cyan-300 outline-none transition"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-200">
                    {t('login.newPasswordLabel')}
                  </label>
                  <div className="relative">
                    <Lock
                      className={`w-4 h-4 text-cyan-400 absolute ${
                        isRTL ? 'right-4' : 'left-4'
                      } top-1/2 -translate-y-1/2`}
                    />
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      dir="ltr"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={t('login.newPasswordPlaceholder')}
                      className="w-full bg-[#0a101d] border border-slate-700 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 rounded-2xl py-3.5 pr-11 pl-11 text-base sm:text-sm text-white text-left outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      className={`absolute ${
                        isRTL ? 'left-3.5' : 'right-3.5'
                      } top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition cursor-pointer`}
                    >
                      {showNewPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={verifyingReset}
                    className="flex-1 py-3.5 px-4 rounded-2xl bg-gradient-to-l from-cyan-400 to-teal-400 hover:opacity-95 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 transition cursor-pointer disabled:opacity-60"
                  >
                    {verifyingReset ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{t('login.verifyingCode')}</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{t('login.confirmResetBtn')}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={resetLoading || verifyingReset}
                    onClick={handleForgotPassword}
                    className="py-3.5 px-4 rounded-2xl bg-slate-800/90 hover:bg-slate-800 border border-white/10 text-slate-200 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${resetLoading ? 'animate-spin' : ''}`} />
                    <span>{t('login.resendCode')}</span>
                  </button>
                </div>
              </form>
            )}

            <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-400">{t('login.noAccount')}</p>
              <Link
                href={registerHref}
                className="py-2.5 px-5 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-white/10 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 transition"
              >
                <UserPlus className="w-4 h-4 text-cyan-400" />
                <span>{t('login.createAccount')}</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 bg-gradient-to-b from-[#0d1626] to-[#080d18] border border-cyan-500/20 rounded-[2rem] p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-extrabold">
                <Activity className="w-3.5 h-3.5" />
                <span>{t('login.trustBadge')}</span>
              </div>

              <h2 className="text-xl font-black text-white leading-snug">{t('login.trustTitle')}</h2>

              <p className="text-xs text-slate-400 leading-relaxed">{t('login.trustDesc')}</p>

              <div className="space-y-3 pt-2">
                <div className="p-3.5 rounded-2xl bg-[#060a14]/80 border border-white/5 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-cyan-500/15 text-cyan-300 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-extrabold text-white">
                      {t('login.trustCard1Title')}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">{t('login.trustCard1Desc')}</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#060a14]/80 border border-white/5 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-teal-500/15 text-teal-300 flex items-center justify-center shrink-0">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-extrabold text-white">
                      {t('login.trustCard2Title')}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">{t('login.trustCard2Desc')}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 flex items-center gap-2 text-[11px] text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{t('login.trustFooter')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function LoginPageFallback() {
  const { dir, t } = useLanguage();
  return (
    <div
      dir={dir}
      className="min-h-screen bg-[#04070d] flex flex-col items-center justify-center gap-3"
    >
      <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
      <span className="text-xs font-bold text-slate-400">{t('login.preparing')}</span>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginPageFallback />}>
      <LoginPageContent />
    </Suspense>
  );
}