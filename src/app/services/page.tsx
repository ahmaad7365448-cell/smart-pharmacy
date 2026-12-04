'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Headphones,
  Lock,
  MapPin,
  Radio,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

type PointerOffset = {
  x: number;
  y: number;
};

const processedServicesImageCache = new Map<string, string>();

const HERO_IMAGE_BASE_BY_LANG: Record<'ar' | 'en' | 'tr', string> = {
  ar: '/services-hero-ar',
  en: '/services-hero-en',
  tr: '/services-hero-tr',
};

/**
 * تتبع هادئ وناعم لحركة المؤشر لإعطاء عمق ثلاثي الأبعاد دون مبالغة
 */
function useCardParallax() {
  const [offset, setOffset] = useState<PointerOffset>({ x: 0, y: 0 });

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setOffset({
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    });
  }, []);

  const handleMouseLeave = useCallback(() => {
    setOffset({ x: 0, y: 0 });
  }, []);

  return { offset, handleMouseMove, handleMouseLeave };
}

function ParallaxDepthLayer({
  offset,
  depth = 5,
  tilt = 2,
  className = '',
  children,
}: {
  offset: PointerOffset;
  depth?: number;
  tilt?: number;
  className?: string;
  children: React.ReactNode;
}) {
  const tx = (offset.x * depth).toFixed(2);
  const ty = (offset.y * depth).toFixed(2);
  const rx = (-offset.y * tilt).toFixed(2);
  const ry = (offset.x * tilt).toFixed(2);

  return (
    <div
      className={className}
      style={{
        transform: `perspective(1100px) translate3d(${tx}px, ${ty}px, 0px) rotateX(${rx}deg) rotateY(${ry}deg)`,
        transition: 'transform 600ms cubic-bezier(0.22, 1, 0.36, 1)',
        willChange: 'transform',
      }}
    >
      {children}
    </div>
  );
}

/**
 * يحمّل المجسم 3D من مجلد public (يدعم .jpg و .jpeg و .png و .webp تلقائياً)
 * ويقوم بتفريغ الخلفية الداكنة عبر Canvas ودمج الحواف بنعومة تامة داخل البطاقة
 */
