'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { BadgeCheck, CheckCircle2, Send, Star } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    '';
  return createBrowserClient(url, key);
}

/**
 * 1. شارة اسم المندوب + التقييم بالنجوم + شارة "موثق" التلقائية
 */
export function CourierVerifiedBadge({
  courierId,
  courierName,
}: {
  courierId: string;
  courierName: string;
}) {
  const { t, dir } = useLanguage();
  const supabase = useMemo(() => getSupabase(), []);
  const [stats, setStats] = useState<{
    average_rating: number;
    total_ratings: number;
    is_verified: boolean;
  } | null>(null);

  useEffect(() => {
    if (!courierId) return;
    let active = true;

    supabase
      .from('courier_reputation')
      .select('average_rating, total_ratings, is_verified')
      .eq('courier_id', courierId)
      .maybeSingle()
      .then(({ data }) => {
        if (active && data) {
          setStats({
            average_rating: Number(data.average_rating || 0),
            total_ratings: Number(data.total_ratings || 0),
            is_verified: Boolean(data.is_verified),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [courierId, supabase]);

  return (
    <div dir={dir} className="inline-flex flex-wrap items-center gap-2">
      <span className="text-sm font-black text-white">{courierName}</span>

      {/* شارة موثق التلقائية */}
      {stats?.is_verified && (
        <span
          title={t('courRate.verifiedTooltip')}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-[11px] font-black shadow-[0_0_14px_rgba(34,211,238,0.25)]"
        >
          <BadgeCheck className="w-3.5 h-3.5 text-cyan-300" />
          <span>{t('courRate.verifiedBadge')}</span>
        </span>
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
          <span>{t('courRate.newCourierBadge')}</span>
        </span>
      )}
    </div>
  );
}

/**
 * 2. بطاقة تقييم المندوب بعد استلام الطلب (1 إلى 5 نجوم)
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
  const { t, dir } = useLanguage();
  const supabase = useMemo(() => getSupabase(), []);
  const [rating, setRating] = useState<number>(5);
  const [hovered, setHovered] = useState<number>(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const quickTags = useMemo(
    () => [
      t('courRate.tagFastDelivery'),
      t('courRate.tagOfficialPricing'),
      t('courRate.tagKindService'),
      t('courRate.tagCarefulHandling'),
    ],
    [t]
  );

  useEffect(() => {
    if (!orderId) return;
    supabase
      .from('courier_ratings')
      .select('rating')
      .eq('order_id', orderId)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.rating) {
          setRating(data.rating);
          setSubmitted(true);
        }
      });
  }, [orderId, supabase]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId || !courierId || !patientId) return;

    setSubmitting(true);
    setErrorMsg(null);

    const { error } = await supabase.from('courier_ratings').insert({
      order_id: orderId,
      courier_id: courierId,
      patient_id: patientId,
      rating,
      tags: selectedTags,
      comment: comment.trim() || null,
    });

    setSubmitting(false);

    if (error) {
      if (error.code === '23505') {
        setSubmitted(true);
      } else {
        setErrorMsg(t('courRate.errSubmitFailed'));
      }
      return;
    }

    setSubmitted(true);
    onRated?.(rating);
  };

  if (submitted) {
    return (
      <div
        dir={dir}
        className="rounded-2xl bg-emerald-500/10 border border-emerald-400/35 p-4 flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
          <div>
            <p className="text-xs font-black text-emerald-200">
              {t('courRate.submittedTitle', { name: courierName })}
            </p>
            <p className="text-[11px] text-slate-300/80 mt-0.5">
              {t('courRate.submittedSubtitle')}
            </p>
          </div>
        </div>
        <div
          dir="ltr"
          className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-black"
        >
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
          <span>{rating} / 5</span>
        </div>
      </div>
    );
  }

  const activeStars = hovered || rating;
  const [subtitleBefore, subtitleAfter] = t('courRate.rateSubtitle').split('{name}');

  return (
    <form
      dir={dir}
      onSubmit={handleSubmit}
      className="rounded-2xl bg-gradient-to-b from-[#091626] to-[#060d18] border border-cyan-400/25 p-5 space-y-4 shadow-xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-white">{t('courRate.rateTitle')}</h3>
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
              aria-label={t('courRate.starAriaLabel', { star })}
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
        placeholder={t('courRate.commentPlaceholder')}
        className="w-full rounded-xl bg-[#050b14] border border-white/10 focus:border-cyan-400/50 px-3.5 py-2 text-xs text-white placeholder:text-slate-500 outline-none resize-none"
      />

      {errorMsg && <p className="text-xs text-rose-400 font-bold">{errorMsg}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-l from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 text-xs font-black transition cursor-pointer disabled:opacity-60"
      >
        <Send className="w-3.5 h-3.5" />
        <span>{submitting ? t('courRate.submittingBtn') : t('courRate.submitBtn')}</span>
      </button>
    </form>
  );
}