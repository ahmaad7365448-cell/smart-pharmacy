'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Lock, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

type PointerOffset = {
  x: number;
  y: number;
};

const processedAboutImageCache = new Map<string, string>();

/**
 * تتبع ناعم وهادئ لحركة المؤشر لإضفاء عمق ثلاثي الأبعاد متزن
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
 * يحمّل مجسم 3D من مجلد public ويزيل الخلفية الداكنة عبر Canvas ليطفو بشفافية نقية
 */
function Transparent3DRender({
  basePath,
  alt,
  className = 'w-full h-48',
  imgClassName = 'w-full h-full object-contain',
  floatClassName = 'sp-about-float-slow',
}: {
  basePath: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  floatClassName?: string;
}) {
  const { t } = useLanguage();
  const extensions = ['.jpg', '.png', '.webp'];
  const [extIndex, setExtIndex] = useState<number>(0);
  const activeSrc = `${basePath}${extensions[extIndex]}`;

  const [transparentUrl, setTransparentUrl] = useState<string | null>(
    () => processedAboutImageCache.get(activeSrc) || null
  );
  const [allFailed, setAllFailed] = useState<boolean>(false);

  useEffect(() => {
    setExtIndex(0);
    setAllFailed(false);
  }, [basePath]);

  useEffect(() => {
    const cached = processedAboutImageCache.get(activeSrc);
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

        const cutoff = 16;
        const solidThreshold = 84;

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

            if (signal <= cutoff) {
              data[idx + 3] = 0;
            } else if (signal < solidThreshold) {
              const norm = (signal - cutoff) / (solidThreshold - cutoff);
              const alphaRatio = Math.pow(norm, 1.35);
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
              data[idx + 3] = 255;
              hasVisiblePixels = true;
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);

        let finalDataUrl: string;
        if (hasVisiblePixels && maxX > minX && maxY > minY) {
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

        processedAboutImageCache.set(activeSrc, finalDataUrl);
        if (!cancelled) {
          setTransparentUrl(finalDataUrl);
        }
      } catch {
        // الحفاظ على العرض عبر mix-blend-screen عند تعذر المعالجة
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
  }, [activeSrc, extIndex]);

  if (allFailed) {
    return (
      <div className={`${className} flex items-center justify-center`}>
        <div className="px-3.5 py-2 rounded-xl bg-cyan-500/10 border border-dashed border-cyan-400/35 text-[11px] font-bold text-cyan-300/80 text-center">
          {t('about.missingAssetHint', { path: basePath })}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative ${className} flex items-center justify-center select-none ${floatClassName}`}
    >
      <img
        src={transparentUrl || activeSrc}
        alt={alt}
        className={`${imgClassName} ${
          transparentUrl ? '' : 'mix-blend-screen'
        } drop-shadow-[0_18px_36px_rgba(34,211,238,0.28)] transition-transform duration-700`}
      />
    </div>
  );
}

const TRUST_PILLARS = [
  {
    id: 'encrypted-chat',
    titleKey: 'about.pillar1Title',
    descKey: 'about.pillar1Desc',
    basePath: '/about-pillar-chat-3d',
    glowColor: 'bg-cyan-400/15',
    borderHover: 'hover:border-cyan-400/50',
  },
  {
    id: 'completely-free',
    titleKey: 'about.pillar2Title',
    descKey: 'about.pillar2Desc',
    basePath: '/about-pillar-free-3d',
    glowColor: 'bg-teal-400/15',
    borderHover: 'hover:border-teal-400/50',
  },
  {
    id: 'on-duty-pharmacies',
    titleKey: 'about.pillar3Title',
    descKey: 'about.pillar3Desc',
    basePath: '/about-pillar-pharmacy-3d',
    glowColor: 'bg-emerald-400/15',
    borderHover: 'hover:border-emerald-400/50',
  },
];

const GOVERNANCE_ROWS = [
  {
    standardKey: 'about.gov1Standard',
    mechanismKey: 'about.gov1Mechanism',
    impactKey: 'about.gov1Impact',
    badgeKey: 'about.gov1Badge',
    badgeIcon: UserCheck,
  },
  {
    standardKey: 'about.gov2Standard',
    mechanismKey: 'about.gov2Mechanism',
    impactKey: 'about.gov2Impact',
    badgeKey: 'about.gov2Badge',
    badgeIcon: Lock,
  },
  {
    standardKey: 'about.gov3Standard',
    mechanismKey: 'about.gov3Mechanism',
    impactKey: 'about.gov3Impact',
    badgeKey: 'about.gov3Badge',
    badgeIcon: CheckCircle2,
  },
  {
    standardKey: 'about.gov4Standard',
    mechanismKey: 'about.gov4Mechanism',
    impactKey: 'about.gov4Impact',
    badgeKey: 'about.gov4Badge',
    badgeIcon: ShieldCheck,
  },
];

function PillarCard({
  pillar,
  index,
}: {
  pillar: (typeof TRUST_PILLARS)[number];
  index: number;
}) {
  const { t } = useLanguage();
  const cardParallax = useCardParallax();
  const title = t(pillar.titleKey);

  return (
    <article
      onMouseMove={cardParallax.handleMouseMove}
      onMouseLeave={cardParallax.handleMouseLeave}
      className={`group relative overflow-hidden rounded-[26px] bg-gradient-to-b from-[#0b1625]/95 via-[#08101c]/95 to-[#050b14]/98 border border-white/[0.08] ${pillar.borderHover} px-6 pt-6 pb-8 flex flex-col items-center text-center justify-between min-h-[370px] shadow-[0_24px_60px_rgba(0,0,0,0.72)] transition-all duration-300`}
    >
      {/* إضاءة محيطية ناعمة خلف المجسم */}
      <div
        aria-hidden="true"
        className={`absolute top-12 left-1/2 -translate-x-1/2 w-48 h-48 rounded-full ${pillar.glowColor} blur-[65px] pointer-events-none transition-opacity duration-500 opacity-80 group-hover:opacity-100`}
      />

      {/* المجسم ثلاثي الأبعاد العائم */}
      <ParallaxDepthLayer
        offset={cardParallax.offset}
        depth={6}
        tilt={2.4}
        className="relative z-10 w-full h-52 flex items-center justify-center"
      >
        <Transparent3DRender
          basePath={pillar.basePath}
          alt={title}
          className="w-full h-full max-w-[235px]"
          imgClassName="w-full h-full object-contain group-hover:scale-[1.03]"
          floatClassName={index % 2 === 0 ? 'sp-about-float-slow' : 'sp-about-float-alt'}
        />
      </ParallaxDepthLayer>

      {/* العنوان والوصف المتمركز */}
      <div className="relative z-10 space-y-2.5 pt-3 max-w-sm">
        <h2 className="text-lg sm:text-[19px] font-black text-white group-hover:text-cyan-200 transition-colors">
          {title}
        </h2>
        <p className="text-xs sm:text-[13px] text-slate-300/80 leading-relaxed">
          {t(pillar.descKey)}
        </p>
      </div>
    </article>
  );
}

export default function AboutUsPage() {
  const { dir, t } = useLanguage();

  return (
    <div dir={dir} className="space-y-10 pb-16">
      {/* حركات طفو هادئة ومستقرة للمجسمات ثلاثية الأبعاد */}
      <style>{`
        @keyframes spAboutFloatSlow {
          0%, 100% {
            transform: translate3d(0px, 0px, 0px);
          }
          50% {
            transform: translate3d(0px, -4px, 0px);
          }
        }
        @keyframes spAboutFloatAlt {
          0%, 100% {
            transform: translate3d(0px, 0px, 0px);
          }
          50% {
            transform: translate3d(0px, -3.5px, 0px);
          }
        }
        .sp-about-float-slow {
          animation: spAboutFloatSlow 8.5s ease-in-out infinite;
          will-change: transform;
        }
        .sp-about-float-alt {
          animation: spAboutFloatAlt 9.5s ease-in-out infinite;
          animation-delay: -3.2s;
          will-change: transform;
        }
        @media (prefers-reduced-motion: reduce) {
          .sp-about-float-slow,
          .sp-about-float-alt {
            animation: none !important;
          }
        }
      `}</style>

      {/* =====================================================================
          1. ترويسة الصفحة: لماذا صيدليتي الذكية؟ / ركائز الثقة والاحترافية
         ===================================================================== */}
      <section className="space-y-2 pt-2 px-1 text-start">
        <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black text-cyan-300">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>{t('about.badge')}</span>
        </div>

        <h1 className="text-2xl sm:text-3xl lg:text-[36px] font-black text-white tracking-tight leading-tight">
          {t('about.title')}
        </h1>

        <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
          {t('about.subtitle')}
        </p>
      </section>

      {/* =====================================================================
          2. بطاقات الركائز الثلاث (3D Floating Pillars)
         ===================================================================== */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {TRUST_PILLARS.map((pillar, index) => (
          <PillarCard key={pillar.id} pillar={pillar} index={index} />
        ))}
      </section>

      {/* =====================================================================
          3. جدول معايير الحوكمة والضمانات التشغيلية
         ===================================================================== */}
      <section className="rounded-[26px] bg-gradient-to-b from-[#091524]/95 to-[#060d18]/98 border border-white/10 p-6 sm:p-8 shadow-[0_24px_65px_rgba(0,0,0,0.75)] space-y-6">
        {/* رأس البطاقة: العنوان في البداية + شارة ميثاق المنصة المعتمد في النهاية */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div className="space-y-1 text-start">
            <h2 className="text-lg sm:text-xl lg:text-[23px] font-black text-white">
              {t('about.govTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              {t('about.govSubtitle')}
            </p>
          </div>

          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 border border-amber-400/45 text-amber-300 text-xs font-black shadow-[0_0_24px_rgba(251,191,36,0.14)]">
            <span>{t('about.charterBadge')}</span>
          </span>
        </div>

        {/* الجدول التفصيلي */}
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs font-black text-slate-300">
                <th className="py-3.5 px-4 text-start w-[23%]">{t('about.colStandard')}</th>
                <th className="py-3.5 px-4 text-center w-[28%]">{t('about.colMechanism')}</th>
                <th className="py-3.5 px-4 text-center w-[31%]">{t('about.colImpact')}</th>
                <th className="py-3.5 px-4 text-end w-[18%]">{t('about.colGuarantee')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-xs sm:text-[13px]">
              {GOVERNANCE_ROWS.map((row) => {
                const BadgeIcon = row.badgeIcon;
                return (
                  <tr
                    key={row.standardKey}
                    className="hover:bg-white/[0.02] transition-colors group"
                  >
                    <td className="py-4 px-4 font-black text-white text-start">
                      {t(row.standardKey)}
                    </td>

                    <td className="py-4 px-4 text-slate-300/85 text-center">
                      {t(row.mechanismKey)}
                    </td>

                    <td className="py-4 px-4 text-slate-300/85 text-center">
                      {t(row.impactKey)}
                    </td>

                    <td className="py-4 px-4 text-end">
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-500/12 border border-emerald-400/40 text-emerald-300 text-[11px] font-black whitespace-nowrap shadow-[0_0_16px_rgba(16,185,129,0.12)]">
                        <BadgeIcon className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                        <span>{t(row.badgeKey)}</span>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}