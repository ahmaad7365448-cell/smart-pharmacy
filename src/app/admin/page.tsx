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
  ArrowUpDown,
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
  MessageSquare,
  Pill,
  Trash2,
  IdCard,
  Copy,
  Check,
  Database,
  HeartPulse,
  Ban,
  Star,
  ShieldCheck,
} from 'lucide-react';
import { useUserRole } from '@/lib/useUserRole';
import { useLanguage } from '@/context/LanguageContext';

type AdminMainSection = 'couriers' | 'orders' | 'chats' | 'users';
type CourierVerificationStatus = 'pending' | 'approved' | 'rejected';
type CourierSortOption = 'newest' | 'highest_rating' | 'most_reviews';

const HIGH_TRUST_MIN_RATING = 4.7;

interface RawDocumentField {
  key: string;
  labelKey: string;
  rawUrl: string;
}

interface ResolvedDocumentItem {
  key: string;
  label: string;
  url: string;
}

interface UserProfileRecord {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  city: string;
  district: string;
  address: string;
  role: string;
  kimlik_number: string;
  raw_vehicle_type: string;
  plate_number: string;
  raw_documents: RawDocumentField[];
  status: CourierVerificationStatus;
  rejection_reason: string;
  rating: number;
  rating_count: number;
  is_highly_trusted: boolean;
  created_at: string;
}

interface CourierRatingDetail {
  id: string;
  courierId: string;
  patientId: string;
  patientName: string;
  orderId: string;
  rating: number;
  tags: string[];
  comment: string;
  created_at: string;
}

interface AdminOrderRecord {
  id: string;
  tableName: string;
  userId: string;
  patientName: string;
  patientPhone: string;
  courierId: string;
  courierName: string;
  medicationName: string;
  notes: string;
  city: string;
  district: string;
  address: string;
  prescriptionUrl: string;
  status: string;
  created_at: string;
}

interface AdminMessageRecord {
  id: string;
  tableName: string;
  threadKey: string;
  requestId: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  receiverName: string;
  content: string;
  created_at: string;
}

const KNOWN_DOCUMENT_COLUMNS: { keys: string[]; labelKey: string }[] = [
  {
    keys: ['id_document_url', 'id_card_url', 'identity_url', 'kimlik_url', 'document_url'],
    labelKey: 'admin.docIdCard',
  },
  {
    keys: ['id_front_url', 'id_card_front_url'],
    labelKey: 'admin.docIdFront',
  },
  {
    keys: ['id_back_url', 'id_card_back_url'],
    labelKey: 'admin.docIdBack',
  },
  {
    keys: [
      'license_document_url',
      'driver_license_url',
      'driving_license_url',
      'ehliyet_url',
    ],
    labelKey: 'admin.docDriverLicense',
  },
  {
    keys: ['vehicle_document_url', 'vehicle_photo_url', 'ruhsat_url'],
    labelKey: 'admin.docVehicle',
  },
  {
    keys: ['selfie_url', 'photo_url', 'avatar_url'],
    labelKey: 'admin.docSelfie',
  },
];

const STORAGE_BUCKETS_TO_CHECK = [
  'courier-docs',
  'courier-documents',
  'documents',
  'couriers',
  'verifications',
  'ids',
  'prescriptions',
  'avatars',
];

const CANDIDATE_ORDER_TABLES = [
  'requests',
  'drug_requests',
  'delivery_requests',
  'medication_requests',
  'prescription_requests',
  'orders',
];

const CANDIDATE_MESSAGE_TABLES = [
  'messages',
  'chat_messages',
  'direct_messages',
  'conversation_messages',
  'support_messages',
];

const ADMIN_RLS_SQL = `-- نفّذ هذا الكود مرة واحدة في Supabase SQL Editor لمنح حساب الإدارة صلاحية قراءة وإدارة جميع السجلات
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['profiles', 'requests', 'messages', 'courier_ratings']
  LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = tbl
    ) THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Admin full access on %s" ON public.%I;', tbl, tbl);
      EXECUTE format(
        'CREATE POLICY "Admin full access on %s" ON public.%I FOR ALL TO authenticated USING (lower(auth.jwt() ->> ''email'') = ''aborame5230200@icloud.com'') WITH CHECK (lower(auth.jwt() ->> ''email'') = ''aborame5230200@icloud.com'');',
        tbl,
        tbl
      );
    END IF;
  END LOOP;
END $$;`;

const RATING_ADMIN_TEXT = {
  ar: {
    thRating: 'التقييم والموثوقية',
    sortNewest: 'الأحدث انضماماً',
    sortHighestRating: 'الأعلى تقييماً ★',
    sortMostReviews: 'الأكثر تقييمات',
    trustedBadge: 'موصل موثوق جداً',
    verifiedBadge: 'موصل معتمد',
    newCourierBadge: 'موصل جديد',
    noRatingsYet: 'لا توجد تقييمات بعد',
    reviewsCount: (n: number) => (n === 1 ? 'تقييم واحد' : `${n} تقييمات`),
    inspectRatingSummary: 'التقييم العام والموثوقية',
    inspectReviewsTitle: (n: number) => `سجل تقييمات المرضى للمندوب (${n})`,
    inspectNoReviews: 'لم يستلم هذا المندوب أي تقييمات من المرضى حتى الآن.',
    patientFallback: 'مريض مسجّل',
    csvRating: 'متوسط التقييم',
    csvReviewsCount: 'عدد التقييمات',
  },
  en: {
    thRating: 'Rating & Trust',
    sortNewest: 'Newest First',
    sortHighestRating: 'Highest Rated ★',
    sortMostReviews: 'Most Reviews',
    trustedBadge: 'Highly Trusted',
    verifiedBadge: 'Verified Courier',
    newCourierBadge: 'New Courier',
    noRatingsYet: 'No ratings yet',
    reviewsCount: (n: number) => (n === 1 ? '1 review' : `${n} reviews`),
    inspectRatingSummary: 'Overall Rating & Trust',
    inspectReviewsTitle: (n: number) => `Patient Reviews Log (${n})`,
    inspectNoReviews: 'This courier has not received any patient ratings yet.',
    patientFallback: 'Registered Patient',
    csvRating: 'Average Rating',
    csvReviewsCount: 'Reviews Count',
  },
  tr: {
    thRating: 'Puan ve Güvenilirlik',
    sortNewest: 'En Yeni Kayıt',
    sortHighestRating: 'En Yüksek Puan ★',
    sortMostReviews: 'En Çok Değerlendirme',
    trustedBadge: 'Çok Güvenilir Kurye',
    verifiedBadge: 'Onaylı Kurye',
    newCourierBadge: 'Yeni Kurye',
    noRatingsYet: 'Henüz değerlendirme yok',
    reviewsCount: (n: number) => `${n} değerlendirme`,
    inspectRatingSummary: 'Genel Puan ve Güvenilirlik',
    inspectReviewsTitle: (n: number) => `Hasta Değerlendirme Geçmişi (${n})`,
    inspectNoReviews: 'Bu kurye henüz hastalardan değerlendirme almadı.',
    patientFallback: 'Kayıtlı Hasta',
    csvRating: 'Ortalama Puan',
    csvReviewsCount: 'Değerlendirme Sayısı',
  },
} as const;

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

function extractRawDocuments(raw: Record<string, any>): RawDocumentField[] {
  const docs: RawDocumentField[] = [];
  const usedKeys = new Set<string>();
  const seenValues = new Set<string>();

  for (const group of KNOWN_DOCUMENT_COLUMNS) {
    for (const key of group.keys) {
      const val = typeof raw[key] === 'string' ? raw[key].trim() : '';
      if (val && !seenValues.has(val)) {
        docs.push({ key, labelKey: group.labelKey, rawUrl: val });
        usedKeys.add(key);
        seenValues.add(val);
      }
    }
  }

  for (const [key, value] of Object.entries(raw)) {
    if (usedKeys.has(key)) continue;
    if (typeof value !== 'string') continue;
    const trimmed = value.trim();
    if (!trimmed || seenValues.has(trimmed)) continue;

    if (/(doc|card|license|kimlik|ehliyet|id_|photo|image)/i.test(key) && !/number/i.test(key)) {
      docs.push({
        key,
        labelKey: 'admin.docAttached',
        rawUrl: trimmed,
      });
      seenValues.add(trimmed);
    }
  }

  return docs;
}

