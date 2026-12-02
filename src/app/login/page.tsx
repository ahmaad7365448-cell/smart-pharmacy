'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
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

  const safeRedirectTo = useMemo(
    () => getSafeRedirectPath(searchParams.get('redirectTo')),
    [searchParams]
  );

  const roleParam = useMemo(() => {
    const r = searchParams.get('role');
    if (r === 'courier' || r === 'patient') return r;
    return null;
  }, [searchParams]);

  const oauthErrorParam = searchParams.get('error');

  const [checkingSession, setCheckingSession] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);

  // حالات استعادة كلمة المرور عبر رمز مكون من 6 أرقام
  const [resetMode, setResetMode] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [verifyingReset, setVerifyingReset] = useState(false);

  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<'google' | 'facebook' | null>(null);
  const [resetLoading, setResetLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    oauthErrorParam === 'oauth_callback'
      ? {
          type: 'error',
          text: 'تعذر إكمال تسجيل الدخول عبر الحساب الاجتماعي، يرجى المحاولة مرة أخرى.',
        }
      : null
  );

  const routeUserByRole = useCallback(
    (userEmail?: string | null, profile?: Record<string, unknown> | null, metadataRole?: unknown) => {
      const normalizedEmail = (userEmail || '').trim().toLowerCase();
      const envAdmin = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || '').trim().toLowerCase();
      const rawRole = String(profile?.role || metadataRole || 'patient')
        .trim()
        .toLowerCase();

      const isAdmin =
        normalizedEmail === PRIMARY_ADMIN_EMAIL ||
        (envAdmin !== '' && normalizedEmail === envAdmin) ||
        profile?.is_admin === true ||
        rawRole === 'admin';

      if (isAdmin) {
        router.replace('/admin');
      } else if (rawRole === 'courier') {
        const isApproved = profile?.approval_status === 'approved';
        if (!isApproved) {
          router.replace('/auth/courier');
        } else {
          router.replace(safeRedirectTo || '/hub');
        }
      } else {
        router.replace(safeRedirectTo || '/hub');
      }
      router.refresh();
    },
    [router, safeRedirectTo]
  );

  useEffect(() => {
    let mounted = true;

    async function checkActiveSession() {
      try {
        const {
          data: { user: authUser },
        } = await supabase.auth.getUser();

        if (authUser) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('role, is_admin, approval_status')
            .eq('id', authUser.id)
            .maybeSingle();

          if (mounted) {
            routeUserByRole(authUser.email, profile, authUser.user_metadata?.role);
          }
          return;
        }
      } finally {
        if (mounted) setCheckingSession(false);
      }
    }

    checkActiveSession();
    return () => {
      mounted = false;
    };
  }, [routeUserByRole, supabase]);

  async function handleOAuth(provider: 'google' | 'facebook') {
    setFeedback(null);
    setOauthLoading(provider);

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const nextPath = safeRedirectTo || '/hub';

    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
      },
    });

    if (error) {
      setFeedback({
        type: 'error',
        text: `تعذر المتابعة عبر ${provider === 'google' ? 'Google' : 'Facebook'}: ${error.message}`,
      });
      setOauthLoading(null);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setFeedback({ type: 'error', text: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' });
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
              ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
              : error?.message || 'تعذر تسجيل الدخول، يرجى المحاولة مرة أخرى.',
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
      setFeedback({
        type: 'error',
        text: 'اكتب بريدك الإلكتروني في الحقل أعلاه أولاً لإرسال رمز التحقق المكون من 6 أرقام.',
      });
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
        setFeedback({
          type: 'error',
          text: data.error || 'تعذر إرسال رمز التحقق، يرجى المحاولة مرة أخرى.',
        });
        return;
      }

      setResetMode(true);
      setOtpCode('');
      setNewPassword('');
      setFeedback({
        type: 'success',
        text: 'تم إرسال رمز التحقق المكون من 6 أرقام إلى بريدك الإلكتروني.',
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'تعذر الاتصال بالخادم لإرسال الرمز، تحقق من الإنترنت وأعد المحاولة.',
      });
    } finally {
      setResetLoading(false);
    }
  }

  async function handleVerifyAndResetPassword(e: React.FormEvent) {
    e.preventDefault();

    if (otpCode.trim().length !== 6) {
      setFeedback({
        type: 'error',
        text: 'يرجى إدخال رمز التحقق المكون من 6 أرقام كاملاً.',
      });
      return;
    }

    if (newPassword.length < 6) {
      setFeedback({
        type: 'error',
        text: 'يجب أن تتكون كلمة المرور الجديدة من 6 أحرف أو أرقام على الأقل.',
      });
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
        setFeedback({
          type: 'error',
          text: data.error || 'تعذر التحقق من الرمز، تأكد من الأرقام وأعد المحاولة.',
        });
        return;
      }

      setResetMode(false);
      setOtpCode('');
      setNewPassword('');
      setPassword('');
      setFeedback({
        type: 'success',
        text: 'تم تغيير كلمة المرور بنجاح! يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.',
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'حدث خطأ أثناء الاتصال بالخادم، يرجى المحاولة مرة أخرى.',
      });
    } finally {
      setVerifyingReset(false);
    }
  }

  if (checkingSession) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-[#04070d] flex flex-col items-center justify-center gap-3"
      >
        <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
        <span className="text-xs font-bold text-slate-400">جاري التحقق من الجلسة...</span>
      </div>
    );
  }

  const registerParams = new URLSearchParams();
  if (roleParam) registerParams.set('role', roleParam);
  if (safeRedirectTo) registerParams.set('redirectTo', safeRedirectTo);
  const registerQuery = registerParams.toString();
  const registerHref = registerQuery ? `/register?${registerQuery}` : '/register';

  return (
    <div
      dir="rtl"
      className="relative min-h-screen bg-[#04070d] text-white flex flex-col justify-center py-10 px-4 overflow-x-hidden"
    >
      {/* خلفية هندسية وإضاءات محيطية */}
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
            <ArrowRight className="w-4 h-4" />
            <span>العودة للرئيسية</span>
          </Link>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 text-xs font-black">
            <Pill className="w-3.5 h-3.5" />
            <span>صيدليتي الذكية</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* لوحة نموذج الدخول */}
          <div className="lg:col-span-7 bg-[#0a101d]/85 backdrop-blur-2xl border border-white/[0.08] rounded-[2rem] p-6 sm:p-9 shadow-2xl space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800/80 border border-white/10 text-[11px] font-bold text-cyan-300">
                <LockKeyhole className="w-3.5 h-3.5" />
                <span>
                  {roleParam === 'courier'
                    ? 'بوابة دخول مندوبي التوصيل'
                    : roleParam === 'patient'
                      ? 'بوابة دخول طالب الدواء (المريض)'
                      : 'بوابة الدخول الموحّدة'}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white">تسجيل الدخول</h1>
              <p className="text-xs sm:text-sm text-slate-400">
                أدخل بيانات حسابك للوصول إلى لوحة المرضى أو شبكة مندوبي التوصيل
              </p>
            </div>

            {safeRedirectTo?.startsWith('/requests') && (
              <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-400/35 text-cyan-200 text-xs font-bold flex items-center gap-2.5">
                <Pill className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>
                  سجّل الدخول الآن ليتم تحويلك تلقائياً إلى نموذج إرسال طلب الدواء وإرفاق الوصفة.
                </span>
              </div>
            )}

            {/* أزرار الدخول السريع (مخفية لبوابة المندوب) */}
            {roleParam !== 'courier' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={oauthLoading !== null || loading}
                    onClick={() => handleOAuth('google')}
                    className="flex items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-white text-slate-900 hover:bg-slate-100 disabled:opacity-60 text-xs font-extrabold transition shadow cursor-pointer"
                  >
                    {oauthLoading === 'google' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <svg className="w-4 h-4" viewBox="0 0 24 24">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                        />
                      </svg>
                    )}
                    <span>Google</span>
                  </button>

                  <button
                    type="button"
                    disabled={oauthLoading !== null || loading}
                    onClick={() => handleOAuth('facebook')}
                    className="flex items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-[#1877F2] text-white hover:bg-[#166FE5] disabled:opacity-60 text-xs font-extrabold transition shadow cursor-pointer"
                  >
                    {oauthLoading === 'facebook' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                      </svg>
                    )}
                    <span>Facebook</span>
                  </button>
                </div>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-white/10" />
                  <span className="mx-3 text-[11px] text-slate-400">أو عبر البريد الإلكتروني</span>
                  <div className="flex-grow border-t border-white/10" />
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
                  <label className="block text-xs font-bold text-slate-200">البريد الإلكتروني</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-cyan-400 absolute right-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      dir="ltr"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full bg-[#060a14] border border-slate-800 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 rounded-2xl py-3.5 pr-11 pl-4 text-sm text-white text-left outline-none transition"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-200">كلمة المرور</label>
                    <button
                      type="button"
                      disabled={resetLoading}
                      onClick={handleForgotPassword}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-400 hover:text-cyan-300 transition cursor-pointer disabled:opacity-50"
                    >
                      <KeyRound className="w-3 h-3" />
                      <span>{resetLoading ? 'جاري إرسال الرمز...' : 'نسيت كلمة المرور؟'}</span>
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-cyan-400 absolute right-4 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      dir="ltr"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyUp={(e) => setCapsLockOn(e.getModifierState('CapsLock'))}
                      placeholder="••••••••••••"
                      className="w-full bg-[#060a14] border border-slate-800 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 rounded-2xl py-3.5 pr-11 pl-11 text-sm text-white text-left outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {capsLockOn && (
                    <p className="text-[11px] text-amber-300 font-bold flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>تنبيه: زر الأحرف الكبيرة (Caps Lock) مفعّل حالياً</span>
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
                      <span>جاري التحقق والدخول...</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4" />
                      <span>دخول إلى حسابي</span>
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
                    <span>تعيين كلمة مرور جديدة (رمز 6 أرقام)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setResetMode(false);
                      setFeedback(null);
                    }}
                    className="text-[11px] font-bold text-slate-400 hover:text-white transition cursor-pointer"
                  >
                    إلغاء والعودة
                  </button>
                </div>

                <p className="text-[11px] text-slate-400">
                  أدخل الرمز المكون من 6 أرقام الذي أُرسل إلى{' '}
                  <span dir="ltr" className="text-cyan-300 font-bold">
                    {email.trim()}
                  </span>
                </p>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-200">
                    رمز التحقق (6 أرقام)
                  </label>
                  <div className="relative">
                    <Hash className="w-4 h-4 text-cyan-400 absolute right-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      dir="ltr"
                      required
                      value={otpCode}
                      onChange={(e) =>
                        setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                      }
                      placeholder="000000"
                      className="w-full bg-[#0a101d] border border-slate-700 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 rounded-2xl py-3.5 pr-11 pl-4 text-base font-mono font-bold tracking-[0.45em] text-center text-cyan-300 outline-none transition"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-200">
                    كلمة المرور الجديدة
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-cyan-400 absolute right-4 top-1/2 -translate-y-1/2" />
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      dir="ltr"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="6 أحرف أو أرقام على الأقل"
                      className="w-full bg-[#0a101d] border border-slate-700 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 rounded-2xl py-3.5 pr-11 pl-11 text-sm text-white text-left outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition cursor-pointer"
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
                        <span>جاري تأكيد الرمز...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>تأكيد الرمز وحفظ كلمة المرور</span>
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
                    <span>إعادة إرسال الرمز</span>
                  </button>
                </div>
              </form>
            )}

            <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-400">ليس لديك حساب حتى الآن؟</p>
              <Link
                href={registerHref}
                className="py-2.5 px-5 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-white/10 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 transition"
              >
                <UserPlus className="w-4 h-4 text-cyan-400" />
                <span>إنشاء حساب جديد</span>
              </Link>
            </div>
          </div>

          {/* لوحة الثقة والبنية المؤسسية */}
          <div className="lg:col-span-5 bg-gradient-to-b from-[#0d1626] to-[#080d18] border border-cyan-500/20 rounded-[2rem] p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-extrabold">
                <Activity className="w-3.5 h-3.5" />
                <span>بنية صحية ولوجستية موثوقة</span>
              </div>

              <h2 className="text-xl font-black text-white leading-snug">
                رعاية صيدلانية متكاملة وتوصيل سريع على مدار الساعة
              </h2>

              <p className="text-xs text-slate-400 leading-relaxed">
                نربط المرضى بأقرب الصيدليات المناوبة وشبكة مندوبي التوصيل المعتمدين في مختلف الولايات
                التركية وفق أعلى معايير الخصوصية والأمان.
              </p>

              <div className="space-y-3 pt-2">
                <div className="p-3.5 rounded-2xl bg-[#060a14]/80 border border-white/5 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-cyan-500/15 text-cyan-300 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-extrabold text-white">صيدليات مناوبة 24/7</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      تحديد فوري للصيدليات المفتوحة والمسافة الدقيقة لموقعك
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#060a14]/80 border border-white/5 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-teal-500/15 text-teal-300 flex items-center justify-center shrink-0">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-extrabold text-white">مندوبون موثّقو الهوية</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      مراجعة أمنية شاملة لوثائق الكيملك قبل تفعيل أي مندوب
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 flex items-center gap-2 text-[11px] text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>اتصال مشفّر بالكامل وعزل صارم لصلاحيات كل حساب</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div
          dir="rtl"
          className="min-h-screen bg-[#04070d] flex flex-col items-center justify-center gap-3"
        >
          <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
          <span className="text-xs font-bold text-slate-400">جاري تجهيز بوابة الدخول...</span>
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}