function Transparent3DRender({
  basePath,
  alt,
  className = 'w-full h-44',
  imgClassName = 'w-full h-full object-contain',
  floatClassName = 'sp-srv-float-slow',
  featherEdges = false,
}: {
  basePath: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  floatClassName?: string;
  featherEdges?: boolean;
}) {
  const { t } = useLanguage();
  const extensions = ['.jpg', '.jpeg', '.png', '.webp'];
  const [extIndex, setExtIndex] = useState<number>(0);
  const activeSrc = `${basePath}${extensions[extIndex]}`;

  const [transparentUrl, setTransparentUrl] = useState<string | null>(
    () => processedServicesImageCache.get(`${activeSrc}_v2_${featherEdges}`) || null
  );
  const [allFailed, setAllFailed] = useState<boolean>(false);

  useEffect(() => {
    setExtIndex(0);
    setAllFailed(false);
  }, [basePath]);

  useEffect(() => {
    const cacheKey = `${activeSrc}_v2_${featherEdges}`;
    const cached = processedServicesImageCache.get(cacheKey);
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

        const cornerCoords = [
          [2, 2],
          [w - 3, 2],
          [2, h - 3],
          [w - 3, h - 3],
        ];
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let validCorners = 0;

        for (const [cx, cy] of cornerCoords) {
          if (cx >= 0 && cy >= 0 && cx < w && cy < h) {
            const cIdx = (cy * w + cx) * 4;
            sumR += data[cIdx];
            sumG += data[cIdx + 1];
            sumB += data[cIdx + 2];
            validCorners++;
          }
        }

        const avgBgR = validCorners ? sumR / validCorners : 0;
        const avgBgG = validCorners ? sumG / validCorners : 0;
        const avgBgB = validCorners ? sumB / validCorners : 0;
        const isDarkBg = Math.max(avgBgR, avgBgG, avgBgB) < 70;

        const bgR = isDarkBg ? avgBgR : 0;
        const bgG = isDarkBg ? avgBgG : 0;
        const bgB = isDarkBg ? avgBgB : 0;

        let minX = w;
        let minY = h;
        let maxX = 0;
        let maxY = 0;
        let hasVisiblePixels = false;

        const cutoff = featherEdges ? 34 : 16;
        const solidThreshold = featherEdges ? 115 : 85;
        const halfW = w / 2;
        const halfH = h / 2;

        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];

            const diffR = Math.max(0, r - bgR);
            const diffG = Math.max(0, g - bgG);
            const diffB = Math.max(0, b - bgB);
            const colorDist = Math.sqrt(diffR * diffR + diffG * diffG + diffB * diffB);
            const maxDiff = Math.max(diffR, diffG, diffB);
            const signal = Math.max(colorDist * 0.85, maxDiff);

            let edgeFactor = 1;
            if (featherEdges) {
              const nx = Math.abs(x - halfW) / halfW;
              const ny = Math.abs(y - halfH) / halfH;
              const radialDist = Math.sqrt(nx * nx + ny * ny);
              const boxDist = Math.max(nx, ny);
              const combinedDist = Math.max(radialDist * 0.88, boxDist);

              if (combinedDist > 0.66) {
                edgeFactor = Math.max(0, 1 - (combinedDist - 0.66) / 0.3);
                edgeFactor = edgeFactor * edgeFactor;
              }
            }

            if (signal <= cutoff || edgeFactor <= 0.01) {
              data[idx + 3] = 0;
            } else if (signal < solidThreshold) {
              const norm = (signal - cutoff) / (solidThreshold - cutoff);
              const alphaRatio = Math.pow(norm, 1.45) * edgeFactor;
              const newAlpha = Math.round(alphaRatio * 255);

              const inv = alphaRatio > 0.06 ? 1 / Math.pow(norm, 1.1) : 1;
              data[idx] = Math.min(255, Math.round(diffR * inv));
              data[idx + 1] = Math.min(255, Math.round(diffG * inv));
              data[idx + 2] = Math.min(255, Math.round(diffB * inv));
              data[idx + 3] = newAlpha;

              if (newAlpha > 20) {
                hasVisiblePixels = true;
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            } else {
              const newAlpha = Math.round(255 * edgeFactor);
              data[idx + 3] = newAlpha;
              if (newAlpha > 20) {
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
        if (!featherEdges && hasVisiblePixels && maxX > minX && maxY > minY) {
          const pad = 6;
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

        processedServicesImageCache.set(cacheKey, finalDataUrl);
        if (!cancelled) {
          setTransparentUrl(finalDataUrl);
        }
      } catch {
        // عرض الصورة الأصلية مع mix-blend-screen عند تعذر المعالجة
      }
    };

    img.onerror = () => {
      if (cancelled) return;
      if (extIndex + 1 < extensions.length) {
        setExtIndex((prev) => prev + 1);
      } else {
        setAllFailed(true);
      }
    };

    return () => {
      cancelled = true;
    };
  }, [activeSrc, extIndex, featherEdges]);

  if (allFailed) {
    return (
      <div className={`${className} flex items-center justify-center`}>
        <div className="px-3 py-2 rounded-xl bg-cyan-500/10 border border-dashed border-cyan-400/35 text-[11px] font-bold text-cyan-300/80 text-center">
          {t('services.missingAssetHint', { path: basePath })}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative ${className} flex items-center justify-center select-none ${floatClassName}`}
      style={
        featherEdges
          ? {
              WebkitMaskImage:
                'radial-gradient(closest-side at 50% 50%, #000000 58%, rgba(0, 0, 0, 0.55) 78%, transparent 98%)',
              maskImage:
                'radial-gradient(closest-side at 50% 50%, #000000 58%, rgba(0, 0, 0, 0.55) 78%, transparent 98%)',
            }
          : undefined
      }
    >
      <img
        src={transparentUrl || activeSrc}
        alt={alt}
        className={`${imgClassName} ${
          featherEdges || !transparentUrl
            ? 'mix-blend-screen'
            : 'drop-shadow-[0_18px_36px_rgba(34,211,238,0.28)]'
        } transition-transform duration-700`}
      />
    </div>
  );
}

const WORKFLOW_STEPS = [
  {
    number: '01',
    titleKey: 'services.step1Title',
    descKey: 'services.step1Desc',
    basePath: '/service-step-1-3d',
    accentBorder: 'hover:border-cyan-400/50',
  },
  {
    number: '02',
    titleKey: 'services.step2Title',
    descKey: 'services.step2Desc',
    basePath: '/service-step-2-3d',
    accentBorder: 'hover:border-teal-400/50',
  },
  {
    number: '03',
    titleKey: 'services.step3Title',
    descKey: 'services.step3Desc',
    basePath: '/service-step-3-3d',
    accentBorder: 'hover:border-emerald-400/50',
  },
  {
    number: '04',
    titleKey: 'services.step4Title',
    descKey: 'services.step4Desc',
    basePath: '/service-step-4-3d',
    accentBorder: 'hover:border-sky-400/50',
  },
];

const SLA_STANDARDS = [
  {
    titleKey: 'services.sla1Title',
    metricKey: 'services.sla1Metric',
    descKey: 'services.sla1Desc',
    icon: Clock,
    accent: 'text-cyan-300 border-cyan-400/35 bg-cyan-500/15',
  },
  {
    titleKey: 'services.sla2Title',
    metricKey: 'services.sla2Metric',
    descKey: 'services.sla2Desc',
    icon: MapPin,
    accent: 'text-emerald-300 border-emerald-400/35 bg-emerald-500/15',
  },
  {
    titleKey: 'services.sla3Title',
    metricKey: 'services.sla3Metric',
    descKey: 'services.sla3Desc',
    icon: Lock,
    accent: 'text-teal-300 border-teal-400/35 bg-teal-500/15',
  },
  {
    titleKey: 'services.sla4Title',
    metricKey: 'services.sla4Metric',
    descKey: 'services.sla4Desc',
    icon: Headphones,
    accent: 'text-sky-300 border-sky-400/35 bg-sky-500/15',
  },
];

function WorkflowStepCard({
  step,
  index,
}: {
  step: (typeof WORKFLOW_STEPS)[number];
  index: number;
}) {
  const { t } = useLanguage();
  const cardParallax = useCardParallax();
  const stepTitle = t(step.titleKey);

  return (
    <div
      onMouseMove={cardParallax.handleMouseMove}
      onMouseLeave={cardParallax.handleMouseLeave}
      className={`group relative overflow-hidden rounded-[22px] bg-gradient-to-b from-[#0b1523]/95 via-[#08101c]/95 to-[#060c16]/98 border border-white/[0.08] ${step.accentBorder} p-5 sm:p-6 flex flex-col justify-between min-h-[285px] shadow-[0_20px_50px_rgba(0,0,0,0.65)] transition-all duration-300`}
    >
      {/* إضاءة خفيفة خلف المجسم */}
      <div
        aria-hidden="true"
        className="absolute top-6 left-1/2 -translate-x-1/2 w-36 h-36 rounded-full bg-cyan-400/12 blur-[48px] pointer-events-none"
      />

      {/* الصف العلوي: الرقم المائي 01..04 والمجسم 3D */}
      <div className="relative z-10 flex items-start justify-between gap-2 min-h-[156px]">
        <div className="w-8 shrink-0" />

        <ParallaxDepthLayer
          offset={cardParallax.offset}
          depth={6}
          tilt={2.4}
          className="flex-1 h-40 flex items-center justify-center"
        >
          <Transparent3DRender
            basePath={step.basePath}
            alt={stepTitle}
            className="w-full h-full max-w-[180px]"
            imgClassName="w-full h-full object-contain group-hover:scale-[1.03]"
            floatClassName={index % 2 === 0 ? 'sp-srv-float-slow' : 'sp-srv-float-alt'}
          />
        </ParallaxDepthLayer>

        <span
          dir="ltr"
          className="text-2xl sm:text-3xl font-black tracking-tight text-slate-500/45 group-hover:text-cyan-300/75 transition-colors select-none pt-0.5 shrink-0"
        >
          {step.number}
        </span>
      </div>

      {/* النصوص في الأسفل متوافقة مع اتجاه اللغة */}
      <div className="relative z-10 space-y-2 pt-3 text-start">
        <h3 className="text-base sm:text-[17px] font-black text-white group-hover:text-cyan-200 transition-colors">
          {stepTitle}
        </h3>
        <p className="text-xs text-slate-300/80 leading-relaxed">{t(step.descKey)}</p>
      </div>
    </div>
  );
}

export default function ServicesShowcasePage() {
  const languageContext = useLanguage() as ReturnType<typeof useLanguage> & {
    lang?: string;
    language?: string;
    locale?: string;
  };
  const { dir, isRTL, t } = languageContext;
  const heroParallax = useCardParallax();

  const rawLang = (
    languageContext.lang ||
    languageContext.language ||
    languageContext.locale ||
    (isRTL ? 'ar' : 'en')
  ).toLowerCase();

  const currentLang: 'ar' | 'en' | 'tr' =
    rawLang.startsWith('tr') ? 'tr' : rawLang.startsWith('en') ? 'en' : 'ar';

  const heroBasePath = HERO_IMAGE_BASE_BY_LANG[currentLang];

  return (
    <div dir={dir} className="space-y-12 pb-16">
      <style>{`
        @keyframes spSrvFloatSlow {
          0%, 100% {
            transform: translate3d(0px, 0px, 0px);
          }
          50% {
            transform: translate3d(0px, -4px, 0px);
          }
        }
        @keyframes spSrvFloatAlt {
          0%, 100% {
            transform: translate3d(0px, 0px, 0px);
          }
          50% {
            transform: translate3d(0px, -3.5px, 0px);
          }
        }
        .sp-srv-float-slow {
          animation: spSrvFloatSlow 8.5s ease-in-out infinite;
          will-change: transform;
        }
        .sp-srv-float-alt {
          animation: spSrvFloatAlt 9.5s ease-in-out infinite;
          animation-delay: -3.2s;
          will-change: transform;
        }
        @media (prefers-reduced-motion: reduce) {
          .sp-srv-float-slow,
          .sp-srv-float-alt {
            animation: none !important;
          }
        }
      `}</style>

      {/* =====================================================================
          1. القسم الرئيسي (Hero Section)
         ===================================================================== */}
      <section
        onMouseMove={heroParallax.handleMouseMove}
        onMouseLeave={heroParallax.handleMouseLeave}
        className={`relative overflow-hidden rounded-[28px] border border-cyan-400/20 ${
          isRTL ? 'bg-gradient-to-bl' : 'bg-gradient-to-br'
        } from-[#081725] via-[#06101b] to-[#040912] shadow-[0_28px_80px_rgba(0,0,0,0.78)]`}
      >
        {/* شبكة هندسية خلفية خفيفة */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(34,211,238,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.14) 1px, transparent 1px)',
            backgroundSize: '38px 38px',
          }}
        />

        {/* إضاءة محيطية ناعمة */}
        <div className="absolute -top-24 right-10 w-80 h-80 rounded-full bg-cyan-500/12 blur-[100px] pointer-events-none" />
        <div className="absolute -bottom-24 left-12 w-96 h-96 rounded-full bg-teal-500/15 blur-[110px] pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-6 px-6 py-8 sm:px-10 sm:py-10 lg:px-12 lg:py-11">
          {/* عمود المحتوى (7 أعمدة): الشارة + العنوان + الوصف + الزر */}
          <div className="lg:col-span-7 flex flex-col items-start space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-500/15 border border-teal-400/35 text-xs font-black text-teal-200 shadow-[0_0_20px_rgba(45,212,191,0.14)]">
              <Sparkles className="w-3.5 h-3.5 text-teal-300" />
              <span>{t('services.heroBadge')}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-[34px] xl:text-[40px] font-black leading-[1.22] tracking-tight">
              <span className="block text-white xl:whitespace-nowrap">
                {t('services.heroTitleLine1')}
              </span>
              <span
                className={`block mt-1.5 ${
                  isRTL ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
                } from-emerald-300 via-teal-200 to-cyan-300 bg-clip-text text-transparent xl:whitespace-nowrap`}
              >
                {t('services.heroTitleLine2')}
              </span>
            </h1>

            <p className="text-xs sm:text-sm lg:text-[15px] text-slate-300/85 leading-relaxed max-w-xl">
              {t('services.heroDesc')}
            </p>

            {/* الزر المتوهج */}
            <div className="pt-1.5">
              <Link
                href="/pharmacies"
                className={`inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl ${
                  isRTL ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
                } from-[#5eead4] via-[#2dd4bf] to-[#34d399] hover:brightness-105 text-slate-950 text-xs sm:text-sm font-black shadow-[0_12px_35px_rgba(45,212,191,0.35)] transition-all duration-300 hover:-translate-y-0.5`}
              >
                <Search className="w-4 h-4 stroke-[2.5]" />
                <span>{t('services.heroCta')}</span>
              </Link>
            </div>
          </div>

          {/* عمود المشهد الأيزومتري ثلاثي الأبعاد المدمج بلا حواف (5 أعمدة) */}
          <div className="lg:col-span-5 flex items-center justify-center relative">
            <ParallaxDepthLayer
              offset={heroParallax.offset}
              depth={7}
              tilt={2.2}
              className="w-full flex items-center justify-center"
            >
              <Transparent3DRender
                key={heroBasePath}
                basePath={heroBasePath}
                alt={t('services.heroImgAlt')}
                className="w-full h-[300px] sm:h-[360px] lg:h-[390px]"
                imgClassName="w-full h-full object-contain"
                floatClassName="sp-srv-float-slow"
                featherEdges
              />
            </ParallaxDepthLayer>
          </div>
        </div>
      </section>

      {/* =====================================================================
          2. قسم: كيف تعمل المنصة؟ رحلة الدواء في 4 خطوات
         ===================================================================== */}
      <section className="space-y-6">
        <div className="space-y-1.5 px-1">
          <h2 className="text-xl sm:text-2xl lg:text-[26px] font-black text-white tracking-tight">
            {t('services.workflowTitle')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            {t('services.workflowSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {WORKFLOW_STEPS.map((step, index) => (
            <WorkflowStepCard key={step.number} step={step} index={index} />
          ))}
        </div>
      </section>

      {/* =====================================================================
          3. مصفوفة الخدمات ومستويات التشغيل المعتمدة (SLA)
         ===================================================================== */}
      <section className="rounded-[26px] bg-gradient-to-b from-[#091524]/95 to-[#060d18]/98 border border-white/10 p-6 sm:p-8 shadow-[0_24px_60px_rgba(0,0,0,0.7)] space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[11px] font-black text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{t('services.slaBadge')}</span>
            </div>

            <h2 className="text-lg sm:text-xl lg:text-2xl font-black text-white">
              {t('services.slaTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              {t('services.slaSubtitle')}
            </p>
          </div>

          <Link
            href="/requests"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-xs font-black text-cyan-200 transition"
          >
            <span>{t('services.slaCta')}</span>
            {isRTL ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SLA_STANDARDS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.titleKey}
                className="rounded-2xl bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.07] hover:border-cyan-400/35 p-5 space-y-3 transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center ${item.accent}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/10 text-[11px] font-black text-cyan-200">
                    {t(item.metricKey)}
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-sm font-black text-white">{t(item.titleKey)}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{t(item.descKey)}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400 border-t border-white/[0.06]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{t('services.slaFooterSecurity')}</span>
          </div>
          <div className="flex items-center gap-2 text-cyan-300 font-bold">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>{t('services.slaFooterStatus')}</span>
          </div>
        </div>
      </section>
    </div>
  );
}