'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { BadgeCheck, Send, ShieldCheck, Star } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

const RATED_ORDERS_KEY = 'sp_rated_orders';
const HIGH_TRUST_MIN_RATING = 4.7;

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    '';
  return createBrowserClient(url, key);
}

function getRatedOrdersSet(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(RATED_ORDERS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? new Set(arr.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function markOrderAsRated(orderId: string) {
  if (typeof window === 'undefined' || !orderId) return;
  try {
    const current = getRatedOrdersSet();
    current.add(String(orderId));
    window.localStorage.setItem(RATED_ORDERS_KEY, JSON.stringify(Array.from(current)));
    window.dispatchEvent(new Event('sp_order_rated'));
  } catch {
    // تجاهل
  }
}

/**
 * 1. شارة اسم المندوب + التقييم بالنجوم + شارة "موثق / موصل موثوق جداً" التلقائية
 */
export function CourierVerifiedBadge({
  courierId,
  courierName,
}: {
  courierId: string;
  courierName: string;
}) {
  const { t, dir, lang } = useLanguage();
  const supabase = useMemo(() => getSupabase(), []);
  const [stats, setStats] = useState<{
    average_rating: number;
    total_ratings: number;
    is_verified: boolean;
  } | null>(null);

  const labelFallback = useMemo(() => {
    if (lang === 'tr') {
      return {
        verifiedTooltip: 'Kimliği ve ehliyeti doğrulanmış kurye',
        verifiedBadge: 'Onaylı Kurye',
        highlyTrustedBadge: 'Çok Güvenilir Kurye',
        newCourierBadge: 'Yeni Kurye',
      };
    }
    if (lang === 'en') {
      return {
        verifiedTooltip: 'Identity and license verified courier',
        verifiedBadge: 'Verified Courier',
        highlyTrustedBadge: 'Highly Trusted Courier',
        newCourierBadge: 'New Courier',
      };
    }
    return {
      verifiedTooltip: 'موصل معتمد وموثّق الهوية والترخيص',
      verifiedBadge: 'موصل معتمد',
      highlyTrustedBadge: 'موصل موثوق جداً',
      newCourierBadge: 'موصل جديد',
    };
  }, [lang]);

  const trSafe = useCallback(
    (key: string, fallback: string) => {
      const val = t(key);
      return !val || val === key ? fallback : val;
    },
    [t]
  );

  const fetchReputation = useCallback(async () => {
    if (!courierId) return;

    let avg = 0;
    let count = 0;
    let verified = false;

    try {
      const { data } = await supabase
        .from('courier_reputation')
        .select('average_rating, total_ratings, is_verified')
        .eq('courier_id', courierId)
        .maybeSingle();

      if (data) {
        avg = Number(data.average_rating || 0);
        count = Number(data.total_ratings || 0);
        verified = Boolean(data.is_verified);
      }
    } catch {
      // المتابعة لفحص جدول profiles
    }

    if (count === 0) {
      try {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', courierId)
          .maybeSingle();

        if (profile) {
          const p = profile as Record<string, unknown>;
          avg = Number(p.rating ?? p.average_rating ?? p.avg_rating ?? p.courier_rating ?? 0);
          count = Number(
            p.rating_count ?? p.ratings_count ?? p.total_ratings ?? p.reviews_count ?? 0
          );
          const approval = String(p.approval_status || p.verification_status || '').toLowerCase();
          if (approval === 'approved' || approval === 'verified') {
            verified = true;
          }
        }
      } catch {
        // تجاهل
      }
    }

    try {
      const rawLocal = window.localStorage.getItem('sp_courier_ratings_agg');
      if (rawLocal) {
        const parsed = JSON.parse(rawLocal) as Record<string, { sum: number; count: number }>;
        const localEntry = parsed[courierId];
        if (localEntry && localEntry.count >= count && localEntry.count > 0) {
          count = localEntry.count;
          avg = Number((localEntry.sum / localEntry.count).toFixed(1));
        }
      }
    } catch {
      // تجاهل
    }

    setStats({
      average_rating: avg,
      total_ratings: count,
      is_verified: verified,
    });
  }, [courierId, supabase]);

  useEffect(() => {
    fetchReputation();
    window.addEventListener('sp_courier_rating_updated', fetchReputation);
    window.addEventListener('storage', fetchReputation);
    return () => {
      window.removeEventListener('sp_courier_rating_updated', fetchReputation);
      window.removeEventListener('storage', fetchReputation);
    };
  }, [fetchReputation]);

  const isHighlyTrusted =
    Boolean(stats && stats.total_ratings >= 1 && stats.average_rating >= HIGH_TRUST_MIN_RATING);

  return (
    <div dir={dir} className="inline-flex flex-wrap items-center gap-2">
      <span className="text-sm font-black text-white">{courierName}</span>

      {/* شارة موصل موثوق جداً أو موصل معتمد */}
      {isHighlyTrusted ? (
        <span
          title={trSafe('courRate.verifiedTooltip', labelFallback.verifiedTooltip)}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[11px] font-black shadow-[0_0_14px_rgba(16,185,129,0.25)]"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
          <span>{trSafe('courRate.highlyTrustedBadge', labelFallback.highlyTrustedBadge)}</span>
        </span>
      ) : (
        stats?.is_verified && (
          <span
            title={trSafe('courRate.verifiedTooltip', labelFallback.verifiedTooltip)}
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-[11px] font-black shadow-[0_0_14px_rgba(34,211,238,0.25)]"
          >
            <BadgeCheck className="w-3.5 h-3.5 text-cyan-300" />
            <span>{trSafe('courRate.verifiedBadge', labelFallback.verifiedBadge)}</span>
          </span>
        )
      )}

      {/* عرض متوسط النجوم وعدد التقييمات */}
      {stats && stats.total_ratings > 0 ? (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-200 text-[11px] font-extrabold">
          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
          <span>{stats.average_rating.toFixed(1)}</span>
          <span className="text-slate-400">({stats.total_ratings})</span>
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/[0.04] border border-white/10 text-slate-400 text-[10px] font-bold">
          <span>{trSafe('courRate.newCourierBadge', labelFallback.newCourierBadge)}</span>
        </span>
      )}
    </div>
  );
}

/**
 * 2. بطاقة تقييم المندوب بعد استلام الطلب (تختفي تلقائياً من الواجهة فور إتمام التقييم)
 */
export function RateDeliveryCard({
  orderId,
  courierId,
  courierName,
  patientId,
  onRated,
}: {
  orderId: string;
  courierId: string;
  courierName: string;
  patientId: string;
  onRated?: (rating: number) => void;
}) {
  const { t, dir, lang } = useLanguage();
  const supabase = useMemo(() => getSupabase(), []);

  const [rating, setRating] = useState<number>(5);
  const [hovered, setHovered] = useState<number>(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<boolean>(() =>
    Boolean(orderId && getRatedOrdersSet().has(String(orderId)))
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const trSafe = useCallback(
    (key: string, fallback: string) => {
      const val = t(key);
      return !val || val === key ? fallback : val;
    },
    [t]
  );

  const quickTags = useMemo(() => {
    if (lang === 'tr') {
      return [
        trSafe('courRate.tagFastDelivery', 'Hızlı Teslimat'),
        trSafe('courRate.tagOfficialPricing', 'Resmi Fiyatlandırma'),
        trSafe('courRate.tagKindService', 'Nazik İletişim'),
        trSafe('courRate.tagCarefulHandling', 'Özenli Teslimat'),
      ];
    }
    if (lang === 'en') {
      return [
        trSafe('courRate.tagFastDelivery', 'Fast Delivery'),
        trSafe('courRate.tagOfficialPricing', 'Official Pricing'),
        trSafe('courRate.tagKindService', 'Kind & Polite Service'),
        trSafe('courRate.tagCarefulHandling', 'Careful Handling'),
      ];
    }
    return [
      trSafe('courRate.tagFastDelivery', 'توصيل سريع'),
      trSafe('courRate.tagOfficialPricing', 'التزام بالتسعيرة الرسمية'),
      trSafe('courRate.tagKindService', 'تعامل راقٍ ولطيف'),
      trSafe('courRate.tagCarefulHandling', 'عناية وأمانة بالدواء'),
    ];
  }, [lang, trSafe]);

  useEffect(() => {
    if (!orderId) return;

    if (getRatedOrdersSet().has(String(orderId))) {
      setSubmitted(true);
      return;
    }

    const syncRated = () => {
      if (getRatedOrdersSet().has(String(orderId))) {
        setSubmitted(true);
      }
    };

    window.addEventListener('sp_order_rated', syncRated);
    window.addEventListener('storage', syncRated);

    let active = true;
    (async () => {
      try {
        const { data } = await supabase
          .from('courier_ratings')
          .select('rating')
          .eq('order_id', orderId)
          .maybeSingle();

        if (active && data?.rating) {
          markOrderAsRated(orderId);
          setRating(Number(data.rating));
          setSubmitted(true);
        }
      } catch {
        // تجاهل
      }
    })();

    return () => {
      active = false;
      window.removeEventListener('sp_order_rated', syncRated);
      window.removeEventListener('storage', syncRated);
    };
  }, [orderId, supabase]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId || !courierId || !patientId || submitting) return;

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const { error } = await supabase.from('courier_ratings').insert({
        order_id: orderId,
        courier_id: courierId,
        patient_id: patientId,
        rating,
        tags: selectedTags,
        comment: comment.trim() || null,
      });

      if (error && error.code !== '23505') {
        const fallbackErr =
          lang === 'tr'
            ? 'Değerlendirme gönderilemedi, lütfen tekrar deneyin.'
            : lang === 'en'
              ? 'Failed to submit rating, please try again.'
              : 'تعذر إرسال التقييم، يرجى المحاولة مرة أخرى.';
        setErrorMsg(trSafe('courRate.errSubmitFailed', fallbackErr));
        setSubmitting(false);
        return;
      }

      // تحديث متوسط تقييم الموصل في جدول profiles والتخزين المحلي فوراً
      try {
        const { data: courierProfile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', courierId)
          .maybeSingle();

        const pRow = (courierProfile || {}) as Record<string, unknown>;
        const oldAvg = Number(
          pRow.rating ?? pRow.average_rating ?? pRow.avg_rating ?? pRow.courier_rating ?? 0
        );
        const oldCount = Number(
          pRow.rating_count ?? pRow.ratings_count ?? pRow.total_ratings ?? pRow.reviews_count ?? 0
        );

        let newCount = oldCount + 1;
        let newAvg = Number(((oldAvg * oldCount + rating) / newCount).toFixed(2));

        const { data: allRatings, error: aggErr } = await supabase
          .from('courier_ratings')
          .select('rating')
          .eq('courier_id', courierId);

        if (!aggErr && Array.isArray(allRatings) && allRatings.length > 0) {
          newCount = allRatings.length;
          const totalSum = allRatings.reduce(
            (acc, item) => acc + Number((item as Record<string, unknown>).rating || 0),
            0
          );
          newAvg = Number((totalSum / newCount).toFixed(2));
        }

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
            await supabase.from('profiles').update(profilePayload).eq('id', courierId);
          }
        }

        const rawLocal = window.localStorage.getItem('sp_courier_ratings_agg');
        const parsedLocal: Record<string, { sum: number; count: number }> = rawLocal
          ? JSON.parse(rawLocal)
          : {};
        parsedLocal[courierId] = {
          sum: Number((newAvg * newCount).toFixed(2)),
          count: newCount,
        };
        window.localStorage.setItem('sp_courier_ratings_agg', JSON.stringify(parsedLocal));
        window.dispatchEvent(new Event('sp_courier_rating_updated'));
      } catch {
        // تجاهل
      }

      // إخفاء بطاقة التقييم فوراً وحفظ حالة التقييم لهذا الطلب
      markOrderAsRated(orderId);
      setSubmitted(true);
      onRated?.(rating);
    } finally {
      setSubmitting(false);
    }
  };

  // إخفاء البطاقة وزر التقييم بالكامل من الواجهة بعد إتمام التقييم
  if (submitted) {
    return null;
  }

  const activeStars = hovered || rating;
  const fallbackSubtitle =
    lang === 'tr'
      ? 'Kurye deneyiminiz nasıldı: '
      : lang === 'en'
        ? 'How was your delivery with '
        : 'كيف كانت تجربتك مع المندوب ';
  const rawSubtitle = trSafe('courRate.rateSubtitle', fallbackSubtitle);
  const [subtitleBefore, subtitleAfter] = rawSubtitle.split('{name}');

  return (
    <form
      dir={dir}
      onSubmit={handleSubmit}
      className="rounded-2xl bg-gradient-to-b from-[#091626] to-[#060d18] border border-cyan-400/25 p-5 space-y-4 shadow-xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-white">
            {trSafe(
              'courRate.rateTitle',
              lang === 'tr'
                ? 'Teslimat Deneyimini Değerlendir'
                : lang === 'en'
                  ? 'Rate Delivery Experience'
                  : 'قيّم تجربة التوصيل'
            )}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {subtitleBefore}
            <span className="text-cyan-300 font-bold">{courierName}</span>
            {subtitleAfter}
          </p>
        </div>

        {/* النجوم الخمس التفاعلية */}
        <div className="flex items-center gap-1" dir="ltr">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onMouseEnter={() => setHovered(star)}
              onMouseLeave={() => setHovered(0)}
              onClick={() => setRating(star)}
              className="p-1 transition-transform hover:scale-110 cursor-pointer"
              aria-label={`${star} / 5`}
            >
              <Star
                className={`w-6 h-6 transition-colors ${
                  star <= activeStars
                    ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.45)]'
                    : 'text-slate-600'
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      {/* أوسمة سريعة */}
      <div className="flex flex-wrap gap-2">
        {quickTags.map((tag) => {
          const active = selectedTags.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTag(tag)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition cursor-pointer ${
                active
                  ? 'bg-cyan-500/20 border-cyan-400/55 text-cyan-200'
                  : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              {tag}
            </button>
          );
        })}
      </div>

      <textarea
        rows={2}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder={trSafe(
          'courRate.commentPlaceholder',
          lang === 'tr'
            ? 'Kurye deneyiminiz hakkında kısa bir not ekleyin (isteğe bağlı)...'
            : lang === 'en'
              ? 'Add a short note about your experience (optional)...'
              : 'أضف ملاحظة قصيرة حول تجربتك مع الموصل (اختياري)...'
        )}
        className="w-full rounded-xl bg-[#050b14] border border-white/10 focus:border-cyan-400/50 px-3.5 py-2 text-xs text-white placeholder:text-slate-500 outline-none resize-none"
      />

      {errorMsg && <p className="text-xs text-rose-400 font-bold">{errorMsg}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-l from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 text-xs font-black transition cursor-pointer disabled:opacity-60"
      >
        <Send className="w-3.5 h-3.5" />
        <span>
          {submitting
            ? trSafe(
                'courRate.submittingBtn',
                lang === 'tr' ? 'Gönderiliyor...' : lang === 'en' ? 'Submitting...' : 'جاري الإرسال...'
              )
            : trSafe(
                'courRate.submitBtn',
                lang === 'tr'
                  ? 'Değerlendirmeyi Gönder'
                  : lang === 'en'
                    ? 'Submit Rating'
                    : 'إرسال التقييم'
              )}
        </span>
      </button>
    </form>
  );
}