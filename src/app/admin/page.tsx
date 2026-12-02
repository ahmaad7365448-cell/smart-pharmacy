'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@supabase/supabase-js';
import {
  ShieldAlert,
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  MapPin,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Download,
  ArrowRight,
  Phone,
  FileText,
  Eye,
  X,
  Loader2,
  Sparkles,
  Bike,
  AlertTriangle,
  RotateCcw,
  RotateCw,
  CalendarClock,
  ZoomIn,
  ZoomOut,
  ExternalLink,
  Image as ImageIcon,
  Lock,
} from 'lucide-react';
import { useUserRole } from '@/lib/useUserRole';

type CourierVerificationStatus = 'pending' | 'approved' | 'rejected';

interface RawDocumentField {
  key: string;
  label: string;
  rawUrl: string;
}

interface ResolvedDocumentItem {
  key: string;
  label: string;
  url: string;
}

interface CourierProfileRecord {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  city: string;
  district: string;
  vehicle_type: string;
  plate_number: string;
  raw_documents: RawDocumentField[];
  status: CourierVerificationStatus;
  rejection_reason: string;
  created_at: string;
}

const KNOWN_DOCUMENT_COLUMNS: { keys: string[]; label: string }[] = [
  {
    keys: ['id_document_url', 'id_card_url', 'identity_url', 'kimlik_url', 'document_url'],
    label: 'بطاقة الهوية / الإقامة',
  },
  {
    keys: ['id_front_url', 'id_card_front_url'],
    label: 'الهوية / الإقامة (الوجه الأمامي)',
  },
  {
    keys: ['id_back_url', 'id_card_back_url'],
    label: 'الهوية / الإقامة (الوجه الخلفي)',
  },
  {
    keys: [
      'license_document_url',
      'driver_license_url',
      'driving_license_url',
      'ehliyet_url',
    ],
    label: 'رخصة القيادة',
  },
  {
    keys: ['vehicle_document_url', 'vehicle_photo_url', 'ruhsat_url'],
    label: 'وثيقة / صورة المركبة',
  },
  {
    keys: ['selfie_url', 'photo_url', 'avatar_url'],
    label: 'الصورة الشخصية للمندوب',
  },
];

const STORAGE_BUCKETS_TO_CHECK = [
  'courier-documents',
  'documents',
  'couriers',
  'verifications',
  'ids',
  'avatars',
];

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

function formatVehicleLabel(rawVehicle?: string | null): string {
  const val = (rawVehicle || '').trim();
  if (!val) return 'دراجة نارية / مركبة معتمدة';
  const lower = val.toLowerCase();
  if (lower === 'motorcycle' || lower === 'motorbike') return 'دراجة نارية (Motorcycle)';
  if (lower === 'car' || lower === 'auto') return 'سيارة (Car)';
  if (lower === 'bicycle' || lower === 'bike') return 'دراجة هوائية (Bicycle)';
  if (lower === 'scooter') return 'سكوتر (Scooter)';
  return val;
}

function extractRawDocuments(raw: Record<string, any>): RawDocumentField[] {
  const docs: RawDocumentField[] = [];
  const usedKeys = new Set<string>();
  const seenValues = new Set<string>();

  for (const group of KNOWN_DOCUMENT_COLUMNS) {
    for (const key of group.keys) {
      const val = typeof raw[key] === 'string' ? raw[key].trim() : '';
      if (val && !seenValues.has(val)) {
        docs.push({ key, label: group.label, rawUrl: val });
        usedKeys.add(key);
        seenValues.add(val);
      }
    }
  }

  // التقاط أي أعمدة إضافية للوثائق أو الصور في الجدول
  for (const [key, value] of Object.entries(raw)) {
    if (usedKeys.has(key)) continue;
    if (typeof value !== 'string') continue;
    const trimmed = value.trim();
    if (!trimmed || seenValues.has(trimmed)) continue;

    if (/(doc|card|license|kimlik|ehliyet|id_|photo|image)/i.test(key)) {
      docs.push({
        key,
        label: 'وثيقة مرفقة',
        rawUrl: trimmed,
      });
      seenValues.add(trimmed);
    }
  }

  return docs;
}

function normalizeCourierRow(raw: Record<string, any>): CourierProfileRecord {
  const rawStatus = String(
    raw.verification_status || raw.courier_status || raw.status || ''
  ).toLowerCase();

  let status: CourierVerificationStatus = 'pending';
  if (rawStatus === 'rejected' || rawStatus === 'suspended' || rawStatus === 'banned') {
    status = 'rejected';
  } else if (
    rawStatus === 'approved' ||
    rawStatus === 'active' ||
    rawStatus === 'verified' ||
    raw.is_verified === true
  ) {
    status = 'approved';
  }

  return {
    id: String(raw.id),
    full_name: raw.full_name || raw.name || 'مندوب توصيل مسجل',
    email: raw.email || '',
    phone: raw.phone || raw.phone_number || '',
    city: raw.city || 'Bursa',
    district: raw.district || '',
    vehicle_type: formatVehicleLabel(raw.vehicle_type),
    plate_number: raw.plate_number || raw.license_plate || '',
    raw_documents: extractRawDocuments(raw),
    status,
    rejection_reason: raw.rejection_reason || '',
    created_at: raw.created_at || new Date().toISOString(),
  };
}

function formatArabicDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

