'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Globe,
  LayoutDashboard,
  Loader2,
  Pill,
  ShieldAlert,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useUserRole } from '@/lib/useUserRole';
import { useLanguage } from '@/context/LanguageContext';

const blendedImageCache = new Map<string, string>();

function hasSupabaseAuthCookie(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    return document.cookie
      .split(';')
      .some((c) => /^sb-[^-]+-auth-token(\.\d+)?=/.test(c.trim()));
  } catch {
    return false;
  }
}

/**
 * يحوّل خلفية الصور الداكنة/الكحلية إلى أسود نقي (#000000) مع تدرج ناعم للأطراف
 * ثم يدمجها عبر mix-blend-screen على الحاوية الخارجية لتختفي الحواف تماماً
 */
function Transparent3DAsset({
  baseName,
  fallbackSrc,
  alt,
  className = 'w-36 h-36',
  imgClassName = 'w-full h-full object-contain scale-110',
  floatClassName = 'sp-float-slow',
  fallbackIcon: FallbackIcon,
}: {
  baseName: string;
  fallbackSrc?: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  floatClassName?: string;
  fallbackIcon?: React.ComponentType<{ className?: string }>;
}) {
  const candidates = React.useMemo(() => {
    const list = [
      `/${baseName}.jpeg`,
      `/${baseName}.jpg`,
      `/${baseName}.png`,
      `/${baseName}.webp`,
    ];
    if (fallbackSrc) list.push(fallbackSrc);
    return list;
  }, [baseName, fallbackSrc]);

  const [candidateIndex, setCandidateIndex] = useState<number>(0);
  const activeSrc = candidates[candidateIndex] || '';

  const [processedUrl, setProcessedUrl] = useState<string | null>(
    () => (activeSrc ? blendedImageCache.get(activeSrc) || null : null)
  );
  const [failed, setFailed] = useState<boolean>(false);

  useEffect(() => {
    setCandidateIndex(0);
    setFailed(false);
  }, [baseName, fallbackSrc]);

  const advanceCandidate = React.useCallback(() => {
    setCandidateIndex((prev) => {
      if (prev + 1 < candidates.length) {
        return prev + 1;
      }
      setFailed(true);
      return prev;
    });
  }, [candidates.length]);

  useEffect(() => {
    if (!activeSrc) {
      setFailed(true);
      return;
    }

    const cached = blendedImageCache.get(activeSrc);
    if (cached) {
      setProcessedUrl(cached);
      return;
    }

    setProcessedUrl(null);
    let cancelled = false;
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.src = activeSrc;

    img.onload = () => {
      if (cancelled) return;
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) return;

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        const borderR: number[] = [];
        const borderG: number[] = [];
        const borderB: number[] = [];
        const bandX = Math.max(2, Math.floor(w * 0.05));
        const bandY = Math.max(2, Math.floor(h * 0.05));

        for (let y = 0; y < h; y += 2) {
          for (let x = 0; x < w; x += 2) {
            if (x < bandX || x >= w - bandX || y < bandY || y >= h - bandY) {
              const idx = (y * w + x) * 4;
              borderR.push(data[idx]);
              borderG.push(data[idx + 1]);
              borderB.push(data[idx + 2]);
            }
          }
        }

        const getPercentile = (arr: number[], p: number) => {
          if (!arr.length) return 20;
          arr.sort((a, b) => a - b);
          return arr[Math.min(arr.length - 1, Math.floor(arr.length * p))];
        };

        const blackR = Math.min(110, getPercentile(borderR, 0.92) + 14);
        const blackG = Math.min(120, getPercentile(borderG, 0.92) + 16);
        const blackB = Math.min(130, getPercentile(borderB, 0.92) + 18);

        const scaleR = 255 / Math.max(1, 255 - blackR);
        const scaleG = 255 / Math.max(1, 255 - blackG);
        const scaleB = 255 / Math.max(1, 255 - blackB);

        const halfW = w * 0.5;
        const halfH = h * 0.5;

        for (let y = 0; y < h; y++) {
          const ny = (y - halfH) / halfH;
          const ny2 = ny * ny;

          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const nx = (x - halfW) / halfW;
            const radialDist = Math.sqrt(nx * nx + ny2);

            let vignette = 1;
            if (radialDist > 0.72) {
              const t = Math.min(1, (radialDist - 0.72) / 0.27);
              vignette = Math.pow(1 - t, 1.6);
            }

            const r = Math.max(0, data[idx] - blackR) * scaleR * vignette;
            const g = Math.max(0, data[idx + 1] - blackG) * scaleG * vignette;
            const b = Math.max(0, data[idx + 2] - blackB) * scaleB * vignette;

            data[idx] = Math.min(255, Math.round(r));
            data[idx + 1] = Math.min(255, Math.round(g));
            data[idx + 2] = Math.min(255, Math.round(b));
            data[idx + 3] = 255;
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const finalDataUrl = canvas.toDataURL('image/jpeg', 0.94);

        blendedImageCache.set(activeSrc, finalDataUrl);
        if (!cancelled) setProcessedUrl(finalDataUrl);
      } catch {
        // الاعتماد على فلاتر CSS للدمج عند تعذر Canvas
      }
    };

    img.onerror = () => {
      if (!cancelled) advanceCandidate();
    };

    return () => {
      cancelled = true;
    };
  }, [activeSrc, advanceCandidate]);

  if (failed && FallbackIcon) {
    return (
      <div className={`${className} flex items-center justify-center text-cyan-300`}>
        <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-400/25 flex items-center justify-center">
          <FallbackIcon className="w-8 h-8" />
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        WebkitMaskImage:
          'radial-gradient(circle at 50% 50%, #000 66%, rgba(0,0,0,0.65) 82%, transparent 98%)',
        maskImage:
          'radial-gradient(circle at 50% 50%, #000 66%, rgba(0,0,0,0.65) 82%, transparent 98%)',
      }}
      className={`relative ${className} flex items-center justify-center select-none mix-blend-screen ${floatClassName}`}
    >
      <img
        src={processedUrl || activeSrc}
        alt={alt}
        onError={advanceCandidate}
        className={`${imgClassName} ${
          processedUrl ? '' : 'contrast-[1.35] brightness-[0.78] saturate-[1.15]'
        }`}
      />
    </div>
  );
}

