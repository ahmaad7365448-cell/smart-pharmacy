'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Pill,
  MapPin,
  Clock,
  CheckCircle2,
  Truck,
  MessageSquare,
  LayoutGrid,
  List,
  Sparkles,
  Activity,
  Phone,
  FileText,
  RefreshCw,
  Navigation,
  ShieldCheck,
  AlertCircle,
  Image as ImageIcon,
  ExternalLink,
  Archive,
} from 'lucide-react';
import { CourierVerifiedBadge } from '@/components/CourierRatingSystem';
import type { NormalizedRequest } from '@/types/delivery';

const WEEKLY_CHART_DATA = [
  { label: 'السبت', barA: 28, barB: 16 },
  { label: 'الأحد', barA: 36, barB: 22 },
  { label: 'الإثنين', barA: 32, barB: 20 },
  { label: 'الثلاثاء', barA: 56, barB: 34 },
  { label: 'الأربعاء', barA: 72, barB: 44 },
  { label: 'الخميس', barA: 64, barB: 42 },
];

interface CourierDeliveryViewProps {
  isAdmin: boolean;
  requests: NormalizedRequest[];
  loadingData: boolean;
  refreshing: boolean;
  actionLoadingId: string | null;
  errorMsg: string | null;
  badgeRefreshKey: number;
  onRefresh: () => void;
  onAcceptDelivery: (requestId: string) => void;
  onCompleteDelivery: (requestId: string) => void;
}

