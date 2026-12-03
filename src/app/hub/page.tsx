'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Ban,
  Building2,
  CheckCircle2,
  HeartHandshake,
  Hourglass,
  MapPin,
  MessageSquare,
  Pill,
  Scale,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { useUserRole } from '@/lib/useUserRole';
import { CourierVerifiedBadge } from '@/components/CourierRatingSystem';

// عدد الأيام قبل انتهاء الاشتراك لإظهار زر التنبيه بالتجديد
const RENEWAL_WARNING_DAYS = 3;
// مسار بطاقة اشتراك Shopier في صفحة الحساب
const COURIER_SUBSCRIPTION_HREF = '/account#subscription';

const globalForSupabase = globalThis as unknown as {
  __smartPharmacyHomeSupabase?: SupabaseClient;
};

function getSingletonSupabase(): SupabaseClient {
  if (globalForSupabase.__smartPharmacyHomeSupabase) {
    return globalForSupabase.__smartPharmacyHomeSupabase;
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    '';
  const client = createBrowserClient(url, key);
  if (typeof window !== 'undefined') {
    globalForSupabase.__smartPharmacyHomeSupabase = client;
  }
  return client;
}

const CANDIDATE_TABLES = [
  'requests',
  'drug_requests',
  'delivery_requests',
  'medication_requests',
  'prescription_requests',
  'orders',
];

const processedImageCache = new Map<string, string>();

type PointerOffset = {
  x: number;
  y: number;
};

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
        transition: 'transform 550ms cubic-bezier(0.22, 1, 0.36, 1)',
        willChange: 'transform',
      }}
    >
      {children}
    </div>
  );
}

function Transparent3DAsset({
  src,
  fallbackSrc,
  alt,
  className = 'w-full h-48',
  imgClassName = 'w-full h-full object-contain',
  floatClassName = 'sp-float-slow',
  fallbackIcon: FallbackIcon,
  hideFallback = false,
  featherEdges = false,
}: {
  src: string;
  fallbackSrc?: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  floatClassName?: string;
  fallbackIcon?: React.ComponentType<{ className?: string }>;
  hideFallback?: boolean;
  featherEdges?: boolean;
}) {
  const [activeSrc, setActiveSrc] = useState<string>(src);
  const [transparentUrl, setTransparentUrl] = useState<string | null>(
    () => processedImageCache.get(`${src}_${featherEdges}`) || null
  );
  const [failed, setFailed] = useState<boolean>(false);

  useEffect(() => {
    setActiveSrc(src);
    setTransparentUrl(processedImageCache.get(`${src}_${featherEdges}`) || null);
    setFailed(false);
  }, [src, featherEdges]);

  useEffect(() => {
    if (!activeSrc) return;

    const cacheKey = `${activeSrc}_${featherEdges}`;
    const cached = processedImageCache.get(cacheKey);
    if (cached) {
      setTransparentUrl(cached);
      return;
    }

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

        const cutoff = featherEdges ? 24 : 16;
        const solidThreshold = featherEdges ? 105 : 88;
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
              const nx = (x - halfW) / halfW;
              const ny = (y - halfH) / halfH;
              const radialDist = Math.sqrt(nx * nx + ny * ny);
              if (radialDist > 0.68) {
                edgeFactor = Math.max(0, 1 - (radialDist - 0.68) / 0.3);
                edgeFactor = edgeFactor * edgeFactor;
              }
            }

            if (signal <= cutoff || edgeFactor <= 0.01) {
              data[idx + 3] = 0;
            } else if (signal < solidThreshold) {
              const norm = (signal - cutoff) / (solidThreshold - cutoff);
              const alphaRatio = Math.pow(norm, 1.35) * edgeFactor;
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
        if (hasVisiblePixels && maxX > minX && maxY > minY) {
          const pad = 8;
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

        processedImageCache.set(cacheKey, finalDataUrl);
        if (!cancelled) {
          setTransparentUrl(finalDataUrl);
        }
      } catch {
        // الحفاظ على العرض البديل عند تعذر معالجة Canvas
      }
    };

    img.onerror = () => {
      if (cancelled) return;
      if (fallbackSrc && activeSrc !== fallbackSrc) {
        setActiveSrc(fallbackSrc);
      } else {
        setFailed(true);
      }
    };

    return () => {
      cancelled = true;
    };
  }, [activeSrc, fallbackSrc, featherEdges]);

  if (failed) {
    if (hideFallback || !FallbackIcon) return null;
    return (
      <div className={`${className} flex items-center justify-center`}>
        <div
          className={`w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300 ${floatClassName}`}
        >
          <FallbackIcon className="w-6 h-6" />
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
                'radial-gradient(ellipse 74% 74% at 50% 50%, #000000 54%, rgba(0,0,0,0.6) 76%, transparent 96%)',
              maskImage:
                'radial-gradient(ellipse 74% 74% at 50% 50%, #000000 54%, rgba(0,0,0,0.6) 76%, transparent 96%)',
            }
          : undefined
      }
    >
      <img
        src={transparentUrl || activeSrc}
        alt={alt}
        className={`${imgClassName} ${
          transparentUrl ? '' : 'mix-blend-screen'
        } drop-shadow-[0_14px_30px_rgba(34,211,238,0.26)] transition-transform duration-700`}
      />
    </div>
  );
}

