'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Globe,
  Loader2,
  Pill,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useUserRole } from '@/lib/useUserRole';
import { useLanguage } from '@/context/LanguageContext';

const transparentImageCache = new Map<string, string>();

/**
 * يعالج الخلفية الداكنة والكحلية للمجسمات 3D ويحولها إلى شفافية حقيقية
 * مع تلاشي ناعم للأطراف لدمج الصورة بالكامل داخل البطاقة دون أي حواف مربعة
 */
function Transparent3DAsset({
  baseName,
  fallbackSrc,
  alt,
  className = 'w-32 h-32',
  imgClassName = 'w-full h-full object-contain',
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

  const [transparentUrl, setTransparentUrl] = useState<string | null>(
    () => (activeSrc ? transparentImageCache.get(activeSrc) || null : null)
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

    const cached = transparentImageCache.get(activeSrc);
    if (cached) {
      setTransparentUrl(cached);
      return;
    }

    setTransparentUrl(null);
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

        // أخذ عينات من كامل محيط الصورة لاكتشاف لون الخلفية بدقة
        const perimeterCoords = [
          [2, 2],
          [Math.floor(w * 0.25), 2],
          [Math.floor(w * 0.5), 2],
          [Math.floor(w * 0.75), 2],
          [w - 3, 2],
          [2, Math.floor(h * 0.5)],
          [w - 3, Math.floor(h * 0.5)],
          [2, h - 3],
          [Math.floor(w * 0.25), h - 3],
          [Math.floor(w * 0.5), h - 3],
          [Math.floor(w * 0.75), h - 3],
          [w - 3, h - 3],
        ];

        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let validSamples = 0;

        for (const [cx, cy] of perimeterCoords) {
          if (cx >= 0 && cy >= 0 && cx < w && cy < h) {
            const cIdx = (cy * w + cx) * 4;
            sumR += data[cIdx];
            sumG += data[cIdx + 1];
            sumB += data[cIdx + 2];
            validSamples++;
          }
        }

        const avgBgR = validSamples ? sumR / validSamples : 0;
        const avgBgG = validSamples ? sumG / validSamples : 0;
        const avgBgB = validSamples ? sumB / validSamples : 0;
        const isDarkOrNavyBg = Math.max(avgBgR, avgBgG, avgBgB) < 120;

        const bgR = isDarkOrNavyBg ? avgBgR : 0;
        const bgG = isDarkOrNavyBg ? avgBgG : 0;
        const bgB = isDarkOrNavyBg ? avgBgB : 0;

        let minX = w;
        let minY = h;
        let maxX = 0;
        let maxY = 0;
        let hasVisiblePixels = false;

        const cutoff = 24;
        const solidThreshold = 98;
        const edgeFadeMarginX = w * 0.14;
        const edgeFadeMarginY = h * 0.14;

        for (let y = 0; y < h; y++) {
          const distY = Math.min(y, h - 1 - y);
          const edgeFactorY = Math.min(1, distY / Math.max(1, edgeFadeMarginY));

          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];

            const diffR = Math.max(0, r - bgR);
            const diffG = Math.max(0, g - bgG);
            const diffB = Math.max(0, b - bgB);
            const colorDist = Math.sqrt(diffR * diffR + diffG * diffG + diffB * diffB);
            const signal = Math.max(colorDist * 0.85, Math.max(diffR, diffG, diffB));

            const distX = Math.min(x, w - 1 - x);
            const edgeFactorX = Math.min(1, distX / Math.max(1, edgeFadeMarginX));
            const borderFeather = Math.pow(edgeFactorX * edgeFactorY, 0.75);

            if (signal <= cutoff || borderFeather <= 0.02) {
              data[idx + 3] = 0;
            } else if (signal < solidThreshold) {
              const norm = (signal - cutoff) / (solidThreshold - cutoff);
              const alphaRatio = Math.pow(norm, 1.55) * borderFeather;
              const newAlpha = Math.round(alphaRatio * 255);

              const inv = norm > 0.08 ? 1 / Math.pow(norm, 1.08) : 1;
              data[idx] = Math.min(255, Math.round(diffR * inv));
              data[idx + 1] = Math.min(255, Math.round(diffG * inv));
              data[idx + 2] = Math.min(255, Math.round(diffB * inv));
              data[idx + 3] = newAlpha;

              if (newAlpha > 24) {
                hasVisiblePixels = true;
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            } else {
              const finalAlpha = Math.round(255 * borderFeather);
              data[idx + 3] = finalAlpha;
              if (finalAlpha > 24) {
                hasVisiblePixels = true;
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);

        let finalDataUrl: string;
        if (hasVisiblePixels && maxX > minX && maxY > minY) {
          const pad = 10;
          const cropX = Math.max(0, minX - pad);
          const cropY = Math.max(0, minY - pad);
          const cropW = Math.min(w - cropX, maxX - minX + pad * 2);
          const cropH = Math.min(h - cropY, maxY - minY + pad * 2);

          const trimmedCanvas = document.createElement('canvas');
          trimmedCanvas.width = cropW;
          trimmedCanvas.height = cropH;
          const trimmedCtx = trimmedCanvas.getContext('2d');

          if (trimmedCtx) {
            trimmedCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
            finalDataUrl = trimmedCanvas.toDataURL('image/png');
          } else {
            finalDataUrl = canvas.toDataURL('image/png');
          }
        } else {
          finalDataUrl = canvas.toDataURL('image/png');
        }

        transparentImageCache.set(activeSrc, finalDataUrl);
        if (!cancelled) setTransparentUrl(finalDataUrl);
      } catch {
        // الحفاظ على العرض البديل عند تعذر معالجة Canvas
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
        <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-400/25 flex items-center justify-center">
          <FallbackIcon className="w-7 h-7" />
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        WebkitMaskImage:
          'radial-gradient(ellipse 72% 72% at 50% 50%, #000 58%, transparent 98%)',
        maskImage:
          'radial-gradient(ellipse 72% 72% at 50% 50%, #000 58%, transparent 98%)',
      }}
      className={`relative ${className} flex items-center justify-center select-none overflow-hidden ${floatClassName}`}
    >
      <img
        src={transparentUrl || activeSrc}
        alt={alt}
        onError={advanceCandidate}
        className={`${imgClassName} ${
          transparentUrl ? '' : 'mix-blend-lighten brightness-110 contrast-110'
        } drop-shadow-[0_10px_22px_rgba(34,211,238,0.2)]`}
      />
    </div>
  );
}

export default function WelcomePage() {
  const router = useRouter();
  const { user, role, loading } = useUserRole();
  const { dir, isRTL, t } = useLanguage();
  const [savedEntryRole, setSavedEntryRole] = useState<'patient' | 'courier' | null>(null);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem('sp_entry_role');
      if (stored === 'patient' || stored === 'courier') {
        setSavedEntryRole(stored);
      }
    } catch {
      // تجاهل
    }
  }, []);

  const normalizedRole = String(role || '').toLowerCase();
  const isAuthenticated = Boolean(user);
  const isAdmin = normalizedRole === 'admin' || normalizedRole === 'super_admin';
  const isCourier =
    normalizedRole === 'courier' ||
    (normalizedRole !== 'patient' && savedEntryRole === 'courier');

  // توجيه أي مستخدم مسجّل دخول مباشرة مع انتقال إجباري احتياطي على Safari
  useEffect(() => {
    if (loading || !isAuthenticated) return;

    const target = isAdmin ? '/admin' : '/hub';
    router.replace(target);

    const fallbackTimer = setTimeout(() => {
      if (typeof window !== 'undefined' && window.location.pathname === '/') {
        window.location.replace(target);
      }
    }, 300);

    return () => clearTimeout(fallbackTimer);
  }, [loading, isAuthenticated, isAdmin, router]);

  if (loading || isAuthenticated) {
    return (
      <div
        dir={dir}
        className="min-h-[calc(100vh-6rem)] flex flex-col items-center justify-center gap-3 text-center px-4"
      >
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
        <p className="text-sm font-black text-white">
          {isAuthenticated ? t('common.redirectingAccount') : t('common.checkingSession')}
        </p>
      </div>
    );
  }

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

      {/* 2. نطاق الأعمال: كيف تعمل المنظومة؟ */}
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
          <div className="group rounded-[22px] bg-[#070f1b]/95 border border-white/[0.09] hover:border-cyan-400/40 p-5 flex items-center gap-4 transition-colors">
            <Transparent3DAsset
              baseName="welcome-pharmacy-3d"
              fallbackSrc="/card-pharmacy-3d.jpg"
              alt={t('home.step1Title')}
              className="w-24 h-24 shrink-0"
              imgClassName="w-full h-full object-contain group-hover:scale-105 transition-transform"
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
          <div className="group rounded-[22px] bg-[#070f1b]/95 border border-white/[0.09] hover:border-cyan-400/40 p-5 flex items-center gap-4 transition-colors">
            <Transparent3DAsset
              baseName="welcome-logistics-3d"
              fallbackSrc="/card-delivery-3d.jpg"
              alt={t('home.step2Title')}
              className="w-24 h-24 shrink-0"
              imgClassName="w-full h-full object-contain group-hover:scale-105 transition-transform"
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
          <div className="group rounded-[22px] bg-[#070f1b]/95 border border-white/[0.09] hover:border-cyan-400/40 p-5 flex items-center gap-4 transition-colors">
            <Transparent3DAsset
              baseName="welcome-chat-3d"
              fallbackSrc="/card-chat-3d.jpg"
              alt={t('home.step3Title')}
              className="w-24 h-24 shrink-0"
              imgClassName="w-full h-full object-contain group-hover:scale-105 transition-transform"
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

      {/* 3. بوابتي الدخول */}
      <section className="relative z-10 max-w-5xl mx-auto w-full py-6 px-4 space-y-5">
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
            } from-[#0a1929] via-[#07111d] to-[#050b14] hover:border-emerald-400/60 border border-emerald-400/25 p-6 flex items-center justify-between gap-4 shadow-[0_18px_45px_rgba(0,0,0,0.6)] transition-all duration-300`}
          >
            <div className="flex-1 min-w-0 space-y-3 z-10">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 flex items-center justify-center">
                  <Pill className="w-5 h-5" />
                </div>
                {isAuthenticated && !isCourier && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-300 bg-emerald-500/15 px-2.5 py-1 rounded-full">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{t('home.currentAccount')}</span>
                  </span>
                )}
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
              className="w-32 h-32 sm:w-36 sm:h-36 shrink-0"
              imgClassName="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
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
            } from-[#0a1929] via-[#07111d] to-[#050b14] hover:border-cyan-400/60 border border-cyan-400/25 p-6 flex items-center justify-between gap-4 shadow-[0_18px_45px_rgba(0,0,0,0.6)] transition-all duration-300`}
          >
            <div className="flex-1 min-w-0 space-y-3 z-10">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center">
                  <Truck className="w-5 h-5" />
                </div>
                {isAuthenticated && isCourier && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-black text-cyan-300 bg-cyan-500/15 px-2.5 py-1 rounded-full">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{t('home.currentAccount')}</span>
                  </span>
                )}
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
              className="w-32 h-32 sm:w-36 sm:h-36 shrink-0"
              imgClassName="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
              floatClassName="sp-float-slow"
              fallbackIcon={Truck}
            />
          </Link>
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