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
  MessageSquare,
  Pill,
  Trash2,
  IdCard,
  Copy,
  Check,
  Database,
  HeartPulse,
  Ban,
} from 'lucide-react';
import { useUserRole } from '@/lib/useUserRole';

type AdminMainSection = 'couriers' | 'orders' | 'chats' | 'users';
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
  vehicle_type: string;
  plate_number: string;
  raw_documents: RawDocumentField[];
  status: CourierVerificationStatus;
  rejection_reason: string;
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

const KNOWN_DOCUMENT_COLUMNS: { keys: string[]; label: string }[] = [
  {
    keys: ['id_document_url', 'id_card_url', 'identity_url', 'kimlik_url', 'document_url'],
    label: 'بطاقة الهوية / الكيملك',
  },
  {
    keys: ['id_front_url', 'id_card_front_url'],
    label: 'الهوية / الكيملك (الوجه الأمامي)',
  },
  {
    keys: ['id_back_url', 'id_card_back_url'],
    label: 'الهوية / الكيملك (الوجه الخلفي)',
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
    label: 'الصورة الشخصية',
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
  FOREACH tbl IN ARRAY ARRAY['profiles', 'requests', 'messages']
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

  for (const [key, value] of Object.entries(raw)) {
    if (usedKeys.has(key)) continue;
    if (typeof value !== 'string') continue;
    const trimmed = value.trim();
    if (!trimmed || seenValues.has(trimmed)) continue;

    if (/(doc|card|license|kimlik|ehliyet|id_|photo|image)/i.test(key) && !/number/i.test(key)) {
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

  return {
    id: String(raw.id),
    full_name: raw.full_name || raw.name || 'مستخدم مسجّل',
    email: raw.email || '',
    phone: raw.phone || raw.phone_number || '',
    city: raw.city || 'Bursa',
    district: raw.district || '',
    address: raw.address || '',
    role: rawRole,
    kimlik_number: raw.kimlik_number || raw.identity_number || '',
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

export default function AdminCommandCenterPage() {
  const supabase = useMemo(() => getAuthenticatedSupabase(), []);
  const { user, role, loading: authLoading } = useUserRole();

  const isAdmin = role === 'admin' || role === 'super_admin';

  // القسم النشط في لوحة الإدارة
  const [activeSection, setActiveSection] = useState<AdminMainSection>('couriers');

  // كافة الملفات الشخصية (مناديب + مرضى + إدارة)
  const [allProfiles, setAllProfiles] = useState<UserProfileRecord[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(true);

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
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('all');

  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'patient' | 'courier' | 'suspicious'>('all');
  const [userSearchQuery, setUserSearchQuery] = useState('');

  const [refreshing, setRefreshing] = useState(false);
  const [showSqlHelper, setShowSqlHelper] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  // نافذة الفحص والوثائق والعارض المكبّر
  const [inspectProfile, setInspectProfile] = useState<UserProfileRecord | null>(null);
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

  // خريطة سريعة للبحث عن اسم/هاتف أي مستخدم عبر المعرف ID
  const profileMap = useMemo(() => {
    const map = new Map<string, UserProfileRecord>();
    for (const p of allProfiles) {
      map.set(p.id, p);
    }
    return map;
  }, [allProfiles]);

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
            showToast('error', `تعذر جلب سجل الحسابات: ${error.message}`);
          }
          return [] as UserProfileRecord[];
        }

        const normalized = (data || []).map(normalizeProfileRow);
        setAllProfiles(normalized);
        return normalized;
      } finally {
        if (!silent) setLoadingProfiles(false);
      }
    },
    [ensureAuthenticatedClient, showToast, supabase]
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
                  row.patient_name || row.full_name || pInfo?.full_name || 'مريض مسجّل',
                patientPhone: row.phone || row.patient_phone || pInfo?.phone || '',
                courierId: cid,
                courierName: row.courier_name || cInfo?.full_name || '',
                medicationName:
                  row.medication_name ||
                  row.drug_name ||
                  row.medicine_name ||
                  row.title ||
                  'وصفة طبية / طلب دواء',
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
    [ensureAuthenticatedClient, supabase]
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
                  row.sender_name || sInfo?.full_name || (sId ? `مستخدم (${sId.slice(0, 6)})` : 'مرسل'),
                receiverId: rId,
                receiverName:
                  row.receiver_name ||
                  rInfo?.full_name ||
                  (rId ? `مستخدم (${rId.slice(0, 6)})` : 'مستلم'),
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
    [ensureAuthenticatedClient, supabase]
  );

  const loadAllAdminData = useCallback(
    async (silent = false) => {
      const loadedProfiles = await fetchAllProfiles(silent);
      const map = new Map<string, UserProfileRecord>();
      for (const p of loadedProfiles) {
        map.set(p.id, p);
      }
      await Promise.all([fetchAllOrders(map, silent), fetchAllMessages(map, silent)]);
    },
    [fetchAllMessages, fetchAllOrders, fetchAllProfiles]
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
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [authLoading, isAdmin, loadAllAdminData, supabase]);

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
              label: doc.label,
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
  }, [ensureAuthenticatedClient, inspectProfile, supabase]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (lightboxIndex !== null) {
          setLightboxIndex(null);
        } else if (rejectTarget) {
          setRejectTarget(null);
        } else if (inspectProfile) {
          setInspectProfile(null);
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
  }, [inspectProfile, lightboxIndex, rejectTarget, resolvedDocs.length]);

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
        showToast('error', `تعذر الوصول لملف الحساب: ${readErr?.message || 'غير موجود'}`);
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
        showToast(
          'error',
          'أعمدة الاعتماد غير موجودة في جدول profiles — نفّذ كود SQL في الأسفل أولاً.'
        );
        setShowSqlHelper(true);
        return;
      }

      const { data: updatedRows, error: updateErr } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', profileId)
        .select('id');

      if (updateErr) {
        showToast('error', `تعذر تحديث حالة الحساب: ${updateErr.message}`);
        setShowSqlHelper(true);
        return;
      }

      if (!updatedRows || updatedRows.length === 0) {
        showToast(
          'error',
          'تم منع التحديث بواسطة سياسة الأمان (RLS) — افتح لوحة SQL بالأسفل وفعّل صلاحية الإدارة.'
        );
        setShowSqlHelper(true);
        return;
      }

      setAllProfiles((prev) =>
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

      if (inspectProfile?.id === profileId) {
        setInspectProfile((prev) =>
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
        approved: 'تم اعتماد وتفعيل الحساب بنجاح.',
        rejected: 'تم رفض / إيقاف الحساب وتحديث السجل.',
        pending: 'تمت إعادة الملف إلى قائمة التدقيق والمراجعة.',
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
      showToast('error', 'لا يمكن حذف حساب الإدارة الحالي.');
      return;
    }
    const confirmed = window.confirm(
      `هل أنت متأكد من حذف الحساب المزيف "${target.full_name}" نهائياً من النظام؟`
    );
    if (!confirmed) return;

    setActionLoadingId(target.id);
    try {
      await ensureAuthenticatedClient();
      const { error } = await supabase.from('profiles').delete().eq('id', target.id);
      if (error) {
        showToast('error', `تعذر حذف الحساب: ${error.message}`);
        setShowSqlHelper(true);
        return;
      }
      setAllProfiles((prev) => prev.filter((p) => p.id !== target.id));
      if (inspectProfile?.id === target.id) setInspectProfile(null);
      showToast('success', `تم حذف الحساب "${target.full_name}" بنجاح.`);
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
        showToast('error', `تعذر تحديث حالة الطلب: ${error.message}`);
        setShowSqlHelper(true);
        return;
      }

      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: nextStatus } : o))
      );
      showToast('success', 'تم تحديث حالة طلب الدواء بنجاح.');
    } finally {
      setActionLoadingId(null);
    }
  }

  // حذف رسالة مخالفة من المحادثات
  async function handleDeleteMessage(msg: AdminMessageRecord) {
    const confirmed = window.confirm('هل تريد حذف هذه الرسالة نهائياً؟');
    if (!confirmed) return;

    setActionLoadingId(msg.id);
    try {
      await ensureAuthenticatedClient();
      const { error } = await supabase.from(msg.tableName).delete().eq('id', msg.id);
      if (error) {
        showToast('error', `تعذر حذف الرسالة: ${error.message}`);
        setShowSqlHelper(true);
        return;
      }
      setMessages((prev) => prev.filter((m) => m.id !== msg.id));
      showToast('success', 'تم حذف الرسالة بنجاح.');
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
    return couriers.filter((c) => {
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
  }, [activeCourierTab, cityFilter, couriers, searchQuery]);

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
          subtitle: msg.requestId ? `طلب رقم #${msg.requestId.slice(0, 6)}` : 'محادثة مباشرة',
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
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.items.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [chatSearchQuery, messages]);

  const activeThread = useMemo(() => {
    if (chatThreads.length === 0) return null;
    if (selectedThreadKey) {
      return chatThreads.find((t) => t.threadKey === selectedThreadKey) || chatThreads[0];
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
      'الاسم الكامل',
      'رقم الهاتف',
      'البريد الإلكتروني',
      'الولاية',
      'المنطقة',
      'العنوان',
      'رقم الكيملك',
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
      escapeCsv(c.address),
      escapeCsv(c.kimlik_number),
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
          لا يملك حسابك صلاحية الوصول إلى مركز القيادة وإدارة المنظومة.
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

  const activeLightboxDoc =
    lightboxIndex !== null && resolvedDocs[lightboxIndex] ? resolvedDocs[lightboxIndex] : null;

  return (
    <div dir="rtl" className="max-w-7xl mx-auto py-4 sm:py-8 space-y-6 pb-20">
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

      {/* نافذة فحص ملف الحساب والوثائق */}
      {inspectProfile && (
        <div
          onClick={() => setInspectProfile(null)}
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
                    ? 'ملف التدقيق والاعتماد الأمني للمندوب'
                    : 'فحص بيانات حساب المستخدم'}
                </div>
                <h3 className="text-lg sm:text-xl font-black text-white mt-0.5">
                  {inspectProfile.full_name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectProfile(null)}
                className="w-9 h-9 rounded-xl bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#050912] border border-white/10 space-y-1">
                <span className="text-slate-400 block">رقم الهاتف للتواصل</span>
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
                  <span className="text-rose-300 font-bold">غير مسجل (تنبيه!)</span>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-[#050912] border border-white/10 space-y-1">
                <span className="text-slate-400 block">البريد الإلكتروني</span>
                <span dir="ltr" className="font-bold text-white block truncate text-right">
                  {inspectProfile.email || '—'}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#050912] border border-white/10 space-y-1">
                <span className="text-slate-400 block">الولاية والمنطقة</span>
                <span className="font-black text-white">
                  {inspectProfile.city}
                  {inspectProfile.district ? ` • ${inspectProfile.district}` : ''}
                </span>
              </div>

              {inspectProfile.role === 'courier' && (
                <>
                  <div className="p-3.5 rounded-2xl bg-[#050912] border border-white/10 space-y-1">
                    <span className="text-slate-400 block">رقم الكيملك / الهوية</span>
                    <span dir="ltr" className="font-mono font-black text-amber-300 text-sm">
                      {inspectProfile.kimlik_number || 'غير مسجل'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#050912] border border-white/10 space-y-1">
                    <span className="text-slate-400 block">وسيلة التوصيل</span>
                    <span className="font-bold text-slate-200">{inspectProfile.vehicle_type}</span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#050912] border border-white/10 space-y-1">
                    <span className="text-slate-400 block">العنوان التفصيلي</span>
                    <span className="font-bold text-slate-200">
                      {inspectProfile.address || 'غير مسجل'}
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* عرض الوثائق والصور المرفقة */}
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
                              <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-black/75 border border-white/15 text-[10px] font-black text-cyan-200">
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
                  لا توجد صور أو وثائق مرفوعة في هذا الملف.
                </div>
              ) : null}
            </div>

            {inspectProfile.rejection_reason && (
              <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-xs text-rose-200 font-bold">
                سبب الرفض / الإيقاف: {inspectProfile.rejection_reason}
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
                    <span>اعتماد وتفعيل</span>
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
                    <span>إعادة للتدقيق</span>
                  </button>
                )}

                {inspectProfile.status !== 'rejected' && (
                  <button
                    type="button"
                    disabled={actionLoadingId === inspectProfile.id}
                    onClick={() => {
                      const target = inspectProfile;
                      setInspectProfile(null);
                      setRejectTarget(target);
                      setRejectionReasonInput('');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/45 text-rose-200 text-xs font-black transition cursor-pointer disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>{inspectProfile.status === 'approved' ? 'إيقاف الحساب' : 'رفض'}</span>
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
              تأكيد رفض / إيقاف حساب: {rejectTarget.full_name}
            </h3>
            <p className="text-xs text-slate-400">
              اكتب سبب الرفض أو الإيقاف لتوثيقه في سجل الإدارة:
            </p>
            <textarea
              rows={3}
              value={rejectionReasonInput}
              onChange={(e) => setRejectionReasonInput(e.target.value)}
              placeholder="مثال: نقص في صورة الكيملك أو حساب غير موثّق..."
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
                  await updateAccountStatus(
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

      {/* ترويسة مركز القيادة */}
      <header className="relative rounded-[2rem] bg-gradient-to-br from-[#0d172a]/95 via-[#080e1c]/95 to-[#05080f] border border-amber-400/25 p-6 sm:p-8 shadow-[0_25px_70px_rgba(0,0,0,0.6)] overflow-hidden">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-amber-400/60 to-transparent absolute top-0 inset-x-0" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-xs font-extrabold">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>مركز القيادة والرقابة الشاملة</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-extrabold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>مراقبة لحظية نشطة</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white">
              لوحة الإدارة المركزية — صيدليتي الذكية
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
                await loadAllAdminData(true);
                setRefreshing(false);
                showToast('success', 'تم تحديث جميع البيانات والمحادثات والطلبات.');
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-xs font-black transition cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span>تحديث شامل</span>
            </button>

            <Link
              href="/hub"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-slate-200 text-xs font-black transition"
            >
              <ArrowRight className="w-4 h-4" />
              <span>بوابة الموقع</span>
            </Link>
          </div>
        </div>

        {/* شريط التنقل الرئيسي بين الأقسام الأربعة */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-6 mt-6 border-t border-white/10">
          <button
            type="button"
            onClick={() => setActiveSection('couriers')}
            className={`p-3.5 rounded-2xl border text-right flex items-center justify-between gap-2 transition cursor-pointer ${
              activeSection === 'couriers'
                ? 'bg-amber-500/15 border-amber-400/60 text-white shadow-lg'
                : 'bg-[#050912]/80 border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Bike className="w-5 h-5 text-amber-300 shrink-0" />
              <div>
                <div className="text-xs sm:text-sm font-black">طلبات الديليفري</div>
                <div className="text-[11px] text-slate-400">
                  {courierStats.pending} بانتظار القبول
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
            className={`p-3.5 rounded-2xl border text-right flex items-center justify-between gap-2 transition cursor-pointer ${
              activeSection === 'orders'
                ? 'bg-cyan-500/15 border-cyan-400/60 text-white shadow-lg'
                : 'bg-[#050912]/80 border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Pill className="w-5 h-5 text-cyan-300 shrink-0" />
              <div>
                <div className="text-xs sm:text-sm font-black">طلبات الأدوية</div>
                <div className="text-[11px] text-slate-400">كافة الطلبات الواردة</div>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-black">
              {orders.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('chats')}
            className={`p-3.5 rounded-2xl border text-right flex items-center justify-between gap-2 transition cursor-pointer ${
              activeSection === 'chats'
                ? 'bg-teal-500/15 border-teal-400/60 text-white shadow-lg'
                : 'bg-[#050912]/80 border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <MessageSquare className="w-5 h-5 text-teal-300 shrink-0" />
              <div>
                <div className="text-xs sm:text-sm font-black">مراقبة المحادثات</div>
                <div className="text-[11px] text-slate-400">{chatThreads.length} محادثة نشطة</div>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-black">
              {messages.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('users')}
            className={`p-3.5 rounded-2xl border text-right flex items-center justify-between gap-2 transition cursor-pointer ${
              activeSection === 'users'
                ? 'bg-emerald-500/15 border-emerald-400/60 text-white shadow-lg'
                : 'bg-[#050912]/80 border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-emerald-300 shrink-0" />
              <div>
                <div className="text-xs sm:text-sm font-black">حسابات المستخدمين</div>
                <div className="text-[11px] text-slate-400">فحص وكشف المزيف</div>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-black">
              {allProfiles.length}
            </span>
          </button>
        </div>
      </header>

      {/* =========================================================
          القسم 1: طلبات واعتماد مندوبي التوصيل (الديليفري)
         ========================================================= */}
      {activeSection === 'couriers' && (
        <div className="space-y-6">
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                key: 'all' as const,
                label: 'إجمالي المناديب',
                subtitle: 'عرض جميع طلبات الديليفري',
                value: courierStats.total,
                icon: Users,
                borderClass: 'border-white/10 hover:border-cyan-400/45',
                activeRingClass: 'ring-2 ring-cyan-400/60 border-cyan-400/60 bg-cyan-500/[0.06]',
                iconBoxClass: 'bg-slate-800/90 border-white/10 text-slate-200',
                valueClass: 'text-white',
              },
              {
                key: 'pending' as const,
                label: 'بانتظار القبول',
                subtitle: 'طلبات جديدة تحتاج موافقتك',
                value: courierStats.pending,
                icon: Clock,
                borderClass: 'border-amber-400/25 hover:border-amber-400/60',
                activeRingClass: 'ring-2 ring-amber-400/60 border-amber-400/60 bg-amber-500/[0.08]',
                iconBoxClass: 'bg-amber-500/15 border-amber-400/35 text-amber-300',
                valueClass: 'text-amber-300',
              },
              {
                key: 'approved' as const,
                label: 'المعتمدون النشطون',
                subtitle: 'مصرّح لهم باستقبال الطلبات',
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
                label: 'ملفات مرفوضة / موقوفة',
                subtitle: 'حسابات مرفوضة أو موقوفة',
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
                  className={`group text-right rounded-[1.75rem] bg-[#080e1c]/90 border p-5 transition-all cursor-pointer shadow-xl flex items-center justify-between gap-4 ${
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
                  all: `الكل (${courierStats.total})`,
                  pending: `بانتظار الموافقة (${courierStats.pending})`,
                  approved: `المعتمدون (${courierStats.approved})`,
                  rejected: `المرفوضون (${courierStats.rejected})`,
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
              <div className="relative min-w-[230px]">
                <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث بالاسم، الهاتف، الكيملك..."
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

          <div className="rounded-[2rem] bg-[#080e1c]/90 border border-white/10 shadow-2xl overflow-hidden">
            {loadingProfiles ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3">
                <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
                <p className="text-xs font-bold text-slate-400">جاري تحميل ملفات مندوبي التوصيل...</p>
              </div>
            ) : filteredCouriers.length === 0 ? (
              <div className="py-16 px-4 text-center space-y-3">
                <Sparkles className="w-8 h-8 text-cyan-400 mx-auto" />
                <h3 className="text-sm sm:text-base font-black text-white">
                  لا توجد طلبات مناديب مطابقة في هذا القسم حالياً
                </h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  عند إرسال أي طلب انضمام ديليفري سيظهر هنا فوراً مع صورة الكيملك وبيانات التواصل.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right border-collapse min-w-[880px]">
                  <thead>
                    <tr className="bg-[#050912]/90 border-b border-white/10 text-[11px] font-black text-cyan-300">
                      <th className="py-4 px-5">المندوب وبيانات التواصل</th>
                      <th className="py-4 px-5">رقم الكيملك والعنوان</th>
                      <th className="py-4 px-5">المركبة والوثائق</th>
                      <th className="py-4 px-5">تاريخ التسجيل</th>
                      <th className="py-4 px-5">الحالة</th>
                      <th className="py-4 px-5 text-left">إجراءات الإدارة</th>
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
                              className="text-[11px] font-mono text-amber-300 font-bold text-right"
                            >
                              TC: {courier.kimlik_number}
                            </div>
                          )}
                        </td>

                        <td className="py-4 px-5 align-middle">
                          <div className="space-y-1">
                            <div className="font-bold text-slate-200">{courier.vehicle_type}</div>
                            <button
                              type="button"
                              onClick={() => setInspectProfile(courier)}
                              className="inline-flex items-center gap-1 text-[11px] font-extrabold text-cyan-300 hover:underline cursor-pointer"
                            >
                              <FileText className="w-3 h-3" />
                              <span>
                                عرض صورة الكيملك والملف ({courier.raw_documents.length})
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
                              onClick={() => setInspectProfile(courier)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-slate-200 text-xs font-extrabold transition cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 text-cyan-400" />
                              <span>فحص</span>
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
                                <span>قبول واعتماد</span>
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
                { id: 'all', label: `جميع الطلبات (${orders.length})` },
                {
                  id: 'pending',
                  label: `بانتظار مندوب (${orders.filter((o) => o.status === 'pending').length})`,
                },
                {
                  id: 'accepted',
                  label: `قيد التوصيل (${orders.filter((o) => o.status === 'accepted' || o.status === 'in_transit').length})`,
                },
                {
                  id: 'delivered',
                  label: `مكتملة (${orders.filter((o) => o.status === 'delivered' || o.status === 'completed').length})`,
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
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={orderSearchQuery}
                onChange={(e) => setOrderSearchQuery(e.target.value)}
                placeholder="بحث باسم المريض، الدواء، الولاية..."
                className="w-full pr-10 pl-4 py-2.5 rounded-xl bg-[#050912] border border-white/10 focus:border-cyan-400/60 text-xs text-white placeholder:text-slate-500 outline-none"
              />
            </div>
          </div>

          <div className="rounded-[2rem] bg-[#080e1c]/90 border border-white/10 shadow-2xl overflow-hidden">
            {loadingOrders ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3">
                <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
                <p className="text-xs font-bold text-slate-400">جاري تحميل طلبات الأدوية...</p>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="py-16 px-4 text-center space-y-2">
                <Pill className="w-8 h-8 text-cyan-400 mx-auto" />
                <h3 className="text-sm sm:text-base font-black text-white">
                  لا توجد طلبات أدوية في هذا القسم حالياً
                </h3>
                <p className="text-xs text-slate-400">
                  جدول البيانات المتصل: <span className="font-mono text-cyan-300">{ordersTableName}</span>
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right border-collapse min-w-[840px]">
                  <thead>
                    <tr className="bg-[#050912]/90 border-b border-white/10 text-[11px] font-black text-cyan-300">
                      <th className="py-4 px-5">المريض</th>
                      <th className="py-4 px-5">الدواء / الوصفة الطبية</th>
                      <th className="py-4 px-5">الموقع</th>
                      <th className="py-4 px-5">المندوب المستلم</th>
                      <th className="py-4 px-5">الحالة</th>
                      <th className="py-4 px-5 text-left">إدارة الطلب</th>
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
                              className="text-[11px] text-slate-400 hover:text-cyan-300 block text-right"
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
                              <span>عرض صورة الوصفة</span>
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
                            <span className="text-slate-500">لم يُستلم بعد</span>
                          )}
                        </td>

                        <td className="py-4 px-5 align-middle">
                          <span className="px-3 py-1 rounded-full bg-white/[0.06] border border-white/15 text-[11px] font-black text-amber-200">
                            {order.status}
                          </span>
                        </td>

                        <td className="py-4 px-5 align-middle text-left">
                          <div className="inline-flex items-center gap-2">
                            {order.status !== 'delivered' && order.status !== 'completed' && (
                              <button
                                type="button"
                                disabled={actionLoadingId === order.id}
                                onClick={() => handleUpdateOrderStatus(order, 'delivered')}
                                className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[11px] font-black cursor-pointer"
                              >
                                إغلاق كمكتمل
                              </button>
                            )}
                            {order.status !== 'cancelled' && (
                              <button
                                type="button"
                                disabled={actionLoadingId === order.id}
                                onClick={() => handleUpdateOrderStatus(order, 'cancelled')}
                                className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-300 text-[11px] font-black cursor-pointer"
                              >
                                إلغاء الطلب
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
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={chatSearchQuery}
                onChange={(e) => setChatSearchQuery(e.target.value)}
                placeholder="ابحث داخل المحادثات..."
                className="w-full pr-10 pl-4 py-2.5 rounded-xl bg-[#050912] border border-white/10 focus:border-teal-400/60 text-xs text-white outline-none"
              />
            </div>

            {loadingMessages ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2">
                <Loader2 className="w-6 h-6 text-teal-400 animate-spin" />
                <span className="text-xs text-slate-400">جاري جلب المحادثات...</span>
              </div>
            ) : chatThreads.length === 0 ? (
              <div className="py-12 text-center space-y-2 px-3">
                <MessageSquare className="w-7 h-7 text-teal-400 mx-auto" />
                <p className="text-xs font-bold text-slate-300">لا توجد محادثات مسجّلة حالياً</p>
                <p className="text-[11px] text-slate-500">
                  جدول الرسائل: <span className="font-mono">{messagesTableName}</span>
                </p>
              </div>
            ) : (
              <div className="space-y-2 overflow-y-auto flex-1 pl-1">
                {chatThreads.map((thread) => {
                  const isCurrent = activeThread?.threadKey === thread.threadKey;
                  return (
                    <button
                      key={thread.threadKey}
                      type="button"
                      onClick={() => setSelectedThreadKey(thread.threadKey)}
                      className={`w-full text-right p-3.5 rounded-2xl border transition cursor-pointer space-y-1 ${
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
                    مراقبة الإدارة المباشرة
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto py-4 space-y-3 pl-1">
                  {activeThread.items.map((msg) => (
                    <div
                      key={msg.id}
                      className="p-3.5 rounded-2xl bg-[#050912] border border-white/10 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-black text-cyan-300">{msg.senderName}</span>
                          <span className="text-slate-500">← إلى:</span>
                          <span className="font-bold text-slate-300">{msg.receiverName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-500 tabular-nums">
                            {formatArabicDate(msg.created_at)}
                          </span>
                          <button
                            type="button"
                            disabled={actionLoadingId === msg.id}
                            onClick={() => handleDeleteMessage(msg)}
                            title="حذف الرسالة المخالفة"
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
                <p className="text-xs font-bold text-slate-400">
                  اختر محادثة من القائمة لعرض جميع الرسائل المتبادلة ومراقبتها
                </p>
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
                { id: 'all' as const, label: `جميع الحسابات (${allProfiles.length})` },
                {
                  id: 'patient' as const,
                  label: `طالبو الدواء (${allProfiles.filter((u) => u.role === 'patient').length})`,
                },
                {
                  id: 'courier' as const,
                  label: `المناديب (${allProfiles.filter((u) => u.role === 'courier').length})`,
                },
                {
                  id: 'suspicious' as const,
                  label: `ناقصو البيانات / موقوفون (${
                    allProfiles.filter((u) => !u.phone || !u.district || u.status === 'rejected')
                      .length
                  })`,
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
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                placeholder="بحث بالاسم، البريد، الهاتف، الولاية..."
                className="w-full pr-10 pl-4 py-2.5 rounded-xl bg-[#050912] border border-white/10 focus:border-emerald-400/60 text-xs text-white placeholder:text-slate-500 outline-none"
              />
            </div>
          </div>

          <div className="rounded-[2rem] bg-[#080e1c]/90 border border-white/10 shadow-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse min-w-[860px]">
                <thead>
                  <tr className="bg-[#050912]/90 border-b border-white/10 text-[11px] font-black text-emerald-300">
                    <th className="py-4 px-5">المستخدم</th>
                    <th className="py-4 px-5">نوع الحساب</th>
                    <th className="py-4 px-5">الهاتف والموقع</th>
                    <th className="py-4 px-5">تقييم الموثوقية</th>
                    <th className="py-4 px-5">الحالة</th>
                    <th className="py-4 px-5 text-left">إجراءات التحقق والحظر</th>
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
                          <div dir="ltr" className="text-[11px] text-slate-400 text-right">
                            {account.email || account.id.slice(0, 12)}
                          </div>
                        </td>

                        <td className="py-4 px-5 align-middle">
                          {account.role === 'courier' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 font-black text-[11px]">
                              <Bike className="w-3.5 h-3.5" />
                              <span>مندوب توصيل</span>
                            </span>
                          ) : account.role === 'admin' || account.role === 'super_admin' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 font-black text-[11px]">
                              <ShieldAlert className="w-3.5 h-3.5" />
                              <span>إدارة</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-500/15 text-teal-300 font-black text-[11px]">
                              <HeartPulse className="w-3.5 h-3.5" />
                              <span>طالب دواء ({userOrdersCount} طلب)</span>
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-5 align-middle space-y-0.5">
                          <div className="font-bold text-slate-200">
                            {account.phone || <span className="text-rose-400">بدون رقم هاتف!</span>}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {account.city} {account.district ? `• ${account.district}` : ''}
                          </div>
                        </td>

                        <td className="py-4 px-5 align-middle">
                          {isIncomplete ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px] font-black">
                              <AlertTriangle className="w-3 h-3" />
                              <span>بيانات ناقصة — يُرجى الفحص</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-300 text-[11px] font-bold">
                              <IdCard className="w-3 h-3" />
                              <span>بيانات مكتملة</span>
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-5 align-middle">{renderStatusBadge(account.status)}</td>

                        <td className="py-4 px-5 align-middle text-left">
                          <div className="inline-flex flex-wrap items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setInspectProfile(account)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 text-[11px] font-black cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 text-cyan-400" />
                              <span>فحص</span>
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
                                <span>حظر</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={actionLoadingId === account.id}
                                onClick={() => updateAccountStatus(account.id, 'approved')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[11px] font-black cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>رفع الحظر</span>
                              </button>
                            )}

                            {account.id !== user?.id && (
                              <button
                                type="button"
                                disabled={actionLoadingId === account.id}
                                onClick={() => handleDeleteFakeProfile(account)}
                                title="حذف الحساب المزيف"
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-300 text-[11px] font-black cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>حذف</span>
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
            <span>
              في حال لم تظهر جميع المحادثات أو الطلبات بسبب قيود RLS في قاعدة البيانات:
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowSqlHelper((prev) => !prev)}
            className="px-4 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-xs font-black cursor-pointer"
          >
            {showSqlHelper ? 'إخفاء كود SQL' : 'عرض كود تفعيل صلاحيات الإدارة (SQL)'}
          </button>
        </div>

        {showSqlHelper && (
          <div className="space-y-2.5 pt-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                انسخ هذا الكود ونفّذه في <strong>Supabase → SQL Editor</strong> لضمان وصول حساب الإدارة لكل الجداول:
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(ADMIN_RLS_SQL);
                  setCopiedSql(true);
                  setTimeout(() => setCopiedSql(false), 2500);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-black cursor-pointer"
              >
                {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSql ? 'تم النسخ!' : 'نسخ كود SQL'}</span>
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