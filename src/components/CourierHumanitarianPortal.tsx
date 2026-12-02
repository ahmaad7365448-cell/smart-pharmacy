'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@supabase/supabase-js';
import {
  ShieldCheck,
  Scale,
  HeartHandshake,
  Award,
  Truck,
  MessageSquare,
  Building2,
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  BadgeCheck,
} from 'lucide-react';

interface CourierHumanitarianPortalProps {
  userName?: string;
  userId?: string;
  approvalStatus?: string;
  ordersHref?: string;
  messagesHref?: string;
  pharmaciesHref?: string;
}

interface CourierLiveStats {
  city: string;
  isVerified: boolean;
  completedDeliveries: number;
  activeAvailableOrders: number;
}

function getSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    '';
  return createClient(url, key);
}

const ETHICS_POINTS = [
  {
    icon: Scale,
    title: 'الالتزام بالتسعيرة الرسمية',
    desc: 'توصيل الدواء بالأجرة المعتمدة دون أي زيادة أو استغلال لحاجة المرضى.',
  },
  {
    icon: HeartHandshake,
    title: 'أولوية الحالات الإنسانية',
    desc: 'الاستجابة السريعة لكبار السن والحالات الطارئة وحفظ خصوصية المريض.',
  },
  {
    icon: Award,
    title: 'حوافز النزاهة والتميز',
    desc: 'أولوية استلام الطلبات القريبة وشارة المندوب الموثوق لأصحاب السجل النظيف.',
  },
];

