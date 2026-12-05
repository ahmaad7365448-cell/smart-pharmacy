'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Ban,
  Building2,
  CheckCircle2,
  HeartHandshake,
  Hourglass,
  Loader2,
  MapPin,
  MessageSquare,
  Pill,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  Truck,
  X,
} from 'lucide-react';
import { useUserRole } from '@/lib/useUserRole';
import { CourierVerifiedBadge } from '@/components/CourierRatingSystem';
import { useLanguage } from '@/context/LanguageContext';

// عدد الأيام قبل انتهاء الاشتراك لإظهار زر التنبيه بالتجديد
const RENEWAL_WARNING_DAYS = 3;
// مسار بطاقة اشتراك Shopier في صفحة الحساب
const COURIER_SUBSCRIPTION_HREF = '/account#subscription';
// الحد الأدنى للحصول على شارة "موصل موثوق جداً"
const HIGH_TRUST_MIN_RATING = 4.7;
// مفتاح تتبع الطلبات المُقيَّمة لإخفاء زر التقييم تلقائياً
const RATED_ORDERS_KEY = 'sp_rated_orders';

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

function getRatedOrderIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(RATED_ORDERS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? new Set(arr.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function saveRatedOrderId(orderId: string) {
  if (typeof window === 'undefined' || !orderId) return;
  try {
    const current = getRatedOrderIds();
    current.add(String(orderId));
    window.localStorage.setItem(RATED_ORDERS_KEY, JSON.stringify(Array.from(current)));
    window.dispatchEvent(new Event('sp_order_rated'));
  } catch {
    // تجاهل
  }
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

const RATING_UI_LABELS = {
  ar: {
    modalTitle: 'تقييم تجربة التوصيل والمندوب',
    modalSub: 'تقييمك يُضاف تلقائياً لملف الموصل ويُظهر مدى موثوقيته لبقية طالبي الدواء',
    selectOrderLabel: 'الطلب المكتمل المراد تقييمه',
    selectCourierLabel: 'اختر الموصل الذي قام بالتوصيل',
    courierAssignedLabel: 'الموصل المسؤول عن توصيل طلبك',
    starsPrompt: 'كم نجمة تمنح هذا الموصل؟',
    starLabels: ['سيء جداً', 'مقبول', 'جيد', 'ممتاز', 'استثنائي وموثوق جداً'],
    quickTags: [
      'سرعة فائقة في التوصيل',
      'التزام تام بالتسعيرة الرسمية',
      'تعامل راقٍ ومحترم',
      'دقة وأمانة في تسليم الدواء',
    ],
    commentPlaceholder: 'أضف ملاحظة قصيرة حول تجربتك مع الموصل (اختياري)...',
    submitBtn: 'إرسال التقييم وتحديث ملف الموصل',
    submittingBtn: 'جاري حفظ التقييم...',
    successToast: (name: string, stars: number) =>
      `تم إرسال تقييمك (${stars} نجوم) للموصل ${name} وتحديث ترتيبه العام بنجاح.`,
    noCourierWarning: 'يرجى اختيار الموصل أولاً لإتمام التقييم.',
    trustedBadge: 'موصل موثوق جداً',
    verifiedCourierBadge: 'موصل معتمد',
    newCourierBadge: 'موصل جديد',
    rankBadge: (rank: number, total: number) => `المركز #${rank} من ${total} موصلين`,
    reviewsCount: (count: number) => (count === 1 ? 'تقييم واحد' : `${count} تقييمات`),
    noReviewsYet: 'بانتظار أول تقييم',
    leaderboardBadge: 'مؤشر الثقة والشفافية',
    leaderboardTitle: 'تصنيف الموصلين الموثوقين وتقييماتهم',
    leaderboardSub:
      'تقييمات حقيقية من طالبي الدواء تُحدَّث تلقائياً؛ الموصلون الأعلى تقييماً يحصلون على شارة «موصل موثوق جداً»',
    yourRankTitle: 'تقييمك وترتيبك بين الموصلين',
  },
  en: {
    modalTitle: 'Rate Your Delivery Experience',
    modalSub: 'Your rating automatically updates the courier profile and public trust score',
    selectOrderLabel: 'Completed Order to Rate',
    selectCourierLabel: 'Select the Courier Who Delivered',
    courierAssignedLabel: 'Courier Assigned to Your Order',
    starsPrompt: 'How many stars do you give this courier?',
    starLabels: ['Poor', 'Fair', 'Good', 'Great', 'Exceptional & Highly Trusted'],
    quickTags: [
      'Very fast delivery',
      'Official pharmacy pricing',
      'Polite & respectful',
      'Safe & accurate handling',
    ],
    commentPlaceholder: 'Add a short note about your experience (optional)...',
    submitBtn: 'Submit Rating & Update Courier',
    submittingBtn: 'Saving rating...',
    successToast: (name: string, stars: number) =>
      `Your ${stars}-star rating for ${name} has been recorded and published.`,
    noCourierWarning: 'Please select a courier to submit your rating.',
    trustedBadge: 'Highly Trusted Courier',
    verifiedCourierBadge: 'Verified Courier',
    newCourierBadge: 'New Courier',
    rankBadge: (rank: number, total: number) => `Rank #${rank} of ${total} couriers`,
    reviewsCount: (count: number) => (count === 1 ? '1 review' : `${count} reviews`),
    noReviewsYet: 'No reviews yet',
    leaderboardBadge: 'Trust & Transparency Index',
    leaderboardTitle: 'Trusted Couriers Leaderboard & Ratings',
    leaderboardSub:
      'Live patient ratings updated automatically; top-rated couriers earn the "Highly Trusted Courier" badge',
    yourRankTitle: 'Your Rating & Rank Among Couriers',
  },
  tr: {
    modalTitle: 'Teslimat Deneyimini Değerlendir',
    modalSub: 'Puanınız otomatik olarak kurye profiline işlenir ve güven derecesini günceller',
    selectOrderLabel: 'Değerlendirilecek Tamamlanan Sipariş',
    selectCourierLabel: 'Teslimatı Yapan Kuryeyi Seçin',
    courierAssignedLabel: 'Siparişinizi Teslim Eden Kurye',
    starsPrompt: 'Bu kuryeye kaç yıldız veriyorsunuz?',
    starLabels: ['Çok Kötü', 'Orta', 'İyi', 'Çok İyi', 'Mükemmel ve Çok Güvenilir'],
    quickTags: [
      'Çok hızlı teslimat',
      'Resmi eczane fiyatına tam uyum',
      'Saygılı ve nazik iletişim',
      'Güvenli ve eksiksiz teslimat',
    ],
    commentPlaceholder: 'Kurye deneyiminiz hakkında kısa bir not ekleyin (isteğe bağlı)...',
    submitBtn: 'Puanı Gönder ve Kuryeyi Güncelle',
    submittingBtn: 'Kaydediliyor...',
    successToast: (name: string, stars: number) =>
      `${name} adlı kuryeye verdiğiniz ${stars} yıldızlı puan kaydedildi ve sıralaması güncellendi.`,
    noCourierWarning: 'Puan göndermek için lütfen bir kurye seçin.',
    trustedBadge: 'Çok Güvenilir Kurye',
    verifiedCourierBadge: 'Onaylı Kurye',
    newCourierBadge: 'Yeni Kurye',
    rankBadge: (rank: number, total: number) => `${total} kurye arasında #${rank}. sıra`,
    reviewsCount: (count: number) => `${count} değerlendirme`,
    noReviewsYet: 'Henüz değerlendirme yok',
    leaderboardBadge: 'Güven ve Şeffaflık Endeksi',
    leaderboardTitle: 'Güvenilir Kuryeler Sıralaması ve Puanları',
    leaderboardSub:
      'Hastalardan gelen gerçek puanlar otomatik güncellenir; yüksek puanlı kuryeler «Çok Güvenilir Kurye» rozeti alır',
    yourRankTitle: 'Kuryeler Arasındaki Puanınız ve Sıranız',
  },
} as const;

type PointerOffset = {
  x: number;
  y: number;
};

type CourierLeaderboardItem = {
  id: string;
  fullName: string;
  avatarUrl: string;
  city: string;
  rating: number;
  ratingCount: number;
  rank: number;
  isHighlyTrusted: boolean;
};

type CompletedOrderItem = {
  id: string;
  tableName: string;
  courierId: string | null;
  courierName: string;
  summary: string;
  existingRating: number;
  rawRow: Record<string, unknown>;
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
  const { dir, isRTL, t, lang } = useLanguage();
  const rLabels = RATING_UI_LABELS[lang === 'tr' ? 'tr' : lang === 'en' ? 'en' : 'ar'];

  const normalizedRole = String(role || 'guest').toLowerCase();
  const isLoggedIn = !loading && Boolean(user) && normalizedRole !== 'guest';
  const isAdmin = normalizedRole === 'admin' || normalizedRole === 'super_admin';
  const isCourier = normalizedRole === 'courier';

  const [approvalStatus, setApprovalStatus] = useState<string>('pending');
  const [availableCount, setAvailableCount] = useState<number>(0);
  const [completedCount, setCompletedCount] = useState<number>(0);
  const [subscriptionExpiresAt, setSubscriptionExpiresAt] = useState<string | null>(null);
  const [checkingSubscription, setCheckingSubscription] = useState<boolean>(true);

  // حالات التقييم التلقائي وتصنيف الموصلين الموثوقين
  const [couriersLeaderboard, setCouriersLeaderboard] = useState<CourierLeaderboardItem[]>([]);
  const [completedOrders, setCompletedOrders] = useState<CompletedOrderItem[]>([]);
  const [ratedIds, setRatedIds] = useState<string[]>([]);
  const [ratingModalOpen, setRatingModalOpen] = useState<boolean>(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [manualCourierId, setManualCourierId] = useState<string>('');
  const [selectedStars, setSelectedStars] = useState<number>(5);
  const [hoveredStar, setHoveredStar] = useState<number>(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [ratingComment, setRatingComment] = useState<string>('');
  const [submittingRating, setSubmittingRating] = useState<boolean>(false);
  const [ratingWarning, setRatingWarning] = useState<string | null>(null);
  const [ratingToast, setRatingToast] = useState<string | null>(null);

  const heroParallax = useCardParallax();
  const deliveryParallax = useCardParallax();
  const chatParallax = useCardParallax();
  const pharmacyParallax = useCardParallax();
  const pledgeParallax = useCardParallax();

  const isApprovedCourier = isCourier && approvalStatus === 'approved';
  const isPendingCourier = isCourier && !isAdmin && !isApprovedCourier;

  // مزامنة الطلبات المُقيَّمة لإخفاء زر التقييم تلقائياً
  useEffect(() => {
    const syncRated = () => setRatedIds(Array.from(getRatedOrderIds()));
    syncRated();
    window.addEventListener('sp_order_rated', syncRated);
    window.addEventListener('storage', syncRated);
    return () => {
      window.removeEventListener('sp_order_rated', syncRated);
      window.removeEventListener('storage', syncRated);
    };
  }, []);

  const unratedOrders = useMemo(() => {
    const ratedSet = new Set(ratedIds);
    return completedOrders.filter((ord) => !ord.existingRating && !ratedSet.has(ord.id));
  }, [completedOrders, ratedIds]);

  // جلب قائمة الموصلين وتصنيفهم وتقييماتهم العلنية
  const loadCouriersLeaderboard = useCallback(async () => {
    try {
      const { data: profilesData, error: profilesErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'courier')
        .limit(150);

      if (profilesErr || !Array.isArray(profilesData)) return [];

      // محاولة جلب سجل التقييمات التفصيلي لحساب المتوسط بدقة فورية
      const ratingAggMap = new Map<string, { sum: number; count: number }>();
      try {
        const { data: ratingsRows, error: ratingsErr } = await supabase
          .from('courier_ratings')
          .select('courier_id, rating')
          .limit(1000);

        if (!ratingsErr && Array.isArray(ratingsRows)) {
          for (const r of ratingsRows as Array<Record<string, unknown>>) {
            const cid = String(r.courier_id || '');
            const val = Number(r.rating || 0);
            if (cid && val > 0) {
              const prev = ratingAggMap.get(cid) || { sum: 0, count: 0 };
              ratingAggMap.set(cid, { sum: prev.sum + val, count: prev.count + 1 });
            }
          }
        }
      } catch {
        // الاعتماد على أعمدة التقييم في profiles عند عدم توفر الجدول
      }

      // دمج التقييمات المحلية الفورية إن وجدت
      let localRatingsStore: Record<string, { sum: number; count: number }> = {};
      try {
        const rawLocal = window.localStorage.getItem('sp_courier_ratings_agg');
        if (rawLocal) localRatingsStore = JSON.parse(rawLocal);
      } catch {
        // تجاهل
      }

      const parsedCouriers: Omit<CourierLeaderboardItem, 'rank'>[] = [];

      for (const row of profilesData as Array<Record<string, unknown>>) {
        const id = String(row.id || '');
        if (!id) continue;

        const rawApproval = String(
          row.approval_status || row.verification_status || row.courier_status || 'approved'
        )
          .trim()
          .toLowerCase();

        if (rawApproval === 'rejected' || rawApproval === 'banned' || rawApproval === 'suspended') {
          continue;
        }

        const profileAvg = Number(
          row.rating ?? row.average_rating ?? row.avg_rating ?? row.courier_rating ?? 0
        );
        const profileCount = Number(
          row.rating_count ?? row.ratings_count ?? row.total_ratings ?? row.reviews_count ?? 0
        );

        const dbAgg = ratingAggMap.get(id);
        const localAgg = localRatingsStore[id];

        let finalRating = profileAvg;
        let finalCount = profileCount;

        if (dbAgg && dbAgg.count >= finalCount) {
          finalCount = dbAgg.count;
          finalRating = Number((dbAgg.sum / dbAgg.count).toFixed(2));
        }

        if (localAgg && localAgg.count > finalCount) {
          finalCount = localAgg.count;
          finalRating = Number((localAgg.sum / localAgg.count).toFixed(2));
        }

        parsedCouriers.push({
          id,
          fullName: String(row.full_name || row.name || 'مندوب معتمد'),
          avatarUrl: String(row.avatar_url || ''),
          city: String(row.city || row.default_city || 'Bursa'),
          rating: finalRating > 0 ? Number(finalRating.toFixed(1)) : 0,
          ratingCount: finalCount,
          isHighlyTrusted: finalRating >= HIGH_TRUST_MIN_RATING && finalCount >= 1,
        });
      }

      // ترتيب الموصلين من الأعلى تقييماً إلى الأقل
      parsedCouriers.sort((a, b) => {
        if (b.rating !== a.rating) return b.rating - a.rating;
        return b.ratingCount - a.ratingCount;
      });

      const rankedList: CourierLeaderboardItem[] = parsedCouriers.map((item, idx) => ({
        ...item,
        rank: idx + 1,
      }));

      setCouriersLeaderboard(rankedList);
      return rankedList;
    } catch {
      return [];
    }
  }, [supabase]);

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

  const loadLiveStats = useCallback(
    async (courierList: CourierLeaderboardItem[]) => {
      if (!user || isPendingCourier) {
        setAvailableCount(0);
        setCompletedCount(0);
        setCompletedOrders([]);
        return;
      }

      const courierMap = new Map(courierList.map((c) => [c.id, c]));

      try {
        for (const tableName of CANDIDATE_TABLES) {
          const { data, error } = await supabase.from(tableName).select('*').limit(200);

          if (!error && Array.isArray(data)) {
            let available = 0;
            let completed = 0;
            const userCompletedList: CompletedOrderItem[] = [];

            data.forEach((row: Record<string, unknown>) => {
              const s = String(row.status || '').toLowerCase();
              const isDone =
                s === 'completed' || s === 'delivered' || s === 'done' || s === 'تم التسليم';

              const ownerId = String(
                row.user_id || row.patient_id || row.customer_id || row.created_by || ''
              );

              if (!isCourier && !isAdmin && ownerId && ownerId !== user.id) {
                return;
              }

              if (isDone) {
                completed += 1;

                if (!isCourier && !isAdmin) {
                  const rawCid =
                    row.courier_id ??
                    row.assigned_courier_id ??
                    row.delivery_courier_id ??
                    row.driver_id ??
                    row.accepted_by ??
                    null;

                  const cid: string | null =
                    rawCid !== null && rawCid !== undefined && String(rawCid).trim() !== ''
                      ? String(rawCid).trim()
                      : null;

                  const matchedCourier = cid ? courierMap.get(cid) : undefined;
                  const cName =
                    matchedCourier?.fullName ||
                    String(row.courier_name || row.driver_name || 'مندوب التوصيل');

                  const summaryText = String(
                    row.medication_name ||
                      row.medicine_name ||
                      row.title ||
                      row.notes ||
                      row.description ||
                      `طلب دواء #${String(row.id || '').slice(0, 6)}`
                  );

                  const existingRating = Number(
                    row.courier_rating || row.delivery_rating || row.rating || 0
                  );

                  const orderIdStr = String(row.id || Math.random());
                  if (existingRating > 0) {
                    saveRatedOrderId(orderIdStr);
                  }

                  userCompletedList.push({
                    id: orderIdStr,
                    tableName,
                    courierId: cid,
                    courierName: cName,
                    summary: summaryText,
                    existingRating,
                    rawRow: row,
                  });
                }
              } else {
                available += 1;
              }
            });

            setAvailableCount(available);
            setCompletedCount(completed);
            setCompletedOrders(userCompletedList);

            const currentRated = getRatedOrderIds();
            const unratedList = userCompletedList.filter(
              (o) => !o.existingRating && !currentRated.has(o.id)
            );
            if (unratedList.length > 0) {
              const defaultOrder = unratedList[0];
              setSelectedOrderId(defaultOrder.id);
              if (!defaultOrder.courierId && courierList.length > 0) {
                setManualCourierId(courierList[0].id);
              }
            }
            break;
          }
        }
      } catch {
        // الحفاظ على القيم الافتراضية
      }
    },
    [supabase, user, isCourier, isAdmin, isPendingCourier]
  );

  useEffect(() => {
    if (loading) return;
    let mounted = true;
    (async () => {
      const list = await loadCouriersLeaderboard();
      if (mounted && user) {
        await loadLiveStats(list);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [loading, user, loadCouriersLeaderboard, loadLiveStats]);

  const activeOrderForRating = useMemo(() => {
    if (unratedOrders.length === 0) return null;
    return unratedOrders.find((o) => o.id === selectedOrderId) || unratedOrders[0];
  }, [unratedOrders, selectedOrderId]);

  const targetCourierForRating = useMemo(() => {
    const cid = activeOrderForRating?.courierId || manualCourierId;
    if (!cid) return null;
    return (
      couriersLeaderboard.find((c) => c.id === cid) || {
        id: cid,
        fullName: activeOrderForRating?.courierName || 'مندوب معتمد',
        avatarUrl: '',
        city: 'Bursa',
        rating: 0,
        ratingCount: 0,
        rank: couriersLeaderboard.length + 1,
        isHighlyTrusted: false,
      }
    );
  }, [activeOrderForRating, manualCourierId, couriersLeaderboard]);

  const currentCourierOwnStats = useMemo(() => {
    if (!user || !isCourier) return null;
    return couriersLeaderboard.find((c) => c.id === user.id) || null;
  }, [user, isCourier, couriersLeaderboard]);

  function toggleQuickTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  }

  async function handleSubmitCourierRating(e: React.FormEvent) {
    e.preventDefault();
    if (!user || submittingRating) return;

    const targetCourierId = activeOrderForRating?.courierId || manualCourierId;
    if (!targetCourierId) {
      setRatingWarning(rLabels.noCourierWarning);
      return;
    }

    setSubmittingRating(true);
    setRatingWarning(null);

    const combinedNotes = [...selectedTags, ratingComment.trim()].filter(Boolean).join(' • ');

    try {
      // 1. تسجيل التقييم في جدول courier_ratings (إن وجد)
      try {
        await supabase.from('courier_ratings').insert({
          order_id: activeOrderForRating?.id || null,
          courier_id: targetCourierId,
          patient_id: user.id,
          request_id: activeOrderForRating?.id || null,
          rating: selectedStars,
          comment: combinedNotes || null,
        });
      } catch {
        // المتابعة لتحديث ملف الموصل مباشرة
      }

      // 2. جلب بيانات الموصل الحالية وحساب متوسط التقييم الجديد بدقة
      const { data: courierProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', targetCourierId)
        .maybeSingle();

      const pRow = (courierProfile || {}) as Record<string, unknown>;
      const oldAvg = Number(
        pRow.rating ?? pRow.average_rating ?? pRow.avg_rating ?? pRow.courier_rating ?? 0
      );
      const oldCount = Number(
        pRow.rating_count ?? pRow.ratings_count ?? pRow.total_ratings ?? pRow.reviews_count ?? 0
      );

      let newCount = oldCount + 1;
      let newAvg = Number(((oldAvg * oldCount + selectedStars) / newCount).toFixed(2));

      // التحقق من وجود سجلات في courier_ratings لحساب المتوسط الدقيق
      try {
        const { data: allCourierRatings, error: aggErr } = await supabase
          .from('courier_ratings')
          .select('rating')
          .eq('courier_id', targetCourierId);

        if (!aggErr && Array.isArray(allCourierRatings) && allCourierRatings.length > 0) {
          newCount = allCourierRatings.length;
          const totalSum = allCourierRatings.reduce(
            (acc, item) => acc + Number((item as Record<string, unknown>).rating || 0),
            0
          );
          newAvg = Number((totalSum / newCount).toFixed(2));
        }
      } catch {
        // الاعتماد على الحساب التراكمي أعلاه
      }

      // 3. تحديث أعمدة التقييم المتوفرة في جدول profiles للموصل تلقائياً
      if (courierProfile) {
        const profilePayload: Record<string, unknown> = {};
        if ('rating' in pRow) profilePayload.rating = newAvg;
        if ('average_rating' in pRow) profilePayload.average_rating = newAvg;
        if ('avg_rating' in pRow) profilePayload.avg_rating = newAvg;
        if ('courier_rating' in pRow) profilePayload.courier_rating = newAvg;
        if ('rating_count' in pRow) profilePayload.rating_count = newCount;
        if ('ratings_count' in pRow) profilePayload.ratings_count = newCount;
        if ('total_ratings' in pRow) profilePayload.total_ratings = newCount;
        if ('reviews_count' in pRow) profilePayload.reviews_count = newCount;
        if ('is_trusted' in pRow) profilePayload.is_trusted = newAvg >= HIGH_TRUST_MIN_RATING;
        if ('is_highly_trusted' in pRow) {
          profilePayload.is_highly_trusted = newAvg >= HIGH_TRUST_MIN_RATING;
        }

        if (Object.keys(profilePayload).length > 0) {
          await supabase.from('profiles').update(profilePayload).eq('id', targetCourierId);
        }
      }

      // 4. حفظ التقييم على سجل الطلب نفسه إن وجدت الأعمدة
      if (activeOrderForRating) {
        const orderRow = activeOrderForRating.rawRow;
        const orderPayload: Record<string, unknown> = {};
        if ('courier_rating' in orderRow) orderPayload.courier_rating = selectedStars;
        if ('delivery_rating' in orderRow) orderPayload.delivery_rating = selectedStars;
        if ('rating' in orderRow) orderPayload.rating = selectedStars;
        if ('rating_comment' in orderRow) orderPayload.rating_comment = combinedNotes;
        if ('rated_at' in orderRow) orderPayload.rated_at = new Date().toISOString();

        if (Object.keys(orderPayload).length > 0) {
          await supabase
            .from(activeOrderForRating.tableName)
            .update(orderPayload)
            .eq('id', activeOrderForRating.id);
        }

        // إخفاء زر التقييم تلقائياً لهذا الطلب
        saveRatedOrderId(activeOrderForRating.id);
        setRatedIds((prev) => Array.from(new Set([...prev, activeOrderForRating.id])));
      }

      // 5. تحديث التخزين المحلي المتزامن لضمان ظهور التقييم فوراً في كل الصفحات
      try {
        const rawLocal = window.localStorage.getItem('sp_courier_ratings_agg');
        const parsedLocal: Record<string, { sum: number; count: number }> = rawLocal
          ? JSON.parse(rawLocal)
          : {};
        parsedLocal[targetCourierId] = {
          sum: Number((newAvg * newCount).toFixed(2)),
          count: newCount,
        };
        window.localStorage.setItem('sp_courier_ratings_agg', JSON.stringify(parsedLocal));
        window.dispatchEvent(new Event('sp_courier_rating_updated'));
      } catch {
        // تجاهل
      }

      const updatedList = await loadCouriersLeaderboard();
      await loadLiveStats(updatedList);

      const ratedName =
        targetCourierForRating?.fullName || activeOrderForRating?.courierName || 'الموصل';
      setRatingToast(rLabels.successToast(ratedName, selectedStars));
      setRatingModalOpen(false);
      setSelectedTags([]);
      setRatingComment('');
      setTimeout(() => setRatingToast(null), 6000);
    } finally {
      setSubmittingRating(false);
    }
  }

  const heroBoxTitle = isAdmin
    ? t('hub.heroAdmin')
    : isCourier
      ? isApprovedCourier
        ? t('hub.heroCourierApproved')
        : t('hub.heroCourierPending')
      : t('hub.heroPatient');

  const divisionTitle = isAdmin
    ? t('hub.divAdmin')
    : isCourier
      ? isApprovedCourier
        ? t('hub.divCourierApproved')
        : t('hub.divCourierPending')
      : t('hub.divPatient');

  const userCity = (user as unknown as { city?: string })?.city || 'Bursa';
  const displayName = user?.fullName || t('hub.guestName');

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

  const ForwardArrow = isRTL ? ArrowLeft : ArrowRight;

  return (
    <div dir={dir} className="space-y-12 pb-12">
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

      {/* إشعار نجاح إرسال التقييم التلقائي */}
      {ratingToast && (
        <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/45 px-5 py-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm font-black text-emerald-200 shadow-xl">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{ratingToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setRatingToast(null)}
            className="p-1 rounded-lg text-emerald-300 hover:bg-emerald-500/20 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* نافذة التقييم التلقائي للموصل عند الضغط على "قيّم تجربة التوصيل" */}
      {ratingModalOpen && (
        <div
          onClick={() => !submittingRating && setRatingModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[#0a111f] border border-amber-400/35 shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 bg-gradient-to-l from-amber-500/15 via-cyan-500/10 to-transparent border-b border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400/40 text-amber-300 flex items-center justify-center">
                  <Star className="w-5 h-5 fill-amber-400" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-white">
                    {rLabels.modalTitle}
                  </h3>
                  <p className="text-[11px] text-slate-400">{rLabels.modalSub}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !submittingRating && setRatingModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-800/80 text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitCourierRating} className="p-6 space-y-5">
              {/* اختيار الطلب المكتمل غير المُقيَّم */}
              {unratedOrders.length > 1 && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-300">
                    {rLabels.selectOrderLabel}
                  </label>
                  <select
                    value={activeOrderForRating?.id || ''}
                    onChange={(e) => setSelectedOrderId(e.target.value)}
                    className="w-full bg-[#060b15] border border-slate-800 focus:border-amber-400 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-white outline-none"
                  >
                    {unratedOrders.map((ord) => (
                      <option key={ord.id} value={ord.id} className="bg-slate-900 text-white">
                        {ord.summary} — {ord.courierName}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* بطاقة الموصل المرتبط تلقائياً بالطلب */}
              {activeOrderForRating?.courierId && targetCourierForRating ? (
                <div className="rounded-2xl bg-[#060b15] border border-cyan-500/25 p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300 font-black text-sm shrink-0 overflow-hidden">
                      {targetCourierForRating.avatarUrl ? (
                        <img
                          src={targetCourierForRating.avatarUrl}
                          alt={targetCourierForRating.fullName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Truck className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold text-cyan-400 block">
                        {rLabels.courierAssignedLabel}
                      </span>
                      <p className="text-sm font-black text-white truncate">
                        {targetCourierForRating.fullName}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        {targetCourierForRating.ratingCount > 0 ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            <span>{targetCourierForRating.rating.toFixed(1)}</span>
                            <span className="text-slate-500">
                              ({rLabels.reviewsCount(targetCourierForRating.ratingCount)})
                            </span>
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400">{rLabels.noReviewsYet}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {targetCourierForRating.isHighlyTrusted && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[10px] font-black shrink-0">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{rLabels.trustedBadge}</span>
                    </span>
                  )}
                </div>
              ) : (
                couriersLeaderboard.length > 0 && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-300">
                      {rLabels.selectCourierLabel}
                    </label>
                    <select
                      value={manualCourierId}
                      onChange={(e) => setManualCourierId(e.target.value)}
                      className="w-full bg-[#060b15] border border-slate-800 focus:border-amber-400 rounded-2xl px-3.5 py-3 text-xs font-bold text-white outline-none"
                    >
                      {couriersLeaderboard.map((c) => (
                        <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                          {c.fullName} ({c.city}) —{' '}
                          {c.ratingCount > 0 ? `${c.rating.toFixed(1)} ★` : rLabels.newCourierBadge}
                        </option>
                      ))}
                    </select>
                  </div>
                )
              )}

              {/* اختيار النجوم التفاعلي */}
              <div className="rounded-2xl bg-[#060b15] border border-white/10 p-4 text-center space-y-2.5">
                <p className="text-xs font-bold text-slate-300">{rLabels.starsPrompt}</p>
                <div dir="ltr" className="flex items-center justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((starNum) => {
                    const active = (hoveredStar || selectedStars) >= starNum;
                    return (
                      <button
                        key={starNum}
                        type="button"
                        onMouseEnter={() => setHoveredStar(starNum)}
                        onMouseLeave={() => setHoveredStar(0)}
                        onClick={() => setSelectedStars(starNum)}
                        className="p-1.5 rounded-xl transition-transform hover:scale-115 active:scale-95 cursor-pointer"
                      >
                        <Star
                          className={`w-8 h-8 transition-colors ${
                            active
                              ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.5)]'
                              : 'text-slate-600'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs font-black text-amber-300">
                  {rLabels.starLabels[(hoveredStar || selectedStars) - 1]}
                </p>
              </div>

              {/* وسوم الإشادة السريعة */}
              <div className="flex flex-wrap gap-2">
                {rLabels.quickTags.map((tag) => {
                  const isPicked = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleQuickTag(tag)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                        isPicked
                          ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                          : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>

              {/* ملاحظة اختيارية */}
              <textarea
                rows={2}
                value={ratingComment}
                onChange={(e) => setRatingComment(e.target.value)}
                placeholder={rLabels.commentPlaceholder}
                className="w-full bg-[#060b15] border border-slate-800 focus:border-amber-400 rounded-2xl p-3 text-xs text-white placeholder:text-slate-500 outline-none resize-none"
              />

              {ratingWarning && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs font-bold text-rose-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{ratingWarning}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submittingRating}
                className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-l from-amber-400 via-yellow-400 to-teal-300 hover:opacity-95 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition cursor-pointer disabled:opacity-60"
              >
                {submittingRating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{rLabels.submittingBtn}</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>{rLabels.submitBtn}</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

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
              <span>{t('brand.name')}</span>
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
                    <span>{t('hub.welcomeBack')}</span>
                    <CourierVerifiedBadge courierId={user.id} courierName={displayName} />
                  </div>
                ) : (
                  <>
                    <span>{t('hub.welcomeBack')} </span>
                    <span className="text-cyan-300">{displayName}</span>
                  </>
                )
              ) : (
                <>
                  <span>{t('hub.welcomeTo')} </span>
                  <span className="text-cyan-300">{t('hub.smartSystem')}</span>
                </>
              )}
            </div>

            {/* شريط ترتيب المندوب وتقييمه الخاص ليرى مستواه بين الموصلين */}
            {isLoggedIn && isCourier && currentCourierOwnStats && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-black">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span>
                    {currentCourierOwnStats.ratingCount > 0
                      ? `${currentCourierOwnStats.rating.toFixed(1)} (${rLabels.reviewsCount(currentCourierOwnStats.ratingCount)})`
                      : rLabels.noReviewsYet}
                  </span>
                </span>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 text-xs font-black">
                  <Trophy className="w-3.5 h-3.5 text-cyan-300" />
                  <span>
                    {rLabels.rankBadge(currentCourierOwnStats.rank, couriersLeaderboard.length)}
                  </span>
                </span>

                {currentCourierOwnStats.isHighlyTrusted && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-black shadow-[0_0_18px_rgba(16,185,129,0.2)]">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                    <span>{rLabels.trustedBadge}</span>
                  </span>
                )}
              </div>
            )}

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
                      <span>{t('hub.statusRejected')}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/45 text-amber-200 text-[11px] font-black">
                      <Hourglass className="w-3.5 h-3.5 animate-pulse" />
                      <span>{t('hub.statusPending')}</span>
                    </span>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 text-[11px] font-black">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{t('hub.statusVerified')}</span>
                  </span>
                )
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/45 text-cyan-200 text-[11px] font-black">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t('hub.status247')}</span>
                </span>
              )}

              {/* زر قيّم تجربة التوصيل: يختفي تلقائياً من الواجهة بعد إتمام التقييم */}
              {isLoggedIn && !isCourier && unratedOrders.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setRatingWarning(null);
                    setRatingModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 active:scale-95 border border-amber-400/55 text-amber-200 text-[11px] font-black shadow-[0_0_20px_rgba(245,158,11,0.2)] transition cursor-pointer"
                >
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span>{t('hub.rateCourier')}</span>
                </button>
              )}
            </div>

            <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed max-w-xl">
              {isPendingCourier
                ? t('hub.descPending')
                : isCourier || isAdmin
                  ? t('hub.descCourier')
                  : t('hub.descPatient')}
            </p>

            <div className="w-full max-w-md grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-2xl bg-[#091322]/90 border border-white/10 hover:border-emerald-400/35 px-4 py-3 flex flex-col justify-between transition">
                <span className="text-xs font-extrabold text-slate-300">
                  {isCourier || isAdmin
                    ? t('hub.statCompletedCourier')
                    : t('hub.statCompletedPatient')}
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
                    ? t('hub.statPendingTitle')
                    : isCourier || isAdmin
                      ? t('hub.statAvailableCourier')
                      : t('hub.statAvailablePatient')}
                </span>
                <span className="text-2xl sm:text-3xl font-black text-cyan-300 mt-1">
                  {isPendingCourier ? t('hub.statPendingValue') : availableCount}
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
                alt={t('brand.name')}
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
            className={`absolute -top-12 ${isRTL ? 'left-3' : 'right-3'} w-36 h-24 pointer-events-none z-20`}
          >
            <Transparent3DAsset
              src="/float-drone-3d.jpg"
              fallbackSrc="/card-delivery-3d.jpg"
              alt={t('hub.card1TitleCourier')}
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
                ? t('hub.card1TitlePending')
                : isCourier || isAdmin
                  ? t('hub.card1TitleCourier')
                  : t('hub.card1TitlePatient')}
            </h2>

            <p className="text-xs text-slate-300/85 leading-relaxed min-h-[38px]">
              {isPendingCourier
                ? t('hub.card1DescPending')
                : isCourier || isAdmin
                  ? t('hub.card1DescCourier')
                  : t('hub.card1DescPatient')}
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
              alt={t('hub.card1TitlePatient')}
              className="w-full h-44 sm:h-48"
              imgClassName="w-full h-full object-contain group-hover:scale-[1.02]"
              floatClassName="sp-float-slow"
              fallbackIcon={Truck}
            />
          </ParallaxDepthLayer>

          <div className="relative z-10 pt-1">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-black text-cyan-300 transition-transform ${
                isRTL ? 'group-hover:translate-x-[-3px]' : 'group-hover:translate-x-[3px]'
              }`}
            >
              <span>{isPendingCourier ? t('hub.card1CtaPending') : t('hub.card1CtaOpen')}</span>
              <ForwardArrow className="w-4 h-4" />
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
            className={`absolute -top-12 ${isRTL ? 'left-4' : 'right-4'} w-36 h-24 pointer-events-none z-20`}
          >
            <Transparent3DAsset
              src="/float-chat-3d.jpg"
              fallbackSrc="/card-chat-3d.jpg"
              alt={t('hub.card2Title')}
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

            <h2 className="text-lg sm:text-xl font-black text-white pt-1">{t('hub.card2Title')}</h2>

            <p className="text-xs text-slate-300/85 leading-relaxed min-h-[38px]">
              {t('hub.card2Desc')}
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
              alt={t('hub.card2Title')}
              className="w-full h-44 sm:h-48"
              imgClassName="w-full h-full object-contain group-hover:scale-[1.02]"
              floatClassName="sp-float-slow"
              fallbackIcon={MessageSquare}
            />
          </ParallaxDepthLayer>

          <div className="relative z-10 pt-1">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-black text-teal-300 transition-transform ${
                isRTL ? 'group-hover:translate-x-[-3px]' : 'group-hover:translate-x-[3px]'
              }`}
            >
              <span>{t('hub.card2Cta')}</span>
              <ForwardArrow className="w-4 h-4" />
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

            <h2 className="text-lg sm:text-xl font-black text-white pt-1">{t('hub.card3Title')}</h2>

            <p className="text-xs text-slate-300/85 leading-relaxed min-h-[38px]">
              {t('hub.card3Desc')}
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
              alt={t('hub.card3Title')}
              className="w-full h-44 sm:h-48"
              imgClassName="w-full h-full object-contain group-hover:scale-[1.02]"
              floatClassName="sp-float-alt"
              fallbackIcon={Building2}
            />
          </ParallaxDepthLayer>

          <div className="relative z-10 pt-1">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-black text-emerald-300 transition-transform ${
                isRTL ? 'group-hover:translate-x-[-3px]' : 'group-hover:translate-x-[3px]'
              }`}
            >
              <span>{t('hub.card3Cta')}</span>
              <ForwardArrow className="w-4 h-4" />
            </span>
          </div>
        </Link>
      </section>

      {/* =========================================================
          3. تصنيف الموصلين الموثوقين وتقييماتهم العلنية
         ========================================================= */}
      {couriersLeaderboard.length > 0 && (
        <section className="rounded-[26px] bg-gradient-to-b from-[#091423] to-[#060c16] border border-amber-400/25 p-6 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.7)] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-amber-300">
                <Trophy className="w-3.5 h-3.5" />
                <span>{rLabels.leaderboardBadge}</span>
              </span>
              <h2 className="text-lg sm:text-xl font-black text-white">
                {rLabels.leaderboardTitle}
              </h2>
              <p className="text-xs text-slate-400">{rLabels.leaderboardSub}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {couriersLeaderboard.slice(0, 6).map((courier) => {
              const isMe = user?.id === courier.id;
              return (
                <div
                  key={courier.id}
                  className={`rounded-2xl p-4 border transition flex flex-col justify-between gap-3 ${
                    courier.isHighlyTrusted
                      ? 'bg-gradient-to-b from-emerald-500/[0.08] to-[#070e1b] border-emerald-400/35'
                      : isMe
                        ? 'bg-cyan-500/[0.08] border-cyan-400/40'
                        : 'bg-[#070e1b]/90 border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-11 h-11 rounded-full bg-slate-800 border border-white/15 flex items-center justify-center text-cyan-300 font-black text-sm shrink-0 overflow-hidden">
                        {courier.avatarUrl ? (
                          <img
                            src={courier.avatarUrl}
                            alt={courier.fullName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span>{courier.fullName.slice(0, 2).toUpperCase()}</span>
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-sm font-black text-white truncate">
                            {courier.fullName}
                          </h3>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                          <MapPin className="w-3 h-3 text-cyan-400" />
                          <span>{courier.city}</span>
                        </span>
                      </div>
                    </div>

                    <span
                      dir="ltr"
                      className={`px-2.5 py-1 rounded-xl text-xs font-black shrink-0 ${
                        courier.rank === 1
                          ? 'bg-amber-500/20 border border-amber-400/45 text-amber-300'
                          : 'bg-slate-800 border border-white/10 text-slate-300'
                      }`}
                    >
                      #{courier.rank}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06] text-xs">
                    <div className="flex items-center gap-1.5 font-black text-amber-300">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      <span>
                        {courier.ratingCount > 0 ? courier.rating.toFixed(1) : '—'}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400">
                        ({courier.ratingCount > 0
                          ? rLabels.reviewsCount(courier.ratingCount)
                          : rLabels.noReviewsYet})
                      </span>
                    </div>

                    {courier.isHighlyTrusted ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/45 text-emerald-300 text-[10px] font-black">
                        <ShieldCheck className="w-3 h-3" />
                        <span>{rLabels.trustedBadge}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-cyan-300 text-[10px] font-bold">
                        <span>{rLabels.verifiedCourierBadge}</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* =========================================================
          4. قسم ميثاق الأمانة وعدم الاستغلال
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
            alt={t('hub.pledgeTitle')}
            className="w-full h-full"
            imgClassName="w-full h-full object-contain"
            floatClassName="sp-float-slow"
            hideFallback
          />
        </ParallaxDepthLayer>

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white">{t('hub.pledgeTitle')}</h2>
            <p className="text-xs text-slate-400 mt-1">
              {isLoggedIn && isCourier ? t('hub.pledgeSubCourier') : t('hub.pledgeSubPatient')}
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
                      ? t('hub.subExpiringToday')
                      : t('hub.subExpiringDays').replace(
                          '{days}',
                          String(subscriptionAlertState.daysLeft)
                        )}
                  </span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-amber-300" />
                  <span>{t('hub.subConfirmPledge')}</span>
                </>
              )}
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="group flex items-center gap-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] hover:border-cyan-400/35 p-4 transition">
            <Transparent3DAsset
              src="/pledge-scale-3d.jpg"
              alt={t('hub.pledge1Title')}
              className="w-16 h-16 shrink-0"
              imgClassName="w-full h-full object-contain group-hover:scale-[1.04]"
              floatClassName="sp-float-alt"
              fallbackIcon={Scale}
            />
            <div className="space-y-1 min-w-0">
              <h3 className="text-sm font-black text-white">{t('hub.pledge1Title')}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{t('hub.pledge1Desc')}</p>
            </div>
          </div>

          <div className="group flex items-center gap-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] hover:border-teal-400/35 p-4 transition">
            <Transparent3DAsset
              src="/pledge-heart-3d.jpg"
              alt={t('hub.pledge2Title')}
              className="w-16 h-16 shrink-0"
              imgClassName="w-full h-full object-contain group-hover:scale-[1.04]"
              floatClassName="sp-float-slow"
              fallbackIcon={HeartHandshake}
            />
            <div className="space-y-1 min-w-0">
              <h3 className="text-sm font-black text-white">{t('hub.pledge2Title')}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{t('hub.pledge2Desc')}</p>
            </div>
          </div>

          <div className="group flex items-center gap-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] hover:border-amber-400/35 p-4 transition">
            <Transparent3DAsset
              src="/pledge-medal-3d.jpg"
              alt={t('hub.pledge3Title')}
              className="w-16 h-16 shrink-0"
              imgClassName="w-full h-full object-contain group-hover:scale-[1.04]"
              floatClassName="sp-float-alt"
              fallbackIcon={Award}
            />
            <div className="space-y-1 min-w-0">
              <h3 className="text-sm font-black text-white">{t('hub.pledge3Title')}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{t('hub.pledge3Desc')}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}