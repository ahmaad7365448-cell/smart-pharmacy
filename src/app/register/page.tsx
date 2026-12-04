'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Phone,
  MapPin,
  ChevronDown,
  Truck,
  HeartPulse,
  IdCard,
  Bike,
  Car,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ArrowRight,
  ArrowLeft,
  LogIn,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

const TURKEY_CITIES = [
  'Bursa',
  'İstanbul',
  'Ankara',
  'İzmir',
  'Gaziantep',
  'Mersin',
  'Adana',
  'Hatay',
  'Şanlıurfa',
  'Konya',
  'Antalya',
  'Kocaeli',
  'Sakarya',
  'Kayseri',
  'Eskişehir',
  'Samsun',
  'Trabzon',
  'Diyarbakır',
  'Kahramanmaraş',
  'Malatya',
];

const POPULAR_DISTRICTS: Record<string, string[]> = {
  Bursa: ['Osmangazi', 'Nilüfer', 'Yıldırım', 'İnegöl', 'Gemlik', 'Mudanya', 'Gürsu', 'Kestel'],
  İstanbul: ['Fatih', 'Esenyurt', 'Başakşehir', 'Bağcılar', 'Küçükçekmece', 'Ümraniye', 'Kadıköy'],
  Ankara: ['Çankaya', 'Keçiören', 'Yenimahalle', 'Mamak', 'Etimesgut', 'Sincan'],
  İzmir: ['Konak', 'Bornova', 'Karşıyaka', 'Buca', 'Çiğli', 'Bayraklı'],
};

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
  if (trimmed === '/' || trimmed === '/register' || trimmed.startsWith('/register?')) return null;
  return trimmed;
}

function getPasswordStrength(
  pwd: string,
  t: (key: string) => string
): { score: number; label: string; color: string } {
  if (!pwd) return { score: 0, label: '', color: 'bg-slate-800' };
  let score = 0;
  if (pwd.length >= 6) score += 1;
  if (pwd.length >= 10) score += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
  if (/\d/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) score += 1;

  if (score <= 1) return { score: 1, label: t('register.pwdWeak'), color: 'bg-rose-500' };
  if (score === 2) return { score: 2, label: t('register.pwdMedium'), color: 'bg-amber-400' };
  if (score === 3) return { score: 3, label: t('register.pwdGood'), color: 'bg-cyan-400' };
  return { score: 4, label: t('register.pwdStrong'), color: 'bg-emerald-400' };
}

function translateSignupError(
  message: string | undefined,
  t: (key: string) => string
): string {
  if (!message) return t('register.errSignupGeneric');
  const lower = message.toLowerCase();
  if (lower.includes('already registered') || lower.includes('already exists')) {
    return t('register.errAlreadyRegistered');
  }
  if (lower.includes('invalid email')) {
    return t('register.errInvalidEmail');
  }
  if (lower.includes('password') && lower.includes('6')) {
    return t('register.errPasswordShort');
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return t('register.errRateLimit');
  }
  return message;
}

function RegisterPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => getSupabaseBrowser(), []);
  const { dir, isRTL, t } = useLanguage();

  const safeRedirectTo = useMemo(
    () => getSafeRedirectPath(searchParams.get('redirectTo')),
    [searchParams]
  );

  const initialRoleFromUrl = searchParams.get('role');
  const [accountType, setAccountType] = useState<'patient' | 'courier'>(
    initialRoleFromUrl === 'courier' ? 'courier' : 'patient'
  );

  useEffect(() => {
    if (initialRoleFromUrl === 'courier' || initialRoleFromUrl === 'patient') {
      setAccountType(initialRoleFromUrl);
      return;
    }
    try {
      const savedRole = window.localStorage.getItem('sp_entry_role');
      if (savedRole === 'courier' || savedRole === 'patient') {
        setAccountType(savedRole);
      }
    } catch {
      // ignore
    }
  }, [initialRoleFromUrl]);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Bursa');
  const [district, setDistrict] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // حقول خاصة بمندوب التوصيل
  const [address, setAddress] = useState('');
  const [kimlikNumber, setKimlikNumber] = useState('');
  const [vehicleType, setVehicleType] = useState<'motorcycle' | 'car' | 'bicycle'>('motorcycle');
  const [kimlikFile, setKimlikFile] = useState<File | null>(null);
  const [kimlikPreview, setKimlikPreview] = useState<string>('');

  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<'google' | 'facebook' | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const passwordStrength = useMemo(() => getPasswordStrength(password, t), [password, t]);
  const districtSuggestions = useMemo(() => POPULAR_DISTRICTS[city] || [], [city]);

  function handleSwitchAccountType(nextType: 'patient' | 'courier') {
    setAccountType(nextType);
    setFeedback(null);
    try {
      window.localStorage.setItem('sp_entry_role', nextType);
    } catch {
      // ignore
    }
  }

  function handleKimlikSelect(file?: File) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'error', text: t('register.errInvalidImage') });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFeedback({ type: 'error', text: t('register.errImageSize') });
      return;
    }
    setFeedback(null);
    setKimlikFile(file);
    setKimlikPreview(URL.createObjectURL(file));
  }

  async function saveAdaptiveProfile(userId: string, profileData: Record<string, unknown>) {
    const payload: Record<string, unknown> = { id: userId, ...profileData };

    for (let i = 0; i < 8; i++) {
      const { error } = await supabase.from('profiles').upsert(payload, { onConflict: 'id' });
      if (!error) return;

      const missingCol = error.message?.match(/Could not find the '([^']+)' column/i)?.[1];
      if (missingCol) {
        delete payload[missingCol];
        continue;
      }
      throw new Error(error.message);
    }
  }

  async function handleOAuth(provider: 'google' | 'facebook') {
    if (accountType !== 'patient') return;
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
        text: t('register.errOAuthPrefix', {
          provider: provider === 'google' ? 'Google' : 'Facebook',
          message: error.message,
        }),
      });
      setOauthLoading(null);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (!fullName.trim() || !phone.trim() || !district.trim() || !email.trim() || !password) {
      setFeedback({ type: 'error', text: t('register.errRequiredFields') });
      return;
    }

    if (password.length < 6) {
      setFeedback({ type: 'error', text: t('register.errPasswordShort') });
      return;
    }

    if (accountType === 'courier') {
      const cleanKimlik = kimlikNumber.trim();
      if (!/^\d{11}$/.test(cleanKimlik)) {
        setFeedback({
          type: 'error',
          text: t('register.errKimlikInvalid'),
        });
        return;
      }
      if (!address.trim()) {
        setFeedback({
          type: 'error',
          text: t('register.errAddressRequired'),
        });
        return;
      }
      if (!kimlikFile) {
        setFeedback({
          type: 'error',
          text: t('register.errKimlikFileRequired'),
        });
        return;
      }
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
            city,
            district: district.trim(),
            role: accountType,
            ...(accountType === 'courier'
              ? {
                  kimlik_number: kimlikNumber.trim(),
                  address: address.trim(),
                  vehicle_type: vehicleType,
                }
              : {}),
          },
        },
      });

      if (error || !data.user) {
        setFeedback({
          type: 'error',
          text: translateSignupError(error?.message, t),
        });
        return;
      }

      const userId = data.user.id;
      let uploadedKimlikPath: string | null = null;

      if (accountType === 'courier' && kimlikFile) {
        const ext = kimlikFile.name.split('.').pop() || 'jpg';
        const storagePath = `${userId}/kimlik-${Date.now()}.${ext}`;
        const uploadRes = await supabase.storage
          .from('courier-docs')
          .upload(storagePath, kimlikFile, { upsert: true });

        if (uploadRes.error) {
          throw new Error(t('register.errUploadFailed', { message: uploadRes.error.message }));
        }
        uploadedKimlikPath = storagePath;
      }

      await saveAdaptiveProfile(userId, {
        full_name: fullName.trim(),
        phone: phone.trim(),
        city,
        district: district.trim(),
        address: accountType === 'courier' ? address.trim() : null,
        role: accountType,
        approval_status: accountType === 'courier' ? 'pending' : 'approved',
        kimlik_number: accountType === 'courier' ? kimlikNumber.trim() : null,
        vehicle_type: accountType === 'courier' ? vehicleType : null,
        id_document_url: uploadedKimlikPath,
      });

      if (!data.session) {
        setFeedback({
          type: 'success',
          text:
            accountType === 'courier'
              ? t('register.okCourierConfirm')
              : t('register.okPatientConfirm'),
        });
        return;
      }

      if (accountType === 'courier') {
        router.replace('/auth/courier');
      } else {
        router.replace(safeRedirectTo || '/hub');
      }
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('register.errSaveProfile');
      setFeedback({
        type: 'error',
        text: msg,
      });
    } finally {
      setLoading(false);
    }
  }

  const loginHref = `/login?role=${accountType}${
    safeRedirectTo ? `&redirectTo=${encodeURIComponent(safeRedirectTo)}` : ''
  }`;
  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  return (
    <div
      dir={dir}
      className="relative min-h-screen bg-[#04070d] text-white py-10 pb-28 px-4 overflow-x-hidden"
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

      <div className="relative max-w-xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-cyan-300 transition"
          >
            <BackArrow className="w-4 h-4" />
            <span>{t('common.backHome')}</span>
          </Link>

          <Link
            href={loginHref}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-cyan-400 hover:text-cyan-300 transition"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>{t('register.haveAccountLogin')}</span>
          </Link>
        </div>

        <div className="bg-[#0a101d]/85 backdrop-blur-2xl border border-white/[0.08] rounded-[2rem] p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-black text-white">
              {accountType === 'courier'
                ? t('register.titleCourier')
                : t('register.titlePatient')}
            </h1>
            <p className="text-xs text-slate-400">
              {accountType === 'courier'
                ? t('register.subtitleCourier')
                : t('register.subtitlePatient')}
            </p>
          </div>

          {/* اختيار نوع الحساب */}
          <div className="grid grid-cols-2 gap-2.5 p-1.5 rounded-2xl bg-[#060a14] border border-slate-800">
            <button
              type="button"
              onClick={() => handleSwitchAccountType('patient')}
              className={`flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-xs sm:text-sm font-black transition cursor-pointer ${
                accountType === 'patient'
                  ? 'bg-gradient-to-l from-cyan-400 to-teal-400 text-slate-950 shadow-lg'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <HeartPulse className="w-4 h-4" />
              <span>{t('register.rolePatient')}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchAccountType('courier')}
              className={`flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-xs sm:text-sm font-black transition cursor-pointer ${
                accountType === 'courier'
                  ? 'bg-gradient-to-l from-teal-400 to-emerald-400 text-slate-950 shadow-lg'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Truck className="w-4 h-4" />
              <span>{t('register.roleCourier')}</span>
            </button>
          </div>

          {/* أزرار التسجيل السريع (تظهر فقط لحساب طالب الدواء / المريض) */}
          {accountType === 'patient' && (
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
                <span className="mx-3 text-[11px] text-slate-400">{t('register.orEmail')}</span>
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

          <form onSubmit={handleRegister} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-200">
                  {t('register.fullNameLabel')}
                </label>
                <div className="relative">
                  <User
                    className={`w-4 h-4 text-cyan-400 absolute ${
                      isRTL ? 'right-3.5' : 'left-3.5'
                    } top-1/2 -translate-y-1/2`}
                  />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={t('register.fullNamePlaceholder')}
                    className={`w-full bg-[#060a14] border border-slate-800 focus:border-cyan-400 rounded-2xl py-3 ${
                      isRTL ? 'pr-10 pl-3.5' : 'pl-10 pr-3.5'
                    } text-sm text-white outline-none transition`}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-200">
                  {t('register.phoneLabel')}
                </label>
                <div className="relative">
                  <Phone
                    className={`w-4 h-4 text-emerald-400 absolute ${
                      isRTL ? 'right-3.5' : 'left-3.5'
                    } top-1/2 -translate-y-1/2`}
                  />
                  <input
                    type="tel"
                    dir="ltr"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="05XX XXX XX XX"
                    className={`w-full bg-[#060a14] border border-slate-800 focus:border-cyan-400 rounded-2xl py-3 ${
                      isRTL ? 'pr-10 pl-3.5' : 'pl-10 pr-3.5'
                    } text-sm text-white text-left outline-none transition`}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-200">
                  {t('register.provinceLabel')}
                </label>
                <div className="relative">
                  <MapPin
                    className={`w-4 h-4 text-cyan-400 absolute ${
                      isRTL ? 'right-3.5' : 'left-3.5'
                    } top-1/2 -translate-y-1/2 pointer-events-none`}
                  />
                  <select
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      setDistrict('');
                    }}
                    className={`w-full appearance-none bg-[#060a14] border border-slate-800 focus:border-cyan-400 rounded-2xl py-3 ${
                      isRTL ? 'pr-10 pl-9' : 'pl-10 pr-9'
                    } text-sm text-white outline-none transition cursor-pointer`}
                  >
                    {TURKEY_CITIES.map((c) => (
                      <option key={c} value={c} className="bg-slate-900">
                        {c}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 absolute ${
                      isRTL ? 'left-3.5' : 'right-3.5'
                    } top-1/2 -translate-y-1/2 pointer-events-none`}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-200">
                  {t('register.districtLabel')}
                </label>
                <input
                  type="text"
                  list="district-suggestions"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder={t('register.districtPlaceholder')}
                  className="w-full bg-[#060a14] border border-slate-800 focus:border-cyan-400 rounded-2xl py-3 px-4 text-sm text-white outline-none transition"
                />
                {districtSuggestions.length > 0 && (
                  <datalist id="district-suggestions">
                    {districtSuggestions.map((d) => (
                      <option key={d} value={d} />
                    ))}
                  </datalist>
                )}
              </div>
            </div>

            {/* حقول التحقق الإضافية لمندوب التوصيل */}
            {accountType === 'courier' && (
              <div className="p-4 rounded-2xl bg-teal-500/5 border border-teal-500/25 space-y-4">
                <div className="flex items-center gap-2 text-[11px] font-extrabold text-teal-300">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{t('register.courierSectionTitle')}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-200">
                      {t('register.kimlikLabel')}
                    </label>
                    <div className="relative">
                      <IdCard
                        className={`w-4 h-4 text-amber-400 absolute ${
                          isRTL ? 'right-3.5' : 'left-3.5'
                        } top-1/2 -translate-y-1/2`}
                      />
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={11}
                        dir="ltr"
                        required
                        value={kimlikNumber}
                        onChange={(e) => setKimlikNumber(e.target.value.replace(/\D/g, ''))}
                        placeholder="99XXXXXXXXX"
                        className={`w-full bg-[#060a14] border border-slate-800 focus:border-teal-400 rounded-2xl py-3 ${
                          isRTL ? 'pr-10 pl-3.5' : 'pl-10 pr-3.5'
                        } text-sm font-mono text-white text-left outline-none transition`}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-200">
                      {t('register.vehicleLabel')}
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        {
                          id: 'motorcycle',
                          label: t('register.vehicleMotorcycle'),
                          icon: Bike,
                        },
                        { id: 'car', label: t('register.vehicleCar'), icon: Car },
                        { id: 'bicycle', label: t('register.vehicleBicycle'), icon: Bike },
                      ].map((v) => {
                        const Icon = v.icon;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => setVehicleType(v.id as 'motorcycle' | 'car' | 'bicycle')}
                            className={`py-2.5 px-2 rounded-xl border text-[11px] font-extrabold flex flex-col items-center gap-1 transition cursor-pointer ${
                              vehicleType === v.id
                                ? 'bg-teal-500/20 border-teal-400 text-teal-200'
                                : 'bg-[#060a14] border-slate-800 text-slate-400'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{v.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-200">
                    {t('register.addressLabel')}
                  </label>
                  <div className="relative">
                    <MapPin
                      className={`w-4 h-4 text-teal-400 absolute ${
                        isRTL ? 'right-3.5' : 'left-3.5'
                      } top-1/2 -translate-y-1/2`}
                    />
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder={t('register.addressPlaceholder')}
                      className={`w-full bg-[#060a14] border border-slate-800 focus:border-teal-400 rounded-2xl py-3 ${
                        isRTL ? 'pr-10 pl-3.5' : 'pl-10 pr-3.5'
                      } text-sm text-white outline-none transition`}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-200">
                    {t('register.kimlikDocLabel')}
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleKimlikSelect(e.target.files?.[0])}
                    className="hidden"
                  />

                  {kimlikPreview && kimlikFile ? (
                    <div className="p-3 rounded-2xl bg-[#060a14] border border-emerald-500/40 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={kimlikPreview}
                          alt={t('register.kimlikPreviewAlt')}
                          className="w-12 h-12 rounded-xl object-cover border border-white/10 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-emerald-300 truncate">
                            {kimlikFile.name}
                          </p>
                          <p className="text-[11px] text-slate-400 font-mono">
                            {(kimlikFile.size / (1024 * 1024)).toFixed(2)} MB •{' '}
                            {t('register.readyToUpload')}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-cyan-300 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>{t('register.changeFile')}</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full py-4 px-4 rounded-2xl border-2 border-dashed border-teal-500/40 hover:border-teal-400 bg-[#060a14] text-xs font-bold text-slate-300 flex items-center justify-center gap-2.5 transition cursor-pointer"
                    >
                      <UploadCloud className="w-4 h-4 text-teal-400" />
                      <span>{t('register.uploadKimlikPrompt')}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-200">
                  {t('register.emailLabel')}
                </label>
                <div className="relative">
                  <Mail
                    className={`w-4 h-4 text-cyan-400 absolute ${
                      isRTL ? 'right-3.5' : 'left-3.5'
                    } top-1/2 -translate-y-1/2`}
                  />
                  <input
                    type="email"
                    dir="ltr"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className={`w-full bg-[#060a14] border border-slate-800 focus:border-cyan-400 rounded-2xl py-3 ${
                      isRTL ? 'pr-10 pl-3.5' : 'pl-10 pr-3.5'
                    } text-sm text-white text-left outline-none transition`}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-200">
                  {t('register.passwordLabel')}
                </label>
                <div className="relative">
                  <Lock
                    className={`w-4 h-4 text-cyan-400 absolute ${
                      isRTL ? 'right-3.5' : 'left-3.5'
                    } top-1/2 -translate-y-1/2`}
                  />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('register.passwordPlaceholder')}
                    className="w-full bg-[#060a14] border border-slate-800 focus:border-cyan-400 rounded-2xl py-3 pr-10 pl-10 text-sm text-white text-left outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className={`absolute ${
                      isRTL ? 'left-3' : 'right-3'
                    } top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer`}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {password.length > 0 && (
                  <div className="pt-1 space-y-1">
                    <div className="grid grid-cols-4 gap-1">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          className={`h-1 rounded-full transition-colors ${
                            passwordStrength.score >= step
                              ? passwordStrength.color
                              : 'bg-slate-800'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-[10px] font-bold text-slate-400">
                      {t('register.pwdStrengthLabel')}{' '}
                      <span className="text-slate-200">{passwordStrength.label}</span>
                    </p>
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || oauthLoading !== null}
              className="w-full py-4 rounded-2xl bg-gradient-to-l from-cyan-400 to-teal-400 hover:opacity-95 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-cyan-500/20 transition cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    {accountType === 'courier'
                      ? t('register.submittingCourier')
                      : t('register.submittingPatient')}
                  </span>
                </>
              ) : (
                <span>
                  {accountType === 'courier'
                    ? t('register.submitCourier')
                    : t('register.submitPatient')}
                </span>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function RegisterPageFallback() {
  const { dir, t } = useLanguage();
  return (
    <div
      dir={dir}
      className="min-h-screen bg-[#04070d] flex flex-col items-center justify-center gap-3"
    >
      <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
      <span className="text-xs font-bold text-slate-400">{t('register.preparing')}</span>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<RegisterPageFallback />}>
      <RegisterPageContent />
    </Suspense>
  );
}