export default function CourierDeliveryView({
  isAdmin,
  requests,
  loadingData,
  refreshing,
  actionLoadingId,
  errorMsg,
  badgeRefreshKey,
  onRefresh,
  onAcceptDelivery,
  onCompleteDelivery,
}: CourierDeliveryViewProps) {
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [statusFilter, setStatusFilter] = useState<
    'active' | 'pending' | 'in_progress' | 'completed'
  >('active');

  const normalizeStatus = (raw: string) => {
    const s = String(raw || '').toLowerCase();
    if (
      s === 'completed' ||
      s === 'delivered' ||
      s === 'done' ||
      s === 'تم التسليم' ||
      s === 'مكتمل'
    ) {
      return 'completed';
    }
    if (
      s === 'accepted' ||
      s === 'in_progress' ||
      s === 'in_delivery' ||
      s === 'assigned' ||
      s === 'on_way' ||
      s === 'قيد التوصيل'
    ) {
      return 'in_progress';
    }
    return 'pending';
  };

  const stats = useMemo(() => {
    let completed = 0;
    let inProgress = 0;
    let pending = 0;

    requests.forEach((req) => {
      const bucket = normalizeStatus(req.status);
      if (bucket === 'completed') completed += 1;
      else if (bucket === 'in_progress') inProgress += 1;
      else pending += 1;
    });

    return {
      activeCount: pending + inProgress,
      total: requests.length,
      completed,
      inProgress,
      pending,
    };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    if (statusFilter === 'active') {
      return requests.filter((req) => normalizeStatus(req.status) !== 'completed');
    }
    return requests.filter((req) => normalizeStatus(req.status) === statusFilter);
  }, [requests, statusFilter]);

  function formatTimeAgo(isoDate: string) {
    try {
      const diffMins = Math.max(1, Math.floor((Date.now() - new Date(isoDate).getTime()) / 60000));
      if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
      const hours = Math.floor(diffMins / 60);
      if (hours < 24) return `منذ ${hours} ساعة`;
      return new Date(isoDate).toLocaleDateString('ar-EG');
    } catch {
      return 'الآن';
    }
  }

  return (
    <div dir="rtl" className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-300 hover:text-cyan-300 transition"
        >
          <ArrowRight className="w-4 h-4 text-cyan-400" />
          <span>العودة للرئيسية</span>
        </Link>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-bold text-slate-200 transition cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${refreshing ? 'animate-spin' : ''}`} />
          <span>تحديث مباشر للرحلات</span>
        </button>
      </div>

      {/* بنر الموصل / الدليفري */}
      <section className="relative overflow-hidden rounded-[28px] border border-cyan-400/25 bg-gradient-to-l from-[#091625] via-[#0b1f2e] to-[#07131e] shadow-[0_20px_60px_rgba(0,0,0,0.65)]">
        <div className="absolute inset-y-0 left-0 w-full lg:w-[54%] pointer-events-none">
          <img
            src="https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=1200&q=80"
            alt="منظومة التوصيل الدوائي الذكي"
            className="w-full h-full object-cover opacity-45 mix-blend-luminosity scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#091625]/70 to-[#091625]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#091625] via-transparent to-[#091625]/40" />
        </div>

        <div className="relative z-10 px-6 py-7 sm:px-9 sm:py-9 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-[11px] font-black text-cyan-200">
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
              <span>
                {isAdmin
                  ? 'غرفة العمليات والمراقبة المركزية'
                  : 'لوحة التحكم الميدانية للمناديب المعتمدين'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-black text-white tracking-tight leading-tight">
              لوحة إدارة الرحلات والتوصيل الدوائي
            </h1>

            <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed">
              تُعرض هنا الطلبات السارية فقط؛ وفور تأكيد التسليم يُنقل الطلب تلقائياً إلى أرشيف «تم التسليم».
            </p>

            <div
              dir="ltr"
              className="pt-0.5 text-[10px] sm:text-[11px] font-bold tracking-[0.16em] text-cyan-300/75 uppercase"
            >
              COURIER FLEET DISPATCH &amp; ANALYTICS BOARD
            </div>
          </div>

          <div className="flex flex-wrap lg:flex-col items-start lg:items-end gap-2.5 shrink-0">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#06111d]/85 backdrop-blur-md border border-cyan-400/40 text-xs font-black text-cyan-200 shadow-lg">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>مزامنة حية للطلبات • 24/7</span>
            </span>

            <span
              dir="ltr"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-cyan-500/15 border border-cyan-400/30 text-[11px] font-black text-cyan-300"
            >
              E-REÇETE VERIFIED
            </span>
          </div>
        </div>
      </section>

      {/* القسم المزدوج للمندوب: جدول الرحلات + تحليلات الأداء */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 space-y-4">
          <div className="rounded-[26px] bg-gradient-to-b from-[#0b1523]/95 to-[#070e18]/95 border border-white/10 shadow-2xl overflow-hidden">
            <div className="px-5 py-5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-white">
                  {statusFilter === 'completed'
                    ? 'أرشيف الطلبات التي تم تسليمها'
                    : 'جدول طلبات التوصيل السارية والجديدة'}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {statusFilter === 'completed'
                    ? 'سجل كامل بجميع الطلبات المكتملة والمسلّمة بنجاح'
                    : 'اقبل الطلبات القريبة منك وأكّد التسليم ليتم نقلها تلقائياً للأرشيف'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 bg-[#050a12] border border-white/10 rounded-xl p-1">
                  {[
                    { id: 'active', label: 'السارية', count: stats.activeCount },
                    { id: 'pending', label: 'قيد الانتظار', count: stats.pending },
                    { id: 'in_progress', label: 'قيد التوصيل', count: stats.inProgress },
                    { id: 'completed', label: 'تم التسليم', count: stats.completed },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id as typeof statusFilter)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-black transition cursor-pointer ${
                        statusFilter === tab.id
                          ? tab.id === 'completed'
                            ? 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-200'
                            : 'bg-cyan-500/25 border border-cyan-400/50 text-cyan-200'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {tab.id === 'completed' && <Archive className="w-3 h-3" />}
                      <span>{tab.label}</span>
                      <span className="px-1.5 py-0.2 rounded-md bg-white/[0.06] text-[10px]">
                        {tab.count}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 bg-[#050a12] border border-white/10 rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('table')}
                    title="عرض جدولي"
                    className={`p-2 rounded-lg transition cursor-pointer ${
                      viewMode === 'table'
                        ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-400/40'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('cards')}
                    title="عرض بطاقات"
                    className={`p-2 rounded-lg transition cursor-pointer ${
                      viewMode === 'cards'
                        ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-400/40'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5">
              {errorMsg && (
                <div className="mb-4 p-3.5 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-xs font-bold text-rose-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {loadingData ? (
                <div className="space-y-3 py-6">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-16 rounded-2xl bg-white/[0.03] border border-white/[0.06] animate-pulse"
                    />
                  ))}
                </div>
              ) : filteredRequests.length === 0 ? (
                <div className="py-12 px-4 text-center space-y-3">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 flex items-center justify-center">
                    {statusFilter === 'completed' ? (
                      <Archive className="w-7 h-7 text-emerald-300" />
                    ) : (
                      <Truck className="w-7 h-7" />
                    )}
                  </div>
                  <div className="text-sm font-black text-white">
                    {statusFilter === 'completed'
                      ? 'لا توجد طلبات في أرشيف تم التسليم بعد'
                      : 'لا توجد طلبات سارية في الوقت الحالي'}
                  </div>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    {statusFilter === 'completed'
                      ? 'أي طلب تقوم بتأكيد تسليمه سيُحفظ هنا تلقائياً للرجوع إليه.'
                      : 'جميع الطلبات الحالية مكتملة. يمكنك استعراضها من زر «تم التسليم» بالأعلى أو بالأسفل.'}
                  </p>
                </div>
              ) : viewMode === 'table' ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-separate border-spacing-y-2.5">
                    <thead>
                      <tr className="text-[11px] font-black text-slate-400">
                        <th className="pb-1 px-3">الصيدلية والطلب</th>
                        <th className="pb-1 px-3">الطالب والعنوان</th>
                        <th className="pb-1 px-3">الحالة</th>
                        <th className="pb-1 px-3">التوقيت</th>
                        <th className="pb-1 px-3 text-left">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRequests.map((req) => {
                        const bucket = normalizeStatus(req.status);
                        const isRowBusy = actionLoadingId === req.id;

                        return (
                          <tr
                            key={req.id}
                            className="bg-gradient-to-l from-[#102630]/85 via-[#0d1d29]/90 to-[#0a1522]/95 hover:from-[#13303d] transition shadow-md"
                          >
                            <td className="py-3.5 px-3.5 rounded-r-2xl border-y border-r border-cyan-400/15">
                              <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center shrink-0 mt-0.5">
                                  <Pill className="w-5 h-5" />
                                </div>
                                <div className="min-w-0 space-y-1">
                                  <div className="text-xs sm:text-sm font-black text-white truncate max-w-[200px]">
                                    {req.pharmacyName}
                                  </div>
                                  <div className="text-[11px] text-cyan-300/85 font-bold truncate max-w-[200px]">
                                    {req.medicationName}
                                  </div>

                                  {(req.prescriptionImageUrl || req.medicationImageUrl) && (
                                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                      {req.prescriptionImageUrl && (
                                        <a
                                          href={req.prescriptionImageUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-[10px] font-black text-cyan-200 transition"
                                        >
                                          <FileText className="w-3 h-3" />
                                          <span>صورة مرفقة 1</span>
                                          <ExternalLink className="w-2.5 h-2.5" />
                                        </a>
                                      )}
                                      {req.medicationImageUrl && (
                                        <a
                                          href={req.medicationImageUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 border border-teal-400/35 text-[10px] font-black text-teal-200 transition"
                                        >
                                          <ImageIcon className="w-3 h-3" />
                                          <span>صورة مرفقة 2</span>
                                          <ExternalLink className="w-2.5 h-2.5" />
                                        </a>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-3 border-y border-cyan-400/15">
                              <div className="space-y-1.5">
                                <div className="flex items-start gap-2.5">
                                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-400 to-teal-400 text-slate-950 font-black text-xs flex items-center justify-center shrink-0 mt-0.5">
                                    {req.patientName.trim().charAt(0)}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-xs font-extrabold text-white truncate max-w-[180px]">
                                      {req.patientName}
                                    </div>
                                    <div className="text-[10px] text-cyan-300 flex items-center gap-1 truncate max-w-[180px]">
                                      <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                                      <span>
                                        {req.district ? `${req.city} - ${req.district}` : req.city}
                                      </span>
                                    </div>
                                    {req.deliveryAddress && (
                                      <div className="text-[10px] text-slate-300/90 truncate max-w-[180px]">
                                        {req.deliveryAddress}
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {req.courierId && (
                                  <div className="pt-1 border-t border-white/[0.06]">
                                    <CourierVerifiedBadge
                                      key={`${req.courierId}-${badgeRefreshKey}`}
                                      courierId={req.courierId}
                                      courierName={req.courierName}
                                    />
                                  </div>
                                )}
                              </div>
                            </td>

                            <td className="py-3.5 px-3 border-y border-cyan-400/15">
                              {bucket === 'completed' ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 text-[11px] font-black whitespace-nowrap">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>تم التسليم</span>
                                </span>
                              ) : bucket === 'in_progress' ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/45 text-amber-300 text-[11px] font-black whitespace-nowrap">
                                  <Truck className="w-3.5 h-3.5" />
                                  <span>قيد التوصيل</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/20 border border-sky-400/45 text-sky-300 text-[11px] font-black whitespace-nowrap">
                                  <Clock className="w-3.5 h-3.5" />
                                  <span>قيد الانتظار</span>
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 px-3 border-y border-cyan-400/15">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 text-[11px] font-extrabold whitespace-nowrap">
                                {formatTimeAgo(req.createdAt)}
                              </span>
                            </td>

                            <td className="py-3.5 px-3.5 rounded-l-2xl border-y border-l border-cyan-400/15">
                              <div className="flex items-center justify-end gap-2">
                                {bucket === 'pending' && (
                                  <button
                                    type="button"
                                    disabled={isRowBusy}
                                    onClick={() => onAcceptDelivery(req.id)}
                                    className="px-3 py-1.5 rounded-xl bg-gradient-to-l from-cyan-400 to-teal-400 text-slate-950 text-[11px] font-black hover:opacity-95 transition whitespace-nowrap cursor-pointer"
                                  >
                                    {isRowBusy ? 'جاري القبول...' : 'قبول الرحلة'}
                                  </button>
                                )}

                                {bucket === 'in_progress' && (
                                  <button
                                    type="button"
                                    disabled={isRowBusy}
                                    onClick={() => onCompleteDelivery(req.id)}
                                    className="px-3 py-1.5 rounded-xl bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 text-[11px] font-black transition whitespace-nowrap cursor-pointer"
                                  >
                                    {isRowBusy ? 'جاري التأكيد...' : 'تأكيد التسليم'}
                                  </button>
                                )}

                                {req.patientPhone && (
                                  <a
                                    href={`tel:${req.patientPhone}`}
                                    title="اتصال هاتفي بالطالب"
                                    className="p-2 rounded-xl bg-white/[0.06] hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-400/40 text-emerald-300 transition"
                                  >
                                    <Phone className="w-4 h-4" />
                                  </a>
                                )}

                                <Link
                                  href={`/messages?requestId=${encodeURIComponent(req.id)}`}
                                  title="فتح المحادثة المباشرة"
                                  className="p-2 rounded-xl bg-white/[0.06] hover:bg-cyan-500/20 border border-white/10 hover:border-cyan-400/40 text-cyan-300 transition"
                                >
                                  <MessageSquare className="w-4 h-4" />
                                </Link>

                                {req.deliveryAddress && (
                                  <a
                                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                      `${req.deliveryAddress} ${req.district} ${req.city}`
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="فتح المسار على الخريطة"
                                    className="p-2 rounded-xl bg-white/[0.06] hover:bg-sky-500/20 border border-white/10 hover:border-sky-400/40 text-sky-300 transition"
                                  >
                                    <Navigation className="w-4 h-4" />
                                  </a>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredRequests.map((req) => {
                    const bucket = normalizeStatus(req.status);
                    const isRowBusy = actionLoadingId === req.id;

                    return (
                      <div
                        key={req.id}
                        className="rounded-2xl bg-gradient-to-br from-[#0f212e] to-[#08111c] border border-cyan-400/20 p-4 space-y-3.5 shadow-lg"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center shrink-0">
                              <Pill className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-black text-white truncate">
                                {req.medicationName}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate">
                                {req.pharmacyName}
                              </div>
                            </div>
                          </div>

                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 border ${
                              bucket === 'completed'
                                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                                : bucket === 'in_progress'
                                  ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                                  : 'bg-sky-500/20 border-sky-400/40 text-sky-300'
                            }`}
                          >
                            {bucket === 'completed'
                              ? 'تم التسليم'
                              : bucket === 'in_progress'
                                ? 'قيد التوصيل'
                                : 'قيد الانتظار'}
                          </span>
                        </div>

                        {(req.prescriptionImageUrl || req.medicationImageUrl) && (
                          <div className="grid grid-cols-2 gap-2">
                            {req.prescriptionImageUrl && (
                              <a
                                href={req.prescriptionImageUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group relative rounded-xl overflow-hidden border border-cyan-400/30 bg-black/40 block"
                              >
                                <img
                                  src={req.prescriptionImageUrl}
                                  alt="صورة مرفقة 1"
                                  className="w-full h-24 object-cover group-hover:scale-105 transition"
                                />
                                <span className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-md bg-black/75 text-[10px] font-black text-cyan-200">
                                  صورة 1
                                </span>
                              </a>
                            )}
                            {req.medicationImageUrl && (
                              <a
                                href={req.medicationImageUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group relative rounded-xl overflow-hidden border border-teal-400/30 bg-black/40 block"
                              >
                                <img
                                  src={req.medicationImageUrl}
                                  alt="صورة مرفقة 2"
                                  className="w-full h-24 object-cover group-hover:scale-105 transition"
                                />
                                <span className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-md bg-black/75 text-[10px] font-black text-teal-200">
                                  صورة 2
                                </span>
                              </a>
                            )}
                          </div>
                        )}

                        <div className="space-y-2 text-xs text-slate-300 bg-black/25 rounded-xl p-3 border border-white/5">
                          <div className="font-bold text-white">{req.patientName}</div>
                          <div className="flex items-start gap-2">
                            <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                            <span>
                              {req.district ? `${req.city} - ${req.district}: ` : ''}
                              {req.deliveryAddress}
                            </span>
                          </div>
                          {req.patientPhone && (
                            <div className="flex items-center gap-2">
                              <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <a href={`tel:${req.patientPhone}`} dir="ltr" className="underline">
                                {req.patientPhone}
                              </a>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <span className="text-[11px] text-slate-400">
                            {formatTimeAgo(req.createdAt)}
                          </span>

                          <div className="flex items-center gap-2">
                            {bucket === 'pending' && (
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => onAcceptDelivery(req.id)}
                                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-l from-cyan-400 to-teal-400 text-slate-950 text-xs font-black cursor-pointer"
                              >
                                قبول الرحلة
                              </button>
                            )}

                            {bucket === 'in_progress' && (
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => onCompleteDelivery(req.id)}
                                className="px-3.5 py-1.5 rounded-xl bg-emerald-500/25 border border-emerald-400/45 text-emerald-200 text-xs font-black cursor-pointer"
                              >
                                تأكيد التسليم
                              </button>
                            )}

                            <Link
                              href={`/messages?requestId=${encodeURIComponent(req.id)}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-cyan-500/20 border border-white/10 text-xs font-bold text-cyan-200"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>محادثة</span>
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* شريط المؤشرات الأربعة أسفل الجدول للوصول السريع والفلترة */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`group flex items-center justify-between px-4 py-3.5 rounded-2xl border backdrop-blur-xl transition cursor-pointer ${
                statusFilter === 'active'
                  ? 'bg-gradient-to-l from-cyan-500/25 to-[#0a1624] border-cyan-400/60 shadow-[0_0_25px_rgba(34,211,238,0.2)]'
                  : 'bg-gradient-to-l from-[#0e262e]/90 to-[#09121e]/95 border-white/10 hover:border-cyan-400/40'
              }`}
            >
              <span className="text-xs sm:text-sm font-black text-white">الطلبات السارية</span>
              <span className="min-w-[46px] h-8 px-2.5 rounded-full bg-cyan-500/25 border border-cyan-400/50 text-cyan-200 text-xs font-black flex items-center justify-center shadow-inner">
                {stats.activeCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === 'pending' ? 'active' : 'pending')}
              className={`group flex items-center justify-between px-4 py-3.5 rounded-2xl border backdrop-blur-xl transition cursor-pointer ${
                statusFilter === 'pending'
                  ? 'bg-gradient-to-l from-sky-500/20 to-[#0a1624] border-sky-400/60 shadow-[0_0_25px_rgba(56,189,248,0.18)]'
                  : 'bg-gradient-to-l from-[#101c2d]/90 to-[#09121e]/95 border-white/10 hover:border-sky-400/40'
              }`}
            >
              <span className="text-xs sm:text-sm font-black text-white">قيد الانتظار</span>
              <span className="min-w-[46px] h-8 px-2.5 rounded-full bg-sky-500/20 border border-sky-400/45 text-sky-300 text-xs font-black flex items-center justify-center shadow-inner">
                {stats.pending}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                setStatusFilter(statusFilter === 'in_progress' ? 'active' : 'in_progress')
              }
              className={`group flex items-center justify-between px-4 py-3.5 rounded-2xl border backdrop-blur-xl transition cursor-pointer ${
                statusFilter === 'in_progress'
                  ? 'bg-gradient-to-l from-amber-500/20 to-[#0a1624] border-amber-400/60 shadow-[0_0_25px_rgba(245,158,11,0.18)]'
                  : 'bg-gradient-to-l from-[#121d2b]/90 to-[#09121e]/95 border-white/10 hover:border-amber-400/40'
              }`}
            >
              <span className="text-xs sm:text-sm font-black text-white">قيد التوصيل</span>
              <span className="min-w-[46px] h-8 px-2.5 rounded-full bg-amber-500/20 border border-amber-400/45 text-amber-300 text-xs font-black flex items-center justify-center shadow-inner">
                {stats.inProgress}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === 'completed' ? 'active' : 'completed')}
              className={`group flex items-center justify-between px-4 py-3.5 rounded-2xl border backdrop-blur-xl transition cursor-pointer ${
                statusFilter === 'completed'
                  ? 'bg-gradient-to-l from-emerald-500/20 to-[#0a1624] border-emerald-400/60 shadow-[0_0_25px_rgba(16,185,129,0.18)]'
                  : 'bg-gradient-to-l from-[#0d2229]/90 to-[#09121e]/95 border-white/10 hover:border-emerald-400/40'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black text-white">
                <Archive className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>أرشيف تم التسليم</span>
              </span>
              <span className="min-w-[46px] h-8 px-2.5 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 text-xs font-black flex items-center justify-center shadow-inner">
                {stats.completed}
              </span>
            </button>
          </div>
        </div>

        {/* بطاقة تحليلات الأداء للمندوب */}
        <div className="xl:col-span-4 rounded-[26px] bg-gradient-to-b from-[#0b1523]/95 to-[#070e18]/95 border border-white/10 p-5 sm:p-6 shadow-2xl space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-white">تحليلات الطلبات المباشرة</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                معدل استجابة التوصيل الأسبوعي المحدّث لحظياً
              </p>
            </div>

            <span
              dir="ltr"
              className="px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/45 text-[10px] font-black text-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.2)]"
            >
              E-REÇETE
            </span>
          </div>

          <div className="relative rounded-2xl bg-[#060c16] border border-cyan-400/15 p-4 pt-6 overflow-hidden">
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-20 pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(34,211,238,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.18) 1px, transparent 1px)',
                backgroundSize: '28px 28px',
              }}
            />

            <div className="relative h-52 flex items-end justify-between gap-2.5 pt-6 pb-6 px-2">
              <svg
                viewBox="0 0 300 120"
                preserveAspectRatio="none"
                className="absolute inset-x-3 top-6 bottom-7 w-[calc(100%-24px)] h-[calc(100%-52px)] pointer-events-none overflow-visible"
              >
                <defs>
                  <linearGradient id="cyberLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#22d3ee" />
                    <stop offset="50%" stopColor="#2dd4bf" />
                    <stop offset="100%" stopColor="#34d399" />
                  </linearGradient>
                  <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                <path
                  d="M 10 82 Q 45 55, 68 62 T 126 76 T 185 24 T 242 22 T 290 34"
                  fill="none"
                  stroke="url(#cyberLineGrad)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  filter="url(#neonGlow)"
                />

                {[
                  { cx: 10, cy: 82 },
                  { cx: 68, cy: 62 },
                  { cx: 126, cy: 76 },
                  { cx: 185, cy: 24 },
                  { cx: 242, cy: 22 },
                  { cx: 290, cy: 34 },
                ].map((pt, i) => (
                  <g key={i}>
                    <circle
                      cx={pt.cx}
                      cy={pt.cy}
                      r="5.5"
                      fill="#060c16"
                      stroke="#22d3ee"
                      strokeWidth="2.5"
                    />
                    <circle cx={pt.cx} cy={pt.cy} r="2" fill="#ffffff" />
                  </g>
                ))}
              </svg>

              {WEEKLY_CHART_DATA.map((item) => (
                <div key={item.label} className="flex-1 flex flex-col items-center gap-2 z-10">
                  <div className="w-full h-36 flex items-end justify-center gap-1">
                    <div
                      style={{ height: `${item.barA}%` }}
                      className="w-2.5 sm:w-3 rounded-t-md bg-gradient-to-t from-cyan-600/40 via-cyan-400 to-teal-300 shadow-[0_0_15px_rgba(34,211,238,0.45)] transition-all duration-500"
                    />
                    <div
                      style={{ height: `${item.barB}%` }}
                      className="w-2 sm:w-2.5 rounded-t-md bg-gradient-to-t from-teal-700/30 to-emerald-400/80 transition-all duration-500"
                    />
                  </div>
                  <span className="text-[10px] font-bold text-slate-400">{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
                <span>متوسط زمن التوصيل</span>
              </div>
              <div className="text-base font-black text-white">24 دقيقة</div>
            </div>

            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>نسبة الالتزام</span>
              </div>
              <div className="text-base font-black text-emerald-300">99.4%</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}