function normalizeProfileRow(raw: Record<string, any>): UserProfileRecord {
  const rawRole = String(raw.role || 'patient').trim().toLowerCase();
  const rawStatus = String(
    raw.approval_status || raw.verification_status || raw.courier_status || raw.status || ''
  ).toLowerCase();

  let status: CourierVerificationStatus = rawRole === 'courier' ? 'pending' : 'approved';
  if (
    rawStatus === 'rejected' ||
    rawStatus === 'suspended' ||
    rawStatus === 'banned' ||
    raw.is_banned === true
  ) {
    status = 'rejected';
  } else if (
    rawStatus === 'approved' ||
    rawStatus === 'active' ||
    rawStatus === 'verified' ||
    raw.is_verified === true
  ) {
    status = 'approved';
  } else if (rawStatus === 'pending') {
    status = 'pending';
  }

  const profileRating = Number(
    raw.rating ?? raw.average_rating ?? raw.avg_rating ?? raw.courier_rating ?? 0
  );
  const profileRatingCount = Number(
    raw.rating_count ?? raw.ratings_count ?? raw.total_ratings ?? raw.reviews_count ?? 0
  );

  return {
    id: String(raw.id),
    full_name: raw.full_name || raw.name || '',
    email: raw.email || '',
    phone: raw.phone || raw.phone_number || '',
    city: raw.city || 'Bursa',
    district: raw.district || '',
    address: raw.address || '',
    role: rawRole,
    kimlik_number: raw.kimlik_number || raw.identity_number || '',
    raw_vehicle_type: String(raw.vehicle_type || '').trim(),
    plate_number: raw.plate_number || raw.license_plate || '',
    raw_documents: extractRawDocuments(raw),
    status,
    rejection_reason: raw.rejection_reason || '',
    rating: profileRating > 0 ? Number(profileRating.toFixed(1)) : 0,
    rating_count: profileRatingCount,
    is_highly_trusted: profileRating >= HIGH_TRUST_MIN_RATING && profileRatingCount >= 1,
    created_at: raw.created_at || new Date().toISOString(),
  };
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

export default function AdminCommandCenterPage() {
  const { t, dir, isRTL, lang } = useLanguage();
  const rText = RATING_ADMIN_TEXT[lang === 'tr' ? 'tr' : lang === 'en' ? 'en' : 'ar'];
  const supabase = useMemo(() => getAuthenticatedSupabase(), []);
  const { user, role, loading: authLoading } = useUserRole();

  const isAdmin = role === 'admin' || role === 'super_admin';

  // دوال تنسيق ديناميكية حسب اللغة المختارة
  const formatVehicleLabel = useCallback(
    (rawVehicle?: string | null): string => {
      const val = (rawVehicle || '').trim();
      if (!val) return t('admin.vehicleDefault');
      const lower = val.toLowerCase();
      if (lower === 'motorcycle' || lower === 'motorbike') return t('admin.vehicleMotorcycle');
      if (lower === 'car' || lower === 'auto') return t('admin.vehicleCar');
      if (lower === 'bicycle' || lower === 'bike') return t('admin.vehicleBicycle');
      if (lower === 'scooter') return t('admin.vehicleScooter');
      return val;
    },
    [t]
  );

  const formatLocalDate = useCallback(
    (iso: string): string => {
      try {
        return new Intl.DateTimeFormat(t('admin.dateLocale'), {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date(iso));
      } catch {
        return '';
      }
    },
    [t]
  );

  // القسم النشط في لوحة الإدارة
  const [activeSection, setActiveSection] = useState<AdminMainSection>('couriers');

  // كافة الملفات الشخصية (مناديب + مرضى + إدارة)
  const [rawProfiles, setRawProfiles] = useState<UserProfileRecord[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(true);

  // سجل تقييمات الموصلين
  const [courierRatings, setCourierRatings] = useState<CourierRatingDetail[]>([]);

  // طلبات الأدوية
  const [orders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [ordersTableName, setOrdersTableName] = useState<string>('requests');
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [orderSearchQuery, setOrderSearchQuery] = useState('');

  // مراقبة المحادثات والرسائل
  const [messages, setMessages] = useState<AdminMessageRecord[]>([]);
  const [messagesTableName, setMessagesTableName] = useState<string>('messages');
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [selectedThreadKey, setSelectedThreadKey] = useState<string | null>(null);
  const [chatSearchQuery, setChatSearchQuery] = useState('');

  // فلاتر المناديب والمستخدمين
  const [activeCourierTab, setActiveCourierTab] = useState<'all' | CourierVerificationStatus>('all');
  const [courierSortBy, setCourierSortBy] = useState<CourierSortOption>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('all');

  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'patient' | 'courier' | 'suspicious'>('all');
  const [userSearchQuery, setUserSearchQuery] = useState('');

  const [refreshing, setRefreshing] = useState(false);
  const [showSqlHelper, setShowSqlHelper] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  // نافذة الفحص والوثائق والعارض المكبّر
  const [inspectProfileId, setInspectProfileId] = useState<string | null>(null);
  const [resolvedDocs, setResolvedDocs] = useState<ResolvedDocumentItem[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [failedDocKeys, setFailedDocKeys] = useState<Record<string, boolean>>({});

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [rotationDeg, setRotationDeg] = useState(0);

  const [rejectTarget, setRejectTarget] = useState<UserProfileRecord | null>(null);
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

  // جلب جميع الحسابات (مناديب ومرضى)
  const fetchAllProfiles = useCallback(
    async (silent = false) => {
      if (!silent) setLoadingProfiles(true);
      try {
        await ensureAuthenticatedClient();
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) {
          if (!silent) {
            showToast('error', t('admin.errFetchProfiles', { message: error.message }));
          }
          return [] as UserProfileRecord[];
        }

        const normalized = (data || []).map((row) => {
          const item = normalizeProfileRow(row);
          if (!item.full_name) item.full_name = t('admin.registeredUser');
          return item;
        });
        setRawProfiles(normalized);
        return normalized;
      } finally {
        if (!silent) setLoadingProfiles(false);
      }
    },
    [ensureAuthenticatedClient, showToast, supabase, t]
  );

  // جلب جميع تقييمات الموصلين من جدول courier_ratings
  const fetchAllCourierRatings = useCallback(
    async (profilesLookup: Map<string, UserProfileRecord>) => {
      try {
        await ensureAuthenticatedClient();
        const { data, error } = await supabase
          .from('courier_ratings')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(1000);

        if (!error && Array.isArray(data)) {
          const mapped: CourierRatingDetail[] = data.map((row: Record<string, any>) => {
            const pId = String(row.patient_id || row.user_id || '');
            const pInfo = profilesLookup.get(pId);
            return {
              id: String(row.id || Math.random()),
              courierId: String(row.courier_id || ''),
              patientId: pId,
              patientName: pInfo?.full_name || rText.patientFallback,
              orderId: String(row.order_id || row.request_id || ''),
              rating: Number(row.rating || 0),
              tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
              comment: String(row.comment || row.rating_comment || ''),
              created_at: row.created_at || new Date().toISOString(),
            };
          });
          setCourierRatings(mapped);
        }
      } catch {
        // الاعتماد على أعمدة التقييم في profiles عند عدم توفر الجدول
      }
    },
    [ensureAuthenticatedClient, rText.patientFallback, supabase]
  );

  // جلب جميع طلبات الأدوية في النظام
  const fetchAllOrders = useCallback(
    async (profilesLookup: Map<string, UserProfileRecord>, silent = false) => {
      if (!silent) setLoadingOrders(true);
      try {
        await ensureAuthenticatedClient();
        for (const tableName of CANDIDATE_ORDER_TABLES) {
          const { data, error } = await supabase
            .from(tableName)
            .select('*')
            .order('created_at', { ascending: false })
            .limit(200);

          if (!error && Array.isArray(data)) {
            setOrdersTableName(tableName);
            const mapped: AdminOrderRecord[] = data.map((row: Record<string, any>) => {
              const uid = String(row.user_id || row.patient_id || '');
              const cid = String(row.courier_id || row.assigned_courier_id || '');
              const pInfo = profilesLookup.get(uid);
              const cInfo = profilesLookup.get(cid);

              return {
                id: String(row.id),
                tableName,
                userId: uid,
                patientName:
                  row.patient_name ||
                  row.full_name ||
                  pInfo?.full_name ||
                  t('admin.registeredPatient'),
                patientPhone: row.phone || row.patient_phone || pInfo?.phone || '',
                courierId: cid,
                courierName: row.courier_name || cInfo?.full_name || '',
                medicationName:
                  row.medication_name ||
                  row.drug_name ||
                  row.medicine_name ||
                  row.title ||
                  t('admin.defaultMedicationTitle'),
                notes: row.notes || row.description || row.prescription_code || '',
                city: row.city || pInfo?.city || 'Bursa',
                district: row.district || pInfo?.district || '',
                address: row.address || row.delivery_address || '',
                prescriptionUrl:
                  row.prescription_url ||
                  row.image_url ||
                  row.attachment_url ||
                  row.file_url ||
                  '',
                status: String(row.status || 'pending').toLowerCase(),
                created_at: row.created_at || new Date().toISOString(),
              };
            });
            setOrders(mapped);
            return;
          }
        }
      } finally {
        if (!silent) setLoadingOrders(false);
      }
    },
    [ensureAuthenticatedClient, supabase, t]
  );

  // جلب جميع المحادثات والرسائل في النظام لمراقبتها
  const fetchAllMessages = useCallback(
    async (profilesLookup: Map<string, UserProfileRecord>, silent = false) => {
      if (!silent) setLoadingMessages(true);
      try {
        await ensureAuthenticatedClient();
        for (const tableName of CANDIDATE_MESSAGE_TABLES) {
          const { data, error } = await supabase
            .from(tableName)
            .select('*')
            .order('created_at', { ascending: true })
            .limit(400);

          if (!error && Array.isArray(data)) {
            setMessagesTableName(tableName);
            const mapped: AdminMessageRecord[] = data.map((row: Record<string, any>) => {
              const sId = String(row.sender_id || row.user_id || row.from_user_id || '');
              const rId = String(row.receiver_id || row.recipient_id || row.to_user_id || '');
              const reqId = String(row.request_id || row.order_id || row.conversation_id || '');

              const sInfo = profilesLookup.get(sId);
              const rInfo = profilesLookup.get(rId);

              const pairKey = [sId, rId].filter(Boolean).sort().join('_');
              const threadKey = reqId ? `req_${reqId}` : pairKey || `msg_${row.id}`;

              return {
                id: String(row.id),
                tableName,
                threadKey,
                requestId: reqId,
                senderId: sId,
                senderName:
                  row.sender_name ||
                  sInfo?.full_name ||
                  (sId ? t('admin.userWithId', { id: sId.slice(0, 6) }) : t('admin.senderFallback')),
                receiverId: rId,
                receiverName:
                  row.receiver_name ||
                  rInfo?.full_name ||
                  (rId
                    ? t('admin.userWithId', { id: rId.slice(0, 6) })
                    : t('admin.receiverFallback')),
                content: String(row.content || row.message || row.text || row.body || ''),
                created_at: row.created_at || new Date().toISOString(),
              };
            });
            setMessages(mapped);
            return;
          }
        }
      } finally {
        if (!silent) setLoadingMessages(false);
      }
    },
    [ensureAuthenticatedClient, supabase, t]
  );

  const loadAllAdminData = useCallback(
    async (silent = false) => {
      const loadedProfiles = await fetchAllProfiles(silent);
      const map = new Map<string, UserProfileRecord>();
      for (const p of loadedProfiles) {
        map.set(p.id, p);
      }
      await Promise.all([
        fetchAllOrders(map, silent),
        fetchAllMessages(map, silent),
        fetchAllCourierRatings(map),
      ]);
    },
    [fetchAllCourierRatings, fetchAllMessages, fetchAllOrders, fetchAllProfiles]
  );

  useEffect(() => {
    if (authLoading) return;
    if (!isAdmin) {
      setLoadingProfiles(false);
      setLoadingOrders(false);
      setLoadingMessages(false);
      return;
    }

    loadAllAdminData(false);

    const channel = supabase
      .channel('admin-command-center-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        loadAllAdminData(true);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'requests' }, () => {
        loadAllAdminData(true);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => {
        loadAllAdminData(true);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'courier_ratings' }, () => {
        loadAllAdminData(true);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [authLoading, isAdmin, loadAllAdminData, supabase]);

  // دمج الملفات الشخصية مع متوسط التقييمات الفعلي من courier_ratings
  const allProfiles = useMemo(() => {
    const aggMap = new Map<string, { sum: number; count: number }>();
    for (const r of courierRatings) {
      if (!r.courierId || r.rating <= 0) continue;
      const prev = aggMap.get(r.courierId) || { sum: 0, count: 0 };
      aggMap.set(r.courierId, { sum: prev.sum + r.rating, count: prev.count + 1 });
    }

    return rawProfiles.map((profile) => {
      const dbAgg = aggMap.get(profile.id);
      let finalRating = profile.rating;
      let finalCount = profile.rating_count;

      if (dbAgg && dbAgg.count >= finalCount) {
        finalCount = dbAgg.count;
        finalRating = Number((dbAgg.sum / dbAgg.count).toFixed(1));
      }

      return {
        ...profile,
        rating: finalRating,
        rating_count: finalCount,
        is_highly_trusted: finalRating >= HIGH_TRUST_MIN_RATING && finalCount >= 1,
      };
    });
  }, [rawProfiles, courierRatings]);

  const inspectProfile = useMemo(() => {
    if (!inspectProfileId) return null;
    return allProfiles.find((p) => p.id === inspectProfileId) || null;
  }, [allProfiles, inspectProfileId]);

  const inspectCourierReviews = useMemo(() => {
    if (!inspectProfile) return [];
    return courierRatings.filter((r) => r.courierId === inspectProfile.id);
  }, [courierRatings, inspectProfile]);

  // حل وعرض صور ووثائق الحساب المختار للفحص
  useEffect(() => {
    if (!inspectProfile) {
      setResolvedDocs([]);
      setFailedDocKeys({});
      setLightboxIndex(null);
      return;
    }

    let cancelled = false;
    setFailedDocKeys({});

    const immediate: ResolvedDocumentItem[] = inspectProfile.raw_documents
      .filter((d) => /^(https?:|data:|blob:)/i.test(d.rawUrl))
      .map((d) => ({
        key: d.key,
        label: t(d.labelKey),
        url: d.rawUrl,
      }));
    setResolvedDocs(immediate);

    async function resolveAllDocuments() {
      setLoadingDocs(true);
      try {
        await ensureAuthenticatedClient();
        const finalItems: ResolvedDocumentItem[] = [];
        const seenResolved = new Set<string>();

        for (const doc of inspectProfile!.raw_documents) {
          let resolvedUrl = doc.rawUrl;

          const storageInfo = parseSupabaseStorageUrl(doc.rawUrl);
          if (storageInfo) {
            const { data: signedData } = await supabase.storage
              .from(storageInfo.bucket)
              .createSignedUrl(storageInfo.path, 3600);
            if (signedData?.signedUrl) {
              resolvedUrl = signedData.signedUrl;
            }
          } else if (!/^(https?:|data:|blob:)/i.test(doc.rawUrl)) {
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
              label: t(doc.labelKey),
              url: resolvedUrl,
            });
          }
        }

        // البحث التلقائي في مجلد المستخدم داخل Storage إذا لم يوجد رابط نصي
        if (finalItems.length === 0) {
          for (const bucket of STORAGE_BUCKETS_TO_CHECK) {
            const { data: files } = await supabase.storage
              .from(bucket)
              .list(inspectProfile!.id, { limit: 10 });

            if (files && files.length > 0) {
              for (const file of files) {
                if (!file.name || file.name === '.emptyFolderPlaceholder') continue;
                const fullPath = `${inspectProfile!.id}/${file.name}`;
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
  }, [ensureAuthenticatedClient, inspectProfile, supabase, t]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (lightboxIndex !== null) {
          setLightboxIndex(null);
        } else if (rejectTarget) {
          setRejectTarget(null);
        } else if (inspectProfileId) {
          setInspectProfileId(null);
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
  }, [inspectProfileId, lightboxIndex, rejectTarget, resolvedDocs.length]);

  // اعتماد / إيقاف / رفض أي حساب (مندوب أو مستخدم)
  async function updateAccountStatus(
    profileId: string,
    nextStatus: CourierVerificationStatus,
    reason = ''
  ) {
    setActionLoadingId(profileId);
    try {
      await ensureAuthenticatedClient();

      const { data: currentRow, error: readErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', profileId)
        .single();

      if (readErr || !currentRow) {
        showToast(
          'error',
          t('admin.errAccessProfile', { message: readErr?.message || t('admin.notFound') })
        );
        return;
      }

      const payload: Record<string, any> = {};
      if ('approval_status' in currentRow) payload.approval_status = nextStatus;
      if ('verification_status' in currentRow) payload.verification_status = nextStatus;
      if ('courier_status' in currentRow) payload.courier_status = nextStatus;
      if ('status' in currentRow) payload.status = nextStatus;
      if ('is_verified' in currentRow) payload.is_verified = nextStatus === 'approved';
      if ('is_banned' in currentRow) payload.is_banned = nextStatus === 'rejected';
      if ('rejection_reason' in currentRow) {
        payload.rejection_reason = nextStatus === 'rejected' ? reason : null;
      }

      if (Object.keys(payload).length === 0) {
        showToast('error', t('admin.errMissingApprovalCols'));
        setShowSqlHelper(true);
        return;
      }

      const { data: updatedRows, error: updateErr } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', profileId)
        .select('id');

      if (updateErr) {
        showToast('error', t('admin.errUpdateStatus', { message: updateErr.message }));
        setShowSqlHelper(true);
        return;
      }

      if (!updatedRows || updatedRows.length === 0) {
        showToast('error', t('admin.errRlsBlocked'));
        setShowSqlHelper(true);
        return;
      }

      setRawProfiles((prev) =>
        prev.map((item) =>
          item.id === profileId
            ? {
                ...item,
                status: nextStatus,
                rejection_reason: nextStatus === 'rejected' ? reason : '',
              }
            : item
        )
      );

      const messagesMap: Record<CourierVerificationStatus, string> = {
        approved: t('admin.toastAccountApproved'),
        rejected: t('admin.toastAccountRejected'),
        pending: t('admin.toastAccountPending'),
      };
      showToast('success', messagesMap[nextStatus]);
      await fetchAllProfiles(true);
    } finally {
      setActionLoadingId(null);
    }
  }

  // حذف حساب مزيف من جدول profiles
  async function handleDeleteFakeProfile(target: UserProfileRecord) {
    if (target.id === user?.id) {
      showToast('error', t('admin.errCannotDeleteCurrentAdmin'));
      return;
    }
    const confirmed = window.confirm(
      t('admin.confirmDeleteProfile', { name: target.full_name })
    );
    if (!confirmed) return;

    setActionLoadingId(target.id);
    try {
      await ensureAuthenticatedClient();
      const { error } = await supabase.from('profiles').delete().eq('id', target.id);
      if (error) {
        showToast('error', t('admin.errDeleteProfile', { message: error.message }));
        setShowSqlHelper(true);
        return;
      }
      setRawProfiles((prev) => prev.filter((p) => p.id !== target.id));
      if (inspectProfileId === target.id) setInspectProfileId(null);
      showToast('success', t('admin.toastDeleteProfileSuccess', { name: target.full_name }));
    } finally {
      setActionLoadingId(null);
    }
  }

  // تحديث حالة طلب دواء أو إلغاؤه
  async function handleUpdateOrderStatus(order: AdminOrderRecord, nextStatus: string) {
    setActionLoadingId(order.id);
    try {
      await ensureAuthenticatedClient();
      const { error } = await supabase
        .from(order.tableName)
        .update({ status: nextStatus })
        .eq('id', order.id);

      if (error) {
        showToast('error', t('admin.errUpdateOrderStatus', { message: error.message }));
        setShowSqlHelper(true);
        return;
      }

      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: nextStatus } : o))
      );
      showToast('success', t('admin.toastUpdateOrderSuccess'));
    } finally {
      setActionLoadingId(null);
    }
  }

  // حذف رسالة مخالفة من المحادثات
  async function handleDeleteMessage(msg: AdminMessageRecord) {
    const confirmed = window.confirm(t('admin.confirmDeleteMessage'));
    if (!confirmed) return;

    setActionLoadingId(msg.id);
    try {
      await ensureAuthenticatedClient();
      const { error } = await supabase.from(msg.tableName).delete().eq('id', msg.id);
      if (error) {
        showToast('error', t('admin.errDeleteMessage', { message: error.message }));
        setShowSqlHelper(true);
        return;
      }
      setMessages((prev) => prev.filter((m) => m.id !== msg.id));
      showToast('success', t('admin.toastDeleteMessageSuccess'));
    } finally {
      setActionLoadingId(null);
    }
  }

  // البيانات المشتقة للمناديب
  const couriers = useMemo(
    () => allProfiles.filter((p) => p.role === 'courier'),
    [allProfiles]
  );

  const courierStats = useMemo(() => {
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

  const filteredCouriers = useMemo(() => {
    const list = couriers.filter((c) => {
      if (activeCourierTab !== 'all' && c.status !== activeCourierTab) return false;
      if (cityFilter !== 'all' && c.city !== cityFilter) return false;

      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const match =
          c.full_name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q) ||
          c.district.toLowerCase().includes(q) ||
          c.kimlik_number.toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });

    if (courierSortBy === 'highest_rating') {
      return [...list].sort((a, b) => {
        if (b.rating !== a.rating) return b.rating - a.rating;
        return b.rating_count - a.rating_count;
      });
    }
    if (courierSortBy === 'most_reviews') {
      return [...list].sort((a, b) => {
        if (b.rating_count !== a.rating_count) return b.rating_count - a.rating_count;
        return b.rating - a.rating;
      });
    }
    return list;
  }, [activeCourierTab, cityFilter, courierSortBy, couriers, searchQuery]);

  // البيانات المشتقة لطلبات الأدوية
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      const q = orderSearchQuery.trim().toLowerCase();
      if (q) {
        return (
          o.patientName.toLowerCase().includes(q) ||
          o.patientPhone.toLowerCase().includes(q) ||
          o.medicationName.toLowerCase().includes(q) ||
          o.city.toLowerCase().includes(q) ||
          o.courierName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orderSearchQuery, orderStatusFilter, orders]);

  // تجميع المحادثات حسب الخيط (Thread)
  const chatThreads = useMemo(() => {
    const map = new Map<
      string,
      {
        threadKey: string;
        title: string;
        subtitle: string;
        lastMessage: string;
        lastTime: string;
        items: AdminMessageRecord[];
      }
    >();

    for (const msg of messages) {
      const existing = map.get(msg.threadKey);
      if (!existing) {
        map.set(msg.threadKey, {
          threadKey: msg.threadKey,
          title: `${msg.senderName} ↔ ${msg.receiverName}`,
          subtitle: msg.requestId
            ? t('admin.orderNumberShort', { id: msg.requestId.slice(0, 6) })
            : t('admin.directChat'),
          lastMessage: msg.content,
          lastTime: msg.created_at,
          items: [msg],
        });
      } else {
        existing.items.push(msg);
        existing.lastMessage = msg.content;
        existing.lastTime = msg.created_at;
      }
    }

    const list = Array.from(map.values()).sort(
      (a, b) => new Date(b.lastTime).getTime() - new Date(a.lastTime).getTime()
    );

    const q = chatSearchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (th) =>
        th.title.toLowerCase().includes(q) ||
        th.items.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [chatSearchQuery, messages, t]);

  const activeThread = useMemo(() => {
    if (chatThreads.length === 0) return null;
    if (selectedThreadKey) {
      return chatThreads.find((th) => th.threadKey === selectedThreadKey) || chatThreads[0];
    }
    return chatThreads[0];
  }, [chatThreads, selectedThreadKey]);

  // البيانات المشتقة لفحص الحسابات
  const filteredUsers = useMemo(() => {
    return allProfiles.filter((u) => {
      const isSuspicious = !u.phone || !u.district || u.status === 'rejected';
      if (userRoleFilter === 'patient' && u.role !== 'patient') return false;
      if (userRoleFilter === 'courier' && u.role !== 'courier') return false;
      if (userRoleFilter === 'suspicious' && !isSuspicious) return false;

      const q = userSearchQuery.trim().toLowerCase();
      if (q) {
        return (
          u.full_name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.phone.toLowerCase().includes(q) ||
          u.city.toLowerCase().includes(q) ||
          u.kimlik_number.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allProfiles, userRoleFilter, userSearchQuery]);

  function openDocumentLightbox(index: number) {
    setZoomLevel(1);
    setRotationDeg(0);
    setLightboxIndex(index);
  }

  function handleExportCsv() {
    const headers = [
      t('admin.csvFullName'),
      t('admin.csvPhone'),
      t('admin.csvEmail'),
      t('admin.csvCity'),
      t('admin.csvDistrict'),
      t('admin.csvAddress'),
      t('admin.csvKimlik'),
      t('admin.csvVehicle'),
      rText.csvRating,
      rText.csvReviewsCount,
      t('admin.csvStatus'),
      t('admin.csvRejectionReason'),
      t('admin.csvCreatedAt'),
    ];
    const statusLabels: Record<CourierVerificationStatus, string> = {
      pending: t('admin.statusPending'),
      approved: t('admin.statusApproved'),
      rejected: t('admin.statusRejected'),
    };

    const escapeCsv = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;

    const rows = filteredCouriers.map((c) => [
      escapeCsv(c.full_name),
      escapeCsv(c.phone),
      escapeCsv(c.email),
      escapeCsv(c.city),
      escapeCsv(c.district),
      escapeCsv(c.address),
      escapeCsv(c.kimlik_number),
      escapeCsv(formatVehicleLabel(c.raw_vehicle_type)),
      escapeCsv(c.rating_count > 0 ? c.rating.toFixed(1) : '0'),
      escapeCsv(String(c.rating_count)),
      escapeCsv(statusLabels[c.status]),
      escapeCsv(c.rejection_reason),
      escapeCsv(formatLocalDate(c.created_at)),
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

    showToast('success', t('admin.toastCsvExported'));
  }

  function renderStatusBadge(status: CourierVerificationStatus) {
    if (status === 'approved') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[11px] font-black whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>{t('admin.statusApproved')}</span>
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-400/40 text-rose-300 text-[11px] font-black whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5" />
          <span>{t('admin.statusRejected')}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px] font-black whitespace-nowrap">
        <Clock className="w-3.5 h-3.5" />
        <span>{t('admin.statusPending')}</span>
      </span>
    );
  }

  if (authLoading) {
    return (
      <div dir={dir} className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
        <p className="text-xs sm:text-sm font-bold text-slate-400">
          {t('admin.verifyingPermissions')}
        </p>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div
        dir={dir}
        className="max-w-lg mx-auto my-16 p-8 rounded-[2rem] bg-[#080e1c] border border-rose-400/35 text-center space-y-4"
      >
        <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-400/40 text-rose-300 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-black text-white">{t('admin.restrictedTitle')}</h1>
        <p className="text-xs sm:text-sm text-slate-400">{t('admin.restrictedDesc')}</p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-cyan-500/20 border border-cyan-400/45 text-cyan-200 text-xs font-black"
        >
          <span>{t('admin.backHomeBtn')}</span>
        </Link>
      </div>
    );
  }

  const activeLightboxDoc =
    lightboxIndex !== null && resolvedDocs[lightboxIndex] ? resolvedDocs[lightboxIndex] : null;

  return (
    <div dir={dir} className="max-w-7xl mx-auto py-4 sm:py-8 space-y-6 pb-20">
      {/* إشعار تنفيذ العمليات */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 ${
            isRTL ? 'left-6' : 'right-6'
          } z-50 max-w-md flex items-center gap-2.5 px-5 py-3.5 rounded-2xl border text-xs sm:text-sm font-black shadow-2xl ${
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

      {/* عارض ملء الشاشة للوثائق والوصفات */}
      {activeLightboxDoc && (
        <div
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-md flex flex-col justify-between p-4"
        >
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
                <span
                  dir="ltr"
                  className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 text-[11px] font-black"
                >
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
                    title={t('admin.zoomOutTitle')}
                    className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 cursor-pointer"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <span
                    dir="ltr"
                    className="text-xs font-black text-cyan-300 min-w-[44px] text-center tabular-nums"
                  >
                    {Math.round(zoomLevel * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                    title={t('admin.zoomInTitle')}
                    className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 cursor-pointer"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRotationDeg((r) => (r + 90) % 360)}
                    title={t('admin.rotateTitle')}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    <RotateCw className="w-4 h-4" />
                    <span className="hidden sm:inline">{t('admin.rotateBtn')}</span>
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
                <span>{t('admin.openStandaloneBtn')}</span>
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
                  className={`fixed ${
                    isRTL ? 'right-6' : 'left-6'
                  } top-1/2 -translate-y-1/2 z-10 p-3 rounded-2xl bg-[#080e1c]/90 hover:bg-cyan-500/20 border border-cyan-400/40 text-white shadow-xl cursor-pointer`}
                >
                  {isRTL ? (
                    <ChevronRight className="w-5 h-5" />
                  ) : (
                    <ChevronLeft className="w-5 h-5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoomLevel(1);
                    setRotationDeg(0);
                    setLightboxIndex((lightboxIndex + 1) % resolvedDocs.length);
                  }}
                  className={`fixed ${
                    isRTL ? 'left-6' : 'right-6'
                  } top-1/2 -translate-y-1/2 z-10 p-3 rounded-2xl bg-[#080e1c]/90 hover:bg-cyan-500/20 border border-cyan-400/40 text-white shadow-xl cursor-pointer`}
                >
                  {isRTL ? (
                    <ChevronLeft className="w-5 h-5" />
                  ) : (
                    <ChevronRight className="w-5 h-5" />
                  )}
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

      {/* نافذة فحص ملف الحساب والوثائق وتقييمات المندوب */}
      {inspectProfile && (
        <div
          onClick={() => setInspectProfileId(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-[2rem] bg-[#080e1c] border border-cyan-400/35 p-6 sm:p-8 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <div className="text-xs font-extrabold text-amber-300">
                  {inspectProfile.role === 'courier'
                    ? t('admin.inspectCourierHeader')
                    : t('admin.inspectUserHeader')}
                </div>
                <h3 className="text-lg sm:text-xl font-black text-white mt-0.5">
                  {inspectProfile.full_name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectProfileId(null)}
                className="w-9 h-9 rounded-xl bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#050912] border border-white/10 space-y-1">
                <span className="text-slate-400 block">{t('admin.contactPhoneLabel')}</span>
                {inspectProfile.phone ? (
                  <a
                    href={`tel:${inspectProfile.phone}`}
                    dir="ltr"
                    className="inline-flex items-center gap-1.5 font-black text-cyan-300 text-sm"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{inspectProfile.phone}</span>
                  </a>
                ) : (
                  <span className="text-rose-300 font-bold">{t('admin.unregisteredAlert')}</span>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-[#050912] border border-white/10 space-y-1">
                <span className="text-slate-400 block">{t('admin.emailLabel')}</span>
                <span
                  dir="ltr"
                  className={`font-bold text-white block truncate ${
                    isRTL ? 'text-right' : 'text-left'
                  }`}
                >
                  {inspectProfile.email || '—'}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#050912] border border-white/10 space-y-1">
                <span className="text-slate-400 block">{t('admin.cityDistrictLabel')}</span>
                <span className="font-black text-white">
                  {inspectProfile.city}
                  {inspectProfile.district ? ` • ${inspectProfile.district}` : ''}
                </span>
              </div>

              {inspectProfile.role === 'courier' && (
                <>
                  {/* بطاقة ملخص التقييم والموثوقية للمندوب */}
                  <div className="p-3.5 rounded-2xl bg-[#050912] border border-amber-400/25 space-y-1.5">
                    <span className="text-slate-400 block">{rText.inspectRatingSummary}</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-sm font-black text-amber-300">
                        <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                        <span>
                          {inspectProfile.rating_count > 0
                            ? inspectProfile.rating.toFixed(1)
                            : '—'}
                        </span>
                      </span>
                      <span className="text-[11px] font-bold text-slate-400">
                        (
                        {inspectProfile.rating_count > 0
                          ? rText.reviewsCount(inspectProfile.rating_count)
                          : rText.noRatingsYet}
                        )
                      </span>
                      {inspectProfile.is_highly_trusted && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[10px] font-black">
                          <ShieldCheck className="w-3 h-3" />
                          <span>{rText.trustedBadge}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#050912] border border-white/10 space-y-1">
                    <span className="text-slate-400 block">{t('admin.kimlikNumberLabel')}</span>
                    <span dir="ltr" className="font-mono font-black text-amber-300 text-sm">
                      {inspectProfile.kimlik_number || t('admin.notRegistered')}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#050912] border border-white/10 space-y-1">
                    <span className="text-slate-400 block">{t('admin.vehicleTypeLabel')}</span>
                    <span className="font-bold text-slate-200">
                      {formatVehicleLabel(inspectProfile.raw_vehicle_type)}
                    </span>
                  </div>

                  <div className="sm:col-span-2 p-3.5 rounded-2xl bg-[#050912] border border-white/10 space-y-1">
                    <span className="text-slate-400 block">{t('admin.detailedAddressLabel')}</span>
                    <span className="font-bold text-slate-200">
                      {inspectProfile.address || t('admin.notRegistered')}
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* سجل تقييمات المرضى للمندوب */}
            {inspectProfile.role === 'courier' && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-black text-amber-300">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span>{rText.inspectReviewsTitle(inspectCourierReviews.length)}</span>
                  </div>
                </div>

                {inspectCourierReviews.length > 0 ? (
                  <div className="space-y-2.5 max-h-60 overflow-y-auto pe-1">
                    {inspectCourierReviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-2xl bg-[#050912] border border-white/10 p-3.5 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-white">{rev.patientName}</span>
                            <div dir="ltr" className="inline-flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-3.5 h-3.5 ${
                                    s <= rev.rating
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-slate-700'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                          <span className="text-[10px] text-slate-500 tabular-nums">
                            {formatLocalDate(rev.created_at)}
                          </span>
                        </div>

                        {rev.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {rev.tags.map((tag, i) => (
                              <span
                                key={i}
                                className="px-2 py-0.5 rounded-lg bg-cyan-500/10 border border-cyan-400/25 text-cyan-200 text-[10px] font-bold"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}

                        {rev.comment && (
                          <p className="text-xs text-slate-300 leading-relaxed">{rev.comment}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 text-xs text-slate-400 font-semibold text-center">
                    {rText.inspectNoReviews}
                  </div>
                )}
              </div>
            )}

            {/* عرض الوثائق والصور المرفقة */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-black text-cyan-300">
                  <ImageIcon className="w-4 h-4" />
                  <span>{t('admin.attachedDocsTitle', { count: resolvedDocs.length })}</span>
                </div>
                {loadingDocs && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                    <span>{t('admin.loadingImages')}</span>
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
                              <span>{t('admin.zoomBtn')}</span>
                            </button>
                            <a
                              href={doc.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={t('admin.openNewWindowTitle')}
                              className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 hover:text-white"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </div>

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
                                {t('admin.thumbnailFailed')}
                              </p>
                              <a
                                href={doc.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[11px] font-black"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>{t('admin.openImageBtn')}</span>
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
                              <div
                                className={`absolute bottom-2.5 ${
                                  isRTL ? 'left-2.5' : 'right-2.5'
                                } px-2.5 py-1 rounded-lg bg-black/75 border border-white/15 text-[10px] font-black text-cyan-200`}
                              >
                                {t('admin.clickToZoomRotate')}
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
                  {t('admin.noDocsUploaded')}
                </div>
              ) : null}
            </div>

            {inspectProfile.rejection_reason && (
              <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-xs text-rose-200 font-bold">
                {t('admin.rejectionReasonPrefix', { reason: inspectProfile.rejection_reason })}
              </div>
            )}

            {/* أزرار القرار الإداري */}
            <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              {renderStatusBadge(inspectProfile.status)}

              <div className="flex flex-wrap items-center gap-2">
                {inspectProfile.status !== 'approved' && (
                  <button
                    type="button"
                    disabled={actionLoadingId === inspectProfile.id}
                    onClick={() => updateAccountStatus(inspectProfile.id, 'approved')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition cursor-pointer disabled:opacity-50"
                  >
                    {actionLoadingId === inspectProfile.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    <span>{t('admin.approveActivateBtn')}</span>
                  </button>
                )}

                {inspectProfile.status === 'rejected' && (
                  <button
                    type="button"
                    disabled={actionLoadingId === inspectProfile.id}
                    onClick={() => updateAccountStatus(inspectProfile.id, 'pending')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-xs font-black transition cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{t('admin.returnToReviewBtn')}</span>
                  </button>
                )}

                {inspectProfile.status !== 'rejected' && (
                  <button
                    type="button"
                    disabled={actionLoadingId === inspectProfile.id}
                    onClick={() => {
                      const target = inspectProfile;
                      setInspectProfileId(null);
                      setRejectTarget(target);
                      setRejectionReasonInput('');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/45 text-rose-200 text-xs font-black transition cursor-pointer disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>
                      {inspectProfile.status === 'approved'
                        ? t('admin.suspendAccountBtn')
                        : t('admin.rejectBtn')}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* نافذة تأكيد الرفض / الإيقاف مع ذكر السبب */}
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
              {t('admin.rejectModalTitle', { name: rejectTarget.full_name })}
            </h3>
            <p className="text-xs text-slate-400">{t('admin.rejectModalDesc')}</p>
            <textarea
              rows={3}
              value={rejectionReasonInput}
              onChange={(e) => setRejectionReasonInput(e.target.value)}
              placeholder={t('admin.rejectModalPlaceholder')}
              className="w-full rounded-2xl bg-[#050912] border border-white/15 focus:border-rose-400 p-3.5 text-xs text-white placeholder:text-slate-500 outline-none"
            />
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
              >
                {t('admin.cancelBtn')}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = rejectTarget;
                  setRejectTarget(null);
                  await updateAccountStatus(
                    target.id,
                    'rejected',
                    rejectionReasonInput.trim() || t('admin.defaultAdminSuspensionReason')
                  );
                }}
                className="px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black cursor-pointer"
              >
                {t('admin.confirmRejectSuspendBtn')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ترويسة مركز القيادة */}
      <header className="relative rounded-[2rem] bg-gradient-to-br from-[#0d172a]/95 via-[#080e1c]/95 to-[#05080f] border border-amber-400/25 p-6 sm:p-8 shadow-[0_25px_70px_rgba(0,0,0,0.6)] overflow-hidden">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-amber-400/60 to-transparent absolute top-0 inset-x-0" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-xs font-extrabold">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>{t('admin.commandCenterBadge')}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-extrabold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>{t('admin.liveMonitoringBadge')}</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white">{t('admin.mainTitle')}</h1>

            {user?.email && (
              <p className="text-xs text-slate-400 font-bold">
                {t('admin.currentAdminLabel')}{' '}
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
              <span>{t('admin.exportCsvBtn')}</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                setRefreshing(true);
                await loadAllAdminData(true);
                setRefreshing(false);
                showToast('success', t('admin.toastRefreshedAll'));
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-xs font-black transition cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{t('admin.fullRefreshBtn')}</span>
            </button>

            <Link
              href="/hub"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-slate-200 text-xs font-black transition"
            >
              <ArrowRight className={`w-4 h-4 ${isRTL ? '' : 'rotate-180'}`} />
              <span>{t('admin.siteHubBtn')}</span>
            </Link>
          </div>
        </div>

        {/* شريط التنقل الرئيسي بين الأقسام الأربعة */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-6 mt-6 border-t border-white/10">
          <button
            type="button"
            onClick={() => setActiveSection('couriers')}
            className={`p-3.5 rounded-2xl border text-start flex items-center justify-between gap-2 transition cursor-pointer ${
              activeSection === 'couriers'
                ? 'bg-amber-500/15 border-amber-400/60 text-white shadow-lg'
                : 'bg-[#050912]/80 border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Bike className="w-5 h-5 text-amber-300 shrink-0" />
              <div>
                <div className="text-xs sm:text-sm font-black">{t('admin.tabCouriersTitle')}</div>
                <div className="text-[11px] text-slate-400">
                  {t('admin.tabCouriersSub', { count: courierStats.pending })}
                </div>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-black">
              {couriers.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('orders')}
            className={`p-3.5 rounded-2xl border text-start flex items-center justify-between gap-2 transition cursor-pointer ${
              activeSection === 'orders'
                ? 'bg-cyan-500/15 border-cyan-400/60 text-white shadow-lg'
                : 'bg-[#050912]/80 border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Pill className="w-5 h-5 text-cyan-300 shrink-0" />
              <div>
                <div className="text-xs sm:text-sm font-black">{t('admin.tabOrdersTitle')}</div>
                <div className="text-[11px] text-slate-400">{t('admin.tabOrdersSub')}</div>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-black">
              {orders.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('chats')}
            className={`p-3.5 rounded-2xl border text-start flex items-center justify-between gap-2 transition cursor-pointer ${
              activeSection === 'chats'
                ? 'bg-teal-500/15 border-teal-400/60 text-white shadow-lg'
                : 'bg-[#050912]/80 border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <MessageSquare className="w-5 h-5 text-teal-300 shrink-0" />
              <div>
                <div className="text-xs sm:text-sm font-black">{t('admin.tabChatsTitle')}</div>
                <div className="text-[11px] text-slate-400">
                  {t('admin.tabChatsSub', { count: chatThreads.length })}
                </div>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-black">
              {messages.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('users')}
            className={`p-3.5 rounded-2xl border text-start flex items-center justify-between gap-2 transition cursor-pointer ${
              activeSection === 'users'
                ? 'bg-emerald-500/15 border-emerald-400/60 text-white shadow-lg'
                : 'bg-[#050912]/80 border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-emerald-300 shrink-0" />
              <div>
                <div className="text-xs sm:text-sm font-black">{t('admin.tabUsersTitle')}</div>
                <div className="text-[11px] text-slate-400">{t('admin.tabUsersSub')}</div>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-black">
              {allProfiles.length}
            </span>
          </button>
        </div>
      </header>

      {/* =========================================================
          القسم 1: طلبات واعتماد مندوبي التوصيل (الديليفري) وتقييماتهم
         ========================================================= */}
      {activeSection === 'couriers' && (
        <div className="space-y-6">
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                key: 'all' as const,
                label: t('admin.statTotalCouriers'),
                subtitle: t('admin.statTotalCouriersSub'),
                value: courierStats.total,
                icon: Users,
                borderClass: 'border-white/10 hover:border-cyan-400/45',
                activeRingClass: 'ring-2 ring-cyan-400/60 border-cyan-400/60 bg-cyan-500/[0.06]',
                iconBoxClass: 'bg-slate-800/90 border-white/10 text-slate-200',
                valueClass: 'text-white',
              },
              {
                key: 'pending' as const,
                label: t('admin.statPendingCouriers'),
                subtitle: t('admin.statPendingCouriersSub'),
                value: courierStats.pending,
                icon: Clock,
                borderClass: 'border-amber-400/25 hover:border-amber-400/60',
                activeRingClass: 'ring-2 ring-amber-400/60 border-amber-400/60 bg-amber-500/[0.08]',
                iconBoxClass: 'bg-amber-500/15 border-amber-400/35 text-amber-300',
                valueClass: 'text-amber-300',
              },
              {
                key: 'approved' as const,
                label: t('admin.statApprovedCouriers'),
                subtitle: t('admin.statApprovedCouriersSub'),
                value: courierStats.approved,
                icon: CheckCircle2,
                borderClass: 'border-emerald-400/25 hover:border-emerald-400/60',
                activeRingClass:
                  'ring-2 ring-emerald-400/60 border-emerald-400/60 bg-emerald-500/[0.08]',
                iconBoxClass: 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300',
                valueClass: 'text-emerald-300',
              },
              {
                key: 'rejected' as const,
                label: t('admin.statRejectedCouriers'),
                subtitle: t('admin.statRejectedCouriersSub'),
                value: courierStats.rejected,
                icon: XCircle,
                borderClass: 'border-rose-400/25 hover:border-rose-400/60',
                activeRingClass: 'ring-2 ring-rose-400/60 border-rose-400/60 bg-rose-500/[0.08]',
                iconBoxClass: 'bg-rose-500/15 border-rose-400/35 text-rose-300',
                valueClass: 'text-rose-300',
              },
            ].map((card) => {
              const Icon = card.icon;
              const isSelected = activeCourierTab === card.key;
              return (
                <button
                  key={card.key}
                  type="button"
                  onClick={() => {
                    setActiveCourierTab(card.key);
                    tableSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                  }}
                  className={`group text-start rounded-[1.75rem] bg-[#080e1c]/90 border p-5 transition-all cursor-pointer shadow-xl flex items-center justify-between gap-4 ${
                    isSelected ? card.activeRingClass : card.borderClass
                  }`}
                >
                  <div className="space-y-1">
                    <div className="text-xs sm:text-sm font-black text-slate-200">
                      {card.label}
                    </div>
                    <div className="text-[11px] text-slate-400 font-semibold">{card.subtitle}</div>
                    <div className={`text-2xl sm:text-3xl font-black tabular-nums pt-1 ${card.valueClass}`}>
                      {card.value}
                    </div>
                  </div>
                  <div
                    className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${card.iconBoxClass}`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                </button>
              );
            })}
          </section>

          <div
            ref={tableSectionRef}
            className="rounded-[1.75rem] bg-[#080e1c]/90 border border-white/10 p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4"
          >
            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'pending', 'approved', 'rejected'] as const).map((tab) => {
                const labels = {
                  all: t('admin.filterAllCount', { count: courierStats.total }),
                  pending: t('admin.filterPendingCount', { count: courierStats.pending }),
                  approved: t('admin.filterApprovedCount', { count: courierStats.approved }),
                  rejected: t('admin.filterRejectedCount', { count: courierStats.rejected }),
                };
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveCourierTab(tab)}
                    className={`px-4 py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
                      activeCourierTab === tab
                        ? 'bg-amber-500/20 border border-amber-400/50 text-amber-200'
                        : 'bg-white/[0.03] border border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {labels[tab]}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative min-w-[210px]">
                <Search
                  className={`w-4 h-4 text-slate-400 absolute ${
                    isRTL ? 'right-3.5' : 'left-3.5'
                  } top-1/2 -translate-y-1/2`}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('admin.searchCouriersPlaceholder')}
                  className={`w-full ${
                    isRTL ? 'pr-10 pl-4' : 'pl-10 pr-4'
                  } py-2.5 rounded-xl bg-[#050912] border border-white/10 focus:border-cyan-400/60 text-xs text-white placeholder:text-slate-500 outline-none`}
                />
              </div>

              {/* قائمة الفرز حسب التقييم */}
              <div className="relative min-w-[165px]">
                <ArrowUpDown
                  className={`w-3.5 h-3.5 text-amber-400 absolute ${
                    isRTL ? 'right-3.5' : 'left-3.5'
                  } top-1/2 -translate-y-1/2 pointer-events-none`}
                />
                <select
                  value={courierSortBy}
                  onChange={(e) => setCourierSortBy(e.target.value as CourierSortOption)}
                  className={`w-full appearance-none ${
                    isRTL ? 'pr-9 pl-8' : 'pl-9 pr-8'
                  } py-2.5 rounded-xl bg-[#050912] border border-white/10 focus:border-amber-400/60 text-xs text-white outline-none cursor-pointer`}
                >
                  <option value="newest" className="bg-slate-900">
                    {rText.sortNewest}
                  </option>
                  <option value="highest_rating" className="bg-slate-900">
                    {rText.sortHighestRating}
                  </option>
                  <option value="most_reviews" className="bg-slate-900">
                    {rText.sortMostReviews}
                  </option>
                </select>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 absolute ${
                    isRTL ? 'left-3' : 'right-3'
                  } top-1/2 -translate-y-1/2 pointer-events-none`}
                />
              </div>

              <div className="relative min-w-[155px]">
                <MapPin
                  className={`w-3.5 h-3.5 text-cyan-400 absolute ${
                    isRTL ? 'right-3.5' : 'left-3.5'
                  } top-1/2 -translate-y-1/2 pointer-events-none`}
                />
                <select
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  className={`w-full appearance-none ${
                    isRTL ? 'pr-9 pl-8' : 'pl-9 pr-8'
                  } py-2.5 rounded-xl bg-[#050912] border border-white/10 focus:border-cyan-400/60 text-xs text-white outline-none cursor-pointer`}
                >
                  <option value="all" className="bg-slate-900">
                    {t('admin.allCitiesCount', { count: couriers.length })}
                  </option>
                  {availableCities.map((c) => (
                    <option key={c} value={c} className="bg-slate-900">
                      {c}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 absolute ${
                    isRTL ? 'left-3' : 'right-3'
                  } top-1/2 -translate-y-1/2 pointer-events-none`}
                />
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] bg-[#080e1c]/90 border border-white/10 shadow-2xl overflow-hidden">
            {loadingProfiles ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3">
                <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
                <p className="text-xs font-bold text-slate-400">{t('admin.loadingCouriers')}</p>
              </div>
            ) : filteredCouriers.length === 0 ? (
              <div className="py-16 px-4 text-center space-y-3">
                <Sparkles className="w-8 h-8 text-cyan-400 mx-auto" />
                <h3 className="text-sm sm:text-base font-black text-white">
                  {t('admin.emptyCouriersTitle')}
                </h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  {t('admin.emptyCouriersDesc')}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start border-collapse min-w-[980px]">
                  <thead>
                    <tr className="bg-[#050912]/90 border-b border-white/10 text-[11px] font-black text-cyan-300">
                      <th className="py-4 px-5 text-start">{t('admin.thCourierContact')}</th>
                      <th className="py-4 px-5 text-start">{t('admin.thKimlikAddress')}</th>
                      <th className="py-4 px-5 text-start">{t('admin.thVehicleDocs')}</th>
                      <th className="py-4 px-5 text-start">{rText.thRating}</th>
                      <th className="py-4 px-5 text-start">{t('admin.thCreatedAt')}</th>
                      <th className="py-4 px-5 text-start">{t('admin.thStatus')}</th>
                      <th className="py-4 px-5 text-end">{t('admin.thAdminActions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-xs">
                    {filteredCouriers.map((courier) => (
                      <tr key={courier.id} className="hover:bg-white/[0.025] transition-colors">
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

                        <td className="py-4 px-5 align-middle space-y-1">
                          <div className="inline-flex items-center gap-1.5 font-extrabold text-cyan-300">
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {courier.city}
                              {courier.district ? ` • ${courier.district}` : ''}
                            </span>
                          </div>
                          {courier.kimlik_number && (
                            <div
                              dir="ltr"
                              className={`text-[11px] font-mono text-amber-300 font-bold ${
                                isRTL ? 'text-right' : 'text-left'
                              }`}
                            >
                              TC: {courier.kimlik_number}
                            </div>
                          )}
                        </td>

                        <td className="py-4 px-5 align-middle">
                          <div className="space-y-1">
                            <div className="font-bold text-slate-200">
                              {formatVehicleLabel(courier.raw_vehicle_type)}
                            </div>
                            <button
                              type="button"
                              onClick={() => setInspectProfileId(courier.id)}
                              className="inline-flex items-center gap-1 text-[11px] font-extrabold text-cyan-300 hover:underline cursor-pointer"
                            >
                              <FileText className="w-3 h-3" />
                              <span>
                                {t('admin.viewKimlikDocsCount', {
                                  count: courier.raw_documents.length,
                                })}
                              </span>
                            </button>
                          </div>
                        </td>

                        {/* خلية التقييم والموثوقية */}
                        <td className="py-4 px-5 align-middle">
                          <button
                            type="button"
                            onClick={() => setInspectProfileId(courier.id)}
                            className="text-start space-y-1 group cursor-pointer"
                          >
                            {courier.rating_count > 0 ? (
                              <>
                                <div className="inline-flex items-center gap-1.5 font-black text-amber-300 group-hover:underline">
                                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                  <span>{courier.rating.toFixed(1)}</span>
                                  <span className="text-[11px] font-bold text-slate-400">
                                    ({rText.reviewsCount(courier.rating_count)})
                                  </span>
                                </div>
                                <div>
                                  {courier.is_highly_trusted ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[10px] font-black">
                                      <ShieldCheck className="w-3 h-3" />
                                      <span>{rText.trustedBadge}</span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-cyan-300 text-[10px] font-bold">
                                      <span>{rText.verifiedBadge}</span>
                                    </span>
                                  )}
                                </div>
                              </>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/10 text-slate-400 text-[10px] font-bold">
                                <span>{rText.newCourierBadge}</span>
                              </span>
                            )}
                          </button>
                        </td>

                        <td className="py-4 px-5 align-middle whitespace-nowrap text-[11px] font-bold text-slate-400 tabular-nums">
                          <div className="inline-flex items-center gap-1.5">
                            <CalendarClock className="w-3.5 h-3.5 text-slate-500" />
                            <span>{formatLocalDate(courier.created_at)}</span>
                          </div>
                        </td>

                        <td className="py-4 px-5 align-middle">{renderStatusBadge(courier.status)}</td>

                        <td className="py-4 px-5 align-middle text-end">
                          <div className="inline-flex flex-wrap items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setInspectProfileId(courier.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-slate-200 text-xs font-extrabold transition cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 text-cyan-400" />
                              <span>{t('admin.inspectBtn')}</span>
                            </button>

                            {courier.status !== 'approved' && (
                              <button
                                type="button"
                                disabled={actionLoadingId === courier.id}
                                onClick={() => updateAccountStatus(courier.id, 'approved')}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition cursor-pointer disabled:opacity-50"
                              >
                                {actionLoadingId === courier.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                )}
                                <span>{t('admin.acceptApproveBtn')}</span>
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
                                <span>
                                  {courier.status === 'approved'
                                    ? t('admin.suspendShortBtn')
                                    : t('admin.rejectBtn')}
                                </span>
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
      )}

      {/* =========================================================
          القسم 2: مراقبة وإدارة جميع طلبات الأدوية والتوصيل
         ========================================================= */}
      {activeSection === 'orders' && (
        <div className="space-y-4">
          <div className="rounded-[1.75rem] bg-[#080e1c]/90 border border-white/10 p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all', label: t('admin.ordersFilterAll', { count: orders.length }) },
                {
                  id: 'pending',
                  label: t('admin.ordersFilterPending', {
                    count: orders.filter((o) => o.status === 'pending').length,
                  }),
                },
                {
                  id: 'accepted',
                  label: t('admin.ordersFilterInTransit', {
                    count: orders.filter(
                      (o) => o.status === 'accepted' || o.status === 'in_transit'
                    ).length,
                  }),
                },
                {
                  id: 'delivered',
                  label: t('admin.ordersFilterCompleted', {
                    count: orders.filter(
                      (o) => o.status === 'delivered' || o.status === 'completed'
                    ).length,
                  }),
                },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setOrderStatusFilter(st.id)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
                    orderStatusFilter === st.id
                      ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-200'
                      : 'bg-white/[0.03] border border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[250px]">
              <Search
                className={`w-4 h-4 text-slate-400 absolute ${
                  isRTL ? 'right-3.5' : 'left-3.5'
                } top-1/2 -translate-y-1/2`}
              />
              <input
                type="text"
                value={orderSearchQuery}
                onChange={(e) => setOrderSearchQuery(e.target.value)}
                placeholder={t('admin.searchOrdersPlaceholder')}
                className={`w-full ${
                  isRTL ? 'pr-10 pl-4' : 'pl-10 pr-4'
                } py-2.5 rounded-xl bg-[#050912] border border-white/10 focus:border-cyan-400/60 text-xs text-white placeholder:text-slate-500 outline-none`}
              />
            </div>
          </div>

          <div className="rounded-[2rem] bg-[#080e1c]/90 border border-white/10 shadow-2xl overflow-hidden">
            {loadingOrders ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3">
                <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
                <p className="text-xs font-bold text-slate-400">{t('admin.loadingOrders')}</p>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="py-16 px-4 text-center space-y-2">
                <Pill className="w-8 h-8 text-cyan-400 mx-auto" />
                <h3 className="text-sm sm:text-base font-black text-white">
                  {t('admin.emptyOrdersTitle')}
                </h3>
                <p className="text-xs text-slate-400">
                  {t('admin.connectedTableLabel')}{' '}
                  <span className="font-mono text-cyan-300">{ordersTableName}</span>
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start border-collapse min-w-[840px]">
                  <thead>
                    <tr className="bg-[#050912]/90 border-b border-white/10 text-[11px] font-black text-cyan-300">
                      <th className="py-4 px-5 text-start">{t('admin.thPatient')}</th>
                      <th className="py-4 px-5 text-start">{t('admin.thMedication')}</th>
                      <th className="py-4 px-5 text-start">{t('admin.thLocation')}</th>
                      <th className="py-4 px-5 text-start">{t('admin.thAssignedCourier')}</th>
                      <th className="py-4 px-5 text-start">{t('admin.thStatus')}</th>
                      <th className="py-4 px-5 text-end">{t('admin.thManageOrder')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-xs">
                    {filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-white/[0.025] transition-colors">
                        <td className="py-4 px-5 align-middle space-y-0.5">
                          <div className="font-black text-white">{order.patientName}</div>
                          {order.patientPhone && (
                            <a
                              href={`tel:${order.patientPhone}`}
                              dir="ltr"
                              className={`text-[11px] text-slate-400 hover:text-cyan-300 block ${
                                isRTL ? 'text-right' : 'text-left'
                              }`}
                            >
                              {order.patientPhone}
                            </a>
                          )}
                        </td>

                        <td className="py-4 px-5 align-middle space-y-1">
                          <div className="font-bold text-slate-200">{order.medicationName}</div>
                          {order.notes && (
                            <div className="text-[11px] text-slate-400 max-w-xs truncate">
                              {order.notes}
                            </div>
                          )}
                          {order.prescriptionUrl && (
                            <a
                              href={order.prescriptionUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-black text-cyan-300 hover:underline"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>{t('admin.viewPrescriptionImg')}</span>
                            </a>
                          )}
                        </td>

                        <td className="py-4 px-5 align-middle">
                          <div className="text-cyan-300 font-bold">
                            {order.city} {order.district ? `• ${order.district}` : ''}
                          </div>
                          {order.address && (
                            <div className="text-[11px] text-slate-400 max-w-[180px] truncate">
                              {order.address}
                            </div>
                          )}
                        </td>

                        <td className="py-4 px-5 align-middle">
                          {order.courierName ? (
                            <span className="font-bold text-emerald-300">{order.courierName}</span>
                          ) : (
                            <span className="text-slate-500">{t('admin.unassignedYet')}</span>
                          )}
                        </td>

                        <td className="py-4 px-5 align-middle">
                          <span className="px-3 py-1 rounded-full bg-white/[0.06] border border-white/15 text-[11px] font-black text-amber-200">
                            {order.status}
                          </span>
                        </td>

                        <td className="py-4 px-5 align-middle text-end">
                          <div className="inline-flex items-center gap-2">
                            {order.status !== 'delivered' && order.status !== 'completed' && (
                              <button
                                type="button"
                                disabled={actionLoadingId === order.id}
                                onClick={() => handleUpdateOrderStatus(order, 'delivered')}
                                className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[11px] font-black cursor-pointer"
                              >
                                {t('admin.markDeliveredBtn')}
                              </button>
                            )}
                            {order.status !== 'cancelled' && (
                              <button
                                type="button"
                                disabled={actionLoadingId === order.id}
                                onClick={() => handleUpdateOrderStatus(order, 'cancelled')}
                                className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-300 text-[11px] font-black cursor-pointer"
                              >
                                {t('admin.cancelOrderBtn')}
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
      )}

      {/* =========================================================
          القسم 3: مراقبة جميع المحادثات والرسائل بين المستخدمين
         ========================================================= */}
      {activeSection === 'chats' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* قائمة المحادثات */}
          <div className="lg:col-span-4 rounded-[2rem] bg-[#080e1c]/90 border border-white/10 p-4 space-y-3 max-h-[640px] flex flex-col">
            <div className="relative">
              <Search
                className={`w-4 h-4 text-slate-400 absolute ${
                  isRTL ? 'right-3.5' : 'left-3.5'
                } top-1/2 -translate-y-1/2`}
              />
              <input
                type="text"
                value={chatSearchQuery}
                onChange={(e) => setChatSearchQuery(e.target.value)}
                placeholder={t('admin.searchChatsPlaceholder')}
                className={`w-full ${
                  isRTL ? 'pr-10 pl-4' : 'pl-10 pr-4'
                } py-2.5 rounded-xl bg-[#050912] border border-white/10 focus:border-teal-400/60 text-xs text-white outline-none`}
              />
            </div>

            {loadingMessages ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2">
                <Loader2 className="w-6 h-6 text-teal-400 animate-spin" />
                <span className="text-xs text-slate-400">{t('admin.loadingChats')}</span>
              </div>
            ) : chatThreads.length === 0 ? (
              <div className="py-12 text-center space-y-2 px-3">
                <MessageSquare className="w-7 h-7 text-teal-400 mx-auto" />
                <p className="text-xs font-bold text-slate-300">{t('admin.emptyChatsTitle')}</p>
                <p className="text-[11px] text-slate-500">
                  {t('admin.messagesTableLabel')}{' '}
                  <span className="font-mono">{messagesTableName}</span>
                </p>
              </div>
            ) : (
              <div className="space-y-2 overflow-y-auto flex-1 pe-1">
                {chatThreads.map((thread) => {
                  const isCurrent = activeThread?.threadKey === thread.threadKey;
                  return (
                    <button
                      key={thread.threadKey}
                      type="button"
                      onClick={() => setSelectedThreadKey(thread.threadKey)}
                      className={`w-full text-start p-3.5 rounded-2xl border transition cursor-pointer space-y-1 ${
                        isCurrent
                          ? 'bg-teal-500/15 border-teal-400/60'
                          : 'bg-[#050912]/80 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-white truncate">
                          {thread.title}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-bold text-teal-300 shrink-0">
                          {thread.items.length}
                        </span>
                      </div>
                      <div className="text-[11px] text-cyan-300 font-bold">{thread.subtitle}</div>
                      <p className="text-[11px] text-slate-400 truncate">{thread.lastMessage}</p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* محتوى المحادثة المحددة */}
          <div className="lg:col-span-8 rounded-[2rem] bg-[#080e1c]/90 border border-white/10 p-5 flex flex-col justify-between min-h-[460px] max-h-[640px]">
            {activeThread ? (
              <>
                <div className="border-b border-white/10 pb-3.5 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-white">
                      {activeThread.title}
                    </h3>
                    <p className="text-[11px] text-teal-300 font-bold">{activeThread.subtitle}</p>
                  </div>
                  <span className="text-[11px] text-slate-400 font-bold">
                    {t('admin.directAdminMonitoring')}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto py-4 space-y-3 pe-1">
                  {activeThread.items.map((msg) => (
                    <div
                      key={msg.id}
                      className="p-3.5 rounded-2xl bg-[#050912] border border-white/10 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-black text-cyan-300">{msg.senderName}</span>
                          <span className="text-slate-500">{t('admin.chatToLabel')}</span>
                          <span className="font-bold text-slate-300">{msg.receiverName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-500 tabular-nums">
                            {formatLocalDate(msg.created_at)}
                          </span>
                          <button
                            type="button"
                            disabled={actionLoadingId === msg.id}
                            onClick={() => handleDeleteMessage(msg)}
                            title={t('admin.deleteOffensiveMsgTitle')}
                            className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
                        {msg.content}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center space-y-2">
                <MessageSquare className="w-9 h-9 text-slate-600" />
                <p className="text-xs font-bold text-slate-400">{t('admin.selectThreadPrompt')}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================
          القسم 4: فحص حسابات المستخدمين وكشف الحسابات المزيفة
         ========================================================= */}
      {activeSection === 'users' && (
        <div className="space-y-4">
          <div className="rounded-[1.75rem] bg-[#080e1c]/90 border border-white/10 p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all' as const, label: t('admin.usersFilterAll', { count: allProfiles.length }) },
                {
                  id: 'patient' as const,
                  label: t('admin.usersFilterPatients', {
                    count: allProfiles.filter((u) => u.role === 'patient').length,
                  }),
                },
                {
                  id: 'courier' as const,
                  label: t('admin.usersFilterCouriers', {
                    count: allProfiles.filter((u) => u.role === 'courier').length,
                  }),
                },
                {
                  id: 'suspicious' as const,
                  label: t('admin.usersFilterSuspicious', {
                    count: allProfiles.filter(
                      (u) => !u.phone || !u.district || u.status === 'rejected'
                    ).length,
                  }),
                },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setUserRoleFilter(tab.id)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
                    userRoleFilter === tab.id
                      ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                      : 'bg-white/[0.03] border border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[250px]">
              <Search
                className={`w-4 h-4 text-slate-400 absolute ${
                  isRTL ? 'right-3.5' : 'left-3.5'
                } top-1/2 -translate-y-1/2`}
              />
              <input
                type="text"
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                placeholder={t('admin.searchUsersPlaceholder')}
                className={`w-full ${
                  isRTL ? 'pr-10 pl-4' : 'pl-10 pr-4'
                } py-2.5 rounded-xl bg-[#050912] border border-white/10 focus:border-emerald-400/60 text-xs text-white placeholder:text-slate-500 outline-none`}
              />
            </div>
          </div>

          <div className="rounded-[2rem] bg-[#080e1c]/90 border border-white/10 shadow-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse min-w-[860px]">
                <thead>
                  <tr className="bg-[#050912]/90 border-b border-white/10 text-[11px] font-black text-emerald-300">
                    <th className="py-4 px-5 text-start">{t('admin.thUser')}</th>
                    <th className="py-4 px-5 text-start">{t('admin.thAccountRole')}</th>
                    <th className="py-4 px-5 text-start">{t('admin.thPhoneLocation')}</th>
                    <th className="py-4 px-5 text-start">{t('admin.thTrustScore')}</th>
                    <th className="py-4 px-5 text-start">{t('admin.thStatus')}</th>
                    <th className="py-4 px-5 text-end">{t('admin.thVerifyBanActions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs">
                  {filteredUsers.map((account) => {
                    const isIncomplete = !account.phone || !account.district;
                    const userOrdersCount = orders.filter((o) => o.userId === account.id).length;

                    return (
                      <tr key={account.id} className="hover:bg-white/[0.025] transition-colors">
                        <td className="py-4 px-5 align-middle space-y-0.5">
                          <div className="font-black text-white">{account.full_name}</div>
                          <div
                            dir="ltr"
                            className={`text-[11px] text-slate-400 ${
                              isRTL ? 'text-right' : 'text-left'
                            }`}
                          >
                            {account.email || account.id.slice(0, 12)}
                          </div>
                        </td>

                        <td className="py-4 px-5 align-middle">
                          {account.role === 'courier' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 font-black text-[11px]">
                              <Bike className="w-3.5 h-3.5" />
                              <span>{t('admin.roleCourierBadge')}</span>
                            </span>
                          ) : account.role === 'admin' || account.role === 'super_admin' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 font-black text-[11px]">
                              <ShieldAlert className="w-3.5 h-3.5" />
                              <span>{t('admin.roleAdminBadge')}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-500/15 text-teal-300 font-black text-[11px]">
                              <HeartPulse className="w-3.5 h-3.5" />
                              <span>
                                {t('admin.rolePatientOrdersBadge', { count: userOrdersCount })}
                              </span>
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-5 align-middle space-y-0.5">
                          <div className="font-bold text-slate-200">
                            {account.phone || (
                              <span className="text-rose-400">{t('admin.noPhoneAlert')}</span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {account.city} {account.district ? `• ${account.district}` : ''}
                          </div>
                        </td>

                        <td className="py-4 px-5 align-middle">
                          {isIncomplete ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px] font-black">
                              <AlertTriangle className="w-3 h-3" />
                              <span>{t('admin.trustIncomplete')}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-300 text-[11px] font-bold">
                              <IdCard className="w-3 h-3" />
                              <span>{t('admin.trustComplete')}</span>
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-5 align-middle">{renderStatusBadge(account.status)}</td>

                        <td className="py-4 px-5 align-middle text-end">
                          <div className="inline-flex flex-wrap items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setInspectProfileId(account.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 text-[11px] font-black cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 text-cyan-400" />
                              <span>{t('admin.inspectBtn')}</span>
                            </button>

                            {account.status !== 'rejected' ? (
                              <button
                                type="button"
                                disabled={actionLoadingId === account.id || account.id === user?.id}
                                onClick={() => {
                                  setRejectTarget(account);
                                  setRejectionReasonInput('');
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[11px] font-black cursor-pointer disabled:opacity-40"
                              >
                                <Ban className="w-3.5 h-3.5" />
                                <span>{t('admin.banBtn')}</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={actionLoadingId === account.id}
                                onClick={() => updateAccountStatus(account.id, 'approved')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[11px] font-black cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{t('admin.unbanBtn')}</span>
                              </button>
                            )}

                            {account.id !== user?.id && (
                              <button
                                type="button"
                                disabled={actionLoadingId === account.id}
                                onClick={() => handleDeleteFakeProfile(account)}
                                title={t('admin.deleteFakeTitle')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-300 text-[11px] font-black cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>{t('admin.deleteBtn')}</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          بطاقة تفعيل صلاحيات الإدارة في Supabase SQL Editor (اختياري عند الحاجة)
         ========================================================= */}
      <section className="rounded-[1.75rem] bg-[#080e1c]/90 border border-white/10 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs font-black text-slate-200">
            <Database className="w-4 h-4 text-amber-400" />
            <span>{t('admin.sqlHelperIntro')}</span>
          </div>
          <button
            type="button"
            onClick={() => setShowSqlHelper((prev) => !prev)}
            className="px-4 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-xs font-black cursor-pointer"
          >
            {showSqlHelper ? t('admin.hideSqlBtn') : t('admin.showSqlBtn')}
          </button>
        </div>

        {showSqlHelper && (
          <div className="space-y-2.5 pt-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400">{t('admin.sqlCopyInstruction')}</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(ADMIN_RLS_SQL);
                  setCopiedSql(true);
                  setTimeout(() => setCopiedSql(false), 2500);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-black cursor-pointer shrink-0"
              >
                {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSql ? t('admin.sqlCopiedBtn') : t('admin.copySqlBtn')}</span>
              </button>
            </div>
            <pre
              dir="ltr"
              className="p-4 rounded-2xl bg-[#04070d] border border-white/10 text-[11px] text-cyan-200 font-mono overflow-x-auto text-left"
            >
              {ADMIN_RLS_SQL}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}