function isPdfDocument(url: string): boolean {
  return /\.pdf(\?|#|$)/i.test(url);
}

function parseSupabaseStorageUrl(url: string): { bucket: string; path: string } | null {
  try {
    const parsed = new URL(url);
    const match = parsed.pathname.match(
      /\/storage\/v1\/object\/(?:public|authenticated|sign)\/([^/]+)\/(.+)$/
    );
    if (match) {
      return {
        bucket: decodeURIComponent(match[1]),
        path: decodeURIComponent(match[2]),
      };
    }
  } catch {
    return null;
  }
  return null;
}

export default function AdminCourierManagementPage() {
  const supabase = useMemo(() => getAuthenticatedSupabase(), []);
  const { user, role, loading: authLoading } = useUserRole();

  const isAdmin = role === 'admin' || role === 'super_admin';

  const [couriers, setCouriers] = useState<CourierProfileRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // الفلتر الموحد بين البطاقات الأربع العلوية والتبويبات والجدول
  const [activeTab, setActiveTab] = useState<'all' | CourierVerificationStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('all');

  // نافذة الفحص والوثائق والعارض المكبّر
  const [inspectCourier, setInspectCourier] = useState<CourierProfileRecord | null>(null);
  const [resolvedDocs, setResolvedDocs] = useState<ResolvedDocumentItem[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [failedDocKeys, setFailedDocKeys] = useState<Record<string, boolean>>({});

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [rotationDeg, setRotationDeg] = useState(0);

  const [rejectTarget, setRejectTarget] = useState<CourierProfileRecord | null>(null);
  const [rejectionReasonInput, setRejectionReasonInput] = useState('');

  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const tableSectionRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ type, text });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const ensureAuthenticatedClient = useCallback(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.user) return session.user;

    const tokens = extractTokensFromCookies();
    if (tokens) {
      const { data } = await supabase.auth.setSession(tokens);
      if (data.session?.user) return data.session.user;
    }
    return null;
  }, [supabase]);

  // حل وعرض جميع صور ووثائق المندوب تلقائياً (سواء كانت روابط مباشرة أو مسارات Storage خاصة)
  useEffect(() => {
    if (!inspectCourier) {
      setResolvedDocs([]);
      setFailedDocKeys({});
      setLightboxIndex(null);
      return;
    }

    let cancelled = false;
    setFailedDocKeys({});

    // عرض فوري للروابط المباشرة ريثما يتم التحقق من روابط التخزين الموقّعة
    const immediate: ResolvedDocumentItem[] = inspectCourier.raw_documents
      .filter((d) => /^(https?:|data:|blob:)/i.test(d.rawUrl))
      .map((d) => ({
        key: d.key,
        label: d.label,
        url: d.rawUrl,
      }));
    setResolvedDocs(immediate);

    async function resolveAllDocuments() {
      setLoadingDocs(true);
      try {
        await ensureAuthenticatedClient();
        const finalItems: ResolvedDocumentItem[] = [];
        const seenResolved = new Set<string>();

        for (const doc of inspectCourier!.raw_documents) {
          let resolvedUrl = doc.rawUrl;

          // 1. إذا كان رابط Supabase Storage، نولّد له Signed URL ليعمل حتى لو كان البوكت Private
          const storageInfo = parseSupabaseStorageUrl(doc.rawUrl);
          if (storageInfo) {
            const { data: signedData } = await supabase.storage
              .from(storageInfo.bucket)
              .createSignedUrl(storageInfo.path, 3600);
            if (signedData?.signedUrl) {
              resolvedUrl = signedData.signedUrl;
            }
          } else if (!/^(https?:|data:|blob:)/i.test(doc.rawUrl)) {
            // 2. إذا كان مساراً نسبياً في Storage (مثل: courier-documents/uid/id.jpg أو uid/id.jpg)
            const cleanPath = doc.rawUrl.replace(/^\/+/, '');
            const firstSlash = cleanPath.indexOf('/');
            const candidateBuckets =
              firstSlash > 0
                ? [cleanPath.slice(0, firstSlash), ...STORAGE_BUCKETS_TO_CHECK]
                : STORAGE_BUCKETS_TO_CHECK;

            for (const bucket of candidateBuckets) {
              const filePath =
                firstSlash > 0 && cleanPath.startsWith(`${bucket}/`)
                  ? cleanPath.slice(bucket.length + 1)
                  : cleanPath;

              const { data: signedData } = await supabase.storage
                .from(bucket)
                .createSignedUrl(filePath, 3600);

              if (signedData?.signedUrl) {
                resolvedUrl = signedData.signedUrl;
                break;
              }

              const { data: pubData } = supabase.storage.from(bucket).getPublicUrl(filePath);
              if (pubData?.publicUrl) {
                resolvedUrl = pubData.publicUrl;
              }
            }
          }

          if (resolvedUrl && !seenResolved.has(resolvedUrl)) {
            seenResolved.add(resolvedUrl);
            finalItems.push({
              key: doc.key,
              label: doc.label,
              url: resolvedUrl,
            });
          }
        }

        // 3. في حال عدم وجود رابط محفوظ في الجدول، نبحث في مجلد المندوب داخل Storage تلقائياً
        if (finalItems.length === 0) {
          for (const bucket of STORAGE_BUCKETS_TO_CHECK) {
            const { data: files } = await supabase.storage
              .from(bucket)
              .list(inspectCourier!.id, { limit: 10 });

            if (files && files.length > 0) {
              for (const file of files) {
                if (!file.name || file.name === '.emptyFolderPlaceholder') continue;
                const fullPath = `${inspectCourier!.id}/${file.name}`;
                const { data: signedData } = await supabase.storage
                  .from(bucket)
                  .createSignedUrl(fullPath, 3600);

                const url =
                  signedData?.signedUrl ||
                  supabase.storage.from(bucket).getPublicUrl(fullPath).data.publicUrl;

                if (url && !seenResolved.has(url)) {
                  seenResolved.add(url);
                  finalItems.push({
                    key: `${bucket}-${file.name}`,
                    label: file.name,
                    url,
                  });
                }
              }
              if (finalItems.length > 0) break;
            }
          }
        }

        if (!cancelled) {
          setResolvedDocs(finalItems);
        }
      } finally {
        if (!cancelled) setLoadingDocs(false);
      }
    }

    resolveAllDocuments();
    return () => {
      cancelled = true;
    };
  }, [ensureAuthenticatedClient, inspectCourier, supabase]);

  // إغلاق النوافذ والتنقل بلوحة المفاتيح
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (lightboxIndex !== null) {
          setLightboxIndex(null);
        } else if (rejectTarget) {
          setRejectTarget(null);
        } else if (inspectCourier) {
          setInspectCourier(null);
        }
      } else if (lightboxIndex !== null && resolvedDocs.length > 1) {
        if (e.key === 'ArrowLeft') {
          setZoomLevel(1);
          setRotationDeg(0);
          setLightboxIndex((prev) =>
            prev === null ? 0 : (prev + 1) % resolvedDocs.length
          );
        } else if (e.key === 'ArrowRight') {
          setZoomLevel(1);
          setRotationDeg(0);
          setLightboxIndex((prev) =>
            prev === null ? 0 : (prev - 1 + resolvedDocs.length) % resolvedDocs.length
          );
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [inspectCourier, lightboxIndex, rejectTarget, resolvedDocs.length]);

  const fetchCouriers = useCallback(
    async (silent = false) => {
      if (!silent) setLoadingData(true);
      try {
        await ensureAuthenticatedClient();
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('role', 'courier')
          .order('created_at', { ascending: false });

        if (error) {
          if (!silent) {
            showToast('error', `تعذر جلب سجل المناديب: ${error.message}`);
          }
          return;
        }

        setCouriers((data || []).map(normalizeCourierRow));
      } finally {
        if (!silent) setLoadingData(false);
      }
    },
    [ensureAuthenticatedClient, showToast, supabase]
  );

  useEffect(() => {
    if (authLoading) return;
    if (!isAdmin) {
      setLoadingData(false);
      return;
    }

    fetchCouriers(false);

    const channel = supabase
      .channel('admin-couriers-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => {
          fetchCouriers(true);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [authLoading, fetchCouriers, isAdmin, supabase]);

  async function updateCourierVerification(
    courierId: string,
    nextStatus: CourierVerificationStatus,
    reason = ''
  ) {
    setActionLoadingId(courierId);
    try {
      await ensureAuthenticatedClient();

      const { data: currentRow, error: readErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', courierId)
        .single();

      if (readErr || !currentRow) {
        showToast('error', `تعذر الوصول لملف المندوب: ${readErr?.message || 'غير موجود'}`);
        return;
      }

      const payload: Record<string, any> = {};
      if ('verification_status' in currentRow) payload.verification_status = nextStatus;
      if ('courier_status' in currentRow) payload.courier_status = nextStatus;
      if ('status' in currentRow) payload.status = nextStatus;
      if ('is_verified' in currentRow) payload.is_verified = nextStatus === 'approved';
      if ('rejection_reason' in currentRow) {
        payload.rejection_reason = nextStatus === 'rejected' ? reason : null;
      }

      if (Object.keys(payload).length === 0) {
        showToast(
          'error',
          'أعمدة الاعتماد غير موجودة في جدول profiles — نفّذ كود SQL في Supabase أولاً.'
        );
        return;
      }

      const { data: updatedRows, error: updateErr } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', courierId)
        .select('id');

      if (updateErr) {
        showToast('error', `تعذر تحديث حالة الحساب: ${updateErr.message}`);
        return;
      }

      if (!updatedRows || updatedRows.length === 0) {
        showToast(
          'error',
          'تم منع التحديث بواسطة سياسة الأمان (RLS) في جدول profiles.'
        );
        return;
      }

      setCouriers((prev) =>
        prev.map((item) =>
          item.id === courierId
            ? {
                ...item,
                status: nextStatus,
                rejection_reason: nextStatus === 'rejected' ? reason : '',
              }
            : item
        )
      );

      if (inspectCourier?.id === courierId) {
        setInspectCourier((prev) =>
          prev
            ? {
                ...prev,
                status: nextStatus,
                rejection_reason: nextStatus === 'rejected' ? reason : '',
              }
            : null
        );
      }

      const messagesMap: Record<CourierVerificationStatus, string> = {
        approved: 'تم اعتماد وتفعيل حساب المندوب بنجاح.',
        rejected: 'تم رفض / إيقاف حساب المندوب وتحديث السجل.',
        pending: 'تمت إعادة الملف إلى قائمة التدقيق والمراجعة.',
      };
      showToast('success', messagesMap[nextStatus]);
      await fetchCouriers(true);
    } finally {
      setActionLoadingId(null);
    }
  }

  const stats = useMemo(() => {
    return {
      total: couriers.length,
      pending: couriers.filter((c) => c.status === 'pending').length,
      approved: couriers.filter((c) => c.status === 'approved').length,
      rejected: couriers.filter((c) => c.status === 'rejected').length,
    };
  }, [couriers]);

  const availableCities = useMemo(() => {
    return Array.from(new Set(couriers.map((c) => c.city).filter(Boolean)));
  }, [couriers]);

  const hasActiveFilters =
    activeTab !== 'all' || cityFilter !== 'all' || searchQuery.trim().length > 0;

  const filteredCouriers = useMemo(() => {
    return couriers.filter((c) => {
      if (activeTab !== 'all' && c.status !== activeTab) return false;
      if (cityFilter !== 'all' && c.city !== cityFilter) return false;

      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const match =
          c.full_name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q) ||
          c.district.toLowerCase().includes(q) ||
          c.plate_number.toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [activeTab, cityFilter, couriers, searchQuery]);

  function handleSelectFilterFromCard(target: 'all' | CourierVerificationStatus) {
    setActiveTab(target);
    tableSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function resetAllFilters() {
    setActiveTab('all');
    setCityFilter('all');
    setSearchQuery('');
  }

  function openDocumentLightbox(index: number) {
    setZoomLevel(1);
    setRotationDeg(0);
    setLightboxIndex(index);
  }

  function handleExportCsv() {
    const headers = [
      'الاسم الكامل',
      'رقم الهاتف',
      'البريد الإلكتروني',
      'الولاية',
      'المنطقة',
      'المركبة',
      'الحالة',
      'ملاحظات / سبب الرفض',
      'تاريخ التسجيل',
    ];
    const statusLabels: Record<CourierVerificationStatus, string> = {
      pending: 'بانتظار التدقيق',
      approved: 'معتمد ونشط',
      rejected: 'مرفوض / موقوف',
    };

    const escapeCsv = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;

    const rows = filteredCouriers.map((c) => [
      escapeCsv(c.full_name),
      escapeCsv(c.phone),
      escapeCsv(c.email),
      escapeCsv(c.city),
      escapeCsv(c.district),
      escapeCsv(c.vehicle_type),
      escapeCsv(statusLabels[c.status]),
      escapeCsv(c.rejection_reason),
      escapeCsv(formatArabicDate(c.created_at)),
    ]);

    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `couriers-audit-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast('success', 'تم تصدير سجل المناديب بصيغة CSV بنجاح.');
  }

  function renderStatusBadge(status: CourierVerificationStatus) {
    if (status === 'approved') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[11px] font-black whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>معتمد ونشط</span>
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-400/40 text-rose-300 text-[11px] font-black whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5" />
          <span>مرفوض / موقوف</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px] font-black whitespace-nowrap">
        <Clock className="w-3.5 h-3.5" />
        <span>بانتظار التدقيق</span>
      </span>
    );
  }

  if (authLoading) {
    return (
      <div dir="rtl" className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
        <p className="text-xs sm:text-sm font-bold text-slate-400">
          جاري التحقق من صلاحيات القيادة والإدارة...
        </p>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div
        dir="rtl"
        className="max-w-lg mx-auto my-16 p-8 rounded-[2rem] bg-[#080e1c] border border-rose-400/35 text-center space-y-4"
      >
        <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-400/40 text-rose-300 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-black text-white">منطقة مخصصة للإدارة العليا فقط</h1>
        <p className="text-xs sm:text-sm text-slate-400">
          لا يملك حسابك صلاحية الوصول إلى مركز القيادة واعتماد المناديب.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-cyan-500/20 border border-cyan-400/45 text-cyan-200 text-xs font-black"
        >
          <span>العودة للصفحة الرئيسية</span>
        </Link>
      </div>
    );
  }

  const STAT_CARDS: {
    key: 'all' | CourierVerificationStatus;
    label: string;
    subtitle: string;
    value: number;
    icon: React.ComponentType<{ className?: string }>;
    borderClass: string;
    activeRingClass: string;
    iconBoxClass: string;
    valueClass: string;
  }[] = [
    {
      key: 'all',
      label: 'إجمالي الملفات',
      subtitle: 'عرض جميع المناديب',
      value: stats.total,
      icon: Users,
      borderClass: 'border-white/10 hover:border-cyan-400/45',
      activeRingClass: 'ring-2 ring-cyan-400/60 border-cyan-400/60 bg-cyan-500/[0.06]',
      iconBoxClass: 'bg-slate-800/90 border-white/10 text-slate-200',
      valueClass: 'text-white',
    },
    {
      key: 'pending',
      label: 'بانتظار التدقيق',
      subtitle: 'طلبات تحتاج مراجعة',
      value: stats.pending,
      icon: Clock,
      borderClass: 'border-amber-400/25 hover:border-amber-400/60',
      activeRingClass: 'ring-2 ring-amber-400/60 border-amber-400/60 bg-amber-500/[0.08]',
      iconBoxClass: 'bg-amber-500/15 border-amber-400/35 text-amber-300',
      valueClass: 'text-amber-300',
    },
    {
      key: 'approved',
      label: 'المعتمدون النشطون',
      subtitle: 'مصرح لهم بالتوصيل',
      value: stats.approved,
      icon: CheckCircle2,
      borderClass: 'border-emerald-400/25 hover:border-emerald-400/60',
      activeRingClass: 'ring-2 ring-emerald-400/60 border-emerald-400/60 bg-emerald-500/[0.08]',
      iconBoxClass: 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300',
      valueClass: 'text-emerald-300',
    },
    {
      key: 'rejected',
      label: 'ملفات مرفوضة',
      subtitle: 'حسابات موقوفة أو مرفوضة',
      value: stats.rejected,
      icon: XCircle,
      borderClass: 'border-rose-400/25 hover:border-rose-400/60',
      activeRingClass: 'ring-2 ring-rose-400/60 border-rose-400/60 bg-rose-500/[0.08]',
      iconBoxClass: 'bg-rose-500/15 border-rose-400/35 text-rose-300',
      valueClass: 'text-rose-300',
    },
  ];

  const activeLightboxDoc =
    lightboxIndex !== null && resolvedDocs[lightboxIndex] ? resolvedDocs[lightboxIndex] : null;

  return (
    <div dir="rtl" className="max-w-7xl mx-auto py-4 sm:py-8 space-y-6 pb-16">
      {/* إشعار تنفيذ العمليات */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 left-6 z-50 max-w-md flex items-center gap-2.5 px-5 py-3.5 rounded-2xl border text-xs sm:text-sm font-black shadow-2xl ${
            toast.type === 'success'
              ? 'bg-[#080e1c] border-emerald-400/50 text-emerald-200'
              : 'bg-[#080e1c] border-rose-400/50 text-rose-200'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* عارض ملء الشاشة للوثائق مع التكبير والتدوير والتنقل */}
      {activeLightboxDoc && (
        <div
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-md flex flex-col justify-between p-4"
        >
          {/* شريط أدوات العارض */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#080e1c] border border-cyan-400/40"
          >
            <div className="flex items-center gap-2.5">
              <ImageIcon className="w-4 h-4 text-cyan-400" />
              <span className="text-xs sm:text-sm font-black text-white">
                {activeLightboxDoc.label}
              </span>
              {resolvedDocs.length > 1 && lightboxIndex !== null && (
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 text-[11px] font-black">
                  {lightboxIndex + 1} / {resolvedDocs.length}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isPdfDocument(activeLightboxDoc.url) && (
                <>
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                    title="تصغير"
                    className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 cursor-pointer"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-black text-cyan-300 min-w-[44px] text-center tabular-nums">
                    {Math.round(zoomLevel * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                    title="تكبير"
                    className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 cursor-pointer"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRotationDeg((r) => (r + 90) % 360)}
                    title="تدوير 90 درجة"
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    <RotateCw className="w-4 h-4" />
                    <span className="hidden sm:inline">تدوير</span>
                  </button>
                </>
              )}

              <a
                href={activeLightboxDoc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 text-xs font-black"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>فتح مستقل</span>
              </a>

              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="p-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* منطقة عرض الصورة أو ملف PDF */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex-1 max-w-5xl w-full mx-auto my-3 rounded-3xl bg-[#050912] border border-white/10 overflow-auto flex items-center justify-center p-4"
          >
            {resolvedDocs.length > 1 && lightboxIndex !== null && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setZoomLevel(1);
                    setRotationDeg(0);
                    setLightboxIndex((lightboxIndex - 1 + resolvedDocs.length) % resolvedDocs.length);
                  }}
                  className="fixed right-6 top-1/2 -translate-y-1/2 z-10 p-3 rounded-2xl bg-[#080e1c]/90 hover:bg-cyan-500/20 border border-cyan-400/40 text-white shadow-xl cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoomLevel(1);
                    setRotationDeg(0);
                    setLightboxIndex((lightboxIndex + 1) % resolvedDocs.length);
                  }}
                  className="fixed left-6 top-1/2 -translate-y-1/2 z-10 p-3 rounded-2xl bg-[#080e1c]/90 hover:bg-cyan-500/20 border border-cyan-400/40 text-white shadow-xl cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              </>
            )}

            {isPdfDocument(activeLightboxDoc.url) ? (
              <iframe
                src={activeLightboxDoc.url}
                title={activeLightboxDoc.label}
                className="w-full h-[78vh] rounded-2xl bg-slate-950"
              />
            ) : (
              <img
                src={activeLightboxDoc.url}
                alt={activeLightboxDoc.label}
                style={{
                  transform: `scale(${zoomLevel}) rotate(${rotationDeg}deg)`,
                  transition: 'transform 0.2s ease',
                }}
                className="max-h-[76vh] max-w-full object-contain rounded-xl select-none"
              />
            )}
          </div>
        </div>
      )}

      {/* نافذة فحص ملف المندوب مع عرض الصور مباشرة */}
      {inspectCourier && (
        <div
          onClick={() => setInspectCourier(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-[2rem] bg-[#080e1c] border border-cyan-400/35 p-6 sm:p-8 space-y-5 shadow-2xl"
          >
            {/* ترويسة النافذة */}
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <div className="text-xs font-extrabold text-amber-300">
                  ملف التدقيق والامتثال اللوجستي
                </div>
                <h3 className="text-lg sm:text-xl font-black text-white mt-0.5">
                  {inspectCourier.full_name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectCourier(null)}
                className="w-9 h-9 rounded-xl bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* البيانات الأساسية */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#050912] border border-white/10 space-y-1">
                <span className="text-slate-400 block">رقم الهاتف للتواصل</span>
                {inspectCourier.phone ? (
                  <a
                    href={`tel:${inspectCourier.phone}`}
                    dir="ltr"
                    className="inline-flex items-center gap-1.5 font-black text-cyan-300 text-sm"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{inspectCourier.phone}</span>
                  </a>
                ) : (
                  <span className="text-slate-300 font-bold">غير مسجل</span>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-[#050912] border border-white/10 space-y-1">
                <span className="text-slate-400 block">البريد الإلكتروني</span>
                <span dir="ltr" className="font-bold text-white block truncate text-right">
                  {inspectCourier.email || '—'}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#050912] border border-white/10 space-y-1">
                <span className="text-slate-400 block">نطاق التوصيل</span>
                <span className="font-black text-white">
                  {inspectCourier.city}
                  {inspectCourier.district ? ` • ${inspectCourier.district}` : ''}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#050912] border border-white/10 space-y-1">
                <span className="text-slate-400 block">المركبة ورقم اللوحة</span>
                <span className="font-bold text-slate-200">
                  {inspectCourier.vehicle_type}
                  {inspectCourier.plate_number ? ` (${inspectCourier.plate_number})` : ''}
                </span>
              </div>
            </div>

            {/* =========================================================
                معرض الصور والوثائق المرفقة (تُعرض مباشرة داخل النافذة)
               ========================================================= */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-black text-cyan-300">
                  <ImageIcon className="w-4 h-4" />
                  <span>الوثائق والصور المرفقة ({resolvedDocs.length})</span>
                </div>
                {loadingDocs && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                    <span>جاري تحميل الصور...</span>
                  </span>
                )}
              </div>

              {resolvedDocs.length > 0 ? (
                <div
                  className={`grid gap-3.5 ${
                    resolvedDocs.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
                  }`}
                >
                  {resolvedDocs.map((doc, idx) => {
                    const isPdf = isPdfDocument(doc.url);
                    const isFailed = Boolean(failedDocKeys[doc.key]);

                    return (
                      <div
                        key={doc.key}
                        className="group rounded-2xl bg-[#050912] border border-cyan-400/25 hover:border-cyan-400/60 overflow-hidden transition shadow-lg"
                      >
                        {/* شريط عنوان الوثيقة */}
                        <div className="flex items-center justify-between px-3.5 py-2.5 bg-white/[0.03] border-b border-white/10">
                          <span className="text-xs font-black text-white truncate">
                            {doc.label}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openDocumentLightbox(idx)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 text-[11px] font-black cursor-pointer"
                            >
                              <ZoomIn className="w-3.5 h-3.5" />
                              <span>تكبير</span>
                            </button>
                            <a
                              href={doc.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="فتح في نافذة جديدة"
                              className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 hover:text-white"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </div>

                        {/* معاينة الصورة أو ملف PDF مباشرة */}
                        <div
                          onClick={() => openDocumentLightbox(idx)}
                          className="relative w-full h-56 sm:h-64 bg-black/70 flex items-center justify-center cursor-zoom-in overflow-hidden"
                        >
                          {isPdf ? (
                            <iframe
                              src={doc.url}
                              title={doc.label}
                              className="w-full h-full pointer-events-none"
                            />
                          ) : isFailed ? (
                            <div className="p-4 text-center space-y-2">
                              <AlertTriangle className="w-6 h-6 text-amber-400 mx-auto" />
                              <p className="text-[11px] text-slate-300 font-bold">
                                تعذر عرض الصورة مصغرة — اضغط لفتحها مباشرة
                              </p>
                              <a
                                href={doc.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[11px] font-black"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>فتح الصورة</span>
                              </a>
                            </div>
                          ) : (
                            <>
                              <img
                                src={doc.url}
                                alt={doc.label}
                                onError={() =>
                                  setFailedDocKeys((prev) => ({ ...prev, [doc.key]: true }))
                                }
                                className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-[1.02]"
                              />
                              <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-black/75 border border-white/15 text-[10px] font-black text-cyan-200 opacity-90 group-hover:opacity-100">
                                اضغط للتكبير والتدوير
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : !loadingDocs ? (
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 text-xs text-slate-400 font-semibold text-center">
                  لا توجد صور أو وثائق مرفوعة في ملف هذا المندوب.
                </div>
              ) : null}
            </div>

            {inspectCourier.rejection_reason && (
              <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-xs text-rose-200 font-bold">
                سبب الرفض / الإيقاف: {inspectCourier.rejection_reason}
              </div>
            )}

            {/* أزرار القرار الإداري */}
            <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              {renderStatusBadge(inspectCourier.status)}

              <div className="flex flex-wrap items-center gap-2">
                {inspectCourier.status !== 'approved' && (
                  <button
                    type="button"
                    disabled={actionLoadingId === inspectCourier.id}
                    onClick={() => updateCourierVerification(inspectCourier.id, 'approved')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition cursor-pointer disabled:opacity-50"
                  >
                    {actionLoadingId === inspectCourier.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    <span>اعتماد وتفعيل</span>
                  </button>
                )}

                {inspectCourier.status === 'rejected' && (
                  <button
                    type="button"
                    disabled={actionLoadingId === inspectCourier.id}
                    onClick={() => updateCourierVerification(inspectCourier.id, 'pending')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-xs font-black transition cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>إعادة للتدقيق</span>
                  </button>
                )}

                {inspectCourier.status !== 'rejected' && (
                  <button
                    type="button"
                    disabled={actionLoadingId === inspectCourier.id}
                    onClick={() => {
                      const target = inspectCourier;
                      setInspectCourier(null);
                      setRejectTarget(target);
                      setRejectionReasonInput('');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/45 text-rose-200 text-xs font-black transition cursor-pointer disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>{inspectCourier.status === 'approved' ? 'إيقاف' : 'رفض'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* نافذة تأكيد الرفض مع ذكر السبب */}
      {rejectTarget && (
        <div
          onClick={() => setRejectTarget(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[2rem] bg-[#080e1c] border border-rose-400/40 p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-base sm:text-lg font-black text-white">
              تأكيد رفض / إيقاف حساب: {rejectTarget.full_name}
            </h3>
            <p className="text-xs text-slate-400">
              يمكنك كتابة سبب الرفض أو الإيقاف الإداري لتوثيقه في سجل الامتثال:
            </p>
            <textarea
              rows={3}
              value={rejectionReasonInput}
              onChange={(e) => setRejectionReasonInput(e.target.value)}
              placeholder="مثال: نقص في الوثائق الثبوتية أو عدم مطابقة رخصة القيادة..."
              className="w-full rounded-2xl bg-[#050912] border border-white/15 focus:border-rose-400 p-3.5 text-xs text-white placeholder:text-slate-500 outline-none"
            />
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = rejectTarget;
                  setRejectTarget(null);
                  await updateCourierVerification(
                    target.id,
                    'rejected',
                    rejectionReasonInput.trim() || 'موقوف بقرار إداري'
                  );
                }}
                className="px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black cursor-pointer"
              >
                تأكيد الرفض والإيقاف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* بطاقة ترويسة مركز القيادة */}
      <header className="relative rounded-[2rem] bg-gradient-to-br from-[#0d172a]/95 via-[#080e1c]/95 to-[#05080f] border border-amber-400/25 p-6 sm:p-8 shadow-[0_25px_70px_rgba(0,0,0,0.6)] overflow-hidden">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-amber-400/60 to-transparent absolute top-0 inset-x-0" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-xs font-extrabold">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>مركز القيادة والامتثال اللوجستي</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-extrabold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>المراقبة نشطة</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white">
              إدارة واعتماد شبكة مندوبي التوصيل
            </h1>

            {user?.email && (
              <p className="text-xs text-slate-400 font-bold">
                المسؤول الحالي:{' '}
                <span dir="ltr" className="text-amber-300 font-extrabold">
                  {user.email}
                </span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-slate-200 text-xs font-black transition cursor-pointer"
            >
              <Download className="w-4 h-4 text-cyan-400" />
              <span>تصدير CSV</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                setRefreshing(true);
                await fetchCouriers(true);
                setRefreshing(false);
                showToast('success', 'تم تحديث سجل المناديب بنجاح.');
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-xs font-black transition cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span>تحديث السجل</span>
            </button>

            <Link
              href="/"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-slate-200 text-xs font-black transition"
            >
              <ArrowRight className="w-4 h-4" />
              <span>الرئيسية</span>
            </Link>
          </div>
        </div>
      </header>

      {/* البطاقات الأربع التفاعلية */}
      <section
        aria-label="إحصائيات وفلاتر المناديب"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {STAT_CARDS.map((card) => {
          const Icon = card.icon;
          const isSelected = activeTab === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => handleSelectFilterFromCard(card.key)}
              className={`group text-right rounded-[1.75rem] bg-[#080e1c]/90 backdrop-blur-2xl border p-5 transition-all duration-200 cursor-pointer shadow-xl flex items-center justify-between gap-4 ${
                isSelected ? card.activeRingClass : card.borderClass
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm font-black text-slate-200 group-hover:text-white transition-colors">
                    {card.label}
                  </span>
                  {isSelected && (
                    <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-black text-cyan-300">
                      نشط
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400 font-semibold">{card.subtitle}</div>
                <div
                  className={`text-2xl sm:text-3xl font-black tabular-nums pt-1 ${card.valueClass}`}
                >
                  {card.value}
                </div>
              </div>

              <div
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${card.iconBoxClass}`}
              >
                <Icon className="w-6 h-6" />
              </div>
            </button>
          );
        })}
      </section>

      {/* شريط التبويبات والبحث والفلترة بالولاية */}
      <div
        ref={tableSectionRef}
        className="rounded-[1.75rem] bg-[#080e1c]/90 border border-white/10 p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
              activeTab === 'all'
                ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-200'
                : 'bg-white/[0.03] border border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>الكل ({stats.total})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('pending')}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
              activeTab === 'pending'
                ? 'bg-amber-500/20 border border-amber-400/50 text-amber-200'
                : 'bg-white/[0.03] border border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>بانتظار الموافقة ({stats.pending})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('approved')}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
              activeTab === 'approved'
                ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                : 'bg-white/[0.03] border border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>المعتمدون ({stats.approved})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('rejected')}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
              activeTab === 'rejected'
                ? 'bg-rose-500/20 border border-rose-400/50 text-rose-200'
                : 'bg-white/[0.03] border border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>المرفوضون ({stats.rejected})</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative min-w-[230px]">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث بالاسم، الهاتف، الولاية..."
              className="w-full pr-10 pl-4 py-2.5 rounded-xl bg-[#050912] border border-white/10 focus:border-cyan-400/60 text-xs text-white placeholder:text-slate-500 outline-none"
            />
          </div>

          <div className="relative min-w-[165px]">
            <MapPin className="w-3.5 h-3.5 text-cyan-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="w-full appearance-none pr-9 pl-8 py-2.5 rounded-xl bg-[#050912] border border-white/10 focus:border-cyan-400/60 text-xs text-white outline-none cursor-pointer"
            >
              <option value="all" className="bg-slate-900">
                جميع الولايات ({couriers.length})
              </option>
              {availableCities.map((c) => (
                <option key={c} value={c} className="bg-slate-900">
                  {c}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* جدول عرض المناديب الاحترافي */}
      <div className="rounded-[2rem] bg-[#080e1c]/90 backdrop-blur-2xl border border-white/10 shadow-2xl overflow-hidden">
        {loadingData ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
            <p className="text-xs font-bold text-slate-400">جاري تحميل ملفات مندوبي التوصيل...</p>
          </div>
        ) : filteredCouriers.length === 0 ? (
          <div className="py-16 px-4 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/10 text-slate-400 flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6 text-cyan-400" />
            </div>
            <h3 className="text-sm sm:text-base font-black text-white">
              لا توجد ملفات مطابقة في هذا القسم حالياً
            </h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              عند تسجيل أي مندوب جديد أو تحديث حالة حساب سيظهر هنا مباشرة.
            </p>
            {hasActiveFilters && stats.total > 0 && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 text-xs font-black cursor-pointer"
              >
                <span>عرض جميع الملفات ({stats.total})</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-[#050912]/90 border-b border-white/10 text-[11px] font-black text-cyan-300 uppercase">
                  <th className="py-4 px-5">المندوب وبيانات التواصل</th>
                  <th className="py-4 px-5">نطاق العمل (الولاية / المنطقة)</th>
                  <th className="py-4 px-5">المركبة والوثائق</th>
                  <th className="py-4 px-5">تاريخ التسجيل</th>
                  <th className="py-4 px-5">الحالة</th>
                  <th className="py-4 px-5 text-left">إجراءات الإدارة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs">
                {filteredCouriers.map((courier) => (
                  <tr key={courier.id} className="hover:bg-white/[0.025] transition-colors group">
                    <td className="py-4 px-5 align-middle">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 flex items-center justify-center shrink-0">
                          <Bike className="w-5 h-5" />
                        </div>
                        <div className="space-y-0.5">
                          <div className="font-black text-sm text-white">{courier.full_name}</div>
                          {courier.phone && (
                            <a
                              href={`tel:${courier.phone}`}
                              dir="ltr"
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-cyan-300"
                            >
                              <Phone className="w-3 h-3" />
                              <span>{courier.phone}</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-5 align-middle">
                      <div className="inline-flex items-center gap-1.5 font-extrabold text-cyan-300">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {courier.city}
                          {courier.district ? ` • ${courier.district}` : ''}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-5 align-middle">
                      <div className="space-y-1">
                        <div className="font-bold text-slate-200">{courier.vehicle_type}</div>
                        <button
                          type="button"
                          onClick={() => setInspectCourier(courier)}
                          className="inline-flex items-center gap-1 text-[11px] font-extrabold text-cyan-300 hover:underline cursor-pointer"
                        >
                          <FileText className="w-3 h-3" />
                          <span>
                            فحص الملف والوثائق ({courier.raw_documents.length})
                          </span>
                        </button>
                      </div>
                    </td>

                    <td className="py-4 px-5 align-middle whitespace-nowrap text-[11px] font-bold text-slate-400 tabular-nums">
                      <div className="inline-flex items-center gap-1.5">
                        <CalendarClock className="w-3.5 h-3.5 text-slate-500" />
                        <span>{formatArabicDate(courier.created_at)}</span>
                      </div>
                    </td>

                    <td className="py-4 px-5 align-middle">{renderStatusBadge(courier.status)}</td>

                    <td className="py-4 px-5 align-middle text-left">
                      <div className="inline-flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setInspectCourier(courier)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-slate-200 text-xs font-extrabold transition cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-cyan-400" />
                          <span>فحص</span>
                        </button>

                        {courier.status !== 'approved' && (
                          <button
                            type="button"
                            disabled={actionLoadingId === courier.id}
                            onClick={() => updateCourierVerification(courier.id, 'approved')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition cursor-pointer disabled:opacity-50"
                          >
                            {actionLoadingId === courier.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            <span>اعتماد</span>
                          </button>
                        )}

                        {courier.status !== 'rejected' && (
                          <button
                            type="button"
                            disabled={actionLoadingId === courier.id}
                            onClick={() => {
                              setRejectTarget(courier);
                              setRejectionReasonInput('');
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-300 text-xs font-black transition cursor-pointer disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>{courier.status === 'approved' ? 'إيقاف' : 'رفض'}</span>
                          </button>
                        )}

                        {courier.status === 'rejected' && (
                          <button
                            type="button"
                            disabled={actionLoadingId === courier.id}
                            onClick={() => updateCourierVerification(courier.id, 'pending')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-xs font-black transition cursor-pointer disabled:opacity-50"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>إعادة للتدقيق</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}