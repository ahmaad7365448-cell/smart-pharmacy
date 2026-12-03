'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import {
  User,
  Mail,
  Phone,
  MapPin,
  CreditCard,
  Clock,
  Save,
  CheckCircle2,
  ExternalLink,
  ChevronDown,
  RefreshCw,
  AlertTriangle,
  ShieldCheck,
  Sparkles,
  Copy,
  Check,
  X,
  BadgeCheck,
  Camera,
  Trash2,
  Loader2,
  ImagePlus,
  Aperture,
  LogOut,
  HeartPulse,
  Truck,
  KeyRound,
  Fingerprint,
  CalendarCheck2,
  Hourglass,
  Ban,
} from 'lucide-react';
import ChangePasswordModal from '@/components/ChangePasswordModal';

const SHOPIER_PAYMENT_URL =
  process.env.NEXT_PUBLIC_SHOPIER_PRODUCT_URL || 'https://www.shopier.com/sanad2026/53504496';

const PRIMARY_ADMIN_EMAIL = 'aborame5230200@icloud.com';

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
    'Karacabey',
    'Mustafakemalpaşa',
    'Orhangazi',
    'Yenişehir',
    'İznik',
    'Orhaneli',
    'Keles',
    'Büyükorhan',
    'Harmancık',
  ],
  İstanbul: [
    'Fatih',
    'Esenyurt',
    'Başakşehir',
    'Bağcılar',
    'Küçükçekmece',
    'Bahçelievler',
    'Ümraniye',
    'Kadıköy',
    'Üsküdar',
    'Pendik',
    'Avcılar',
    'Zeytinburnu',
    'Şişli',
    'Beylikdüzü',
    'Sultangazi',
    'Gaziosmanpaşa',
    'Maltepe',
    'Kartal',
    'Ataşehir',
    'Sarıyer',
    'Beşiktaş',
    'Bakırköy',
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
    'Gaziemir',
    'Torbalı',
    'Menemen',
    'Balçova',
  ],
  Gaziantep: ['Şahinbey', 'Şehitkamil', 'Nizip', 'İslahiye', 'Oğuzeli', 'Araban'],
  Mersin: ['Yenişehir', 'Mezitli', 'Toroslar', 'Akdeniz', 'Tarsus', 'Erdemli', 'Silifke'],
  Adana: ['Seyhan', 'Çukurova', 'Yüreğir', 'Sarıçam', 'Ceyhan', 'Kozan'],
  Hatay: ['Antakya', 'İskenderun', 'Defne', 'Reyhanlı', 'Kırıkhan', 'Samandağ', 'Dörtyol'],
  Şanlıurfa: ['Haliliye', 'Eyyübiye', 'Karaköprü', 'Siverek', 'Viranşehir', 'Suruç'],
  Konya: ['Selçuklu', 'Meram', 'Karatay', 'Ereğli', 'Akşehir', 'Beyşehir'],
  Antalya: ['Muratpaşa', 'Kepez', 'Konyaaltı', 'Alanya', 'Manavgat', 'Serik'],
  Kocaeli: ['İzmit', 'Gebze', 'Darıca', 'Körfez', 'Gölcük', 'Kartepe', 'Çayırova'],
  Sakarya: ['Adapazarı', 'Serdivan', 'Erenler', 'Akyazı', 'Hendek', 'Karasu'],
  Kayseri: ['Melikgazi', 'Kocasinan', 'Talas', 'Develi', 'İncesu'],
  Eskişehir: ['Odunpazarı', 'Tepebaşı', 'Sivrihisar'],
  Samsun: ['İlkadım', 'Atakum', 'Canik', 'Bafra', 'Çarşamba'],
  Trabzon: ['Ortahisar', 'Akçaabat', 'Yomra', 'Araklı', 'Of'],
  Diyarbakır: ['Bağlar', 'Kayapınar', 'Yenişehir', 'Sur', 'Ergani'],
  Kahramanmaraş: ['Onikişubat', 'Dulkadiroğlu', 'Elbistan', 'Afşin'],
  Malatya: ['Battalgazi', 'Yeşilyurt', 'Doğanşehir'],
};

const ALL_TURKEY_CITIES = Array.from(
  new Set([
    ...Object.keys(TURKEY_DISTRICTS),
    'Adıyaman',
    'Afyonkarahisar',
    'Ağrı',
    'Aksaray',
    'Amasya',
    'Ardahan',
    'Artvin',
    'Aydın',
    'Balıkesir',
    'Bartın',
    'Batman',
    'Bayburt',
    'Bilecik',
    'Bingöl',
    'Bitlis',
    'Bolu',
    'Burdur',
    'Çanakkale',
    'Çankırı',
    'Çorum',
    'Denizli',
    'Düzce',
    'Edirne',
    'Elazığ',
    'Erzincan',
    'Erzurum',
    'Giresun',
    'Gümüşhane',
    'Hakkari',
    'Iğdır',
    'Isparta',
    'Karabük',
    'Karaman',
    'Kars',
    'Kastamonu',
    'Kırıkkale',
    'Kırklareli',
    'Kırşehir',
    'Kilis',
    'Kütahya',
    'Manisa',
    'Mardin',
    'Muğla',
    'Muş',
    'Nevşehir',
    'Niğde',
    'Ordu',
    'Osmaniye',
    'Rize',
    'Siirt',
    'Sinop',
    'Sivas',
    'Şırnak',
    'Tekirdağ',
    'Tokat',
    'Tunceli',
    'Uşak',
    'Van',
    'Yalova',
    'Yozgat',
    'Zonguldak',
  ])
);

function getBrowserSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    '';
  return createBrowserClient(url, key);
}

function clearAllAuthCookies() {
  if (typeof document === 'undefined') return;
  const cookies = document.cookie.split(';');
  for (const cookie of cookies) {
    const eqPos = cookie.indexOf('=');
    const name = (eqPos > -1 ? cookie.slice(0, eqPos) : cookie).trim();
    if (name.startsWith('sb-')) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
    }
  }
}

async function compressAvatarImage(file: Blob, maxDimension = 400): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const imageUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(imageUrl);
      let { width, height } = img;

      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        reject(new Error('تعذر تهيئة أداة معالجة الصورة'));
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('فشل ضغط الصورة'));
        },
        'image/jpeg',
        0.85
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(imageUrl);
      reject(new Error('الملف المحدد ليس صورة صالحة'));
    };

    img.src = imageUrl;
  });
}

export default function AccountPage() {
  const supabase = useMemo(() => getBrowserSupabase(), []);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState(false);

  const [userId, setUserId] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [fullName, setFullName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [avatarUrl, setAvatarUrl] = useState<string>('');
  const [city, setCity] = useState<string>('Bursa');
  const [district, setDistrict] = useState<string>('');

  const [cityColumn, setCityColumn] = useState<string>('city');
  const [districtColumn, setDistrictColumn] = useState<string>('district');

  const [role, setRole] = useState<'patient' | 'courier' | 'admin'>('patient');
  const [approvalStatus, setApprovalStatus] = useState<'approved' | 'pending' | 'rejected'>(
    'pending'
  );
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null);

  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [districtDropdownOpen, setDistrictDropdownOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | 'ref' | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [paymentFeedback, setPaymentFeedback] = useState<{
    type: 'success' | 'warning';
    text: string;
  } | null>(null);

  const districtBoxRef = useRef<HTMLDivElement | null>(null);
  const avatarMenuRef = useRef<HTMLDivElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    function onClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (districtBoxRef.current && !districtBoxRef.current.contains(target)) {
        setDistrictDropdownOpen(false);
      }
      if (avatarMenuRef.current && !avatarMenuRef.current.contains(target)) {
        setAvatarMenuOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setAvatarMenuOpen(false);
        setDistrictDropdownOpen(false);
        if (!loggingOut) {
          setLogoutConfirmOpen(false);
        }
        if (cameraModalOpen) {
          stopCameraStream();
          setCameraModalOpen(false);
        }
      }
    }

    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [cameraModalOpen, loggingOut, stopCameraStream]);

  useEffect(() => {
    return () => stopCameraStream();
  }, [stopCameraStream]);

  // منح 7 أيام مجانية تلقائياً فقط بعد اعتماد المندوب من الإدارة
  const grantInitialSevenDayTrial = useCallback(
    async (
      targetUserId: string,
      existingProfile: Record<string, unknown> | null
    ): Promise<string> => {
      const trialEndIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

      try {
        if (existingProfile) {
          const payload: Record<string, unknown> = {
            trial_ends_at: trialEndIso,
            subscription_status: 'trial',
          };

          if ('subscription_expires_at' in existingProfile) {
            payload.subscription_expires_at = trialEndIso;
          }

          const { error } = await supabase
            .from('profiles')
            .update(payload)
            .eq('id', targetUserId);

          if (error) {
            await supabase
              .from('profiles')
              .update({ trial_ends_at: trialEndIso })
              .eq('id', targetUserId);
          }
        }
      } catch {
        // الحفاظ على التفعيل المحلي عند تعذر التحديث المباشر
      }

      return trialEndIso;
    },
    [supabase]
  );

  const loadAccountData = useCallback(async () => {
    setLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const user = session?.user;
      if (!user) {
        window.location.replace('/');
        return;
      }

      setUserId(user.id);
      setEmail(user.email || '');

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      const normalizedEmail = (user.email || '').trim().toLowerCase();
      const envAdmin = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || '').trim().toLowerCase();
      const rawRole = String(profile?.role || user.user_metadata?.role || 'patient')
        .trim()
        .toLowerCase();

      const isAdmin =
        normalizedEmail === PRIMARY_ADMIN_EMAIL ||
        (envAdmin !== '' && normalizedEmail === envAdmin) ||
        profile?.is_admin === true ||
        rawRole === 'admin';

      const strictRole: 'patient' | 'courier' | 'admin' = isAdmin
        ? 'admin'
        : rawRole === 'courier'
          ? 'courier'
          : 'patient';

      setRole(strictRole);

      if (profile) {
        setFullName(profile.full_name || user.user_metadata?.full_name || '');
        setPhone(profile.phone || '');
        setAvatarUrl(profile.avatar_url || '');
        setRejectionReason(String(profile.rejection_reason || ''));

        const rawApproval = String(
          profile.approval_status ||
            profile.verification_status ||
            profile.courier_status ||
            (strictRole === 'courier' ? 'pending' : 'approved')
        )
          .trim()
          .toLowerCase();

        const normalizedApproval: 'approved' | 'pending' | 'rejected' =
          rawApproval === 'approved' || rawApproval === 'active' || rawApproval === 'verified'
            ? 'approved'
            : rawApproval === 'rejected' ||
                rawApproval === 'suspended' ||
                rawApproval === 'banned'
              ? 'rejected'
              : 'pending';

        setApprovalStatus(normalizedApproval);

        const rawSubStatus = String(profile.subscription_status || '')
          .trim()
          .toLowerCase();
        let resolvedExpiry: string | null =
          profile.trial_ends_at || profile.subscription_expires_at || null;

        // لا تُمنح الـ 7 أيام المجانية إلا بعد موافقة الإدارة على المندوب
        if (strictRole === 'courier' && normalizedApproval === 'approved') {
          if (!resolvedExpiry && rawSubStatus !== 'expired' && rawSubStatus !== 'active') {
            resolvedExpiry = await grantInitialSevenDayTrial(
              user.id,
              profile as Record<string, unknown>
            );
            setTrialEndsAt(resolvedExpiry);
            setSubscriptionStatus('trial');
          } else {
            setTrialEndsAt(resolvedExpiry);
            setSubscriptionStatus(profile.subscription_status || null);
          }
        } else {
          setTrialEndsAt(null);
          setSubscriptionStatus(null);
        }

        if ('default_city' in profile) {
          setCityColumn('default_city');
          setCity(profile.default_city || 'Bursa');
        } else if ('province' in profile && !('city' in profile)) {
          setCityColumn('province');
          setCity(profile.province || 'Bursa');
        } else {
          setCityColumn('city');
          setCity(profile.city || 'Bursa');
        }

        if ('region' in profile && !('district' in profile)) {
          setDistrictColumn('region');
          setDistrict(profile.region || '');
        } else if ('area' in profile && !('district' in profile)) {
          setDistrictColumn('area');
          setDistrict(profile.area || '');
        } else {
          setDistrictColumn('district');
          setDistrict(profile.district || '');
        }
      } else {
        setFullName(user.user_metadata?.full_name || '');
        setApprovalStatus(strictRole === 'courier' ? 'pending' : 'approved');
        setTrialEndsAt(null);
        setSubscriptionStatus(null);
      }
    } finally {
      setLoading(false);
    }
  }, [supabase, grantInitialSevenDayTrial]);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  // مزامنة تاريخ انتهاء اشتراك المندوب المعتمد محلياً لإخفاء أو إظهار زر التنبيه في /hub فوراً
  useEffect(() => {
    if (!userId || role !== 'courier') return;
    const localKey = `sp_courier_sub_exp_${userId}`;
    try {
      if (approvalStatus === 'approved' && trialEndsAt) {
        window.localStorage.setItem(localKey, trialEndsAt);
      } else {
        window.localStorage.removeItem(localKey);
      }
      window.dispatchEvent(new Event('sp_subscription_updated'));
    } catch {
      // تجاهل
    }
  }, [userId, role, approvalStatus, trialEndsAt]);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await supabase.auth.signOut({ scope: 'global' });
    } catch {
      // المتابعة لمسح الكوكيز والعودة للبداية
    } finally {
      clearAllAuthCookies();
      window.location.replace('/');
    }
  }

  async function uploadAvatarBlob(rawBlob: Blob) {
    if (!userId) return;
    setUploadingAvatar(true);
    setFeedback(null);

    const previousAvatar = avatarUrl;
    const localPreview = URL.createObjectURL(rawBlob);
    setAvatarUrl(localPreview);

    try {
      const compressedBlob = await compressAvatarImage(rawBlob, 400);
      const filePath = `${userId}/avatar-${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, compressedBlob, {
          contentType: 'image/jpeg',
          upsert: true,
        });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from('avatars').getPublicUrl(filePath);

      const { error: dbError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', userId);

      if (dbError) {
        throw new Error(dbError.message);
      }

      setAvatarUrl(publicUrl);
      setFeedback({ type: 'success', text: 'تم تحديث الصورة الشخصية بنجاح.' });
    } catch (err: unknown) {
      setAvatarUrl(previousAvatar);
      const msg = err instanceof Error ? err.message : 'تأكد من إعداد وحدة التخزين.';
      setFeedback({
        type: 'error',
        text: `تعذر رفع الصورة: ${msg}`,
      });
    } finally {
      URL.revokeObjectURL(localPreview);
      setUploadingAvatar(false);
    }
  }

  async function handleAvatarFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setAvatarMenuOpen(false);
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'error', text: 'يرجى اختيار ملف صورة صالح (JPG أو PNG أو WebP).' });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'حجم الصورة يتجاوز الحد المسموح (10 ميجابايت).' });
      return;
    }

    await uploadAvatarBlob(file);

    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  }

  async function handleInstantCameraClick(e: React.MouseEvent) {
    e.stopPropagation();
    setAvatarMenuOpen(false);
    if (uploadingAvatar) return;

    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 720 } },
          audio: false,
        });
        streamRef.current = stream;
        setCameraModalOpen(true);
        requestAnimationFrame(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        });
        return;
      } catch {
        // الانتقال لمدخل الكاميرا الأصلي
      }
    }

    cameraInputRef.current?.click();
  }

  function handleCaptureSnapshot() {
    const video = videoRef.current;
    if (!video) return;

    const size = Math.min(video.videoWidth || 640, video.videoHeight || 640);
    const sx = ((video.videoWidth || size) - size) / 2;
    const sy = ((video.videoHeight || size) - size) / 2;

    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, sx, sy, size, size, 0, 0, canvas.width, canvas.height);

    stopCameraStream();
    setCameraModalOpen(false);

    canvas.toBlob(
      async (blob) => {
        if (blob) {
          await uploadAvatarBlob(blob);
        }
      },
      'image/jpeg',
      0.9
    );
  }

  async function handleRemoveAvatar() {
    setAvatarMenuOpen(false);
    if (!userId || !avatarUrl) return;
    setUploadingAvatar(true);
    setFeedback(null);

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: null })
        .eq('id', userId);

      if (error) {
        throw new Error(error.message);
      }

      setAvatarUrl('');
      setFeedback({ type: 'success', text: 'تمت إزالة الصورة الشخصية.' });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطأ غير متوقع';
      setFeedback({ type: 'error', text: `تعذر حذف الصورة: ${msg}` });
    } finally {
      setUploadingAvatar(false);
    }
  }

  const cityDistricts = useMemo(() => TURKEY_DISTRICTS[city] || [], [city]);

  const filteredDistricts = useMemo(() => {
    const query = district.trim().toLowerCase();
    if (!query) return cityDistricts;
    const matches = cityDistricts.filter((item) => item.toLowerCase().includes(query));
    return matches.length > 0 ? matches : cityDistricts;
  }, [cityDistricts, district]);

  const {
    remainingDays,
    totalCycleDays,
    progressPercent,
    isExpired,
    isActivePaid,
    formattedExpiryDate,
  } = useMemo(() => {
    const paid = subscriptionStatus === 'active';
    const total = paid ? 30 : 7;

    if (!trialEndsAt) {
      return {
        remainingDays: 0,
        totalCycleDays: total,
        progressPercent: 0,
        isExpired: true,
        isActivePaid: paid,
        formattedExpiryDate: null,
      };
    }

    const expiryDate = new Date(trialEndsAt);
    const diff = expiryDate.getTime() - Date.now();
    const formatted = Number.isNaN(expiryDate.getTime())
      ? null
      : expiryDate.toLocaleDateString('ar-EG', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });

    if (diff <= 0) {
      return {
        remainingDays: 0,
        totalCycleDays: total,
        progressPercent: 0,
        isExpired: true,
        isActivePaid: false,
        formattedExpiryDate: formatted,
      };
    }

    const days = Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)));
    const effectiveTotal = Math.max(total, days);
    const pct = Math.min(100, Math.max(8, Math.round((days / effectiveTotal) * 100)));

    return {
      remainingDays: days,
      totalCycleDays: effectiveTotal,
      progressPercent: pct,
      isExpired: false,
      isActivePaid: paid,
      formattedExpiryDate: formatted,
    };
  }, [trialEndsAt, subscriptionStatus]);

  function copyText(text: string, field: 'email' | 'phone' | 'ref') {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1800);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;

    setSaving(true);
    setFeedback(null);

    try {
      const updateData: Record<string, string> = {
        full_name: fullName.trim(),
        phone: phone.trim(),
        [cityColumn]: city,
        [districtColumn]: district.trim(),
      };

      const { error } = await supabase.from('profiles').update(updateData).eq('id', userId);

      if (error) {
        setFeedback({ type: 'error', text: `تعذر حفظ التغييرات: ${error.message}` });
      } else {
        setFeedback({ type: 'success', text: 'تم حفظ إعدادات ملفك الشخصي بنجاح.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'حدث خطأ غير متوقع أثناء الحفظ، حاول مرة أخرى.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleCheckShopierPayment() {
    if (!userId) return;
    setVerifyingPayment(true);
    setPaymentFeedback(null);

    try {
      const res = await fetch('/api/shopier/verify-pat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courierId: userId, email, phone }),
      });

      const data = await res.json();

      if (data?.activated) {
        setPaymentFeedback({
          type: 'success',
          text: 'تم التحقق من الدفع وتفعيل اشتراكك الشهري لمدة 30 يوماً بنجاح!',
        });
        await loadAccountData();
      } else {
        setPaymentFeedback({
          type: 'warning',
          text:
            data?.message ||
            data?.error ||
            'لم يتم رصد عملية دفع جديدة بعد. أتمم الدفع عبر Shopier أولاً بنفس البريد أو الهاتف.',
        });
      }
    } catch {
      setPaymentFeedback({
        type: 'warning',
        text: 'تعذر الاتصال بالخادم للتحقق من الدفع، يرجى المحاولة بعد لحظات.',
      });
    } finally {
      setVerifyingPayment(false);
    }
  }

  const avatarInitials = useMemo(() => {
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'SP';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }, [fullName]);

  const shortAccountRef = useMemo(
    () => (userId ? `USR-${userId.slice(0, 8).toUpperCase()}` : ''),
    [userId]
  );

  if (loading) {
    return (
      <div
        dir="rtl"
        className="min-h-[70vh] bg-[#04070d] flex flex-col items-center justify-center gap-3"
      >
        <div className="w-9 h-9 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
        <p className="text-xs sm:text-sm text-slate-400 font-medium">
          جاري تحميل بيانات الحساب...
        </p>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="relative min-h-screen bg-[#04070d] text-white pt-6 sm:pt-10 pb-32 px-4 overflow-x-hidden"
    >
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 right-1/4 w-96 h-96 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute bottom-16 left-1/4 w-80 h-80 rounded-full bg-emerald-500/5 blur-3xl" />
      </div>

      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="user"
        onChange={handleAvatarFileSelected}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleAvatarFileSelected}
        className="hidden"
      />

      {cameraModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#0a101d] border border-cyan-500/35 shadow-2xl overflow-hidden space-y-4 p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-black text-white">
                <Camera className="w-4 h-4 text-cyan-400" />
                <span>التقاط صورة شخصية</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopCameraStream();
                  setCameraModalOpen(false);
                }}
                className="p-1.5 rounded-xl bg-slate-800/80 text-slate-300 hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-black border border-white/10">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover -scale-x-100"
              />
              <div className="pointer-events-none absolute inset-4 rounded-full border-2 border-dashed border-cyan-400/50" />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  stopCameraStream();
                  setCameraModalOpen(false);
                }}
                className="flex-1 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleCaptureSnapshot}
                className="flex-[2] py-3 px-5 rounded-2xl bg-gradient-to-l from-cyan-400 to-teal-400 hover:opacity-95 text-slate-950 text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/25 transition cursor-pointer"
              >
                <Aperture className="w-4 h-4" />
                <span>التقاط وحفظ الصورة</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ChangePasswordModal
        isOpen={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        userEmail={email}
        userPhone={phone}
        onSuccess={(msg) => setFeedback({ type: 'success', text: msg })}
      />

      {logoutConfirmOpen && (
        <div
          onClick={() => !loggingOut && setLogoutConfirmOpen(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[#0a101d] border border-rose-500/30 shadow-2xl p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-500/35 text-rose-400 flex items-center justify-center shrink-0">
                  <LogOut className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">تأكيد تسجيل الخروج</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">إنهاء الجلسة والعودة للبداية</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !loggingOut && setLogoutConfirmOpen(false)}
                disabled={loggingOut}
                className="p-1.5 rounded-xl bg-slate-800/80 text-slate-400 hover:text-white transition disabled:opacity-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              هل أنت متأكد من رغبتك في تسجيل الخروج من حسابك الحالي والعودة إلى الصفحة الرئيسية؟
            </p>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(false)}
                disabled={loggingOut}
                className="flex-1 py-3 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-extrabold transition cursor-pointer disabled:opacity-50"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex-1 py-3 px-4 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-black flex items-center justify-center gap-2 shadow-lg shadow-rose-500/25 transition cursor-pointer disabled:opacity-60"
              >
                {loggingOut ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري الخروج...</span>
                  </>
                ) : (
                  <>
                    <LogOut className="w-4 h-4" />
                    <span>نعم، تسجيل الخروج</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="relative max-w-3xl mx-auto space-y-6">
        <div className="relative z-30 bg-[#0a101d]/85 backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-6 sm:p-7 shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div ref={avatarMenuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => !uploadingAvatar && setAvatarMenuOpen((prev) => !prev)}
                disabled={uploadingAvatar}
                aria-label="خيارات الصورة الشخصية"
                className="group relative w-20 h-20 sm:w-24 sm:h-24 rounded-full p-[2.5px] bg-gradient-to-br from-cyan-400 via-teal-400 to-slate-700 shadow-lg shadow-cyan-500/15 block cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-400"
              >
                <div className="w-full h-full rounded-full bg-[#09111e] overflow-hidden flex items-center justify-center relative">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={fullName || 'الصورة الشخصية'}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <span className="text-cyan-300 font-black text-xl sm:text-2xl tracking-wider">
                      {avatarInitials}
                    </span>
                  )}

                  {uploadingAvatar && (
                    <div className="absolute inset-0 bg-slate-950/65 flex items-center justify-center">
                      <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
                    </div>
                  )}
                </div>
              </button>

              <button
                type="button"
                onClick={handleInstantCameraClick}
                disabled={uploadingAvatar}
                title="التقاط صورة فورية بالكاميرا"
                aria-label="التقاط صورة فورية بالكاميرا"
                className="absolute bottom-0 left-0 z-10 w-8 h-8 rounded-full bg-cyan-400 hover:bg-cyan-300 active:scale-95 text-slate-950 border-2 border-[#0a101d] flex items-center justify-center shadow-lg transition cursor-pointer disabled:opacity-60"
              >
                <Camera className="w-4 h-4" />
              </button>

              {avatarMenuOpen && (
                <>
                  <div
                    onClick={() => setAvatarMenuOpen(false)}
                    className="fixed inset-0 z-40 bg-black/60 sm:hidden"
                  />

                  <div className="fixed inset-x-3 bottom-4 z-50 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2.5 sm:w-56 rounded-3xl sm:rounded-2xl bg-[#0d1626] border border-cyan-500/30 shadow-2xl overflow-hidden">
                    <div className="sm:hidden flex justify-center pt-2.5 pb-1">
                      <span className="w-10 h-1 rounded-full bg-slate-700" />
                    </div>

                    <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-300">الصورة الشخصية</span>
                      <button
                        type="button"
                        onClick={() => setAvatarMenuOpen(false)}
                        className="p-1 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="p-1.5 space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAvatarMenuOpen(false);
                          galleryInputRef.current?.click();
                        }}
                        className="w-full flex items-center gap-3 px-3.5 py-3 sm:py-2.5 rounded-xl text-right text-xs sm:text-sm font-bold text-slate-100 hover:bg-cyan-500/15 hover:text-cyan-300 transition cursor-pointer"
                      >
                        <span className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 flex items-center justify-center shrink-0">
                          <ImagePlus className="w-4 h-4" />
                        </span>
                        <span>{avatarUrl ? 'تغيير الصورة' : 'اختيار صورة'}</span>
                      </button>

                      {avatarUrl && (
                        <>
                          <div className="my-1 border-t border-white/10" />
                          <button
                            type="button"
                            onClick={handleRemoveAvatar}
                            className="w-full flex items-center gap-3 px-3.5 py-3 sm:py-2.5 rounded-xl text-right text-xs sm:text-sm font-bold text-rose-400 hover:bg-rose-500/15 transition cursor-pointer"
                          >
                            <span className="w-8 h-8 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
                              <Trash2 className="w-4 h-4" />
                            </span>
                            <span>حذف الصورة</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-white">
                  {fullName || 'إعدادات الملف الشخصي'}
                </h1>

                {role === 'admin' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px] font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>إدارة المنصة</span>
                  </span>
                )}

                {role === 'courier' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-500/15 border border-teal-400/40 text-teal-300 text-[11px] font-bold">
                    <Truck className="w-3.5 h-3.5" />
                    <span>مندوب توصيل</span>
                  </span>
                )}

                {role === 'patient' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 text-[11px] font-bold">
                    <HeartPulse className="w-3.5 h-3.5" />
                    <span>بوابة المريض</span>
                  </span>
                )}

                {role === 'courier' && approvalStatus === 'approved' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    <span>معتمد</span>
                  </span>
                )}

                {role === 'courier' && approvalStatus === 'pending' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[11px] font-bold">
                    <Hourglass className="w-3.5 h-3.5 animate-pulse" />
                    <span>بانتظار موافقة الإدارة</span>
                  </span>
                )}

                {role === 'courier' && approvalStatus === 'rejected' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/40 text-rose-300 text-[11px] font-bold">
                    <Ban className="w-3.5 h-3.5" />
                    <span>مرفوض / موقوف</span>
                  </span>
                )}
              </div>

              <p dir="ltr" className="text-xs text-slate-400 font-mono text-right">
                {email}
              </p>

              {shortAccountRef && (
                <button
                  type="button"
                  onClick={() => copyText(shortAccountRef, 'ref')}
                  className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-500 hover:text-cyan-300 transition cursor-pointer"
                >
                  <Fingerprint className="w-3.5 h-3.5 text-cyan-400/80" />
                  <span>معرّف الحساب: {shortAccountRef}</span>
                  {copiedField === 'ref' ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <span className="px-3.5 py-1.5 rounded-xl bg-[#060a14] border border-slate-800 text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-cyan-400" />
              <span>
                {city}
                {district ? ` • ${district}` : ''}
              </span>
            </span>
          </div>
        </div>

        {/* بطاقة حالة اعتماد المندوب قبل الموافقة الإدارية */}
        {role === 'courier' && approvalStatus !== 'approved' && (
          <div
            className={`relative z-10 rounded-3xl border p-6 sm:p-7 shadow-2xl space-y-4 ${
              approvalStatus === 'rejected'
                ? 'bg-gradient-to-b from-rose-500/15 to-[#080e1a] border-rose-400/45'
                : 'bg-gradient-to-b from-amber-500/15 to-[#080e1a] border-amber-400/45'
            }`}
          >
            <div className="flex items-start gap-4">
              <div
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${
                  approvalStatus === 'rejected'
                    ? 'bg-rose-500/20 border-rose-400/40 text-rose-300'
                    : 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                }`}
              >
                {approvalStatus === 'rejected' ? (
                  <Ban className="w-6 h-6" />
                ) : (
                  <Hourglass className="w-6 h-6 animate-pulse" />
                )}
              </div>

              <div className="space-y-1.5">
                <h2
                  className={`text-base sm:text-lg font-black ${
                    approvalStatus === 'rejected' ? 'text-rose-200' : 'text-amber-200'
                  }`}
                >
                  {approvalStatus === 'rejected'
                    ? 'تم رفض طلب الانضمام أو إيقاف الحساب'
                    : 'طلب انضمامك قيد المراجعة والتدقيق من الإدارة'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {approvalStatus === 'rejected'
                    ? rejectionReason
                      ? `سبب القرار الإداري: ${rejectionReason}`
                      : 'تعذر اعتماد حساب التوصيل الخاص بك. يرجى التواصل مع إدارة المنصة لمراجعة وثائقك.'
                    : 'تم استلام طلبك وصورة الكيملك / الهوية بنجاح. بمجرد موافقة الإدارة على حسابك، ستُفتح لك لوحة التوصيل وتبدأ فترتك التجريبية المجانية (7 أيام) تلقائياً دون الحاجة لأي دفع مسبق.'}
                </p>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={loadAccountData}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-amber-200 text-xs font-black transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>تحديث حالة الاعتماد</span>
              </button>
            </div>
          </div>
        )}

        {/* بطاقة الاشتراك الشهري للمندوب المعتمد فقط (7 أيام مجانية + الدفع الفوري عبر Shopier) */}
        {role === 'courier' && approvalStatus === 'approved' && (
          <div
            id="subscription"
            className="relative z-10 overflow-hidden bg-gradient-to-b from-[#0d1626] to-[#080e1a] backdrop-blur-xl border border-cyan-500/35 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5 scroll-mt-24"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-white">
                    حالة الاشتراك الشهري (Shopier)
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    7 أيام مجانية عند البدء • إمكانية التفعيل الفوري بـ 499 ليرة دون أي عمولة على الطلبات
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold border ${
                  isExpired
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                    : isActivePaid
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300'
                }`}
              >
                {isActivePaid ? (
                  <Sparkles className="w-3.5 h-3.5" />
                ) : (
                  <Clock className="w-3.5 h-3.5" />
                )}
                <span>
                  {isExpired
                    ? 'الاشتراك منتهي'
                    : isActivePaid
                      ? `اشتراك نشط (${remainingDays} يوم متبقي)`
                      : `فترة تجريبية مجانية (${remainingDays} ${remainingDays === 1 ? 'يوم متبقٍ' : 'أيام متبقية'})`}
                </span>
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold">
                <span>مدة الباقة الحالية ({totalCycleDays} يوم)</span>
                <span className="text-cyan-300 font-bold tabular-nums">
                  {remainingDays} / {totalCycleDays} يوم
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-800/90 overflow-hidden">
                <div
                  style={{ width: `${progressPercent}%` }}
                  className={`h-full rounded-full transition-all duration-500 ${
                    isExpired
                      ? 'bg-rose-500'
                      : isActivePaid
                        ? 'bg-gradient-to-l from-emerald-400 to-cyan-400'
                        : 'bg-gradient-to-l from-cyan-400 to-teal-400'
                  }`}
                />
              </div>
              {formattedExpiryDate && (
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 pt-1">
                  <CalendarCheck2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>
                    {isExpired ? 'انتهت الصلاحية بتاريخ:' : 'تاريخ انتهاء الفترة الحالية:'}{' '}
                    <strong className="text-slate-200">{formattedExpiryDate}</strong>
                  </span>
                </div>
              )}
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              تمنحك المنصة <strong className="text-cyan-300">7 أيام مجانية</strong> لاستقبال وتوصيل
              الطلبات فوراً، وإذا رغبت في التفعيل الفوري للاشتراك الشهري بقيمة{' '}
              <strong className="text-white">499 ليرة تركية</strong> في أي وقت يمكنك الدفع مباشرة
              عبر Shopier وسيتم إضافة 30 يوماً كاملة لحسابك.
            </p>

            <div className="bg-[#05080f] border border-white/10 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-[11px] font-bold text-slate-300">
                <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>أدخل نفس البريد أو رقم الهاتف أدناه في صفحة الدفع ليتم التفعيل تلقائياً:</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {email && (
                  <button
                    type="button"
                    onClick={() => copyText(email, 'email')}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-200 transition cursor-pointer"
                  >
                    <span dir="ltr" className="font-mono">
                      {email}
                    </span>
                    {copiedField === 'email' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-cyan-400" />
                    )}
                  </button>
                )}

                {phone && (
                  <button
                    type="button"
                    onClick={() => copyText(phone, 'phone')}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-200 transition cursor-pointer"
                  >
                    <span dir="ltr" className="font-mono tabular-nums">
                      {phone}
                    </span>
                    {copiedField === 'phone' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-cyan-400" />
                    )}
                  </button>
                )}
              </div>
            </div>

            {paymentFeedback && (
              <div
                className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2.5 border ${
                  paymentFeedback.type === 'success'
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                }`}
              >
                {paymentFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                )}
                <span>{paymentFeedback.text}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={handleCheckShopierPayment}
                disabled={verifyingPayment}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-extrabold transition disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${verifyingPayment ? 'animate-spin' : ''}`} />
                <span>
                  {verifyingPayment ? 'جاري التحقق من الدفع...' : 'أتممت الدفع — تحديث الاشتراك'}
                </span>
              </button>

              <a
                href={SHOPIER_PAYMENT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-l from-cyan-400 to-teal-400 hover:opacity-95 text-slate-950 text-xs sm:text-sm font-black shadow-lg shadow-cyan-500/20 transition"
              >
                <CreditCard className="w-4 h-4" />
                <span>الدفع الفوري وتفعيل الاشتراك (499 ليرة)</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}

        <form
          onSubmit={handleSave}
          className="relative z-10 bg-[#0a101d]/85 backdrop-blur-xl border border-white/[0.08] rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5"
        >
          <div className="border-b border-white/[0.08] pb-4">
            <h2 className="text-base sm:text-lg font-black text-white">
              {role === 'courier'
                ? 'البيانات الشخصية ونطاق التوصيل'
                : 'البيانات الشخصية والمنطقة الافتراضية'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {role === 'courier'
                ? 'تظهر الطلبات المتاحة بناءً على الولاية والمنطقة المحددة أدناه'
                : 'تُستخدم هذه البيانات لتعبئة ولايتك ومنطقتك تلقائياً عند طلب دواء'}
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-400">
              البريد الإلكتروني الموثّق
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute right-4 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                disabled
                dir="ltr"
                className="w-full bg-[#060a14]/75 border border-slate-800/80 rounded-2xl py-3.5 pr-11 pl-4 text-sm text-slate-500 text-right cursor-not-allowed"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-300">الاسم الكامل</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  placeholder="أدخل اسمك الكامل"
                  className="w-full bg-[#060a14] border border-slate-800 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 rounded-2xl py-3.5 pr-11 pl-4 text-sm text-white outline-none transition"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-300">رقم الهاتف</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  dir="ltr"
                  placeholder="05XX XXX XX XX"
                  className="w-full bg-[#060a14] border border-slate-800 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 rounded-2xl py-3.5 pr-11 pl-4 text-sm text-white text-right outline-none transition"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-300">الولاية الافتراضية</label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-cyan-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setDistrict('');
                    setDistrictDropdownOpen(true);
                  }}
                  className="w-full appearance-none bg-[#060a14] border border-slate-800 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 rounded-2xl py-3.5 pr-11 pl-10 text-sm text-white outline-none transition cursor-pointer"
                >
                  {ALL_TURKEY_CITIES.map((cityName) => (
                    <option key={cityName} value={cityName} className="bg-slate-900 text-white">
                      {cityName}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div ref={districtBoxRef} className="space-y-2 relative">
              <label className="block text-xs font-bold text-slate-300">
                المنطقة{' '}
                <span className="text-[11px] text-cyan-400/80 font-normal">
                  (اختر من القائمة أو اكتب)
                </span>
              </label>

              <div className="relative">
                <input
                  type="text"
                  value={district}
                  onFocus={() => setDistrictDropdownOpen(true)}
                  onClick={() => setDistrictDropdownOpen(true)}
                  onChange={(e) => {
                    setDistrict(e.target.value);
                    setDistrictDropdownOpen(true);
                  }}
                  placeholder={
                    cityDistricts.length > 0
                      ? `اختر منطقة في ${city} أو اكتبها...`
                      : 'اكتب اسم المنطقة...'
                  }
                  className="w-full bg-[#060a14] border border-slate-800 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 rounded-2xl py-3.5 pr-4 pl-16 text-sm text-white outline-none transition"
                />

                <div className="absolute left-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  {district && (
                    <button
                      type="button"
                      onClick={() => {
                        setDistrict('');
                        setDistrictDropdownOpen(true);
                      }}
                      className="p-1 rounded-lg text-slate-500 hover:text-rose-400 transition cursor-pointer"
                      title="مسح المنطقة"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDistrictDropdownOpen((prev) => !prev)}
                    className="p-1 rounded-lg text-slate-400 hover:text-cyan-300 transition cursor-pointer"
                    title="عرض قائمة المناطق"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        districtDropdownOpen ? 'rotate-180 text-cyan-400' : ''
                      }`}
                    />
                  </button>
                </div>
              </div>

              {districtDropdownOpen && filteredDistricts.length > 0 && (
                <div className="absolute z-40 mt-1.5 w-full max-h-56 overflow-y-auto rounded-2xl bg-[#0b1220] border border-cyan-500/30 shadow-2xl py-1.5 backdrop-blur-xl">
                  <div className="px-3.5 py-1.5 text-[10px] font-bold text-slate-400 border-b border-white/5">
                    مناطق {city} المتاحة (أو اكتب اسم منطقتك أعلاه)
                  </div>
                  {filteredDistricts.map((item) => {
                    const isSelected = district.trim().toLowerCase() === item.toLowerCase();
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => {
                          setDistrict(item);
                          setDistrictDropdownOpen(false);
                        }}
                        className={`w-full text-right px-4 py-2.5 text-xs sm:text-sm transition flex items-center justify-between cursor-pointer ${
                          isSelected
                            ? 'bg-cyan-500/20 text-cyan-300 font-extrabold'
                            : 'text-slate-200 hover:bg-slate-800/80'
                        }`}
                      >
                        <span>{item}</span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-cyan-400" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {feedback && (
            <div
              className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2.5 border ${
                feedback.type === 'success'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-l from-cyan-400 to-teal-400 hover:opacity-95 text-slate-950 font-black text-sm flex items-center justify-center gap-2.5 shadow-lg shadow-cyan-500/25 transition disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'جاري حفظ التغييرات...' : 'حفظ التغييرات'}</span>
          </button>
        </form>

        <div className="relative z-10 bg-[#0a101d]/75 backdrop-blur-xl border border-white/[0.08] rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm sm:text-base font-black text-white">الأمان وإدارة الجلسة</h3>
            <p className="text-xs text-slate-400">
              تغيير كلمة المرور أو استعادتها برمز تحقق، أو إنهاء جلستك الحالية على هذا الجهاز
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setPasswordModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-slate-800/90 hover:bg-slate-800 border border-white/10 hover:border-cyan-400/40 text-cyan-300 font-extrabold text-xs transition cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>تغيير كلمة المرور</span>
            </button>

            <button
              type="button"
              onClick={() => setLogoutConfirmOpen(true)}
              disabled={loggingOut}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-extrabold text-xs transition cursor-pointer disabled:opacity-60"
            >
              <LogOut className="w-4 h-4" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}