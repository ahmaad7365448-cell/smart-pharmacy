'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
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
  Archive,
  Eye,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CourierVerifiedBadge } from '@/components/CourierRatingSystem';
import { useLanguage } from '@/context/LanguageContext';
import type { NormalizedRequest } from '@/types/delivery';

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
  const { t, dir, isRTL, lang } = useLanguage();
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [statusFilter, setStatusFilter] = useState<
    'active' | 'pending' | 'in_progress' | 'completed'
  >('active');
  const [previewAttachment, setPreviewAttachment] = useState<{
    url: string;
    title: string;
  } | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);

  const backBtnLabel = lang === 'tr' ? 'Geri Dön' : lang === 'en' ? 'Back' : 'رجوع';
  const zoomInLabel = lang === 'tr' ? 'Yakınlaştır' : lang === 'en' ? 'Zoom In' : 'تكبير';
  const zoomOutLabel = lang === 'tr' ? 'Küçült' : lang === 'en' ? 'Reset' : 'تصغير';
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  useEffect(() => {
    if (!previewAttachment) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewAttachment(null);
        setIsZoomed(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewAttachment]);

  const openAttachmentPreview = (url: string, title: string) => {
    setIsZoomed(false);
    setPreviewAttachment({ url, title });
  };

  const closeAttachmentPreview = () => {
    setPreviewAttachment(null);
    setIsZoomed(false);
  };

  const weeklyChartData = useMemo(
    () => [
      { label: t('courDel.daySat'), barA: 28, barB: 16 },
      { label: t('courDel.daySun'), barA: 36, barB: 22 },
      { label: t('courDel.dayMon'), barA: 32, barB: 20 },
      { label: t('courDel.dayTue'), barA: 56, barB: 34 },
      { label: t('courDel.dayWed'), barA: 72, barB: 44 },
      { label: t('courDel.dayThu'), barA: 64, barB: 42 },
    ],
    [t]
  );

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
      if (diffMins < 60) {
        return String(t('courDel.timeAgoMins', { count: diffMins })).replace(
          '{count}',
          String(diffMins)
        );
      }
      const hours = Math.floor(diffMins / 60);
      if (hours < 24) {
        return String(t('courDel.timeAgoHours', { count: hours })).replace(
          '{count}',
          String(hours)
        );
      }
      return new Date(isoDate).toLocaleDateString(t('courDel.dateLocale'));
    } catch {
      return t('courDel.timeJustNow');
    }
  }

  const renderCardsGrid = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {filteredRequests.map((req) => {
        const bucket = normalizeStatus(req.status);
        const isRowBusy = actionLoadingId === req.id;

        return (
          <div
            key={req.id}
            className="rounded-2xl bg-gradient-to-br from-[#0f212e] to-[#08111c] border border-cyan-400/25 p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-lg"
          >
            <div className="space-y-3.5">
              {/* رأس البطاقة: الصيدلية والدواء + شارة الحالة */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center shrink-0">
                    <Pill className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-black text-white truncate">
                      {req.pharmacyName}
                    </div>
                    <div className="text-xs font-bold text-cyan-300/90 truncate mt-0.5">
                      {req.medicationName}
                    </div>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black shrink-0 border ${
                    bucket === 'completed'
                      ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                      : bucket === 'in_progress'
                        ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                        : 'bg-sky-500/20 border-sky-400/40 text-sky-300'
                  }`}
                >
                  {bucket === 'completed' ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : bucket === 'in_progress' ? (
                    <Truck className="w-3.5 h-3.5" />
                  ) : (
                    <Clock className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {bucket === 'completed'
                      ? t('courDel.statusDelivered')
                      : bucket === 'in_progress'
                        ? t('courDel.statusInDelivery')
                        : t('courDel.statusPending')}
                  </span>
                </span>
              </div>

              {/* الصور المرفقة إن وجدت (تفتح داخل التطبيق مع زر رجوع) */}
              {(req.prescriptionImageUrl || req.medicationImageUrl) && (
                <div className="grid grid-cols-2 gap-2.5">
                  {req.prescriptionImageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        openAttachmentPreview(
                          req.prescriptionImageUrl,
                          t('courDel.attachedPhoto1')
                        )
                      }
                      className="group relative rounded-xl overflow-hidden border border-cyan-400/35 hover:border-cyan-300 bg-black/40 block text-start cursor-pointer"
                    >
                      <img
                        src={req.prescriptionImageUrl}
                        alt={t('courDel.attachedPhoto1')}
                        className="w-full h-24 object-cover group-hover:scale-105 transition"
                      />
                      <span className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                        <Eye className="w-5 h-5 text-white" />
                      </span>
                      <span
                        className={`absolute bottom-1.5 ${isRTL ? 'right-1.5' : 'left-1.5'} px-2 py-0.5 rounded-md bg-black/80 text-[10px] font-black text-cyan-200`}
                      >
                        {t('courDel.photo1Badge')}
                      </span>
                    </button>
                  )}
                  {req.medicationImageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        openAttachmentPreview(
                          req.medicationImageUrl,
                          t('courDel.attachedPhoto2')
                        )
                      }
                      className="group relative rounded-xl overflow-hidden border border-teal-400/35 hover:border-teal-300 bg-black/40 block text-start cursor-pointer"
                    >
                      <img
                        src={req.medicationImageUrl}
                        alt={t('courDel.attachedPhoto2')}
                        className="w-full h-24 object-cover group-hover:scale-105 transition"
                      />
                      <span className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                        <Eye className="w-5 h-5 text-white" />
                      </span>
                      <span
                        className={`absolute bottom-1.5 ${isRTL ? 'right-1.5' : 'left-1.5'} px-2 py-0.5 rounded-md bg-black/80 text-[10px] font-black text-teal-200`}
                      >
                        {t('courDel.photo2Badge')}
                      </span>
                    </button>
                  )}
                </div>
              )}

              {/* بيانات المريض والعنوان */}
              <div className="space-y-2 text-xs text-slate-300 bg-black/30 rounded-xl p-3.5 border border-white/[0.06]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-cyan-400 to-teal-400 text-slate-950 font-black text-xs flex items-center justify-center shrink-0">
                      {req.patientName.trim().charAt(0)}
                    </div>
                    <span className="font-black text-white truncate">{req.patientName}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/25 text-[10px] font-bold text-cyan-200 shrink-0">
                    {formatTimeAgo(req.createdAt)}
                  </span>
                </div>

                <div className="flex items-start gap-2 pt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">
                    <strong className="text-cyan-200">
                      {req.district ? `${req.city} - ${req.district}` : req.city}
                    </strong>
                    {req.deliveryAddress ? ` — ${req.deliveryAddress}` : ''}
                  </span>
                </div>

                {req.patientPhone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <a
                      href={`tel:${req.patientPhone}`}
                      dir="ltr"
                      className="font-mono text-emerald-300 hover:underline"
                    >
                      {req.patientPhone}
                    </a>
                  </div>
                )}

                {req.courierId && (
                  <div className="pt-2 border-t border-white/[0.08]">
                    <CourierVerifiedBadge
                      key={`${req.courierId}-${badgeRefreshKey}`}
                      courierId={req.courierId}
                      courierName={req.courierName}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* أزرار الإجراءات */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.08]">
              <div className="flex items-center gap-1.5">
                {req.patientPhone && (
                  <a
                    href={`tel:${req.patientPhone}`}
                    title={t('courDel.callPatientTitle')}
                    className="p-2 rounded-xl bg-white/[0.06] hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-400/40 text-emerald-300 transition"
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                )}

                <Link
                  href={`/messages?requestId=${encodeURIComponent(req.id)}`}
                  title={t('courDel.openChatTitle')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-cyan-500/20 border border-white/10 hover:border-cyan-400/40 text-xs font-bold text-cyan-200 transition"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{t('courDel.chatShortBtn')}</span>
                </Link>

                {req.deliveryAddress && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${req.deliveryAddress} ${req.district} ${req.city}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={t('courDel.openMapTitle')}
                    className="p-2 rounded-xl bg-white/[0.06] hover:bg-sky-500/20 border border-white/10 hover:border-sky-400/40 text-sky-300 transition"
                  >
                    <Navigation className="w-4 h-4" />
                  </a>
                )}
              </div>

              {bucket === 'pending' && (
                <button
                  type="button"
                  disabled={isRowBusy}
                  onClick={() => onAcceptDelivery(req.id)}
                  className="px-4 py-2 rounded-xl bg-gradient-to-l from-cyan-400 to-teal-400 text-slate-950 text-xs font-black hover:opacity-95 transition cursor-pointer disabled:opacity-60"
                >
                  {isRowBusy ? t('courDel.acceptingBtn') : t('courDel.acceptTripBtn')}
                </button>
              )}

              {bucket === 'in_progress' && (
                <button
                  type="button"
                  disabled={isRowBusy}
                  onClick={() => onCompleteDelivery(req.id)}
                  className="px-4 py-2 rounded-xl bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 text-xs font-black transition cursor-pointer disabled:opacity-60"
                >
                  {isRowBusy ? t('courDel.confirmingBtn') : t('courDel.confirmDeliveryBtn')}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div dir={dir} className="space-y-6 pb-10">
      {/* شريط التنقل العلوي */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-300 hover:text-cyan-300 transition"
        >
          <ArrowRight className={`w-4 h-4 text-cyan-400 ${isRTL ? '' : 'rotate-180'}`} />
          <span>{t('courDel.backToHome')}</span>
        </Link>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 text-xs font-bold text-slate-200 transition cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{t('courDel.liveRefreshTrips')}</span>
        </button>
      </div>

      {/* بنر الموصل / العمليات المرتّب */}
      <section className="relative overflow-hidden rounded-[28px] border border-cyan-400/25 bg-gradient-to-l from-[#091625] via-[#0b1f2e] to-[#07131e] shadow-[0_20px_60px_rgba(0,0,0,0.65)]">
        <div
          className={`absolute inset-y-0 ${isRTL ? 'left-0' : 'right-0'} w-full lg:w-[50%] pointer-events-none`}
        >
          <img
            src="https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=1200&q=80"
            alt={t('courDel.heroImgAlt')}
            className="w-full h-full object-cover opacity-35 mix-blend-luminosity scale-105"
          />
          <div
            className={`absolute inset-0 ${
              isRTL
                ? 'bg-gradient-to-r from-transparent via-[#091625]/80 to-[#091625]'
                : 'bg-gradient-to-l from-transparent via-[#091625]/80 to-[#091625]'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#091625] via-[#091625]/30 to-[#091625]/50" />
        </div>

        <div className="relative z-10 p-6 sm:p-8 lg:p-9 grid grid-cols-1 lg:grid-cols-12 items-center gap-6">
          <div className="lg:col-span-8 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-[11px] font-black text-cyan-200">
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
              <span>
                {isAdmin ? t('courDel.adminOpsBadge') : t('courDel.courierFieldBadge')}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-[32px] font-black text-white tracking-tight leading-snug">
              {t('courDel.heroTitle')}
            </h1>

            <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed max-w-2xl">
              {t('courDel.heroSubtitle')}
            </p>

            <div
              dir="ltr"
              className="pt-0.5 text-[10px] sm:text-[11px] font-bold tracking-[0.16em] text-cyan-300/75 uppercase"
            >
              COURIER FLEET DISPATCH &amp; ANALYTICS BOARD
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-wrap lg:flex-col items-start lg:items-end justify-start lg:justify-center gap-2.5">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#06111d]/90 backdrop-blur-md border border-cyan-400/40 text-xs font-black text-cyan-200 shadow-lg">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>{t('courDel.liveSyncPill')}</span>
            </span>

            <span
              dir="ltr"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-400/30 text-[11px] font-black text-cyan-300"
            >
              E-REÇETE VERIFIED
            </span>
          </div>
        </div>
      </section>

      {/* شريط المؤشرات الأربعة */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => setStatusFilter('active')}
          className={`flex items-center justify-between gap-2 px-4 py-3.5 rounded-2xl border backdrop-blur-xl transition cursor-pointer ${
            statusFilter === 'active'
              ? 'bg-gradient-to-l from-cyan-500/25 to-[#0a1624] border-cyan-400/60 shadow-[0_0_25px_rgba(34,211,238,0.18)]'
              : 'bg-gradient-to-l from-[#0e262e]/90 to-[#09121e]/95 border-white/10 hover:border-cyan-400/40'
          }`}
        >
          <span className="text-xs sm:text-sm font-black text-white truncate">
            {t('courDel.metricActive')}
          </span>
          <span className="min-w-[42px] h-8 px-2.5 rounded-full bg-cyan-500/25 border border-cyan-400/50 text-cyan-200 text-xs font-black flex items-center justify-center shrink-0">
            {stats.activeCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'pending' ? 'active' : 'pending')}
          className={`flex items-center justify-between gap-2 px-4 py-3.5 rounded-2xl border backdrop-blur-xl transition cursor-pointer ${
            statusFilter === 'pending'
              ? 'bg-gradient-to-l from-sky-500/20 to-[#0a1624] border-sky-400/60 shadow-[0_0_25px_rgba(56,189,248,0.18)]'
              : 'bg-gradient-to-l from-[#101c2d]/90 to-[#09121e]/95 border-white/10 hover:border-sky-400/40'
          }`}
        >
          <span className="text-xs sm:text-sm font-black text-white truncate">
            {t('courDel.metricPending')}
          </span>
          <span className="min-w-[42px] h-8 px-2.5 rounded-full bg-sky-500/20 border border-sky-400/45 text-sky-300 text-xs font-black flex items-center justify-center shrink-0">
            {stats.pending}
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter(statusFilter === 'in_progress' ? 'active' : 'in_progress')
          }
          className={`flex items-center justify-between gap-2 px-4 py-3.5 rounded-2xl border backdrop-blur-xl transition cursor-pointer ${
            statusFilter === 'in_progress'
              ? 'bg-gradient-to-l from-amber-500/20 to-[#0a1624] border-amber-400/60 shadow-[0_0_25px_rgba(245,158,11,0.18)]'
              : 'bg-gradient-to-l from-[#121d2b]/90 to-[#09121e]/95 border-white/10 hover:border-amber-400/40'
          }`}
        >
          <span className="text-xs sm:text-sm font-black text-white truncate">
            {t('courDel.metricInProgress')}
          </span>
          <span className="min-w-[42px] h-8 px-2.5 rounded-full bg-amber-500/20 border border-amber-400/45 text-amber-300 text-xs font-black flex items-center justify-center shrink-0">
            {stats.inProgress}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'completed' ? 'active' : 'completed')}
          className={`flex items-center justify-between gap-2 px-4 py-3.5 rounded-2xl border backdrop-blur-xl transition cursor-pointer ${
            statusFilter === 'completed'
              ? 'bg-gradient-to-l from-emerald-500/20 to-[#0a1624] border-emerald-400/60 shadow-[0_0_25px_rgba(16,185,129,0.18)]'
              : 'bg-gradient-to-l from-[#0d2229]/90 to-[#09121e]/95 border-white/10 hover:border-emerald-400/40'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black text-white truncate">
            <Archive className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">{t('courDel.metricArchiveDelivered')}</span>
          </span>
          <span className="min-w-[42px] h-8 px-2.5 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 text-xs font-black flex items-center justify-center shrink-0">
            {stats.completed}
          </span>
        </button>
      </section>

      {/* القسم الرئيسي */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8">
          <div className="rounded-[26px] bg-gradient-to-b from-[#0b1523]/95 to-[#070e18]/95 border border-white/10 shadow-2xl overflow-hidden">
            <div className="px-5 py-5 border-b border-white/[0.08] flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-white">
                    {statusFilter === 'completed'
                      ? t('courDel.archiveTableTitle')
                      : t('courDel.activeTableTitle')}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    {statusFilter === 'completed'
                      ? t('courDel.archiveTableSubtitle')
                      : t('courDel.activeTableSubtitle')}
                  </p>
                </div>

                <div className="hidden lg:flex items-center gap-1 bg-[#050a12] border border-white/10 rounded-xl p-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setViewMode('table')}
                    title={t('courDel.tableViewTitle')}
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
                    title={t('courDel.cardsViewTitle')}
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

              <div className="flex flex-wrap items-center gap-1.5 bg-[#050a12] border border-white/10 rounded-2xl p-1.5 w-fit max-w-full">
                {[
                  { id: 'active', label: t('courDel.tabActive'), count: stats.activeCount },
                  { id: 'pending', label: t('courDel.tabPending'), count: stats.pending },
                  { id: 'in_progress', label: t('courDel.tabInProgress'), count: stats.inProgress },
                  { id: 'completed', label: t('courDel.tabCompleted'), count: stats.completed },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id as typeof statusFilter)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                      statusFilter === tab.id
                        ? tab.id === 'completed'
                          ? 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-200'
                          : 'bg-cyan-500/25 border border-cyan-400/50 text-cyan-200'
                        : 'text-slate-400 hover:text-white border border-transparent'
                    }`}
                  >
                    {tab.id === 'completed' && <Archive className="w-3.5 h-3.5" />}
                    <span>{tab.label}</span>
                    <span className="px-1.5 py-0.5 rounded-md bg-white/[0.08] text-[10px]">
                      {tab.count}
                    </span>
                  </button>
                ))}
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
                      className="h-20 rounded-2xl bg-white/[0.03] border border-white/[0.06] animate-pulse"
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
                      ? t('courDel.emptyArchiveTitle')
                      : t('courDel.emptyActiveTitle')}
                  </div>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    {statusFilter === 'completed'
                      ? t('courDel.emptyArchiveDesc')
                      : t('courDel.emptyActiveDesc')}
                  </p>
                </div>
              ) : (
                <>
                  <div className="lg:hidden">{renderCardsGrid()}</div>

                  <div className="hidden lg:block">
                    {viewMode === 'table' ? (
                      <div className="overflow-x-auto">
                        <table
                          className={`w-full ${isRTL ? 'text-right' : 'text-left'} border-separate border-spacing-y-2.5`}
                        >
                          <thead>
                            <tr className="text-[11px] font-black text-slate-400">
                              <th className="pb-1 px-3.5">{t('courDel.colPharmacyAndOrder')}</th>
                              <th className="pb-1 px-3.5">{t('courDel.colPatientAndAddress')}</th>
                              <th className="pb-1 px-3.5">
                                {t('courDel.colStatus')} • {t('courDel.colTime')}
                              </th>
                              <th className={`pb-1 px-3.5 ${isRTL ? 'text-left' : 'text-right'}`}>
                                {t('courDel.colActions')}
                              </th>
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
                                  {/* العمود 1: الصيدلية والدواء والمرفقات (معاينة داخلية مع زر رجوع) */}
                                  <td
                                    className={`py-3.5 px-3.5 ${isRTL ? 'rounded-r-2xl border-y border-r' : 'rounded-l-2xl border-y border-l'} border-cyan-400/15 align-middle`}
                                  >
                                    <div className="flex items-start gap-3">
                                      <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center shrink-0 mt-0.5">
                                        <Pill className="w-5 h-5" />
                                      </div>
                                      <div className="min-w-0 space-y-1">
                                        <div className="text-sm font-black text-white truncate max-w-[190px]">
                                          {req.pharmacyName}
                                        </div>
                                        <div className="text-xs text-cyan-300/90 font-bold truncate max-w-[190px]">
                                          {req.medicationName}
                                        </div>

                                        {(req.prescriptionImageUrl || req.medicationImageUrl) && (
                                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                            {req.prescriptionImageUrl && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  openAttachmentPreview(
                                                    req.prescriptionImageUrl,
                                                    t('courDel.attachedPhoto1')
                                                  )
                                                }
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-[10px] font-black text-cyan-200 transition cursor-pointer"
                                              >
                                                <FileText className="w-3 h-3" />
                                                <span>{t('courDel.attachedPhoto1')}</span>
                                                <Eye className="w-3 h-3" />
                                              </button>
                                            )}
                                            {req.medicationImageUrl && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  openAttachmentPreview(
                                                    req.medicationImageUrl,
                                                    t('courDel.attachedPhoto2')
                                                  )
                                                }
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 border border-teal-400/35 text-[10px] font-black text-teal-200 transition cursor-pointer"
                                              >
                                                <ImageIcon className="w-3 h-3" />
                                                <span>{t('courDel.attachedPhoto2')}</span>
                                                <Eye className="w-3 h-3" />
                                              </button>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </td>

                                  {/* العمود 2: المريض والعنوان */}
                                  <td className="py-3.5 px-3.5 border-y border-cyan-400/15 align-middle">
                                    <div className="space-y-1.5">
                                      <div className="flex items-start gap-2.5">
                                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-400 to-teal-400 text-slate-950 font-black text-xs flex items-center justify-center shrink-0 mt-0.5">
                                          {req.patientName.trim().charAt(0)}
                                        </div>
                                        <div className="min-w-0">
                                          <div className="text-xs font-black text-white truncate max-w-[180px]">
                                            {req.patientName}
                                          </div>
                                          <div className="text-[11px] text-cyan-300 flex items-center gap-1 truncate max-w-[180px]">
                                            <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                                            <span>
                                              {req.district
                                                ? `${req.city} - ${req.district}`
                                                : req.city}
                                            </span>
                                          </div>
                                          {req.deliveryAddress && (
                                            <div className="text-[11px] text-slate-300/90 truncate max-w-[180px]">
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

                                  {/* العمود 3: الحالة + الوقت */}
                                  <td className="py-3.5 px-3.5 border-y border-cyan-400/15 align-middle">
                                    <div className="flex flex-col items-start gap-1.5">
                                      {bucket === 'completed' ? (
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 text-[11px] font-black whitespace-nowrap">
                                          <CheckCircle2 className="w-3.5 h-3.5" />
                                          <span>{t('courDel.statusDelivered')}</span>
                                        </span>
                                      ) : bucket === 'in_progress' ? (
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/45 text-amber-300 text-[11px] font-black whitespace-nowrap">
                                          <Truck className="w-3.5 h-3.5" />
                                          <span>{t('courDel.statusInDelivery')}</span>
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/20 border border-sky-400/45 text-sky-300 text-[11px] font-black whitespace-nowrap">
                                          <Clock className="w-3.5 h-3.5" />
                                          <span>{t('courDel.statusPending')}</span>
                                        </span>
                                      )}

                                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-slate-300 text-[10px] font-bold whitespace-nowrap">
                                        {formatTimeAgo(req.createdAt)}
                                      </span>
                                    </div>
                                  </td>

                                  {/* العمود 4: الإجراءات السريعة */}
                                  <td
                                    className={`py-3.5 px-3.5 ${isRTL ? 'rounded-l-2xl border-y border-l' : 'rounded-r-2xl border-y border-r'} border-cyan-400/15 align-middle`}
                                  >
                                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                                      {bucket === 'pending' && (
                                        <button
                                          type="button"
                                          disabled={isRowBusy}
                                          onClick={() => onAcceptDelivery(req.id)}
                                          className="px-3 py-1.5 rounded-xl bg-gradient-to-l from-cyan-400 to-teal-400 text-slate-950 text-[11px] font-black hover:opacity-95 transition whitespace-nowrap cursor-pointer"
                                        >
                                          {isRowBusy
                                            ? t('courDel.acceptingBtn')
                                            : t('courDel.acceptTripBtn')}
                                        </button>
                                      )}

                                      {bucket === 'in_progress' && (
                                        <button
                                          type="button"
                                          disabled={isRowBusy}
                                          onClick={() => onCompleteDelivery(req.id)}
                                          className="px-3 py-1.5 rounded-xl bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 text-[11px] font-black transition whitespace-nowrap cursor-pointer"
                                        >
                                          {isRowBusy
                                            ? t('courDel.confirmingBtn')
                                            : t('courDel.confirmDeliveryBtn')}
                                        </button>
                                      )}

                                      {req.patientPhone && (
                                        <a
                                          href={`tel:${req.patientPhone}`}
                                          title={t('courDel.callPatientTitle')}
                                          className="p-2 rounded-xl bg-white/[0.06] hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-400/40 text-emerald-300 transition"
                                        >
                                          <Phone className="w-4 h-4" />
                                        </a>
                                      )}

                                      <Link
                                        href={`/messages?requestId=${encodeURIComponent(req.id)}`}
                                        title={t('courDel.openChatTitle')}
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
                                          title={t('courDel.openMapTitle')}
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
                      renderCardsGrid()
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* بطاقة تحليلات الأداء للمندوب */}
        <div className="xl:col-span-4 rounded-[26px] bg-gradient-to-b from-[#0b1523]/95 to-[#070e18]/95 border border-white/10 p-5 sm:p-6 shadow-2xl space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-white">{t('courDel.analyticsTitle')}</h2>
              <p className="text-xs text-slate-400 mt-0.5">{t('courDel.analyticsSubtitle')}</p>
            </div>

            <span
              dir="ltr"
              className="px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/45 text-[10px] font-black text-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.2)] shrink-0"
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

              {weeklyChartData.map((item) => (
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
                <Activity className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>{t('courDel.avgDeliveryTimeLabel')}</span>
              </div>
              <div className="text-base font-black text-white">
                {t('courDel.avgDeliveryTimeVal')}
              </div>
            </div>

            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>{t('courDel.commitmentRateLabel')}</span>
              </div>
              <div className="text-base font-black text-emerald-300">99.4%</div>
            </div>
          </div>
        </div>
      </section>

      {/* نافذة معاينة الراشيتا / الدواء داخل التطبيق مع زر رجوع بارز */}
      {previewAttachment && (
        <div
          onClick={closeAttachmentPreview}
          className="fixed inset-0 z-[150] bg-black/85 backdrop-blur-xl flex items-center justify-center p-3 sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl rounded-3xl bg-[#07101c] border border-cyan-400/40 p-3.5 sm:p-4 shadow-2xl space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
              <button
                type="button"
                onClick={closeAttachmentPreview}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-black shadow-lg shadow-rose-600/25 transition cursor-pointer"
              >
                <BackIcon className="w-4 h-4" />
                <span>{backBtnLabel}</span>
              </button>

              <span className="text-xs sm:text-sm font-black text-cyan-200 truncate">
                {previewAttachment.title}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsZoomed((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-xs font-bold text-cyan-200 transition cursor-pointer"
                >
                  {isZoomed ? (
                    <>
                      <ZoomOut className="w-4 h-4" />
                      <span>{zoomOutLabel}</span>
                    </>
                  ) : (
                    <>
                      <ZoomIn className="w-4 h-4" />
                      <span>{zoomInLabel}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={closeAttachmentPreview}
                  aria-label={backBtnLabel}
                  className="w-9 h-9 rounded-xl bg-white/10 hover:bg-rose-500/30 text-white flex items-center justify-center transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="max-h-[76vh] overflow-auto rounded-2xl bg-black flex items-center justify-center p-2">
              <img
                src={previewAttachment.url}
                alt={previewAttachment.title}
                onClick={() => setIsZoomed((prev) => !prev)}
                className={`rounded-xl transition-transform duration-200 cursor-zoom-in ${
                  isZoomed
                    ? 'max-w-none w-[165%] sm:w-[140%] cursor-zoom-out'
                    : 'w-full max-h-[72vh] object-contain'
                }`}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}