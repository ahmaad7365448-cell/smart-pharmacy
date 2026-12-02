'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import {
  ArrowRight,
  Pill,
  Building2,
  Sparkles,
  LifeBuoy,
  Send,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  ShieldCheck,
  User,
  Phone,
  Layers,
  BadgeCheck,
  Clock,
} from 'lucide-react';
import { useUserRole } from '@/lib/useUserRole';

const processedContactImageCache = new Map<string, string>();

function extractTokensFromCookies(): { access_token: string; refresh_token: string } | null {
  if (typeof document === 'undefined') return null;
  try {
    const cookies = document.cookie.split(';').map((c) => c.trim());
    const authCookies = cookies
      .filter((c) => /^sb-[^-]+-auth-token(\.\d+)?=/.test(c))
      .sort();

    if (authCookies.length === 0) return null;

    const joined = authCookies
      .map((c) => decodeURIComponent(c.slice(c.indexOf('=') + 1)))
      .join('');

    const raw = joined.startsWith('base64-') ? atob(joined.slice(7)) : joined;
    const parsed = JSON.parse(raw);

    if (parsed?.access_token && parsed?.refresh_token) {
      return { access_token: parsed.access_token, refresh_token: parsed.refresh_token };
    }
    if (Array.isArray(parsed) && parsed[0] && parsed[1]) {
      return { access_token: parsed[0], refresh_token: parsed[1] };
    }
  } catch {
    return null;
  }
  return null;
}

function getAuthenticatedSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    '';
  return createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

/**
 * يحمّل مجسم 3D من مجلد public ويزيل الخلفية الداكنة عبر Canvas ليطفو بشفافية نقية داخل البطاقة
 */
function TransparentMini3DRender({
  basePath,
  alt,
  className = 'w-[70px] h-[56px]',
}: {
  basePath: string;
  alt: string;
  className?: string;
}) {
  const extensions = ['.jpg', '.png', '.webp'];
  const [extIndex, setExtIndex] = useState<number>(0);
  const activeSrc = `${basePath}${extensions[extIndex]}`;

  const [transparentUrl, setTransparentUrl] = useState<string | null>(
    () => processedContactImageCache.get(activeSrc) || null
  );
  const [allFailed, setAllFailed] = useState<boolean>(false);

  useEffect(() => {
    setExtIndex(0);
    setAllFailed(false);
  }, [basePath]);

  useEffect(() => {
    const cached = processedContactImageCache.get(activeSrc);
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
          const pad = 4;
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

        processedContactImageCache.set(activeSrc, finalDataUrl);
        if (!cancelled) {
          setTransparentUrl(finalDataUrl);
        }
      } catch {
        // الإبقاء على العرض عبر mix-blend-screen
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
    return null;
  }

  return (
    <div className={`relative ${className} flex items-center justify-center shrink-0 select-none`}>
      <img
        src={transparentUrl || activeSrc}
        alt={alt}
        className={`w-full h-full object-contain ${
          transparentUrl ? '' : 'mix-blend-screen'
        } drop-shadow-[0_8px_18px_rgba(34,211,238,0.28)] transition-transform duration-300 group-hover:scale-105`}
      />
    </div>
  );
}

type TicketCategory =
  | 'مشكلة في طلب دواء'
  | 'استفسار صيدلية مناوبة'
  | 'تواصل واقتراحات'
  | 'بلاغ تقني';

type TicketPriority = 'عادي' | 'عاجل' | 'حرج';

const CATEGORIES: {
  id: TicketCategory;
  label: string;
  hint: string;
  basePath: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'مشكلة في طلب دواء',
    label: 'مشكلة في طلب دواء',
    hint: 'متابعة التوصيل أو الوصفة',
    basePath: '/contact-cat-order-3d',
    icon: Pill,
  },
  {
    id: 'استفسار صيدلية مناوبة',
    label: 'استفسار صيدلية مناوبة',
    hint: 'الموقع أو ساعات المناوبة',
    basePath: '/contact-cat-pharmacy-3d',
    icon: Building2,
  },
  {
    id: 'تواصل واقتراحات',
    label: 'تواصل واقتراحات',
    hint: 'شراكات ومقترحات تطوير',
    basePath: '/contact-cat-feedback-3d',
    icon: Sparkles,
  },
  {
    id: 'بلاغ تقني',
    label: 'بلاغ تقني',
    hint: 'الحساب أو الإشعارات',
    basePath: '/contact-cat-tech-3d',
    icon: LifeBuoy,
  },
];