export default function HomeWelcomePage() {
  const supabase = useMemo(() => getSingletonSupabase(), []);
  const { user, role, loading } = useUserRole();

  const normalizedRole = String(role || 'guest').toLowerCase();
  const isLoggedIn = !loading && Boolean(user) && normalizedRole !== 'guest';
  const isAdmin = normalizedRole === 'admin' || normalizedRole === 'super_admin';
  const isCourier = normalizedRole === 'courier';

  const [approvalStatus, setApprovalStatus] = useState<string>('pending');
  const [availableCount, setAvailableCount] = useState<number>(0);
  const [completedCount, setCompletedCount] = useState<number>(0);
  const [subscriptionExpiresAt, setSubscriptionExpiresAt] = useState<string | null>(null);
  const [checkingSubscription, setCheckingSubscription] = useState<boolean>(true);

  const heroParallax = useCardParallax();
  const deliveryParallax = useCardParallax();
  const chatParallax = useCardParallax();
  const pharmacyParallax = useCardParallax();
  const pledgeParallax = useCardParallax();

  const isApprovedCourier = isCourier && approvalStatus === 'approved';
  const isPendingCourier = isCourier && !isAdmin && !isApprovedCourier;

  // جلب حالة الاعتماد واشتراك المندوب من جدول profiles
  useEffect(() => {
    if (loading) return;

    if (!isLoggedIn || !isCourier || !user) {
      setApprovalStatus('approved');
      setSubscriptionExpiresAt(null);
      setCheckingSubscription(false);
      return;
    }

    let cancelled = false;
    const localKey = `sp_courier_sub_exp_${user.id}`;

    const initialApproval = String(user.approvalStatus || 'pending').toLowerCase();
    setApprovalStatus(initialApproval === 'approved' ? 'approved' : 'pending');

    try {
      const cachedExpiry = window.localStorage.getItem(localKey);
      if (cachedExpiry) {
        setSubscriptionExpiresAt(cachedExpiry);
      }
    } catch {
      // تجاهل
    }

    const fetchCourierProfile = async () => {
      try {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select(
            'approval_status, verification_status, courier_status, trial_ends_at, subscription_expires_at, subscription_status'
          )
          .eq('id', user.id)
          .maybeSingle();

        if (!error && profile && !cancelled) {
          const row = profile as Record<string, unknown>;
          const rawApproval = String(
            row.approval_status || row.verification_status || row.courier_status || 'pending'
          )
            .trim()
            .toLowerCase();

          const normalizedApproval =
            rawApproval === 'approved' || rawApproval === 'active' || rawApproval === 'verified'
              ? 'approved'
              : rawApproval === 'rejected' ||
                  rawApproval === 'suspended' ||
                  rawApproval === 'banned'
                ? 'rejected'
                : 'pending';

          setApprovalStatus(normalizedApproval);

          const foundExpiry =
            (typeof row.trial_ends_at === 'string' && row.trial_ends_at) ||
            (typeof row.subscription_expires_at === 'string' && row.subscription_expires_at) ||
            null;

          if (foundExpiry && normalizedApproval === 'approved') {
            setSubscriptionExpiresAt(foundExpiry);
            try {
              window.localStorage.setItem(localKey, foundExpiry);
            } catch {
              // تجاهل
            }
          } else {
            setSubscriptionExpiresAt(null);
            try {
              window.localStorage.removeItem(localKey);
            } catch {
              // تجاهل
            }
          }
        }
      } catch {
        // الحفاظ على الحالة الحالية عند تعذر الاتصال
      } finally {
        if (!cancelled) {
          setCheckingSubscription(false);
        }
      }
    };

    fetchCourierProfile();

    const syncLocalExpiry = () => {
      try {
        const updated = window.localStorage.getItem(localKey);
        setSubscriptionExpiresAt(updated || null);
      } catch {
        // تجاهل
      }
    };

    window.addEventListener('sp_subscription_updated', syncLocalExpiry);
    window.addEventListener('storage', syncLocalExpiry);

    return () => {
      cancelled = true;
      window.removeEventListener('sp_subscription_updated', syncLocalExpiry);
      window.removeEventListener('storage', syncLocalExpiry);
    };
  }, [loading, isLoggedIn, isCourier, user, supabase]);

  // منطق إظهار زر التنبيه بالاشتراك: يظهر فقط للمندوب المعتمد من الإدارة
  const subscriptionAlertState = useMemo(() => {
    if (!isLoggedIn || !isApprovedCourier || checkingSubscription) {
      return { showButton: false, isExpiringSoon: false, daysLeft: 0 };
    }

    if (!subscriptionExpiresAt) {
      return { showButton: true, isExpiringSoon: false, daysLeft: 0 };
    }

    const expiryMs = new Date(subscriptionExpiresAt).getTime();
    if (Number.isNaN(expiryMs)) {
      return { showButton: true, isExpiringSoon: false, daysLeft: 0 };
    }

    const diffMs = expiryMs - Date.now();
    if (diffMs <= 0) {
      return { showButton: true, isExpiringSoon: false, daysLeft: 0 };
    }

    const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    if (daysLeft <= RENEWAL_WARNING_DAYS) {
      return { showButton: true, isExpiringSoon: true, daysLeft };
    }

    return { showButton: false, isExpiringSoon: false, daysLeft };
  }, [isLoggedIn, isApprovedCourier, checkingSubscription, subscriptionExpiresAt]);

  const loadLiveStats = useCallback(async () => {
    if (!user || isPendingCourier) {
      setAvailableCount(0);
      setCompletedCount(0);
      return;
    }
    try {
      for (const tableName of CANDIDATE_TABLES) {
        const { data, error } = await supabase
          .from(tableName)
          .select('id, status, user_id')
          .limit(200);

        if (!error && Array.isArray(data)) {
          let available = 0;
          let completed = 0;

          data.forEach((row: Record<string, unknown>) => {
            const s = String(row.status || '').toLowerCase();
            const isDone =
              s === 'completed' || s === 'delivered' || s === 'done' || s === 'تم التسليم';

            if (!isCourier && !isAdmin && row.user_id && String(row.user_id) !== user.id) {
              return;
            }

            if (isDone) completed += 1;
            else available += 1;
          });

          setAvailableCount(available);
          setCompletedCount(completed);
          break;
        }
      }
    } catch {
      // الحفاظ على القيم الافتراضية
    }
  }, [supabase, user, isCourier, isAdmin, isPendingCourier]);

  useEffect(() => {
    if (!loading && user) {
      loadLiveStats();
    }
  }, [loading, user, loadLiveStats]);

  const heroBoxTitle = isAdmin
    ? 'مرحباً بك في لوحة الإدارة'
    : isCourier
      ? isApprovedCourier
        ? 'مرحباً بك في لوحة التوصيل'
        : 'طلب الانضمام قيد المراجعة'
      : 'مرحباً بك في صيدليتي الذكية';

  const divisionTitle = isAdmin
    ? 'غرفة القيادة والاعتماد المركزي'
    : isCourier
      ? isApprovedCourier
        ? 'فيلق الاستجابة اللوجستية الطبية'
        : 'بانتظار تدقيق الوثائق واعتماد الإدارة'
      : 'منظومة الرعاية والتوصيل الدوائي';

  const userCity = (user as unknown as { city?: string })?.city || 'Bursa';
  const displayName = user?.fullName || 'زائرنا الكريم';

  const requestsHref = !isLoggedIn
    ? `/login?redirectTo=${encodeURIComponent('/requests')}`
    : isPendingCourier
      ? '/account'
      : '/requests';

  const messagesHref = !isLoggedIn
    ? `/login?redirectTo=${encodeURIComponent('/messages')}`
    : isPendingCourier
      ? '/account'
      : '/messages';

  return (
    <div dir="rtl" className="space-y-12 pb-12">
      <style>{`
        @keyframes spFloatSlow {
          0%, 100% {
            transform: translate3d(0px, 0px, 0px) rotate(0deg);
          }
          50% {
            transform: translate3d(0px, -3.5px, 0px) rotate(0.3deg);
          }
        }
        @keyframes spFloatAlt {
          0%, 100% {
            transform: translate3d(0px, 0px, 0px) rotate(0deg);
          }
          50% {
            transform: translate3d(0px, -3px, 0px) rotate(-0.3deg);
          }
        }
        @keyframes spDroneHover {
          0%, 100% {
            transform: translate3d(0px, 0px, 0px) rotate(0deg);
          }
          40% {
            transform: translate3d(-1.5px, -4px, 0px) rotate(-0.5deg);
          }
          75% {
            transform: translate3d(1.5px, -2px, 0px) rotate(0.4deg);
          }
        }
        @keyframes spAmbientPulse {
          0%, 100% {
            opacity: 0.14;
            transform: scale(1);
          }
          50% {
            opacity: 0.21;
            transform: scale(1.03);
          }
        }
        .sp-float-slow {
          animation: spFloatSlow 8.5s ease-in-out infinite;
          will-change: transform;
        }
        .sp-float-alt {
          animation: spFloatAlt 9.5s ease-in-out infinite;
          animation-delay: -3s;
          will-change: transform;
        }
        .sp-drone-hover {
          animation: spDroneHover 7.8s ease-in-out infinite;
          will-change: transform;
        }
        .sp-ambient-pulse {
          animation: spAmbientPulse 8s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .sp-float-slow,
          .sp-float-alt,
          .sp-drone-hover,
          .sp-ambient-pulse {
            animation: none !important;
          }
        }
      `}</style>

      {/* =========================================================
          1. بطاقة الترحيب الرئيسية 3D
         ========================================================= */}
      <section
        onMouseMove={heroParallax.handleMouseMove}
        onMouseLeave={heroParallax.handleMouseLeave}
        className="relative overflow-hidden rounded-[26px] border border-cyan-400/25 bg-gradient-to-bl from-[#081523] via-[#060e19] to-[#040912] shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(34,211,238,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.14) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />

        <div className="absolute -top-28 right-12 w-80 h-80 rounded-full bg-cyan-500/15 blur-[100px] pointer-events-none" />
        <div className="absolute -bottom-28 left-16 w-80 h-80 rounded-full bg-emerald-500/15 blur-[100px] pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 items-center gap-4 lg:gap-8 p-6 sm:p-8 lg:px-9 lg:py-7">
          <div className="md:col-span-7 flex flex-col items-start space-y-3.5">
            <div className="inline-flex items-center px-5 py-2 rounded-2xl bg-gradient-to-l from-cyan-500/15 via-teal-500/10 to-transparent border border-cyan-400/45 shadow-[0_0_28px_rgba(34,211,238,0.2)]">
              <h1 className="text-xl sm:text-2xl lg:text-[28px] font-black text-emerald-200 tracking-tight">
                {heroBoxTitle}
              </h1>
            </div>

            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-black text-slate-200">
              <span className="w-7 h-7 rounded-full bg-gradient-to-br from-cyan-400/25 to-emerald-400/20 border border-cyan-400/45 flex items-center justify-center text-cyan-300 shadow-sm">
                <Pill className="w-3.5 h-3.5" />
              </span>
              <span>صيدليتي الذكية</span>
              <span className="text-cyan-400/60">|</span>
              <span
                dir="ltr"
                className="tracking-[0.14em] text-cyan-300 uppercase text-[11px] sm:text-xs"
              >
                SMART PHARMACY 3D
              </span>
            </div>

            <div className="text-2xl sm:text-3xl font-black text-white leading-snug">
              {isLoggedIn ? (
                isApprovedCourier && user ? (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span>أهلاً بك مجدداً،</span>
                    <CourierVerifiedBadge courierId={user.id} courierName={displayName} />
                  </div>
                ) : (
                  <>
                    <span>أهلاً بك مجدداً، </span>
                    <span className="text-cyan-300">{displayName}</span>
                  </>
                )
              ) : (
                <>
                  <span>أهلاً بك في </span>
                  <span className="text-cyan-300">منظومة الدواء الذكية</span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs font-extrabold">
              <span className="text-cyan-200/90">{divisionTitle}</span>
              <span className="inline-flex items-center gap-1 text-slate-300">
                <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                <span>{userCity}</span>
              </span>

              {isLoggedIn ? (
                isPendingCourier ? (
                  approvalStatus === 'rejected' ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/45 text-rose-300 text-[11px] font-black">
                      <Ban className="w-3.5 h-3.5" />
                      <span>مرفوض / موقوف</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/45 text-amber-200 text-[11px] font-black">
                      <Hourglass className="w-3.5 h-3.5 animate-pulse" />
                      <span>بانتظار موافقة الإدارة</span>
                    </span>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 text-[11px] font-black">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>حساب معتمد</span>
                  </span>
                )
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/45 text-cyan-200 text-[11px] font-black">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>متاح على مدار الساعة 24/7</span>
                </span>
              )}

              {isLoggedIn && !isCourier && completedCount > 0 && (
                <Link
                  href={requestsHref}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-amber-200 text-[11px] font-black transition"
                >
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span>قيّم مندوب التوصيل</span>
                </Link>
              )}
            </div>

            <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed max-w-xl">
              {isPendingCourier
                ? 'طلب انضمامك كمندوب توصيل قيد المراجعة والتدقيق من قبل إدارة المنصة. ستُفتح لك لوحة التوصيل وتبدأ فترتك التجريبية المجانية فور اعتماد حسابك.'
                : isCourier || isAdmin
                  ? 'أنت حلقة الوصل الإنسانية بين الصيدلية والمريض؛ ما توصله اليوم هو طمأنينة لأسرة تنتظرك، ونعتز بأمانتك والتزامك بعدم استغلال حاجة أي مريض.'
                  : 'نربطك بأقرب صيدلية مناوبة مفتوحة وبمندوبي التوصيل المعتمدين في ولايتك لضمان وصول دوائك بسرعة وأمان تام.'}
            </p>

            <div className="w-full max-w-md grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-2xl bg-[#091322]/90 border border-white/10 hover:border-emerald-400/35 px-4 py-3 flex flex-col justify-between transition">
                <span className="text-xs font-extrabold text-slate-300">
                  {isCourier || isAdmin ? 'المهام المنجزة' : 'طلباتي المكتملة'}
                </span>
                <span className="text-2xl sm:text-3xl font-black text-white mt-1">
                  {completedCount}
                </span>
              </div>

              <Link
                href={requestsHref}
                className="rounded-2xl bg-[#091726]/90 border border-cyan-400/25 hover:border-cyan-400/55 px-4 py-3 flex flex-col justify-between transition"
              >
                <span className="text-xs font-extrabold text-slate-300">
                  {isPendingCourier
                    ? 'حالة الاعتماد'
                    : isCourier || isAdmin
                      ? 'الطلبات متاحة'
                      : 'طلبات قيد المتابعة'}
                </span>
                <span className="text-2xl sm:text-3xl font-black text-cyan-300 mt-1">
                  {isPendingCourier ? 'قيد المراجعة' : availableCount}
                </span>
              </Link>
            </div>
          </div>

          <div className="md:col-span-5 flex items-center justify-center relative">
            <div className="absolute w-64 h-64 rounded-full bg-cyan-400/20 blur-[80px] pointer-events-none sp-ambient-pulse" />
            <ParallaxDepthLayer
              offset={heroParallax.offset}
              depth={6}
              tilt={2.2}
              className="w-full flex items-center justify-center"
            >
              <Transparent3DAsset
                src="/hero-3d.jpg"
                alt="منظومة التوصيل الدوائي الذكي ثلاثية الأبعاد"
                className="w-full max-w-[400px] h-64 sm:h-72"
                imgClassName="w-full h-full object-contain scale-[1.06]"
                floatClassName="sp-float-slow"
                fallbackIcon={Pill}
                featherEdges
              />
            </ParallaxDepthLayer>
          </div>
        </div>
      </section>

      {/* =========================================================
          2. بطاقات الوصول السريع الثلاث
         ========================================================= */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4">
        <Link
          href={requestsHref}
          onMouseMove={deliveryParallax.handleMouseMove}
          onMouseLeave={deliveryParallax.handleMouseLeave}
          className="group relative overflow-visible rounded-[24px] bg-gradient-to-b from-[#091626] via-[#07101c] to-[#050b14] border border-cyan-400/25 hover:border-cyan-400/60 p-6 flex flex-col justify-between shadow-[0_20px_50px_rgba(0,0,0,0.65)] transition-all duration-300"
        >
          <ParallaxDepthLayer
            offset={deliveryParallax.offset}
            depth={7}
            tilt={3}
            className="absolute -top-12 left-3 w-36 h-24 pointer-events-none z-20"
          >
            <Transparent3DAsset
              src="/float-drone-3d.jpg"
              fallbackSrc="/card-delivery-3d.jpg"
              alt="درون التوصيل الطبي"
              className="w-full h-full"
              imgClassName="w-full h-full object-contain group-hover:scale-[1.02]"
              floatClassName="sp-drone-hover"
              hideFallback
            />
          </ParallaxDepthLayer>

          <div className="relative z-10 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center">
              <Truck className="w-5 h-5" />
            </div>

            <h2 className="text-lg sm:text-xl font-black text-white pt-1">
              {isPendingCourier
                ? 'متابعة حالة طلب الانضمام'
                : isCourier || isAdmin
                  ? 'طلبات التوصيل المتاحة'
                  : 'طلب توصيل دواء الآن'}
            </h2>

            <p className="text-xs text-slate-300/85 leading-relaxed min-h-[38px]">
              {isPendingCourier
                ? 'حسابك قيد التدقيق الإداري؛ ستُفتح لك لوحة الطلبات فور موافقة الإدارة.'
                : isCourier || isAdmin
                  ? 'تصفح طلبات الأدوية في ولايتك واقبل المهام القريبة من موقعك.'
                  : 'أرسل اسم الدواء أو رمز الوصفة الإلكترونية E-Reçete ليصلك بأسرع وقت.'}
            </p>
          </div>

          <ParallaxDepthLayer
            offset={deliveryParallax.offset}
            depth={4.5}
            tilt={2}
            className="my-2"
          >
            <Transparent3DAsset
              src="/card-delivery-3d.jpg"
              alt="توصيل الأدوية بالدرون والخريطة الذكية"
              className="w-full h-44 sm:h-48"
              imgClassName="w-full h-full object-contain group-hover:scale-[1.02]"
              floatClassName="sp-float-slow"
              fallbackIcon={Truck}
            />
          </ParallaxDepthLayer>

          <div className="relative z-10 pt-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-black text-cyan-300 group-hover:translate-x-[-3px] transition-transform">
              <span>{isPendingCourier ? 'الانتقال لصفحة الحساب' : 'فتح لوحة الطلبات'}</span>
              <ArrowLeft className="w-4 h-4" />
            </span>
          </div>
        </Link>

        <Link
          href={messagesHref}
          onMouseMove={chatParallax.handleMouseMove}
          onMouseLeave={chatParallax.handleMouseLeave}
          className="group relative overflow-visible rounded-[24px] bg-gradient-to-b from-[#091626] via-[#07101c] to-[#050b14] border border-teal-400/25 hover:border-teal-400/60 p-6 flex flex-col justify-between shadow-[0_20px_50px_rgba(0,0,0,0.65)] transition-all duration-300"
        >
          <ParallaxDepthLayer
            offset={chatParallax.offset}
            depth={7}
            tilt={3}
            className="absolute -top-12 left-4 w-36 h-24 pointer-events-none z-20"
          >
            <Transparent3DAsset
              src="/float-chat-3d.jpg"
              fallbackSrc="/card-chat-3d.jpg"
              alt="فقاعات المحادثة المشفرة"
              className="w-full h-full"
              imgClassName="w-full h-full object-contain group-hover:scale-[1.02]"
              floatClassName="sp-float-alt"
              hideFallback
            />
          </ParallaxDepthLayer>

          <div className="relative z-10 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-teal-500/15 border border-teal-400/35 text-teal-300 flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>

            <h2 className="text-lg sm:text-xl font-black text-white pt-1">المحادثات المباشرة</h2>

            <p className="text-xs text-slate-300/85 leading-relaxed min-h-[38px]">
              تواصل مباشرة لتأكيد الوصفة الطبية وتحديد نقطة التسليم بدقة وأمان.
            </p>
          </div>

          <ParallaxDepthLayer
            offset={chatParallax.offset}
            depth={4.5}
            tilt={2}
            className="my-2"
          >
            <Transparent3DAsset
              src="/card-chat-3d.jpg"
              alt="المحادثات المباشرة المشفرة"
              className="w-full h-44 sm:h-48"
              imgClassName="w-full h-full object-contain group-hover:scale-[1.02]"
              floatClassName="sp-float-slow"
              fallbackIcon={MessageSquare}
            />
          </ParallaxDepthLayer>

          <div className="relative z-10 pt-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-black text-teal-300 group-hover:translate-x-[-3px] transition-transform">
              <span>فتح المحادثات</span>
              <ArrowLeft className="w-4 h-4" />
            </span>
          </div>
        </Link>

        <Link
          href="/pharmacies"
          onMouseMove={pharmacyParallax.handleMouseMove}
          onMouseLeave={pharmacyParallax.handleMouseLeave}
          className="group relative overflow-visible rounded-[24px] bg-gradient-to-b from-[#091626] via-[#07101c] to-[#050b14] border border-emerald-400/25 hover:border-emerald-400/60 p-6 flex flex-col justify-between shadow-[0_20px_50px_rgba(0,0,0,0.65)] transition-all duration-300"
        >
          <div className="relative z-10 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>

            <h2 className="text-lg sm:text-xl font-black text-white pt-1">
              الصيدليات المناوبة المفتوحة
            </h2>

            <p className="text-xs text-slate-300/85 leading-relaxed min-h-[38px]">
              حدد أقرب صيدلية مناوبة مفتوحة الآن في 81 ولاية تركية لصرف الوصفة دون تأخير.
            </p>
          </div>

          <ParallaxDepthLayer
            offset={pharmacyParallax.offset}
            depth={4.5}
            tilt={2}
            className="my-2"
          >
            <Transparent3DAsset
              src="/card-pharmacy-3d.jpg"
              alt="الصيدليات المناوبة المفتوحة 24/7"
              className="w-full h-44 sm:h-48"
              imgClassName="w-full h-full object-contain group-hover:scale-[1.02]"
              floatClassName="sp-float-alt"
              fallbackIcon={Building2}
            />
          </ParallaxDepthLayer>

          <div className="relative z-10 pt-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-300 group-hover:translate-x-[-3px] transition-transform">
              <span>خريطة الصيدليات</span>
              <ArrowLeft className="w-4 h-4" />
            </span>
          </div>
        </Link>
      </section>

      {/* =========================================================
          3. قسم ميثاق الأمانة وعدم الاستغلال
         ========================================================= */}
      <section
        onMouseMove={pledgeParallax.handleMouseMove}
        onMouseLeave={pledgeParallax.handleMouseLeave}
        className="relative overflow-visible rounded-[26px] bg-gradient-to-b from-[#091322] to-[#060c16] border border-cyan-400/25 p-6 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.7)] space-y-6"
      >
        <ParallaxDepthLayer
          offset={pledgeParallax.offset}
          depth={6}
          tilt={2.5}
          className="hidden md:flex justify-center absolute -top-12 left-1/2 -translate-x-1/2 w-24 h-24 pointer-events-none z-20"
        >
          <Transparent3DAsset
            src="/pledge-heart-3d.jpg"
            alt="الرعاية الإنسانية والأمانة"
            className="w-full h-full"
            imgClassName="w-full h-full object-contain"
            floatClassName="sp-float-slow"
            hideFallback
          />
        </ParallaxDepthLayer>

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white">
              ميثاق الأمانة وعدم الاستغلال
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isLoggedIn && isCourier
                ? 'التزامك بالعدل والأمانة يحفظ كرامة المريض ويمنحك أولوية الطلبات ومزايا التميز.'
                : 'معايير الجودة والأمانة التي يلتزم بها مندوبو التوصيل المعتمدون لخدمتكم.'}
            </p>
          </div>

          {subscriptionAlertState.showButton && (
            <Link
              href={COURIER_SUBSCRIPTION_HREF}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl border text-xs font-black transition ${
                subscriptionAlertState.isExpiringSoon
                  ? 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-400/60 text-rose-200 shadow-[0_0_24px_rgba(244,63,94,0.2)] animate-pulse'
                  : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/50 text-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.15)]'
              }`}
            >
              {subscriptionAlertState.isExpiringSoon ? (
                <>
                  <AlertTriangle className="w-4 h-4 text-rose-300" />
                  <span>
                    {subscriptionAlertState.daysLeft === 1
                      ? 'تنبيه: اشتراكك ينتهي اليوم — جدّد الاشتراك الآن'
                      : `تنبيه: اشتراكك ينتهي خلال ${subscriptionAlertState.daysLeft} أيام — جدّد الاشتراك الآن`}
                  </span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-amber-300" />
                  <span>تأكيد تعهد الأمانة وتفعيل الاشتراك</span>
                </>
              )}
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="group flex items-center gap-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] hover:border-cyan-400/35 p-4 transition">
            <Transparent3DAsset
              src="/pledge-scale-3d.jpg"
              alt="الالتزام بالتسعيرة الرسمية"
              className="w-16 h-16 shrink-0"
              imgClassName="w-full h-full object-contain group-hover:scale-[1.04]"
              floatClassName="sp-float-alt"
              fallbackIcon={Scale}
            />
            <div className="space-y-1 min-w-0">
              <h3 className="text-sm font-black text-white">الالتزام بالتسعيرة الرسمية</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                توصيل الدواء بالأجرة المعتمدة دون أي زيادة أو استغلال لحاجة المرضى.
              </p>
            </div>
          </div>

          <div className="group flex items-center gap-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] hover:border-teal-400/35 p-4 transition">
            <Transparent3DAsset
              src="/pledge-heart-3d.jpg"
              alt="أولوية الحالات الإنسانية"
              className="w-16 h-16 shrink-0"
              imgClassName="w-full h-full object-contain group-hover:scale-[1.04]"
              floatClassName="sp-float-slow"
              fallbackIcon={HeartHandshake}
            />
            <div className="space-y-1 min-w-0">
              <h3 className="text-sm font-black text-white">أولوية الحالات الإنسانية</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                الاستجابة السريعة لكبار السن والحالات الطارئة وحفظ خصوصية المريض.
              </p>
            </div>
          </div>

          <div className="group flex items-center gap-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] hover:border-amber-400/35 p-4 transition">
            <Transparent3DAsset
              src="/pledge-medal-3d.jpg"
              alt="حوافز النزاهة والتميز"
              className="w-16 h-16 shrink-0"
              imgClassName="w-full h-full object-contain group-hover:scale-[1.04]"
              floatClassName="sp-float-alt"
              fallbackIcon={Award}
            />
            <div className="space-y-1 min-w-0">
              <h3 className="text-sm font-black text-white">حوافز النزاهة والتميز</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                أولوية استلام الطلبات القريبة وشارة المندوب الموثوق لأصحاب السجل النظيف.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}