export default function CourierHumanitarianPortal({
  userName = 'مندوبنا المعتمد',
  userId,
  approvalStatus,
  ordersHref = '/requests',
  messagesHref = '/messages',
  pharmaciesHref = '/pharmacies',
}: CourierHumanitarianPortalProps) {
  const supabase = useMemo(() => getSupabaseClient(), []);

  const [stats, setStats] = useState<CourierLiveStats>({
    city: 'Bursa',
    isVerified: approvalStatus === 'approved',
    completedDeliveries: 0,
    activeAvailableOrders: 0,
  });

  const [pledgeAcceptedToday, setPledgeAcceptedToday] = useState(false);

  useEffect(() => {
    if (approvalStatus) {
      setStats((prev) => ({
        ...prev,
        isVerified: approvalStatus === 'approved',
      }));
    }
  }, [approvalStatus]);

  const todayStorageKey = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return `smart_pharmacy_courier_pledge_${userId || 'guest'}_${today}`;
  }, [userId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.localStorage.getItem(todayStorageKey) === 'signed') {
      setPledgeAcceptedToday(true);
    }
  }, [todayStorageKey]);

  const loadCourierMetrics = useCallback(async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const activeUid = userId || session?.user?.id;

      if (!activeUid) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('city, is_verified, verification_status, status')
        .eq('id', activeUid)
        .maybeSingle();

      if (profile) {
        const st = String(
          profile.verification_status || profile.status || ''
        ).toLowerCase();
        const verified =
          profile.is_verified === true ||
          st === 'approved' ||
          st === 'active' ||
          st === 'verified' ||
          approvalStatus === 'approved';

        setStats((prev) => ({
          ...prev,
          city: profile.city || prev.city,
          isVerified: verified,
        }));
      }

      const { count: deliveredCount } = await supabase
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .eq('courier_id', activeUid)
        .in('status', ['delivered', 'completed']);

      const { count: pendingOrdersCount } = await supabase
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .in('status', ['pending', 'searching_courier', 'ready']);

      setStats((prev) => ({
        ...prev,
        completedDeliveries: deliveredCount ?? prev.completedDeliveries,
        activeAvailableOrders: pendingOrdersCount ?? prev.activeAvailableOrders,
      }));
    } catch {
      // الإبقاء على القيم الافتراضية بهدوء
    }
  }, [approvalStatus, supabase, userId]);

  useEffect(() => {
    loadCourierMetrics();
  }, [loadCourierMetrics]);

  function handleSignDailyPledge() {
    setPledgeAcceptedToday(true);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(todayStorageKey, 'signed');
    }
  }

  return (
    <section dir="rtl" className="max-w-6xl mx-auto space-y-6 pb-8">
      {/* =====================================================================
          1. ترويسة ترحيبية خفيفة ومريحة للعين
         ===================================================================== */}
      <div className="rounded-3xl bg-[#080f1d]/90 border border-white/[0.08] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          {/* سطر الحالة الموحد */}
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-400">
            <span className="inline-flex items-center gap-1.5 text-cyan-300">
              <ShieldCheck className="w-4 h-4" />
              <span>فيلق الاستجابة اللوجستية الطبية</span>
            </span>

            <span className="text-white/15">•</span>

            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              <span>{stats.city}</span>
            </span>

            <span className="text-white/15">•</span>

            {stats.isVerified ? (
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <BadgeCheck className="w-3.5 h-3.5" />
                <span>حساب معتمد</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-amber-300">
                <Clock className="w-3.5 h-3.5" />
                <span>قيد المراجعة</span>
              </span>
            )}
          </div>

          {/* الترحيب المباشر */}
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            مرحباً بك، <span className="text-cyan-300">{userName}</span>
          </h1>

          {/* رسالة إنسانية موجزة */}
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            أنت حلقة الوصل الإنسانية بين الصيدلية والمريض؛ ما توصله اليوم هو طمأنينة لأسرة
            تنتظرك، ونعتز بأمانتك والتزامك بعدم استغلال حاجة أي مريض.
          </p>

          {!stats.isVerified && (
            <div className="pt-1 text-xs text-amber-300/90 font-semibold">
              ملاحظة: سيتم تفعيل استقبال الطلبات فور اعتماد وثائقك من الإدارة.
            </div>
          )}
        </div>

        {/* مؤشرات رقمية بسيطة بدون صناديق مزدحمة */}
        <div className="flex items-center gap-6 sm:gap-8 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-r border-white/[0.08] lg:pr-8 shrink-0">
          <div>
            <div className="text-[11px] text-slate-400 font-semibold">طلبات متاحة الآن</div>
            <div className="text-2xl sm:text-3xl font-black text-cyan-300 tabular-nums mt-0.5">
              {stats.activeAvailableOrders}
            </div>
          </div>

          <div className="h-10 w-px bg-white/[0.08]" />

          <div>
            <div className="text-[11px] text-slate-400 font-semibold">مهام منجزة</div>
            <div className="text-2xl sm:text-3xl font-black text-white tabular-nums mt-0.5">
              {stats.completedDeliveries}
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          2. بوابات العمل الأساسية الثلاث (تصميم نظيف وسريع القراءة)
         ===================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          href={ordersHref}
          className="group rounded-3xl bg-[#080f1d]/85 hover:bg-[#0b1528] border border-white/[0.08] hover:border-cyan-400/40 p-6 transition-all flex flex-col justify-between gap-5"
        >
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-400/25 text-cyan-300 flex items-center justify-center">
              <Truck className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-black text-white group-hover:text-cyan-200 transition-colors">
                طلبات التوصيل المتاحة
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                تصفح طلبات الأدوية في ولايتك واقبل المهام القريبة من موقعك.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-cyan-300">
            <span>فتح لوحة الطلبات</span>
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
          </div>
        </Link>

        <Link
          href={messagesHref}
          className="group rounded-3xl bg-[#080f1d]/85 hover:bg-[#0b1528] border border-white/[0.08] hover:border-teal-400/40 p-6 transition-all flex flex-col justify-between gap-5"
        >
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-400/25 text-teal-300 flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-black text-white group-hover:text-teal-200 transition-colors">
                المحادثات المباشرة
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                تواصل مع المرضى بالصوت والموقع لتأكيد الوصفة ونقطة التسليم.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-teal-300">
            <span>فتح المحادثات</span>
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
          </div>
        </Link>

        <Link
          href={pharmaciesHref}
          className="group rounded-3xl bg-[#080f1d]/85 hover:bg-[#0b1528] border border-white/[0.08] hover:border-emerald-400/40 p-6 transition-all flex flex-col justify-between gap-5"
        >
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-400/25 text-emerald-300 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-black text-white group-hover:text-emerald-200 transition-colors">
                الصيدليات المناوبة المفتوحة
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                حدد أقرب صيدلية مناوبة مفتوحة الآن لصرف الوصفة دون تأخير.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-300">
            <span>خريطة الصيدليات</span>
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
          </div>
        </Link>
      </div>

      {/* =====================================================================
          3. ميثاق الأمانة وحوافز النزاهة (مدمج وخفيف بدون تكدس صناديق)
         ===================================================================== */}
      <div className="rounded-3xl bg-[#080f1d]/75 border border-white/[0.08] p-6 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.07] pb-5">
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-black text-white">
              ميثاق الأمانة وعدم الاستغلال
            </h2>
            <p className="text-xs text-slate-400">
              التزامك بالعدل والأمانة يحفظ كرامة المريض ويمنحك أولوية الطلبات ومزايا التميز.
            </p>
          </div>

          {pledgeAcceptedToday ? (
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-xs font-extrabold shrink-0">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>تم توثيق تعهّد الأمانة لليوم</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSignDailyPledge}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-xs font-black transition cursor-pointer shrink-0"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>تأكيد تعهّد الأمانة اليومي</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {ETHICS_POINTS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-white/[0.04] border border-white/[0.08] text-slate-300 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-cyan-300" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-xs sm:text-sm font-black text-white">{item.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}