'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Pill,
  MapPin,
  Clock,
  CheckCircle2,
  Truck,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Phone,
  FileText,
  X,
  RefreshCw,
  AlertCircle,
  Camera,
  Image as ImageIcon,
  ChevronDown,
  Paperclip,
  LayoutGrid,
  List,
  Eye,
  Hash,
  Building2,
  Archive,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CourierVerifiedBadge, RateDeliveryCard } from '@/components/CourierRatingSystem';
import { useLanguage } from '@/context/LanguageContext';
import type { AttachedPhoto, NormalizedRequest } from '@/types/delivery';

const TURKEY_DISTRICTS: Record<string, string[]> = {
  Bursa: [
    'Osmangazi',
    'Nilüfer',
    'Yıldırım',
    'İnegöl',
    'Gemlik',
    'Mudanya',
    'Gürsu',
    'Kestel',
    'Mustafakemalpaşa',
    'Karacabey',
    'Orhangazi',
    'İznik',
    'Yenişehir',
  ],
  İstanbul: [
    'Fatih',
    'Esenyurt',
    'Başakşehir',
    'Bağcılar',
    'Küçükçekmece',
    'Bahçelievler',
    'Zeytinburnu',
    'Ümraniye',
    'Kadıköy',
    'Üsküdar',
    'Pendik',
    'Maltepe',
    'Kartal',
    'Avcılar',
    'Beylikdüzü',
    'Sultangazi',
    'Gaziosmanpaşa',
    'Şişli',
    'Beşiktaş',
  ],
  Ankara: [
    'Çankaya',
    'Keçiören',
    'Yenimahalle',
    'Mamak',
    'Etimesgut',
    'Sincan',
    'Altındağ',
    'Pursaklar',
    'Gölbaşı',
    'Polatlı',
  ],
  İzmir: [
    'Konak',
    'Bornova',
    'Karşıyaka',
    'Buca',
    'Çiğli',
    'Bayraklı',
    'Karabağlar',
    'Gaziemir',
    'Menemen',
    'Torbalı',
  ],
  Gaziantep: ['Şahinbey', 'Şehitkamil', 'Nizip', 'İslahiye', 'Nurdağı'],
  Mersin: ['Yenişehir', 'Mezitli', 'Toroslar', 'Akdeniz', 'Tarsus', 'Erdemli', 'Silifke'],
  Adana: ['Seyhan', 'Çukurova', 'Yüreğir', 'Sarıçam', 'Ceyhan', 'Kozan'],
  Hatay: ['Antakya', 'İskenderun', 'Defne', 'Dörtyol', 'Kırıkhan', 'Reyhanlı', 'Samandağ'],
  Şanlıurfa: ['Haliliye', 'Eyyübiye', 'Karaköprü', 'Siverek', 'Viranşehir', 'Suruç', 'Akçakale'],
  Konya: ['Selçuklu', 'Meram', 'Karatay', 'Ereğli', 'Akşehir', 'Beyşehir'],
  Antalya: ['Muratpaşa', 'Kepez', 'Konyaaltı', 'Alanya', 'Manavgat', 'Serik', 'Döşemealtı'],
  Kocaeli: ['İzmit', 'Gebze', 'Darıca', 'Gölcük', 'Derince', 'Körfez', 'Kartepe', 'Başiskele'],
  Sakarya: ['Adapazarı', 'Serdivan', 'Erenler', 'Akyazı', 'Hendek', 'Karasu', 'Sapanca'],
  Kayseri: ['Melikgazi', 'Kocasinan', 'Talas', 'Develi', 'Yahyalı'],
  Eskişehir: ['Odunpazarı', 'Tepebaşı', 'Sivrihisar'],
  Samsun: ['İlkadım', 'Atakum', 'Canik', 'Bafra', 'Çarşamba'],
  Trabzon: ['Ortahisar', 'Akçaabat', 'Yomra', 'Araklı', 'Of'],
  Diyarbakır: ['Bağlar', 'Kayapınar', 'Yenişehir', 'Sur', 'Ergani', 'Bismil'],
  Kahramanmaraş: ['Onikişubat', 'Dulkadiroğlu', 'Elbistan', 'Afşin'],
  Malatya: ['Battalgazi', 'Yeşilyurt', 'Doğanşehir'],
  Yalova: ['Merkez', 'Çiftlikköy', 'Çınarcık', 'Altınova'],
  Balıkesir: ['Altıeylül', 'Karesi', 'Edremit', 'Bandırma', 'Ayvalık'],
  Manisa: ['Yunusemre', 'Şehzadeler', 'Akhisar', 'Turgutlu', 'Salihli'],
  Denizli: ['Pamukkale', 'Merkezefendi', 'Çivril'],
  Aydın: ['Efeler', 'Nazilli', 'Kuşadası', 'Söke', 'Didim'],
  Muğla: ['Menteşe', 'Bodrum', 'Fethiye', 'Marmaris', 'Milas'],
  Tekirdağ: ['Süleymanpaşa', 'Çorlu', 'Çerkezköy', 'Kapaklı'],
  Van: ['İpekyolu', 'Tuşba', 'Edremit', 'Erciş'],
  Erzurum: ['Yakutiye', 'Palandöken', 'Aziziye'],
};

const TURKEY_CITIES = Object.keys(TURKEY_DISTRICTS);