export default function WelcomePage() {
  const { user, role, loading } = useUserRole();
  const { dir, isRTL, t, lang } = useLanguage();
  const [cookieLoggedIn, setCookieLoggedIn] = useState<boolean>(false);

  useEffect(() => {
    setCookieLoggedIn(hasSupabaseAuthCookie());
  }, [user, loading]);

  const normalizedRole = String(role || '').toLowerCase();
  const isAuthenticated = Boolean(user) || cookieLoggedIn;
  const isAdmin = normalizedRole === 'admin' || normalizedRole === 'super_admin';
  const isCourier = normalizedRole === 'courier';

  const patientHref = `/login?role=patient&redirectTo=${encodeURIComponent('/hub')}`;
  const deliveryHref = `/login?role=courier&redirectTo=${encodeURIComponent('/hub')}`;

  const handleSelectRole = (selectedRole: 'patient' | 'courier') => {
    try {
      window.localStorage.setItem('sp_entry_role', selectedRole);
    } catch {
      // تجاهل
    }
  };

  const ForwardArrow = isRTL ? ArrowLeft : ArrowRight;
  const textAlignClass = isRTL ? 'text-right' : 'text-left';

  // بيانات البوابة المباشرة للمستخدم المسجل دخوله حسب صلاحيته الفعلية
  const activePortal = isAdmin
    ? {
        href: '/admin',
        secondaryHref: '/hub',
        badge: lang === 'tr' ? 'Yönetici Oturumu Aktif' : lang === 'en' ? 'Admin Session Active' : 'جلسة الإدارة نشطة',
        title: lang === 'tr' ? 'Yönetim Kontrol Merkezine Gir' : lang === 'en' ? 'Open Admin Command Center' : 'الدخول إلى لوحة قيادة الإدارة',
        desc:
          lang === 'tr'
            ? 'Kuryeleri onaylayın, değerlendirmeleri izleyin ve ilaç taleplerini yönetin.'
            : lang === 'en'
            ? 'Approve couriers, monitor ratings, and manage medication delivery requests.'
            : 'اعتماد المناديب، متابعة التقييمات، ومراقبة طلبات الأدوية والمحادثات مباشرة.',
        cta: lang === 'tr' ? 'Yönetim Panelini Aç' : lang === 'en' ? 'Go to Admin Panel' : 'فتح لوحة الإدارة',
        secondaryCta: lang === 'tr' ? 'Operasyon Merkezi' : lang === 'en' ? 'Operations Hub' : 'مركز العمليات',
        accentBorder: 'border-amber-400/45 hover:border-amber-400/75',
        accentIconBg: 'bg-amber-500/15 border-amber-400/40 text-amber-300',
        accentText: 'text-amber-300',
        Icon: ShieldAlert,
      }
    : isCourier
    ? {
        href: '/hub',
        secondaryHref: '/requests',
        badge: lang === 'tr' ? 'Kurye Oturumu Aktif' : lang === 'en' ? 'Courier Session Active' : 'جلسة المندوب نشطة',
        title: lang === 'tr' ? 'Kurye Paneline Devam Et' : lang === 'en' ? 'Continue to Courier Portal' : 'الدخول إلى بوابة الديليفري',
        desc:
          lang === 'tr'
            ? 'Yakındaki ilaç teslimat taleplerini görüntüleyin ve aktif görevlerinizi takip edin.'
            : lang === 'en'
            ? 'View nearby medication delivery requests and manage your active deliveries.'
            : 'استقبل طلبات التوصيل الطبي القريبة من موقعك وتابع مهامك المعتمدة مباشرة.',
        cta: lang === 'tr' ? 'Kurye Paneline Git' : lang === 'en' ? 'Open Courier Hub' : 'فتح بوابة الديليفري',
        secondaryCta: lang === 'tr' ? 'Taleplerim' : lang === 'en' ? 'My Deliveries' : 'طلباتي',
        accentBorder: 'border-cyan-400/45 hover:border-cyan-400/75',
        accentIconBg: 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300',
        accentText: 'text-cyan-300',
        Icon: Truck,
      }
    : {
        href: '/hub',
        secondaryHref: '/requests',
        badge: t('home.currentAccount'),
        title: lang === 'tr' ? 'İlaç ve Nöbetçi Eczane Paneline Git' : lang === 'en' ? 'Continue to Patient Portal' : 'الدخول إلى بوابة طلب الدواء',
        desc: t('home.patientCardDesc'),
        cta: lang === 'tr' ? 'Operasyon Merkezine Git' : lang === 'en' ? 'Go to Operations Hub' : 'المتابعة إلى مركز العمليات',
        secondaryCta: lang === 'tr' ? 'Siparişlerim' : lang === 'en' ? 'My Requests' : 'متابعة طلباتي',
        accentBorder: 'border-emerald-400/45 hover:border-emerald-400/75',
        accentIconBg: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300',
        accentText: 'text-emerald-300',
        Icon: LayoutDashboard,
      };

  const ActivePortalIcon = activePortal.Icon;

  return (
    <div
      dir={dir}
      className="relative min-h-[calc(100vh-6rem)] flex flex-col justify-between overflow-hidden"
    >
      <style>{`
        @keyframes spFloatSlow {
          0%, 100% { transform: translate3d(0px, 0px, 0px) rotate(0deg); }
          50% { transform: translate3d(0px, -4px, 0px) rotate(0.4deg); }
        }
        @keyframes spFloatAlt {
          0%, 100% { transform: translate3d(0px, 0px, 0px) rotate(0deg); }
          50% { transform: translate3d(0px, -3.5px, 0px) rotate(-0.4deg); }
        }
        .sp-float-slow {
          animation: spFloatSlow 8s ease-in-out infinite;
          will-change: transform;
        }
        .sp-float-alt {
          animation: spFloatAlt 9s ease-in-out infinite;
          animation-delay: -3.5s;
          will-change: transform;
        }
      `}</style>

      {/* إضاءة محيطية هادئة */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-36 left-1/2 -translate-x-1/2 w-[46rem] h-[22rem] rounded-full bg-cyan-500/[0.06] blur-[150px] z-0"
      />

      {/* 1. الترويسة التعريفية للمنظمة */}
      <section className="relative z-10 max-w-5xl mx-auto w-full text-center pt-8 sm:pt-12 pb-4 px-4 space-y-5">
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#07111e]/90 border border-cyan-500/20 shadow-md">
          <Globe className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-[11px] sm:text-xs font-extrabold text-slate-300">
            {t('brand.tagline')}
          </span>
          <span className="text-white/20">|</span>
          <span
            dir="ltr"
            className="tracking-widest text-cyan-300 uppercase text-[10px] sm:text-[11px] font-black"
          >
            SMART PHARMACY
          </span>
        </div>

        <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-black text-white tracking-tight leading-[1.2]">
          {t('home.heroTitle1')}{' '}
          <span
            className={`text-transparent bg-clip-text ${
              isRTL ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
            } from-emerald-300 via-teal-200 to-cyan-300`}
          >
            {t('home.heroTitle2')}
          </span>
        </h1>

        <p className="max-w-2xl mx-auto text-xs sm:text-sm text-slate-400 font-medium leading-relaxed">
          {t('home.heroDesc')}
        </p>
      </section>

      {/* 2. بوابة الدخول السريع للحساب المسجّل OR بوابتي اختيار الدور للزوار */}
      <section className="relative z-10 max-w-5xl mx-auto w-full py-4 px-4 space-y-5">
        {loading && !isAuthenticated ? (
          <div className="rounded-[24px] bg-[#07111d]/90 border border-white/10 p-8 flex items-center justify-center gap-3">
            <Loader2 className="w-5 h-5 text-cyan-400 animate-spin" />
            <span className="text-xs sm:text-sm font-bold text-slate-300">
              {t('common.checkingSession')}
            </span>
          </div>
        ) : isAuthenticated ? (
          /* بطاقة دخول مباشر واحدة تناسب صلاحية الحساب المسجل حالياً */
          <div
            className={`rounded-[24px] bg-gradient-to-br from-[#0c1829] via-[#08111e] to-[#050b14] border ${activePortal.accentBorder} p-6 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 shadow-[0_18px_45px_rgba(0,0,0,0.6)] ${textAlignClass}`}
          >
            <div className="flex items-start gap-4">
              <div
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${activePortal.accentIconBg}`}
              >
                <ActivePortalIcon className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/[0.06] text-[11px] font-black ${activePortal.accentText}`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{activePortal.badge}</span>
                </span>
                <h2 className="text-lg sm:text-xl font-black text-white">{activePortal.title}</h2>
                <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
                  {activePortal.desc}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end shrink-0">
              <Link
                href={activePortal.secondaryHref}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 text-xs font-black transition"
              >
                <span>{activePortal.secondaryCta}</span>
              </Link>
              <Link
                href={activePortal.href}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black transition shadow-lg"
              >
                <span>{activePortal.cta}</span>
                <ForwardArrow className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          /* بطاقتا اختيار الدور للزوار غير المسجلين فقط */
          <>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-white/[0.08] pb-4">
              <div>
                <span className="text-[11px] font-black tracking-wider text-emerald-400">
                  {t('home.portalsBadge')}
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-white mt-0.5">
                  {t('home.choosePathTitle')}
                </h2>
              </div>
              <p className="text-xs text-slate-400 font-medium">{t('home.choosePathSub')}</p>
            </div>

            <div className={`grid grid-cols-1 md:grid-cols-2 gap-5 ${textAlignClass}`}>
              {/* البطاقة الأولى: دخول كطالب دواء */}
              <Link
                href={patientHref}
                onClick={() => handleSelectRole('patient')}
                className={`group relative overflow-hidden rounded-[24px] ${
                  isRTL ? 'bg-gradient-to-bl' : 'bg-gradient-to-br'
                } from-[#0a1929] via-[#07111d] to-[#050b14] hover:border-emerald-400/60 border border-emerald-400/25 p-5 sm:p-6 flex items-center justify-between gap-3 sm:gap-4 shadow-[0_18px_45px_rgba(0,0,0,0.6)] transition-all duration-300`}
              >
                <div className="flex-1 min-w-0 space-y-3 z-10">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 flex items-center justify-center">
                      <Pill className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-lg sm:text-xl font-black text-white group-hover:text-emerald-300 transition-colors">
                      {t('home.patientCardTitle')}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {t('home.patientCardDesc')}
                    </p>
                  </div>

                  <div
                    className={`pt-1 inline-flex items-center gap-1.5 text-xs font-black text-emerald-300 ${
                      isRTL ? 'group-hover:-translate-x-1' : 'group-hover:translate-x-1'
                    } transition-transform`}
                  >
                    <span>{t('home.patientCardCta')}</span>
                    <ForwardArrow className="w-3.5 h-3.5" />
                  </div>
                </div>

                <Transparent3DAsset
                  baseName="welcome-patient-3d"
                  fallbackSrc="/hero-3d.jpg"
                  alt={t('home.patientCardTitle')}
                  className="w-36 h-36 sm:w-44 sm:h-44 shrink-0"
                  imgClassName="w-full h-full object-contain scale-110 group-hover:scale-[1.15] transition-transform duration-500"
                  floatClassName="sp-float-alt"
                  fallbackIcon={Pill}
                />
              </Link>

              {/* البطاقة الثانية: دخول كديليفري */}
              <Link
                href={deliveryHref}
                onClick={() => handleSelectRole('courier')}
                className={`group relative overflow-hidden rounded-[24px] ${
                  isRTL ? 'bg-gradient-to-bl' : 'bg-gradient-to-br'
                } from-[#0a1929] via-[#07111d] to-[#050b14] hover:border-cyan-400/60 border border-cyan-400/25 p-5 sm:p-6 flex items-center justify-between gap-3 sm:gap-4 shadow-[0_18px_45px_rgba(0,0,0,0.6)] transition-all duration-300`}
              >
                <div className="flex-1 min-w-0 space-y-3 z-10">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center">
                      <Truck className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-lg sm:text-xl font-black text-white group-hover:text-cyan-300 transition-colors">
                      {t('home.courierCardTitle')}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {t('home.courierCardDesc')}
                    </p>
                  </div>

                  <div
                    className={`pt-1 inline-flex items-center gap-1.5 text-xs font-black text-cyan-300 ${
                      isRTL ? 'group-hover:-translate-x-1' : 'group-hover:translate-x-1'
                    } transition-transform`}
                  >
                    <span>{t('home.courierCardCta')}</span>
                    <ForwardArrow className="w-3.5 h-3.5" />
                  </div>
                </div>

                <Transparent3DAsset
                  baseName="welcome-delivery-3d"
                  fallbackSrc="/card-delivery-3d.jpg"
                  alt={t('home.courierCardTitle')}
                  className="w-36 h-36 sm:w-44 sm:h-44 shrink-0"
                  imgClassName="w-full h-full object-contain scale-110 group-hover:scale-[1.15] transition-transform duration-500"
                  floatClassName="sp-float-slow"
                  fallbackIcon={Truck}
                />
              </Link>
            </div>
          </>
        )}
      </section>

      {/* 3. نطاق الأعمال: كيف تعمل المنظومة؟ */}
      <section className="relative z-10 max-w-5xl mx-auto w-full py-6 px-4 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-white/[0.08] pb-4">
          <div>
            <span className="text-[11px] font-black tracking-wider text-cyan-400">
              {t('home.scopeBadge')}
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-white mt-0.5">
              {t('home.howItWorksTitle')}
            </h2>
          </div>
          <p className="text-xs text-slate-400 font-medium">{t('home.howItWorksSub')}</p>
        </div>

        <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 ${textAlignClass}`}>
          {/* بطاقة 01 */}
          <div className="group rounded-[22px] bg-[#070f1b]/95 border border-white/[0.09] hover:border-cyan-400/40 p-4 sm:p-5 flex items-center gap-3.5 transition-colors">
            <Transparent3DAsset
              baseName="welcome-pharmacy-3d"
              fallbackSrc="/card-pharmacy-3d.jpg"
              alt={t('home.step1Title')}
              className="w-28 h-28 sm:w-32 sm:h-32 shrink-0"
              imgClassName="w-full h-full object-contain scale-110 group-hover:scale-[1.16] transition-transform duration-300"
              floatClassName="sp-float-slow"
              fallbackIcon={Building2}
            />
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex justify-end">
                <span dir="ltr" className="font-mono text-[11px] font-bold text-slate-500">
                  | 01
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-black text-white leading-snug">
                {t('home.step1Title')}
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed">
                {t('home.step1Desc')}
              </p>
            </div>
          </div>

          {/* بطاقة 02 */}
          <div className="group rounded-[22px] bg-[#070f1b]/95 border border-white/[0.09] hover:border-cyan-400/40 p-4 sm:p-5 flex items-center gap-3.5 transition-colors">
            <Transparent3DAsset
              baseName="welcome-logistics-3d"
              fallbackSrc="/card-delivery-3d.jpg"
              alt={t('home.step2Title')}
              className="w-28 h-28 sm:w-32 sm:h-32 shrink-0"
              imgClassName="w-full h-full object-contain scale-110 group-hover:scale-[1.16] transition-transform duration-300"
              floatClassName="sp-float-alt"
              fallbackIcon={Truck}
            />
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex justify-end">
                <span dir="ltr" className="font-mono text-[11px] font-bold text-slate-500">
                  | 02
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-black text-white leading-snug">
                {t('home.step2Title')}
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed">
                {t('home.step2Desc')}
              </p>
            </div>
          </div>

          {/* بطاقة 03 */}
          <div className="group rounded-[22px] bg-[#070f1b]/95 border border-white/[0.09] hover:border-cyan-400/40 p-4 sm:p-5 flex items-center gap-3.5 transition-colors">
            <Transparent3DAsset
              baseName="welcome-chat-3d"
              fallbackSrc="/card-chat-3d.jpg"
              alt={t('home.step3Title')}
              className="w-28 h-28 sm:w-32 sm:h-32 shrink-0"
              imgClassName="w-full h-full object-contain scale-110 group-hover:scale-[1.16] transition-transform duration-300"
              floatClassName="sp-float-slow"
              fallbackIcon={ShieldCheck}
            />
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex justify-end">
                <span dir="ltr" className="font-mono text-[11px] font-bold text-slate-500">
                  | 03
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-black text-white leading-snug">
                {t('home.step3Title')}
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed">
                {t('home.step3Desc')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. الشريط السفلي للوصول السريع والمؤشرات */}
      <footer className="relative z-10 max-w-5xl mx-auto w-full px-4 pt-4 pb-8">
        <div className="rounded-2xl bg-[#070e19]/90 border border-white/10 px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 font-bold text-slate-300">
            <span className="inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{t('home.footer247')}</span>
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-400">{t('home.footer81')}</span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-400">{t('home.footerAudit')}</span>
          </div>

          <Link
            href="/hub"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-cyan-300 font-black text-xs transition"
          >
            <span>{t('home.browseDirect')}</span>
            <ForwardArrow className="w-3.5 h-3.5" />
          </Link>
        </div>
      </footer>
    </div>
  );
}