const PRIORITIES: {
  id: TicketPriority;
  label: string;
  dotColor: string;
  pillActive: string;
  receiptBadge: string;
}[] = [
  {
    id: 'عادي',
    label: 'عادي',
    dotColor: 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.85)]',
    pillActive:
      'bg-cyan-500/15 text-cyan-200 border-cyan-400/70 shadow-[0_0_20px_rgba(34,211,238,0.16)]',
    receiptBadge: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/35',
  },
  {
    id: 'عاجل',
    label: 'عاجل',
    dotColor: 'bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.85)]',
    pillActive:
      'bg-amber-500/15 text-amber-200 border-amber-400/70 shadow-[0_0_20px_rgba(245,158,11,0.16)]',
    receiptBadge: 'bg-amber-500/15 text-amber-300 border-amber-400/35',
  },
  {
    id: 'حرج',
    label: 'حرج',
    dotColor: 'bg-rose-400 animate-pulse shadow-[0_0_8px_rgba(244,63,94,0.85)]',
    pillActive:
      'bg-rose-500/15 text-rose-200 border-rose-400/70 shadow-[0_0_20px_rgba(244,63,94,0.18)]',
    receiptBadge: 'bg-rose-500/15 text-rose-300 border-rose-400/35',
  },
];

export default function ContactPage() {
  const router = useRouter();
  const supabase = useMemo(() => getAuthenticatedSupabase(), []);
  const { user } = useUserRole();

  const [category, setCategory] = useState<TicketCategory>('مشكلة في طلب دواء');
  const [priority, setPriority] = useState<TicketPriority>('عادي');
  const [fullName, setFullName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedData, setSubmittedData] = useState<{
    ticketId: string;
    category: TicketCategory;
    priority: TicketPriority;
    submittedAt: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (user?.fullName && !fullName) {
      setFullName(user.fullName);
    }
  }, [user, fullName]);

  const checkIsAuthenticated = useCallback(async () => {
    if (user?.id) {
      return { isAuth: true, token: null as string | null };
    }

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session?.user?.id) {
      return { isAuth: true, token: session.access_token || null };
    }

    const tokens = extractTokensFromCookies();
    if (tokens) {
      const { data } = await supabase.auth.setSession(tokens);
      if (data.session?.user?.id) {
        return { isAuth: true, token: data.session.access_token || null };
      }
    }

    return { isAuth: false, token: null as string | null };
  }, [supabase, user]);

  function handleCopyTicket() {
    if (!submittedData?.ticketId || typeof navigator === 'undefined' || !navigator.clipboard) {
      return;
    }
    navigator.clipboard.writeText(submittedData.ticketId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleGoBack() {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    // عند الضغط على إرسال: إذا لم يكن مسجّل الدخول يتم تحويله لصفحة تسجيل الدخول مباشرة
    const { isAuth, token } = await checkIsAuthenticated();
    if (!isAuth) {
      router.push('/login?redirect=/contact');
      return;
    }

    if (!fullName.trim() || !contactInfo.trim() || !message.trim()) {
      setErrorMsg('يرجى تعبئة كافة الحقول المطلوبة قبل الإرسال.');
      return;
    }

    setSubmitting(true);
    const generatedId = `RX-${Math.floor(100000 + Math.random() * 900000)}`;

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch('/api/contact/telegram', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ticketId: generatedId,
          category,
          priority,
          fullName: fullName.trim(),
          name: fullName.trim(),
          contactInfo: contactInfo.trim(),
          contact: contactInfo.trim(),
          message: message.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'تعذر إرسال التذكرة حالياً، يرجى المحاولة مرة أخرى.');
      }

      const now = new Date().toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
      });

      setSubmittedData({
        ticketId: generatedId,
        category,
        priority,
        submittedAt: now,
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'حدث خطأ غير متوقع أثناء الإرسال.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setSubmittedData(null);
    setMessage('');
    setErrorMsg(null);
  }

  const activePriorityStyle =
    PRIORITIES.find((p) => p.id === submittedData?.priority)?.receiptBadge ||
    PRIORITIES[0].receiptBadge;

  return (
    <div dir="rtl" className="relative max-w-[820px] mx-auto py-4 sm:py-8 px-1 space-y-7 sm:space-y-9">
      {/* إضاءة محيطية ناعمة */}
      <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[34rem] h-[22rem] rounded-full bg-cyan-500/[0.08] blur-[120px]" />

      {/* شريط التنقل العلوي */}
      <div className="relative z-10 flex items-center justify-between gap-4 pb-3 border-b border-white/10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-400 hover:text-cyan-300 transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة للرئيسية</span>
        </Link>

        <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/25 text-[11px] font-extrabold text-emerald-300">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
          <span>مركز الدعم نشط 24/7</span>
        </span>
      </div>

      {/* ترويسة الصفحة */}
      <div className="relative z-10 text-center max-w-2xl mx-auto space-y-2.5">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-[11px] font-extrabold text-cyan-300">
          <Layers className="w-3.5 h-3.5" />
          <span>بوابة الدعم والمتابعة • GLOBAL SUPPORT DESK</span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-[2.7rem] font-black text-white tracking-tight leading-tight">
          تواصل مع{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-l from-emerald-300 via-teal-200 to-cyan-300">
            فريق الدعم
          </span>
        </h1>

        <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
          اختر تصنيف رسالتك ومستوى الأولوية ليتم توجيه تذكرتك مباشرة إلى القسم المختص.
        </p>
      </div>

      {/* بطاقة إرسال التذكرة الرئيسية */}
      <div className="relative z-10 rounded-[28px] bg-gradient-to-b from-[#0d1726]/95 via-[#08101c]/96 to-[#050a13]/98 backdrop-blur-2xl border border-white/15 shadow-[0_28px_80px_rgba(0,0,0,0.75)] overflow-hidden">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />

        <div className="p-5 sm:p-8 relative">
          {submittedData ? (
            /* إيصال تأكيد التذكرة بمعايير مؤسسية */
            <div className="py-4 sm:py-6 text-center space-y-6">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-[10px] font-black tracking-widest uppercase text-emerald-300">
                <BadgeCheck className="w-3.5 h-3.5" />
                <span>VERIFIED DISPATCH • تم الإرسال الفوري</span>
              </div>

              <div className="w-16 h-16 rounded-3xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(16,185,129,0.2)]">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div className="space-y-1.5">
                <h2 className="text-2xl font-black text-white">تم تسجيل تذكرتك بنجاح</h2>
                <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                  أُحيل طلبك فوراً إلى وحدة الاستجابة المختصة، وسيتواصل معك الفريق عبر وسيلة التواصل المسجلة.
                </p>
              </div>

              {/* بطاقة بيانات التذكرة المرجعية */}
              <div className="max-w-md mx-auto rounded-2xl border border-white/10 bg-[#050912]/95 divide-y divide-white/[0.08] text-right shadow-inner">
                <div className="flex items-center justify-between px-4 py-3.5">
                  <span className="text-xs text-slate-400 font-bold">الرقم المرجعي للتذكرة</span>
                  <button
                    type="button"
                    onClick={handleCopyTicket}
                    title="نسخ رقم التذكرة"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 text-xs font-black hover:bg-cyan-500/25 transition cursor-pointer"
                  >
                    <span dir="ltr" className="font-mono tracking-wider">
                      {submittedData.ticketId}
                    </span>
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between px-4 py-3.5 text-xs">
                  <span className="text-slate-400 font-bold">القسم المختص</span>
                  <span className="text-white font-extrabold">{submittedData.category}</span>
                </div>

                <div className="flex items-center justify-between px-4 py-3.5 text-xs">
                  <span className="text-slate-400 font-bold">مستوى الأولوية</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-black ${activePriorityStyle}`}
                  >
                    {submittedData.priority}
                  </span>
                </div>

                <div className="flex items-center justify-between px-4 py-3.5 text-xs">
                  <span className="text-slate-400 font-bold">حالة المعالجة</span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-300 font-extrabold">
                    <Clock className="w-3.5 h-3.5" />
                    <span>قيد المراجعة ({submittedData.submittedAt})</span>
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-l from-cyan-400 to-teal-400 text-slate-950 font-black text-xs sm:text-sm hover:brightness-105 transition cursor-pointer"
                >
                  إرسال تذكرة جديدة
                </button>
                <button
                  type="button"
                  onClick={handleGoBack}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 font-extrabold text-xs sm:text-sm transition cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4 text-cyan-400" />
                  <span>الرجوع للخلف</span>
                </button>
              </div>
            </div>
          ) : (
            /* نموذج التذكرة */
            <form onSubmit={handleSubmit} className="space-y-6">
              {errorMsg && (
                <div className="rounded-2xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 flex items-center gap-2.5 text-xs text-rose-200 font-bold">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* 1. تصنيف التذكرة مع المجسمات ثلاثية الأبعاد */}
              <div className="space-y-2.5">
                <label className="block text-xs font-black text-slate-200">
                  تصنيف التذكرة
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {CATEGORIES.map((item) => {
                    const Icon = item.icon;
                    const active = category === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setCategory(item.id)}
                        className={`group flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border text-right transition-all cursor-pointer ${
                          active
                            ? 'bg-gradient-to-l from-cyan-500/16 via-teal-500/10 to-[#081524]/95 border-cyan-400/75 shadow-[0_0_25px_rgba(34,211,238,0.16)]'
                            : 'bg-[#070e19]/90 border-white/[0.09] hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition ${
                              active
                                ? 'bg-teal-500/20 border-teal-400/45 text-teal-300'
                                : 'bg-white/[0.04] border-white/10 text-slate-400 group-hover:text-slate-200'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div
                              className={`text-xs sm:text-[13px] font-black truncate ${
                                active ? 'text-white' : 'text-slate-200 group-hover:text-white'
                              }`}
                            >
                              {item.label}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate mt-0.5">
                              {item.hint}
                            </div>
                          </div>
                        </div>

                        {/* المجسم 3D المفرغ */}
                        <TransparentMini3DRender
                          basePath={item.basePath}
                          alt={item.label}
                          className="w-[70px] h-[56px]"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. مستوى الأولوية */}
              <div className="space-y-2.5">
                <label className="block text-xs font-black text-slate-200">
                  مستوى الأولوية
                </label>
                <div className="grid grid-cols-3 gap-2.5 p-1.5 rounded-2xl bg-[#060c16] border border-white/10">
                  {PRIORITIES.map((item) => {
                    const active = priority === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setPriority(item.id)}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          active
                            ? item.pillActive
                            : 'border-transparent text-slate-400 hover:text-white'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${item.dotColor}`} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. البيانات الشخصية */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-extrabold text-slate-300">
                    الاسم الكامل <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="أدخل اسمك الكامل"
                      className="w-full h-11 bg-[#060c16] border border-white/10 focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/15 rounded-xl px-3.5 pl-10 text-xs sm:text-sm font-bold text-white placeholder:text-slate-500 outline-none transition"
                    />
                    <User className="w-4 h-4 text-slate-500 absolute left-3.5 pointer-events-none" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-extrabold text-slate-300">
                    الهاتف أو البريد للرد <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      required
                      dir="ltr"
                      value={contactInfo}
                      onChange={(e) => setContactInfo(e.target.value)}
                      placeholder="05XX XXX XX XX"
                      className="w-full h-11 bg-[#060c16] border border-white/10 focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/15 rounded-xl px-3.5 pl-10 text-xs sm:text-sm font-mono text-left text-white placeholder:text-slate-500 outline-none transition"
                    />
                    <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* 4. تفاصيل الرسالة */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-slate-300">
                    تفاصيل الرسالة <span className="text-rose-400">*</span>
                  </label>
                  <span dir="ltr" className="text-[11px] font-mono text-slate-500">
                    {message.length} / 3000
                  </span>
                </div>
                <textarea
                  required
                  rows={4}
                  maxLength={3000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="اكتب كافة التفاصيل بوضوح لمساعدتك بأسرع وقت..."
                  className="w-full min-h-[120px] bg-[#060c16] border border-white/10 focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/15 rounded-2xl p-4 text-xs sm:text-sm text-white placeholder:text-slate-500 outline-none resize-y leading-relaxed transition"
                />
              </div>

              {/* زر الإرسال */}
              <div className="relative pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[50px] py-3.5 px-6 rounded-2xl bg-gradient-to-l from-[#6ee7b7] via-[#34d399] to-[#22d3ee] hover:brightness-105 active:scale-[0.99] disabled:opacity-60 text-slate-950 font-black text-sm shadow-[0_14px_38px_rgba(45,212,191,0.32)] flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Send className="w-4 h-4 stroke-[2.4]" />
                  <span>{submitting ? 'جاري إرسال التذكرة...' : 'إرسال التذكرة الآن'}</span>
                </button>

                <Sparkles
                  aria-hidden="true"
                  className="w-5 h-5 text-cyan-200/80 absolute -bottom-2 -right-1 pointer-events-none drop-shadow-[0_0_8px_rgba(34,211,238,0.9)]"
                />
              </div>
            </form>
          )}
        </div>
      </div>

      {/* بطاقات الامتثال والخصوصية المؤسسية */}
      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-3xl bg-[#080e1c]/90 backdrop-blur-2xl border border-white/10 p-5 flex items-start gap-3.5 shadow-lg">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="font-black text-white text-xs sm:text-sm">
              حوكمة وسرية البيانات الطبية
            </div>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-1 leading-relaxed">
              تُعالج كافة التذاكر والبيانات الشخصية وفق بروتوكولات خصوصية مشفّرة ومعتمدة.
            </p>
          </div>
        </div>

        <div className="rounded-3xl bg-[#080e1c]/90 backdrop-blur-2xl border border-white/10 p-5 flex items-start gap-3.5 shadow-lg">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="font-black text-amber-200 text-xs sm:text-sm">
              بروتوكول الحالات الإسعافية
            </div>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-1 leading-relaxed">
              في الحالات الصحية الطارئة، اتصل فوراً برقم الطوارئ الموحد{' '}
              <strong className="text-white">112</strong> قبل إرسال أي تذكرة.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}