interface PatientRequestsViewProps {
  userId: string;
  userFullName: string;
  requests: NormalizedRequest[];
  loadingData: boolean;
  refreshing: boolean;
  errorMsg: string | null;
  badgeRefreshKey: number;
  onRefresh: () => void;
  onBumpBadgeRefresh: () => void;
  onSubmitNewRequest: (params: {
    medicationName: string;
    prescriptionCode: string;
    pharmacyName: string;
    city: string;
    district: string;
    deliveryAddress: string;
    patientPhone: string;
    notes: string;
    photos: AttachedPhoto[];
  }) => Promise<string | null>;
}

function OrderProgressStepper({ bucket }: { bucket: 'pending' | 'in_progress' | 'completed' }) {
  const { t } = useLanguage();
  const stepIndex = bucket === 'completed' ? 3 : bucket === 'in_progress' ? 2 : 1;

  const steps = [
    { id: 1, label: t('patReq.stepReceived') },
    { id: 2, label: t('patReq.stepInDelivery') },
    { id: 3, label: t('patReq.stepDelivered') },
  ];

  return (
    <div className="w-full max-w-[230px] space-y-1.5">
      <div className="flex items-center gap-1">
        {steps.map((s) => {
          const active = s.id <= stepIndex;
          return (
            <div
              key={s.id}
              className={`h-1.5 flex-1 rounded-full transition-all ${
                bucket === 'completed'
                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]'
                  : active
                    ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.5)]'
                    : 'bg-white/10'
              }`}
            />
          );
        })}
      </div>
      <div className="flex items-center justify-between text-[10px] font-bold">
        {steps.map((s) => {
          const isCurrent = s.id === stepIndex;
          const isPassed = s.id < stepIndex;
          return (
            <span
              key={s.id}
              className={
                bucket === 'completed'
                  ? 'text-emerald-300'
                  : isCurrent
                    ? 'text-cyan-300 font-black'
                    : isPassed
                      ? 'text-slate-300'
                      : 'text-slate-500'
              }
            >
              {s.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export default function PatientRequestsView({
  userId,
  requests,
  loadingData,
  refreshing,
  errorMsg,
  badgeRefreshKey,
  onRefresh,
  onBumpBadgeRefresh,
  onSubmitNewRequest,
}: PatientRequestsViewProps) {
  const { t, dir, isRTL, lang } = useLanguage();
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [statusFilter, setStatusFilter] = useState<
    'active' | 'pending' | 'in_progress' | 'completed'
  >('active');
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [isPreviewZoomed, setIsPreviewZoomed] = useState(false);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [photoPickerOpen, setPhotoPickerOpen] = useState(false);
  const [submittingNew, setSubmittingNew] = useState(false);
  const [modalErrorMsg, setModalErrorMsg] = useState<string | null>(null);
  const [customDistrictMode, setCustomDistrictMode] = useState(false);

  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [cameraFacingMode, setCameraFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [newForm, setNewForm] = useState({
    medication_name: '',
    prescription_code: '',
    pharmacy_name: '',
    city: 'Bursa',
    district: 'Osmangazi',
    delivery_address: '',
    patient_phone: '',
    notes: '',
  });

  const [attachedPhotos, setAttachedPhotos] = useState<AttachedPhoto[]>([]);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const addressInputRef = useRef<HTMLInputElement | null>(null);

  const availableDistricts = useMemo(
    () => TURKEY_DISTRICTS[newForm.city] || [],
    [newForm.city]
  );

  useEffect(() => {
    if (!previewImageUrl) {
      setIsPreviewZoomed(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewImageUrl(null);
        setIsPreviewZoomed(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewImageUrl]);

  useEffect(() => {
    if (cameraModalOpen && videoRef.current && cameraStream) {
      videoRef.current.srcObject = cameraStream;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraModalOpen, cameraStream]);

  const stopLiveCamera = useCallback(() => {
    setCameraStream((prev) => {
      if (prev) {
        prev.getTracks().forEach((track) => track.stop());
      }
      return null;
    });
    setCameraModalOpen(false);
  }, []);

  useEffect(() => {
    return () => {
      stopLiveCamera();
    };
  }, [stopLiveCamera]);

  async function openLiveCamera(requestedFacing: 'environment' | 'user' = cameraFacingMode) {
    setPhotoPickerOpen(false);
    setModalErrorMsg(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      cameraInputRef.current?.click();
      return;
    }

    try {
      if (cameraStream) {
        cameraStream.getTracks().forEach((tr) => tr.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: requestedFacing },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      setCameraFacingMode(requestedFacing);
      setCameraStream(stream);
      setCameraModalOpen(true);
    } catch {
      cameraInputRef.current?.click();
    }
  }

  function capturePhotoFromLiveCamera() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          const capturedFile = new File([blob], `camera-${Date.now()}.jpg`, {
            type: 'image/jpeg',
          });
          handleAddPhoto(capturedFile);
        }
        stopLiveCamera();
      },
      'image/jpeg',
      0.88
    );
  }

  function handleAddPhoto(file?: File) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setModalErrorMsg(t('patReq.errInvalidImage'));
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setModalErrorMsg(t('patReq.errImageTooLarge'));
      return;
    }

    setModalErrorMsg(null);
    const preview = URL.createObjectURL(file);
    setAttachedPhotos((prev) => {
      if (prev.length >= 2) {
        URL.revokeObjectURL(prev[1].preview);
        return [prev[0], { file, preview }];
      }
      return [...prev, { file, preview }];
    });
  }

  function handleRemovePhoto(index: number) {
    setAttachedPhotos((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((_, idx) => idx !== index);
    });
  }

  function clearAllPhotos() {
    setAttachedPhotos((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.preview));
      return [];
    });
  }

  const normalizeStatus = (raw: string): 'pending' | 'in_progress' | 'completed' => {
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

  const counts = useMemo(() => {
    let pending = 0;
    let inProgress = 0;
    let completed = 0;
    requests.forEach((r) => {
      const st = normalizeStatus(r.status);
      if (st === 'completed') completed += 1;
      else if (st === 'in_progress') inProgress += 1;
      else pending += 1;
    });
    return {
      active: pending + inProgress,
      pending,
      inProgress,
      completed,
    };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    if (statusFilter === 'active') {
      return requests.filter((r) => normalizeStatus(r.status) !== 'completed');
    }
    return requests.filter((r) => normalizeStatus(r.status) === statusFilter);
  }, [requests, statusFilter]);

  function formatTimeAgo(isoDate: string) {
    try {
      const diffMins = Math.max(1, Math.floor((Date.now() - new Date(isoDate).getTime()) / 60000));
      if (diffMins < 60) {
        return String(t('patReq.timeAgoMins', { count: diffMins })).replace(
          '{count}',
          String(diffMins)
        );
      }
      const hours = Math.floor(diffMins / 60);
      if (hours < 24) {
        return String(t('patReq.timeAgoHours', { count: hours })).replace(
          '{count}',
          String(hours)
        );
      }
      return new Date(isoDate).toLocaleDateString(t('patReq.dateLocale'), {
        day: 'numeric',
        month: 'short',
      });
    } catch {
      return t('patReq.timeJustNow');
    }
  }

  function formatOrderCode(id: string) {
    const clean = String(id || '').replace(/[^a-zA-Z0-9]/g, '');
    return `REQ-${clean.slice(-6).toUpperCase() || '000001'}`;
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();

    const hasMedicationText = Boolean(newForm.medication_name.trim());
    const hasReceteCode = Boolean(newForm.prescription_code.trim());
    const hasAnyImage = attachedPhotos.length > 0;

    if (!hasMedicationText && !hasReceteCode && !hasAnyImage) {
      setModalErrorMsg(t('patReq.errMissingMedOrPhoto'));
      return;
    }

    if (!newForm.district.trim()) {
      setModalErrorMsg(t('patReq.errMissingDistrict'));
      return;
    }

    if (!newForm.patient_phone.trim()) {
      setModalErrorMsg(t('patReq.errMissingPhone'));
      return;
    }

    if (!newForm.delivery_address.trim()) {
      setModalErrorMsg(t('patReq.errMissingAddress'));
      setTimeout(() => {
        addressInputRef.current?.focus();
      }, 40);
      return;
    }

    setSubmittingNew(true);
    setModalErrorMsg(null);

    try {
      const errMessage = await onSubmitNewRequest({
        medicationName: newForm.medication_name,
        prescriptionCode: newForm.prescription_code,
        pharmacyName: newForm.pharmacy_name,
        city: newForm.city,
        district: newForm.district,
        deliveryAddress: newForm.delivery_address,
        patientPhone: newForm.patient_phone,
        notes: newForm.notes,
        photos: attachedPhotos,
      });

      if (errMessage) {
        setModalErrorMsg(errMessage);
        return;
      }

      clearAllPhotos();
      setPhotoPickerOpen(false);
      setCreateModalOpen(false);
      setModalErrorMsg(null);
      setCustomDistrictMode(false);
      setStatusFilter('active');
      setNewForm({
        medication_name: '',
        prescription_code: '',
        pharmacy_name: '',
        city: 'Bursa',
        district: 'Osmangazi',
        delivery_address: '',
        patient_phone: '',
        notes: '',
      });
    } finally {
      setSubmittingNew(false);
    }
  }

  const renderCardsGrid = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {filteredRequests.map((req) => {
        const bucket = normalizeStatus(req.status);
        const canRateCourier =
          bucket === 'completed' && Boolean(req.courierId) && req.courierId !== userId;

        return (
          <div
            key={req.id}
            className="rounded-2xl bg-gradient-to-br from-[#0f2231] to-[#08111c] border border-cyan-400/25 p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-lg"
          >
            <div className="space-y-3.5">
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center shrink-0">
                    <Pill className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span
                      dir="ltr"
                      className="text-[10px] font-mono font-bold text-cyan-300/90"
                    >
                      #{formatOrderCode(req.id)}
                    </span>
                    <div className="text-sm sm:text-base font-black text-white truncate">
                      {req.medicationName}
                    </div>
                    <div className="text-xs text-slate-400 truncate">{req.pharmacyName}</div>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black shrink-0 border ${
                    bucket === 'completed'
                      ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-300'
                      : bucket === 'in_progress'
                        ? 'bg-amber-500/20 border-amber-400/45 text-amber-300'
                        : 'bg-sky-500/20 border-sky-400/45 text-sky-300'
                  }`}
                >
                  {bucket === 'completed'
                    ? t('patReq.tabCompleted')
                    : bucket === 'in_progress'
                      ? t('patReq.tabInProgress')
                      : t('patReq.tabPending')}
                </span>
              </div>

              <OrderProgressStepper bucket={bucket} />

              <div className="space-y-2 text-xs text-slate-300 bg-black/30 rounded-xl p-3.5 border border-white/5">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-white">
                      {req.district ? `${req.city} • ${req.district}` : req.city}
                    </div>
                    {req.deliveryAddress && (
                      <div className="text-slate-300/90 mt-0.5">{req.deliveryAddress}</div>
                    )}
                  </div>
                </div>

                {req.patientPhone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span dir="ltr" className="font-mono">
                      {req.patientPhone}
                    </span>
                  </div>
                )}

                {req.courierId && (
                  <div className="pt-2 border-t border-white/10">
                    <CourierVerifiedBadge
                      key={`${req.courierId}-${badgeRefreshKey}`}
                      courierId={req.courierId}
                      courierName={req.courierName}
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-400">
                    {formatTimeAgo(req.createdAt)}
                  </span>
                  {req.prescriptionImageUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsPreviewZoomed(false);
                        setPreviewImageUrl(req.prescriptionImageUrl);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-cyan-500/20 border border-white/10 text-[11px] font-bold text-cyan-200 cursor-pointer"
                    >
                      <Eye className="w-3 h-3" />
                      <span>{t('patReq.viewRxBtn')}</span>
                    </button>
                  )}
                </div>

                <Link
                  href={`/messages?requestId=${encodeURIComponent(req.id)}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-xs font-black text-cyan-200 transition"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{t('patReq.chatCourierBtn')}</span>
                </Link>
              </div>

              {canRateCourier && req.courierId && (
                <RateDeliveryCard
                  orderId={req.id}
                  courierId={req.courierId}
                  courierName={req.courierName}
                  patientId={userId}
                  onRated={onBumpBadgeRefresh}
                />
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
          <span>{t('patReq.backToHome')}</span>
        </Link>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 text-xs font-bold text-slate-200 transition cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{t('patReq.refreshStatus')}</span>
        </button>
      </div>

      {/* البنر الرئيسي وإجراءات الطلب الفوري */}
      <section className="relative overflow-hidden rounded-[28px] border border-cyan-400/25 bg-gradient-to-l from-[#081523] via-[#0b1e2e] to-[#06111c] shadow-[0_20px_60px_rgba(0,0,0,0.65)]">
        <div
          className={`absolute inset-y-0 ${isRTL ? 'left-0' : 'right-0'} w-full lg:w-[45%] pointer-events-none`}
        >
          <img
            src="https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=1200&q=80"
            alt={t('patReq.heroImgAlt')}
            className="w-full h-full object-cover opacity-35 mix-blend-luminosity scale-105"
          />
          <div
            className={`absolute inset-0 ${
              isRTL
                ? 'bg-gradient-to-r from-transparent via-[#081523]/80 to-[#081523]'
                : 'bg-gradient-to-l from-transparent via-[#081523]/80 to-[#081523]'
            }`}
          />
        </div>

        <div className="relative z-10 p-6 sm:p-8 lg:p-9 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-[11px] font-black text-cyan-200">
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
              <span>{t('patReq.heroBadge')}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-snug">
              {t('patReq.heroTitle')}
            </h1>

            <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed">
              {t('patReq.heroSubtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setModalErrorMsg(null);
                setCreateModalOpen(true);
                setPhotoPickerOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-[#0c2132]/90 hover:bg-cyan-500/20 border border-cyan-400/45 text-xs sm:text-sm font-black text-cyan-200 transition cursor-pointer shadow-lg"
            >
              <Paperclip className="w-4 h-4 text-cyan-300" />
              <span>{t('patReq.attachRxPhotoBtn')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setModalErrorMsg(null);
                setCreateModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-l from-cyan-400 to-teal-400 hover:opacity-95 text-slate-950 text-xs sm:text-sm font-black shadow-lg shadow-cyan-500/25 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t('patReq.newMedRequestBtn')}</span>
            </button>
          </div>
        </div>
      </section>

      {/* سجل الطلبات المنظّم */}
      <section className="rounded-[28px] bg-gradient-to-b from-[#0b1523]/95 to-[#060c16]/95 border border-white/10 shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden">
        <div className="px-5 py-5 sm:px-7 border-b border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg sm:text-xl font-black text-white">
                {statusFilter === 'completed'
                  ? t('patReq.archiveTitle')
                  : t('patReq.activeListTitle')}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-[11px] font-black text-cyan-200">
                {statusFilter === 'completed'
                  ? String(t('patReq.completedCountBadge', { count: counts.completed })).replace(
                      '{count}',
                      String(counts.completed)
                    )
                  : String(t('patReq.activeCountBadge', { count: counts.active })).replace(
                      '{count}',
                      String(counts.active)
                    )}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {statusFilter === 'completed'
                ? t('patReq.archiveSubtitle')
                : t('patReq.activeListSubtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex flex-wrap items-center gap-1 bg-[#050a12] border border-white/10 rounded-xl p-1">
              {[
                { id: 'active', label: t('patReq.tabActive'), count: counts.active },
                { id: 'pending', label: t('patReq.tabPending'), count: counts.pending },
                { id: 'in_progress', label: t('patReq.tabInProgress'), count: counts.inProgress },
                { id: 'completed', label: t('patReq.tabCompleted'), count: counts.completed },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id as typeof statusFilter)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-black transition cursor-pointer ${
                    statusFilter === tab.id
                      ? tab.id === 'completed'
                        ? 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-200'
                        : 'bg-cyan-500/25 border border-cyan-400/50 text-cyan-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.id === 'completed' && <Archive className="w-3 h-3" />}
                  <span>{tab.label}</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-white/[0.06] text-[10px]">
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="hidden lg:flex items-center gap-1 bg-[#050a12] border border-white/10 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                title={t('patReq.tableViewTitle')}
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
                title={t('patReq.cardsViewTitle')}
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

        <div className="p-4 sm:p-6">
          {errorMsg && (
            <div className="mb-4 p-3.5 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-xs font-bold text-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {loadingData ? (
            <div className="space-y-3 py-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-20 rounded-2xl bg-white/[0.03] border border-white/[0.06] animate-pulse"
                />
              ))}
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="py-14 px-4 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 flex items-center justify-center">
                {statusFilter === 'completed' ? (
                  <Archive className="w-7 h-7 text-emerald-300" />
                ) : (
                  <Pill className="w-7 h-7" />
                )}
              </div>
              <div className="text-sm font-black text-white">
                {statusFilter === 'completed'
                  ? t('patReq.emptyArchiveTitle')
                  : t('patReq.emptyActiveTitle')}
              </div>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                {statusFilter === 'completed'
                  ? t('patReq.emptyArchiveDesc')
                  : t('patReq.emptyActiveDesc')}
              </p>
            </div>
          ) : (
            <>
              <div className="lg:hidden">{renderCardsGrid()}</div>

              <div className="hidden lg:block">
                {viewMode === 'table' ? (
                  <div className="overflow-x-auto">
                    <table
                      className={`w-full ${isRTL ? 'text-right' : 'text-left'} border-separate border-spacing-y-3`}
                    >
                      <thead>
                        <tr className="text-[11px] font-black text-slate-400 uppercase tracking-wider">
                          <th className="pb-1 px-4">{t('patReq.colOrderAndMed')}</th>
                          <th className="pb-1 px-4">{t('patReq.colAttachments')}</th>
                          <th className="pb-1 px-4">{t('patReq.colAddressAndPhone')}</th>
                          <th className="pb-1 px-4">{t('patReq.colProgressAndStatus')}</th>
                          <th className={`pb-1 px-4 ${isRTL ? 'text-left' : 'text-right'}`}>
                            {t('patReq.colActions')}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredRequests.map((req) => {
                          const bucket = normalizeStatus(req.status);
                          const hasPhotos = Boolean(
                            req.prescriptionImageUrl || req.medicationImageUrl
                          );
                          const canRateCourier =
                            bucket === 'completed' &&
                            Boolean(req.courierId) &&
                            req.courierId !== userId;

                          return (
                            <React.Fragment key={req.id}>
                              <tr className="bg-gradient-to-l from-[#0f2231]/90 via-[#0b1926]/95 to-[#08121d]/95 hover:from-[#132b3e] transition shadow-lg">
                                <td
                                  className={`py-4 px-4 ${isRTL ? 'rounded-r-2xl border-y border-r' : 'rounded-l-2xl border-y border-l'} border-cyan-400/20 align-middle`}
                                >
                                  <div className="flex items-center gap-3.5">
                                    <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center shrink-0">
                                      <Pill className="w-5 h-5" />
                                    </div>
                                    <div className="min-w-0 space-y-1">
                                      <div className="flex items-center gap-2">
                                        <span
                                          dir="ltr"
                                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/[0.06] border border-white/10 text-[10px] font-mono font-bold text-cyan-300"
                                        >
                                          <Hash className="w-2.5 h-2.5" />
                                          {formatOrderCode(req.id)}
                                        </span>
                                        <span className="text-[10px] text-slate-400">
                                          {formatTimeAgo(req.createdAt)}
                                        </span>
                                      </div>

                                      <div className="text-sm font-black text-white truncate max-w-[220px]">
                                        {req.medicationName}
                                      </div>

                                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate max-w-[220px]">
                                        <Building2 className="w-3 h-3 text-cyan-400/80 shrink-0" />
                                        <span>{req.pharmacyName}</span>
                                      </div>
                                    </div>
                                  </div>
                                </td>

                                <td className="py-4 px-4 border-y border-cyan-400/20 align-middle">
                                  {hasPhotos ? (
                                    <div className="flex items-center gap-2">
                                      {req.prescriptionImageUrl && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setIsPreviewZoomed(false);
                                            setPreviewImageUrl(req.prescriptionImageUrl);
                                          }}
                                          className="group relative w-12 h-12 rounded-xl overflow-hidden border border-cyan-400/40 bg-black/50 shrink-0 cursor-pointer"
                                          title={t('patReq.previewAttachment1')}
                                        >
                                          <img
                                            src={req.prescriptionImageUrl}
                                            alt={t('patReq.attachment1Alt')}
                                            className="w-full h-full object-cover group-hover:scale-110 transition"
                                          />
                                          <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                                            <Eye className="w-4 h-4 text-white" />
                                          </span>
                                        </button>
                                      )}
                                      {req.medicationImageUrl && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setIsPreviewZoomed(false);
                                            setPreviewImageUrl(req.medicationImageUrl);
                                          }}
                                          className="group relative w-12 h-12 rounded-xl overflow-hidden border border-teal-400/40 bg-black/50 shrink-0 cursor-pointer"
                                          title={t('patReq.previewAttachment2')}
                                        >
                                          <img
                                            src={req.medicationImageUrl}
                                            alt={t('patReq.attachment2Alt')}
                                            className="w-full h-full object-cover group-hover:scale-110 transition"
                                          />
                                          <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                                            <Eye className="w-4 h-4 text-white" />
                                          </span>
                                        </button>
                                      )}
                                    </div>
                                  ) : req.prescriptionCode ? (
                                    <span
                                      dir="ltr"
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-[11px] font-mono font-bold text-cyan-200"
                                    >
                                      <FileText className="w-3.5 h-3.5" />
                                      {req.prescriptionCode}
                                    </span>
                                  ) : (
                                    <span className="text-[11px] text-slate-500 font-semibold">
                                      {t('patReq.textOnlyRequest')}
                                    </span>
                                  )}
                                </td>

                                <td className="py-4 px-4 border-y border-cyan-400/20 align-middle">
                                  <div className="space-y-1 max-w-[230px]">
                                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                                      <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                                      <span className="truncate">
                                        {req.district ? `${req.city} • ${req.district}` : req.city}
                                      </span>
                                    </div>
                                    {req.deliveryAddress && (
                                      <div
                                        className={`text-[11px] text-slate-300/85 truncate ${isRTL ? 'pr-5' : 'pl-5'}`}
                                      >
                                        {req.deliveryAddress}
                                      </div>
                                    )}
                                    {req.patientPhone && (
                                      <div
                                        className={`flex items-center gap-1.5 text-[11px] font-mono text-emerald-300/90 ${isRTL ? 'pr-5' : 'pl-5'}`}
                                      >
                                        <Phone className="w-3 h-3 shrink-0" />
                                        <span dir="ltr">{req.patientPhone}</span>
                                      </div>
                                    )}
                                  </div>
                                </td>

                                <td className="py-4 px-4 border-y border-cyan-400/20 align-middle">
                                  <div className="space-y-2.5">
                                    <div className="flex items-center gap-2">
                                      <span
                                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black border ${
                                          bucket === 'completed'
                                            ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-300'
                                            : bucket === 'in_progress'
                                              ? 'bg-amber-500/20 border-amber-400/45 text-amber-300'
                                              : 'bg-sky-500/20 border-sky-400/45 text-sky-300'
                                        }`}
                                      >
                                        {bucket === 'completed' ? (
                                          <>
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                            <span>{t('patReq.statusDeliveredSuccess')}</span>
                                          </>
                                        ) : bucket === 'in_progress' ? (
                                          <>
                                            <Truck className="w-3.5 h-3.5" />
                                            <span>{t('patReq.statusCourierOnWay')}</span>
                                          </>
                                        ) : (
                                          <>
                                            <Clock className="w-3.5 h-3.5" />
                                            <span>{t('patReq.statusWaitingCourier')}</span>
                                          </>
                                        )}
                                      </span>
                                    </div>

                                    <OrderProgressStepper bucket={bucket} />

                                    {req.courierId && (
                                      <div className="pt-0.5">
                                        <CourierVerifiedBadge
                                          key={`${req.courierId}-${badgeRefreshKey}`}
                                          courierId={req.courierId}
                                          courierName={req.courierName}
                                        />
                                      </div>
                                    )}
                                  </div>
                                </td>

                                <td
                                  className={`py-4 px-4 ${isRTL ? 'rounded-l-2xl border-y border-l' : 'rounded-r-2xl border-y border-r'} border-cyan-400/20 align-middle`}
                                >
                                  <div className="flex items-center justify-end gap-2">
                                    <Link
                                      href={`/messages?requestId=${encodeURIComponent(req.id)}`}
                                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-xs font-black text-cyan-200 transition whitespace-nowrap"
                                    >
                                      <MessageSquare className="w-3.5 h-3.5" />
                                      <span>{t('patReq.chatCourierBtn')}</span>
                                    </Link>
                                  </div>
                                </td>
                              </tr>

                              {canRateCourier && req.courierId && (
                                <tr>
                                  <td colSpan={5} className="pt-0 pb-2 px-2">
                                    <RateDeliveryCard
                                      orderId={req.id}
                                      courierId={req.courierId}
                                      courierName={req.courierName}
                                      patientId={userId}
                                      onRated={onBumpBadgeRefresh}
                                    />
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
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
      </section>

      {/* نافذة معاينة الصورة المرفقة مع زر رجوع وتكبير داخل التطبيق */}
      {previewImageUrl && (
        <div
          onClick={() => {
            setPreviewImageUrl(null);
            setIsPreviewZoomed(false);
          }}
          className="fixed inset-0 z-[150] bg-black/85 backdrop-blur-xl flex items-center justify-center p-3 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full rounded-3xl bg-[#07101c] border border-cyan-400/40 p-3.5 shadow-2xl space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
              <button
                type="button"
                onClick={() => {
                  setPreviewImageUrl(null);
                  setIsPreviewZoomed(false);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-black shadow-lg shadow-rose-600/25 transition cursor-pointer"
              >
                <ArrowRight className={`w-4 h-4 ${isRTL ? '' : 'rotate-180'}`} />
                <span>{lang === 'tr' ? 'Geri Dön' : lang === 'en' ? 'Back' : 'رجوع'}</span>
              </button>

              <span className="text-xs font-black text-cyan-200">
                {t('patReq.attachmentPreviewTitle')}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPreviewZoomed((prev) => !prev)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-xs font-bold text-cyan-200 cursor-pointer"
                >
                  {isPreviewZoomed ? (
                    <ZoomOut className="w-3.5 h-3.5" />
                  ) : (
                    <ZoomIn className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isPreviewZoomed
                      ? lang === 'tr'
                        ? 'Küçült'
                        : lang === 'en'
                          ? 'Reset'
                          : 'تصغير'
                      : lang === 'tr'
                        ? 'Yakınlaştır'
                        : lang === 'en'
                          ? 'Zoom'
                          : 'تكبير'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewImageUrl(null);
                    setIsPreviewZoomed(false);
                  }}
                  className="w-8 h-8 rounded-xl bg-white/10 hover:bg-rose-500/30 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="max-h-[75vh] overflow-auto rounded-2xl bg-black flex items-center justify-center p-1">
              <img
                src={previewImageUrl}
                alt={t('patReq.attachmentPreviewAlt')}
                onClick={() => setIsPreviewZoomed((prev) => !prev)}
                className={`rounded-xl transition-transform duration-200 ${
                  isPreviewZoomed
                    ? 'max-w-none w-[160%] cursor-zoom-out'
                    : 'w-full max-h-[72vh] object-contain cursor-zoom-in'
                }`}
              />
            </div>
          </div>
        </div>
      )}

      {/* نافذة إرسال طلب دواء جديد */}
      {createModalOpen && (
        <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-xl flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl bg-[#091220] border border-cyan-400/35 shadow-2xl overflow-hidden my-auto">
            <div className="px-5 py-4 bg-[#060c16] border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 flex items-center justify-center">
                  <Pill className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white">{t('patReq.createModalTitle')}</h3>
                  <p className="text-[11px] text-slate-400">{t('patReq.createModalSubtitle')}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setModalErrorMsg(null);
                  setCreateModalOpen(false);
                }}
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleFormSubmit}
              className="p-5 sm:p-6 space-y-4 max-h-[84vh] overflow-y-auto"
            >
              {modalErrorMsg && (
                <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-400/40 text-xs font-bold text-rose-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{modalErrorMsg}</span>
                </div>
              )}

              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => {
                  handleAddPhoto(e.target.files?.[0]);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  handleAddPhoto(e.target.files?.[0]);
                  e.target.value = '';
                }}
                className="hidden"
              />

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setPhotoPickerOpen(true)}
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-l from-cyan-500/15 via-teal-500/10 to-cyan-500/15 hover:from-cyan-500/25 hover:to-teal-500/20 border border-dashed border-cyan-400/50 text-cyan-200 flex items-center justify-center gap-2.5 transition cursor-pointer shadow-inner"
                >
                  <Paperclip className="w-4 h-4 text-cyan-300" />
                  <span className="text-xs sm:text-sm font-black">
                    {attachedPhotos.length === 0
                      ? t('patReq.attachPhotoBtn')
                      : attachedPhotos.length === 1
                        ? t('patReq.attachExtraPhotoBtn')
                        : t('patReq.changeAttachedPhotosBtn')}
                  </span>
                </button>

                {attachedPhotos.length > 0 && (
                  <div className="grid grid-cols-2 gap-2.5">
                    {attachedPhotos.map((photo, idx) => (
                      <div
                        key={photo.preview}
                        className="relative group rounded-2xl overflow-hidden border border-emerald-400/40 bg-[#050912]"
                      >
                        <img
                          src={photo.preview}
                          alt={String(t('patReq.attachedPhotoAlt', { num: idx + 1 })).replace(
                            '{num}',
                            String(idx + 1)
                          )}
                          className="w-full h-24 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(idx)}
                          title={t('patReq.removePhotoTitle')}
                          className={`absolute top-1.5 ${isRTL ? 'left-1.5' : 'right-1.5'} w-6 h-6 rounded-full bg-black/75 hover:bg-rose-500 text-white flex items-center justify-center transition cursor-pointer`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                        <span
                          className={`absolute bottom-1.5 ${isRTL ? 'right-1.5' : 'left-1.5'} px-2 py-0.5 rounded-md bg-black/75 text-[10px] font-bold text-emerald-300`}
                        >
                          {idx === 0 ? t('patReq.photo1Badge') : t('patReq.photo2Badge')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-slate-300">
                    {t('patReq.medNameLabel')}
                  </label>
                  <input
                    type="text"
                    placeholder={t('patReq.medNamePlaceholder')}
                    value={newForm.medication_name}
                    onChange={(e) => setNewForm({ ...newForm, medication_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#050912] border border-white/10 focus:border-cyan-400 text-xs text-white outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-slate-300">
                    {t('patReq.rxCodeLabel')}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="4X9K2M"
                    value={newForm.prescription_code}
                    onChange={(e) => setNewForm({ ...newForm, prescription_code: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#050912] border border-white/10 focus:border-cyan-400 text-xs text-white text-left outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-slate-300">
                    {t('patReq.cityLabel')}
                  </label>
                  <div className="relative">
                    <MapPin
                      className={`w-3.5 h-3.5 text-cyan-400 absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 pointer-events-none`}
                    />
                    <select
                      value={newForm.city}
                      onChange={(e) => {
                        const selectedCity = e.target.value;
                        const firstDistrict = TURKEY_DISTRICTS[selectedCity]?.[0] || '';
                        setCustomDistrictMode(false);
                        setNewForm({
                          ...newForm,
                          city: selectedCity,
                          district: firstDistrict,
                        });
                      }}
                      className={`w-full appearance-none ${isRTL ? 'pl-8 pr-9' : 'pr-8 pl-9'} py-2.5 rounded-xl bg-[#050912] border border-white/10 focus:border-cyan-400 text-xs font-bold text-white outline-none cursor-pointer`}
                    >
                      {TURKEY_CITIES.map((c) => (
                        <option key={c} value={c} className="bg-slate-900">
                          {c}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-slate-400 absolute ${isRTL ? 'left-3' : 'right-3'} top-1/2 -translate-y-1/2 pointer-events-none`}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-slate-300">
                    {t('patReq.districtLabel')}
                  </label>
                  {!customDistrictMode && availableDistricts.length > 0 ? (
                    <div className="relative">
                      <select
                        value={newForm.district}
                        onChange={(e) => {
                          if (e.target.value === '__custom__') {
                            setCustomDistrictMode(true);
                            setNewForm({ ...newForm, district: '' });
                          } else {
                            setNewForm({ ...newForm, district: e.target.value });
                          }
                        }}
                        className={`w-full appearance-none ${isRTL ? 'pl-8 pr-3.5' : 'pr-8 pl-3.5'} py-2.5 rounded-xl bg-[#050912] border border-white/10 focus:border-cyan-400 text-xs font-bold text-white outline-none cursor-pointer`}
                      >
                        {availableDistricts.map((d) => (
                          <option key={d} value={d} className="bg-slate-900">
                            {d}
                          </option>
                        ))}
                        <option value="__custom__" className="bg-slate-900 text-cyan-300">
                          {t('patReq.otherDistrictOption')}
                        </option>
                      </select>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-slate-400 absolute ${isRTL ? 'left-3' : 'right-3'} top-1/2 -translate-y-1/2 pointer-events-none`}
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        required
                        placeholder={t('patReq.typeDistrictPlaceholder')}
                        value={newForm.district}
                        onChange={(e) => setNewForm({ ...newForm, district: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#050912] border border-white/10 focus:border-cyan-400 text-xs text-white outline-none"
                      />
                      {availableDistricts.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setCustomDistrictMode(false);
                            setNewForm({
                              ...newForm,
                              district: availableDistricts[0] || '',
                            });
                          }}
                          className="px-2.5 py-2.5 rounded-xl bg-slate-800 text-[10px] font-bold text-cyan-300 shrink-0 cursor-pointer"
                        >
                          {t('patReq.districtListBtn')}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-slate-300">
                    {t('patReq.phoneLabel')}
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    required
                    placeholder="05XX XXX XX XX"
                    value={newForm.patient_phone}
                    onChange={(e) => setNewForm({ ...newForm, patient_phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#050912] border border-white/10 focus:border-cyan-400 text-xs text-white text-left outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-slate-300">
                    {t('patReq.pharmacyLabel')}
                  </label>
                  <input
                    type="text"
                    placeholder={t('patReq.pharmacyPlaceholder')}
                    value={newForm.pharmacy_name}
                    onChange={(e) => setNewForm({ ...newForm, pharmacy_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#050912] border border-white/10 focus:border-cyan-400 text-xs text-white outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-slate-300">
                  {t('patReq.deliveryAddressLabel')}
                </label>
                <input
                  ref={addressInputRef}
                  type="text"
                  required
                  placeholder={t('patReq.deliveryAddressPlaceholder')}
                  value={newForm.delivery_address}
                  onChange={(e) => setNewForm({ ...newForm, delivery_address: e.target.value })}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-[#050912] border text-xs text-white outline-none transition ${
                    modalErrorMsg && !newForm.delivery_address.trim()
                      ? 'border-rose-400 ring-1 ring-rose-400/50'
                      : 'border-white/10 focus:border-cyan-400'
                  }`}
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setModalErrorMsg(null);
                    setCreateModalOpen(false);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submittingNew}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-l from-cyan-400 to-teal-400 text-slate-950 text-xs font-black shadow-lg shadow-cyan-500/20 cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {submittingNew ? t('patReq.submittingBtn') : t('patReq.submitRequestBtn')}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* نافذة اختيار مصدر الصورة */}
      {photoPickerOpen && (
        <div
          onClick={() => setPhotoPickerOpen(false)}
          className="fixed inset-0 z-[130] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-3xl bg-[#0b1525]/95 border border-cyan-400/35 shadow-[0_25px_70px_rgba(0,0,0,0.85)] p-5 space-y-3"
          >
            <div className="flex items-center justify-between pb-1">
              <span className="text-xs font-black text-slate-200">{t('patReq.attachPhotoBtn')}</span>
              <button
                type="button"
                onClick={() => setPhotoPickerOpen(false)}
                className="w-7 h-7 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => openLiveCamera('environment')}
                className={`w-full p-4 rounded-2xl bg-gradient-to-l from-cyan-500/20 to-[#0f2234] hover:from-cyan-500/30 hover:to-[#132b42] border border-cyan-400/40 flex items-center gap-3.5 ${isRTL ? 'text-right' : 'text-left'} transition cursor-pointer group`}
              >
                <div className="w-11 h-11 rounded-2xl bg-cyan-400/20 border border-cyan-300/40 text-cyan-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-black text-white">
                    {t('patReq.takePhotoMobileTitle')}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {t('patReq.takePhotoMobileSub')}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPhotoPickerOpen(false);
                  galleryInputRef.current?.click();
                }}
                className={`w-full p-4 rounded-2xl bg-gradient-to-l from-teal-500/15 to-[#0d1c2c] hover:from-teal-500/25 hover:to-[#11253a] border border-white/15 hover:border-teal-400/40 flex items-center gap-3.5 ${isRTL ? 'text-right' : 'text-left'} transition cursor-pointer group`}
              >
                <div className="w-11 h-11 rounded-2xl bg-teal-400/15 border border-teal-300/30 text-teal-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-black text-white">
                    {t('patReq.chooseFromGalleryTitle')}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {t('patReq.chooseFromGallerySub')}
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* نافذة الكاميرا الحية المباشرة */}
      {cameraModalOpen && (
        <div className="fixed inset-0 z-[140] bg-black/90 backdrop-blur-xl flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#07101c] border border-cyan-400/40 shadow-2xl overflow-hidden">
            <div className="px-4 py-3.5 bg-[#050b14] border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-black text-white">{t('patReq.liveCameraTitle')}</span>
              </div>
              <button
                type="button"
                onClick={stopLiveCamera}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-rose-500/30 text-slate-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative bg-black aspect-[4/3] w-full overflow-hidden">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-4 bg-[#050b14] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() =>
                  openLiveCamera(cameraFacingMode === 'environment' ? 'user' : 'environment')
                }
                className="px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                <span>{t('patReq.switchCameraBtn')}</span>
              </button>

              <button
                type="button"
                onClick={capturePhotoFromLiveCamera}
                className="flex-1 py-3 px-5 rounded-2xl bg-gradient-to-l from-cyan-400 to-teal-400 text-slate-950 text-xs font-black shadow-lg shadow-cyan-500/25 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>{t('patReq.capturePhotoBtn')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}