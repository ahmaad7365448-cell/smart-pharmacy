=== C:\smart-pharmacy\src\app\account\page.tsx ===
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
} from 'lucide-react';
import ChangePasswordModal from '@/components/ChangePasswordModal';

const SHOPIER_PAYMENT_URL =
  process.env.NEXT_PUBLIC_SHOPIER_PRODUCT_URL || 'https://www.shopier.com/sanad2026/53504496';

const PRIMARY_ADMIN_EMAIL = 'aborame5230200@icloud.com';

const TURKEY_DISTRICTS: Record<string, string[]> = {
  Bursa: [
    'Osmangazi',
    'Nilأ¼fer',
    'Yؤ±ldؤ±rؤ±m',
    'ؤ°negأ¶l',
    'Gemlik',
    'Mudanya',
    'Gأ¼rsu',
    'Kestel',
    'Karacabey',
    'Mustafakemalpaإںa',
    'Orhangazi',
    'Yeniإںehir',
    'ؤ°znik',
    'Orhaneli',
    'Keles',
    'Bأ¼yأ¼korhan',
    'Harmancؤ±k',
  ],
  ؤ°stanbul: [
    'Fatih',
    'Esenyurt',
    'Baإںakإںehir',
    'Baؤںcؤ±lar',
    'Kأ¼أ§أ¼kأ§ekmece',
    'Bahأ§elievler',
    'أœmraniye',
    'Kadؤ±kأ¶y',
    'أœskأ¼dar',
    'Pendik',
    'Avcؤ±lar',
    'Zeytinburnu',
    'إ‍iإںli',
    'Beylikdأ¼zأ¼',
    'Sultangazi',
    'Gaziosmanpaإںa',
    'Maltepe',
    'Kartal',
    'Ataإںehir',
    'Sarؤ±yer',
    'Beإںiktaإں',
    'Bakؤ±rkأ¶y',
  ],
  Ankara: [
    'أ‡ankaya',
    'Keأ§iأ¶ren',
    'Yenimahalle',
    'Mamak',
    'Etimesgut',
    'Sincan',
    'Altؤ±ndaؤں',
    'Pursaklar',
    'Gأ¶lbaإںؤ±',
    'Polatlؤ±',
  ],
  ؤ°zmir: [
    'Konak',
    'Bornova',
    'Karإںؤ±yaka',
    'Buca',
    'أ‡iؤںli',
    'Bayraklؤ±',
    'Gaziemir',
    'Torbalؤ±',
    'Menemen',
    'Balأ§ova',
  ],
  Gaziantep: ['إ‍ahinbey', 'إ‍ehitkamil', 'Nizip', 'ؤ°slahiye', 'Oؤںuzeli', 'Araban'],
  Mersin: ['Yeniإںehir', 'Mezitli', 'Toroslar', 'Akdeniz', 'Tarsus', 'Erdemli', 'Silifke'],
  Adana: ['Seyhan', 'أ‡ukurova', 'Yأ¼reؤںir', 'Sarؤ±أ§am', 'Ceyhan', 'Kozan'],
  Hatay: ['Antakya', 'ؤ°skenderun', 'Defne', 'Reyhanlؤ±', 'Kؤ±rؤ±khan', 'Samandaؤں', 'Dأ¶rtyol'],
  إ‍anlؤ±urfa: ['Haliliye', 'Eyyأ¼biye', 'Karakأ¶prأ¼', 'Siverek', 'Viranإںehir', 'Suruأ§'],
  Konya: ['Selأ§uklu', 'Meram', 'Karatay', 'Ereؤںli', 'Akإںehir', 'Beyإںehir'],
  Antalya: ['Muratpaإںa', 'Kepez', 'Konyaaltؤ±', 'Alanya', 'Manavgat', 'Serik'],
  Kocaeli: ['ؤ°zmit', 'Gebze', 'Darؤ±ca', 'Kأ¶rfez', 'Gأ¶lcأ¼k', 'Kartepe', 'أ‡ayؤ±rova'],
  Sakarya: ['Adapazarؤ±', 'Serdivan', 'Erenler', 'Akyazؤ±', 'Hendek', 'Karasu'],
  Kayseri: ['Melikgazi', 'Kocasinan', 'Talas', 'Develi', 'ؤ°ncesu'],
  Eskiإںehir: ['Odunpazarؤ±', 'Tepebaإںؤ±', 'Sivrihisar'],
  Samsun: ['ؤ°lkadؤ±m', 'Atakum', 'Canik', 'Bafra', 'أ‡arإںamba'],
  Trabzon: ['Ortahisar', 'Akأ§aabat', 'Yomra', 'Araklؤ±', 'Of'],
  Diyarbakؤ±r: ['Baؤںlar', 'Kayapؤ±nar', 'Yeniإںehir', 'Sur', 'Ergani'],
  Kahramanmaraإں: ['Onikiإںubat', 'Dulkadiroؤںlu', 'Elbistan', 'Afإںin'],
  Malatya: ['Battalgazi', 'Yeإںilyurt', 'Doؤںanإںehir'],
};

const ALL_TURKEY_CITIES = Array.from(
  new Set([
    ...Object.keys(TURKEY_DISTRICTS),
    'Adؤ±yaman',
    'Afyonkarahisar',
    'Aؤںrؤ±',
    'Aksaray',
    'Amasya',
    'Ardahan',
    'Artvin',
    'Aydؤ±n',
    'Balؤ±kesir',
    'Bartؤ±n',
    'Batman',
    'Bayburt',
    'Bilecik',
    'Bingأ¶l',
    'Bitlis',
    'Bolu',
    'Burdur',
    'أ‡anakkale',
    'أ‡ankؤ±rؤ±',
    'أ‡orum',
    'Denizli',
    'Dأ¼zce',
    'Edirne',
    'Elazؤ±ؤں',
    'Erzincan',
    'Erzurum',
    'Giresun',
    'Gأ¼mأ¼إںhane',
    'Hakkari',
    'Iؤںdؤ±r',
    'Isparta',
    'Karabأ¼k',
    'Karaman',
    'Kars',
    'Kastamonu',
    'Kؤ±rؤ±kkale',
    'Kؤ±rklareli',
    'Kؤ±rإںehir',
    'Kilis',
    'Kأ¼tahya',
    'Manisa',
    'Mardin',
    'Muؤںla',
    'Muإں',
    'Nevإںehir',
    'Niؤںde',
    'Ordu',
    'Osmaniye',
    'Rize',
    'Siirt',
    'Sinop',
    'Sivas',
    'إ‍ؤ±rnak',
    'Tekirdaؤں',
    'Tokat',
    'Tunceli',
    'Uإںak',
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
        reject(new Error('طھط¹ط°ط± طھظ‡ظٹط¦ط© ط£ط¯ط§ط© ظ…ط¹ط§ظ„ط¬ط© ط§ظ„طµظˆط±ط©'));
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('ظپط´ظ„ ط¶ط؛ط· ط§ظ„طµظˆط±ط©'));
        },
        'image/jpeg',
        0.85
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(imageUrl);
      reject(new Error('ط§ظ„ظ…ظ„ظپ ط§ظ„ظ…ط­ط¯ط¯ ظ„ظٹط³ طµظˆط±ط© طµط§ظ„ط­ط©'));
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
  const [approvalStatus, setApprovalStatus] = useState<string>('approved');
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

  // ظ…ظ†ط­ 7 ط£ظٹط§ظ… ظ…ط¬ط§ظ†ظٹط© طھظ„ظ‚ط§ط¦ظٹط§ظ‹ ظ„ظ„ظ…ظ†ط¯ظˆط¨ ط§ظ„ط¬ط¯ظٹط¯ ظپظٹ ظ‚ط§ط¹ط¯ط© ط§ظ„ط¨ظٹط§ظ†ط§طھ ط¥ط°ط§ ظ„ظ… طھظڈظ…ظ†ط­ ظ„ظ‡ ظ…ط³ط¨ظ‚ط§ظ‹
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
        // ط§ظ„ط­ظپط§ط¸ ط¹ظ„ظ‰ ط§ظ„طھظپط¹ظٹظ„ ط§ظ„ظ…ط­ظ„ظٹ ط¹ظ†ط¯ طھط¹ط°ط± ط§ظ„طھط­ط¯ظٹط« ط§ظ„ظ…ط¨ط§ط´ط±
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
        const currentApproval = String(profile.approval_status || 'approved');
        setApprovalStatus(currentApproval);

        const rawSubStatus = String(profile.subscription_status || '')
          .trim()
          .toLowerCase();
        let resolvedExpiry: string | null =
          profile.trial_ends_at || profile.subscription_expires_at || null;

        if (
          strictRole === 'courier' &&
          !resolvedExpiry &&
          rawSubStatus !== 'expired' &&
          rawSubStatus !== 'active' &&
          currentApproval !== 'rejected'
        ) {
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
        if (strictRole === 'courier') {
          const fallbackTrial = await grantInitialSevenDayTrial(user.id, null);
          setTrialEndsAt(fallbackTrial);
          setSubscriptionStatus('trial');
        }
      }
    } finally {
      setLoading(false);
    }
  }, [supabase, grantInitialSevenDayTrial]);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  // ظ…ط²ط§ظ…ظ†ط© طھط§ط±ظٹط® ط§ظ†طھظ‡ط§ط، ط§ط´طھط±ط§ظƒ ط§ظ„ط¯ظٹظ„ظٹظپط±ظٹ ظ…ط­ظ„ظٹط§ظ‹ ظ„ط¥ط®ظپط§ط، ط£ظˆ ط¥ط¸ظ‡ط§ط± ط²ط± ط§ظ„طھظ†ط¨ظٹظ‡ ظپظٹ /hub ظپظˆط±ط§ظ‹
  useEffect(() => {
    if (!userId || role !== 'courier') return;
    const localKey = `sp_courier_sub_exp_${userId}`;
    try {
      if (trialEndsAt) {
        window.localStorage.setItem(localKey, trialEndsAt);
      } else {
        window.localStorage.removeItem(localKey);
      }
      window.dispatchEvent(new Event('sp_subscription_updated'));
    } catch {
      // طھط¬ط§ظ‡ظ„
    }
  }, [userId, role, trialEndsAt]);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await supabase.auth.signOut({ scope: 'global' });
    } catch {
      // ط§ظ„ظ…طھط§ط¨ط¹ط© ظ„ظ…ط³ط­ ط§ظ„ظƒظˆظƒظٹط² ظˆط§ظ„ط¹ظˆط¯ط© ظ„ظ„ط¨ط¯ط§ظٹط©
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
      setFeedback({ type: 'success', text: 'طھظ… طھط­ط¯ظٹط« ط§ظ„طµظˆط±ط© ط§ظ„ط´ط®طµظٹط© ط¨ظ†ط¬ط§ط­.' });
    } catch (err: unknown) {
      setAvatarUrl(previousAvatar);
      const msg = err instanceof Error ? err.message : 'طھط£ظƒط¯ ظ…ظ† ط¥ط¹ط¯ط§ط¯ ظˆط­ط¯ط© ط§ظ„طھط®ط²ظٹظ†.';
      setFeedback({
        type: 'error',
        text: `طھط¹ط°ط± ط±ظپط¹ ط§ظ„طµظˆط±ط©: ${msg}`,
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
      setFeedback({ type: 'error', text: 'ظٹط±ط¬ظ‰ ط§ط®طھظٹط§ط± ظ…ظ„ظپ طµظˆط±ط© طµط§ظ„ط­ (JPG ط£ظˆ PNG ط£ظˆ WebP).' });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'ط­ط¬ظ… ط§ظ„طµظˆط±ط© ظٹطھط¬ط§ظˆط² ط§ظ„ط­ط¯ ط§ظ„ظ…ط³ظ…ظˆط­ (10 ظ…ظٹط¬ط§ط¨ط§ظٹطھ).' });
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
        // ط§ظ„ط§ظ†طھظ‚ط§ظ„ ظ„ظ…ط¯ط®ظ„ ط§ظ„ظƒط§ظ…ظٹط±ط§ ط§ظ„ط£طµظ„ظٹ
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
      setFeedback({ type: 'success', text: 'طھظ…طھ ط¥ط²ط§ظ„ط© ط§ظ„طµظˆط±ط© ط§ظ„ط´ط®طµظٹط©.' });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'ط®ط·ط£ ط؛ظٹط± ظ…طھظˆظ‚ط¹';
      setFeedback({ type: 'error', text: `طھط¹ط°ط± ط­ط°ظپ ط§ظ„طµظˆط±ط©: ${msg}` });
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
        setFeedback({ type: 'error', text: `طھط¹ط°ط± ط­ظپط¸ ط§ظ„طھط؛ظٹظٹط±ط§طھ: ${error.message}` });
      } else {
        setFeedback({ type: 'success', text: 'طھظ… ط­ظپط¸ ط¥ط¹ط¯ط§ط¯ط§طھ ظ…ظ„ظپظƒ ط§ظ„ط´ط®طµظٹ ط¨ظ†ط¬ط§ط­.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'ط­ط¯ط« ط®ط·ط£ ط؛ظٹط± ظ…طھظˆظ‚ط¹ ط£ط«ظ†ط§ط، ط§ظ„ط­ظپط¸طŒ ط­ط§ظˆظ„ ظ…ط±ط© ط£ط®ط±ظ‰.' });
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
          text: 'طھظ… ط§ظ„طھط­ظ‚ظ‚ ظ…ظ† ط§ظ„ط¯ظپط¹ ظˆطھظپط¹ظٹظ„ ط§ط´طھط±ط§ظƒظƒ ط§ظ„ط´ظ‡ط±ظٹ ظ„ظ…ط¯ط© 30 ظٹظˆظ…ط§ظ‹ ط¨ظ†ط¬ط§ط­!',
        });
        await loadAccountData();
      } else {
        setPaymentFeedback({
          type: 'warning',
          text:
            data?.message ||
            data?.error ||
            'ظ„ظ… ظٹطھظ… ط±طµط¯ ط¹ظ…ظ„ظٹط© ط¯ظپط¹ ط¬ط¯ظٹط¯ط© ط¨ط¹ط¯. ط£طھظ…ظ… ط§ظ„ط¯ظپط¹ ط¹ط¨ط± Shopier ط£ظˆظ„ط§ظ‹ ط¨ظ†ظپط³ ط§ظ„ط¨ط±ظٹط¯ ط£ظˆ ط§ظ„ظ‡ط§طھظپ.',
        });
      }
    } catch {
      setPaymentFeedback({
        type: 'warning',
        text: 'طھط¹ط°ط± ط§ظ„ط§طھطµط§ظ„ ط¨ط§ظ„ط®ط§ط¯ظ… ظ„ظ„طھط­ظ‚ظ‚ ظ…ظ† ط§ظ„ط¯ظپط¹طŒ ظٹط±ط¬ظ‰ ط§ظ„ظ…ط­ط§ظˆظ„ط© ط¨ط¹ط¯ ظ„ط­ط¸ط§طھ.',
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
          ط¬ط§ط±ظٹ طھط­ظ…ظٹظ„ ط¨ظٹط§ظ†ط§طھ ط§ظ„ط­ط³ط§ط¨...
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
                <span>ط§ظ„طھظ‚ط§ط· طµظˆط±ط© ط´ط®طµظٹط©</span>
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
                ط¥ظ„ط؛ط§ط،
              </button>
              <button
                type="button"
                onClick={handleCaptureSnapshot}
                className="flex-[2] py-3 px-5 rounded-2xl bg-gradient-to-l from-cyan-400 to-teal-400 hover:opacity-95 text-slate-950 text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/25 transition cursor-pointer"
              >
                <Aperture className="w-4 h-4" />
                <span>ط§ظ„طھظ‚ط§ط· ظˆط­ظپط¸ ط§ظ„طµظˆط±ط©</span>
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
                  <h3 className="text-base font-black text-white">طھط£ظƒظٹط¯ طھط³ط¬ظٹظ„ ط§ظ„ط®ط±ظˆط¬</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">ط¥ظ†ظ‡ط§ط، ط§ظ„ط¬ظ„ط³ط© ظˆط§ظ„ط¹ظˆط¯ط© ظ„ظ„ط¨ط¯ط§ظٹط©</p>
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
              ظ‡ظ„ ط£ظ†طھ ظ…طھط£ظƒط¯ ظ…ظ† ط±ط؛ط¨طھظƒ ظپظٹ طھط³ط¬ظٹظ„ ط§ظ„ط®ط±ظˆط¬ ظ…ظ† ط­ط³ط§ط¨ظƒ ط§ظ„ط­ط§ظ„ظٹ ظˆط§ظ„ط¹ظˆط¯ط© ط¥ظ„ظ‰ ط§ظ„طµظپط­ط© ط§ظ„ط±ط¦ظٹط³ظٹط©طں
            </p>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(false)}
                disabled={loggingOut}
                className="flex-1 py-3 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-extrabold transition cursor-pointer disabled:opacity-50"
              >
                ط¥ظ„ط؛ط§ط،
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
                    <span>ط¬ط§ط±ظٹ ط§ظ„ط®ط±ظˆط¬...</span>
                  </>
                ) : (
                  <>
                    <LogOut className="w-4 h-4" />
                    <span>ظ†ط¹ظ…طŒ طھط³ط¬ظٹظ„ ط§ظ„ط®ط±ظˆط¬</span>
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
                aria-label="ط®ظٹط§ط±ط§طھ ط§ظ„طµظˆط±ط© ط§ظ„ط´ط®طµظٹط©"
                className="group relative w-20 h-20 sm:w-24 sm:h-24 rounded-full p-[2.5px] bg-gradient-to-br from-cyan-400 via-teal-400 to-slate-700 shadow-lg shadow-cyan-500/15 block cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-400"
              >
                <div className="w-full h-full rounded-full bg-[#09111e] overflow-hidden flex items-center justify-center relative">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={fullName || 'ط§ظ„طµظˆط±ط© ط§ظ„ط´ط®طµظٹط©'}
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
                title="ط§ظ„طھظ‚ط§ط· طµظˆط±ط© ظپظˆط±ظٹط© ط¨ط§ظ„ظƒط§ظ…ظٹط±ط§"
                aria-label="ط§ظ„طھظ‚ط§ط· طµظˆط±ط© ظپظˆط±ظٹط© ط¨ط§ظ„ظƒط§ظ…ظٹط±ط§"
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
                      <span className="text-xs font-extrabold text-slate-300">ط§ظ„طµظˆط±ط© ط§ظ„ط´ط®طµظٹط©</span>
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
                        <span>{avatarUrl ? 'طھط؛ظٹظٹط± ط§ظ„طµظˆط±ط©' : 'ط§ط®طھظٹط§ط± طµظˆط±ط©'}</span>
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
                            <span>ط­ط°ظپ ط§ظ„طµظˆط±ط©</span>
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
                  {fullName || 'ط¥ط¹ط¯ط§ط¯ط§طھ ط§ظ„ظ…ظ„ظپ ط§ظ„ط´ط®طµظٹ'}
                </h1>

                {role === 'admin' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px] font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>ط¥ط¯ط§ط±ط© ط§ظ„ظ…ظ†طµط©</span>
                  </span>
                )}

                {role === 'courier' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-500/15 border border-teal-400/40 text-teal-300 text-[11px] font-bold">
                    <Truck className="w-3.5 h-3.5" />
                    <span>ظ…ظ†ط¯ظˆط¨ طھظˆطµظٹظ„</span>
                  </span>
                )}

                {role === 'patient' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 text-[11px] font-bold">
                    <HeartPulse className="w-3.5 h-3.5" />
                    <span>ط¨ظˆط§ط¨ط© ط§ظ„ظ…ط±ظٹط¶</span>
                  </span>
                )}

                {role === 'courier' && approvalStatus === 'approved' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    <span>ظ…ط¹طھظ…ط¯</span>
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
                  <span>ظ…ط¹ط±ظ‘ظپ ط§ظ„ط­ط³ط§ط¨: {shortAccountRef}</span>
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
                {district ? ` â€¢ ${district}` : ''}
              </span>
            </span>
          </div>
        </div>

        {/* ط¨ط·ط§ظ‚ط© ط§ظ„ط§ط´طھط±ط§ظƒ ط§ظ„ط´ظ‡ط±ظٹ ظ„ظ„ظ…ظ†ط¯ظˆط¨ (7 ط£ظٹط§ظ… ظ…ط¬ط§ظ†ظٹط© + ط§ظ„ط¯ظپط¹ ط§ظ„ظپظˆط±ظٹ ط¹ط¨ط± Shopier) */}
        {role === 'courier' && (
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
                    ط­ط§ظ„ط© ط§ظ„ط§ط´طھط±ط§ظƒ ط§ظ„ط´ظ‡ط±ظٹ (Shopier)
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    7 ط£ظٹط§ظ… ظ…ط¬ط§ظ†ظٹط© ط¹ظ†ط¯ ط§ظ„ط¨ط¯ط، â€¢ ط¥ظ…ظƒط§ظ†ظٹط© ط§ظ„طھظپط¹ظٹظ„ ط§ظ„ظپظˆط±ظٹ ط¨ظ€ 499 ظ„ظٹط±ط© ط¯ظˆظ† ط£ظٹ ط¹ظ…ظˆظ„ط© ط¹ظ„ظ‰ ط§ظ„ط·ظ„ط¨ط§طھ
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
                    ? 'ط§ظ„ط§ط´طھط±ط§ظƒ ظ…ظ†طھظ‡ظٹ'
                    : isActivePaid
                      ? `ط§ط´طھط±ط§ظƒ ظ†ط´ط· (${remainingDays} ظٹظˆظ… ظ…طھط¨ظ‚ظٹ)`
                      : `ظپطھط±ط© طھط¬ط±ظٹط¨ظٹط© ظ…ط¬ط§ظ†ظٹط© (${remainingDays} ${remainingDays === 1 ? 'ظٹظˆظ… ظ…طھط¨ظ‚ظچ' : 'ط£ظٹط§ظ… ظ…طھط¨ظ‚ظٹط©'})`}
                </span>
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold">
                <span>ظ…ط¯ط© ط§ظ„ط¨ط§ظ‚ط© ط§ظ„ط­ط§ظ„ظٹط© ({totalCycleDays} ظٹظˆظ…)</span>
                <span className="text-cyan-300 font-bold tabular-nums">
                  {remainingDays} / {totalCycleDays} ظٹظˆظ…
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
                    {isExpired ? 'ط§ظ†طھظ‡طھ ط§ظ„طµظ„ط§ط­ظٹط© ط¨طھط§ط±ظٹط®:' : 'طھط§ط±ظٹط® ط§ظ†طھظ‡ط§ط، ط§ظ„ظپطھط±ط© ط§ظ„ط­ط§ظ„ظٹط©:'}{' '}
                    <strong className="text-slate-200">{formattedExpiryDate}</strong>
                  </span>
                </div>
              )}
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              طھظ…ظ†ط­ظƒ ط§ظ„ظ…ظ†طµط© <strong className="text-cyan-300">7 ط£ظٹط§ظ… ظ…ط¬ط§ظ†ظٹط©</strong> ظ„ط§ط³طھظ‚ط¨ط§ظ„ ظˆطھظˆطµظٹظ„
              ط§ظ„ط·ظ„ط¨ط§طھ ظپظˆط±ط§ظ‹طŒ ظˆط¥ط°ط§ ط±ط؛ط¨طھ ظپظٹ ط§ظ„طھظپط¹ظٹظ„ ط§ظ„ظپظˆط±ظٹ ظ„ظ„ط§ط´طھط±ط§ظƒ ط§ظ„ط´ظ‡ط±ظٹ ط¨ظ‚ظٹظ…ط©{' '}
              <strong className="text-white">499 ظ„ظٹط±ط© طھط±ظƒظٹط©</strong> ظپظٹ ط£ظٹ ظˆظ‚طھ ظٹظ…ظƒظ†ظƒ ط§ظ„ط¯ظپط¹ ظ…ط¨ط§ط´ط±ط©
              ط¹ط¨ط± Shopier ظˆط³ظٹطھظ… ط¥ط¶ط§ظپط© 30 ظٹظˆظ…ط§ظ‹ ظƒط§ظ…ظ„ط© ظ„ط­ط³ط§ط¨ظƒ.
            </p>

            <div className="bg-[#05080f] border border-white/10 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-[11px] font-bold text-slate-300">
                <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>ط£ط¯ط®ظ„ ظ†ظپط³ ط§ظ„ط¨ط±ظٹط¯ ط£ظˆ ط±ظ‚ظ… ط§ظ„ظ‡ط§طھظپ ط£ط¯ظ†ط§ظ‡ ظپظٹ طµظپط­ط© ط§ظ„ط¯ظپط¹ ظ„ظٹطھظ… ط§ظ„طھظپط¹ظٹظ„ طھظ„ظ‚ط§ط¦ظٹط§ظ‹:</span>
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
                  {verifyingPayment ? 'ط¬ط§ط±ظٹ ط§ظ„طھط­ظ‚ظ‚ ظ…ظ† ط§ظ„ط¯ظپط¹...' : 'ط£طھظ…ظ…طھ ط§ظ„ط¯ظپط¹ â€” طھط­ط¯ظٹط« ط§ظ„ط§ط´طھط±ط§ظƒ'}
                </span>
              </button>

              <a
                href={SHOPIER_PAYMENT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-l from-cyan-400 to-teal-400 hover:opacity-95 text-slate-950 text-xs sm:text-sm font-black shadow-lg shadow-cyan-500/20 transition"
              >
                <CreditCard className="w-4 h-4" />
                <span>ط§ظ„ط¯ظپط¹ ط§ظ„ظپظˆط±ظٹ ظˆطھظپط¹ظٹظ„ ط§ظ„ط§ط´طھط±ط§ظƒ (499 ظ„ظٹط±ط©)</span>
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
                ? 'ط§ظ„ط¨ظٹط§ظ†ط§طھ ط§ظ„ط´ط®طµظٹط© ظˆظ†ط·ط§ظ‚ ط§ظ„طھظˆطµظٹظ„'
                : 'ط§ظ„ط¨ظٹط§ظ†ط§طھ ط§ظ„ط´ط®طµظٹط© ظˆط§ظ„ظ…ظ†ط·ظ‚ط© ط§ظ„ط§ظپطھط±ط§ط¶ظٹط©'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {role === 'courier'
                ? 'طھط¸ظ‡ط± ط§ظ„ط·ظ„ط¨ط§طھ ط§ظ„ظ…طھط§ط­ط© ط¨ظ†ط§ط،ظ‹ ط¹ظ„ظ‰ ط§ظ„ظˆظ„ط§ظٹط© ظˆط§ظ„ظ…ظ†ط·ظ‚ط© ط§ظ„ظ…ط­ط¯ط¯ط© ط£ط¯ظ†ط§ظ‡'
                : 'طھظڈط³طھط®ط¯ظ… ظ‡ط°ظ‡ ط§ظ„ط¨ظٹط§ظ†ط§طھ ظ„طھط¹ط¨ط¦ط© ظˆظ„ط§ظٹطھظƒ ظˆظ…ظ†ط·ظ‚طھظƒ طھظ„ظ‚ط§ط¦ظٹط§ظ‹ ط¹ظ†ط¯ ط·ظ„ط¨ ط¯ظˆط§ط،'}
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-400">
              ط§ظ„ط¨ط±ظٹط¯ ط§ظ„ط¥ظ„ظƒطھط±ظˆظ†ظٹ ط§ظ„ظ…ظˆط«ظ‘ظ‚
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
              <label className="block text-xs font-bold text-slate-300">ط§ظ„ط§ط³ظ… ط§ظ„ظƒط§ظ…ظ„</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  placeholder="ط£ط¯ط®ظ„ ط§ط³ظ…ظƒ ط§ظ„ظƒط§ظ…ظ„"
                  className="w-full bg-[#060a14] border border-slate-800 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 rounded-2xl py-3.5 pr-11 pl-4 text-sm text-white outline-none transition"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-300">ط±ظ‚ظ… ط§ظ„ظ‡ط§طھظپ</label>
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
              <label className="block text-xs font-bold text-slate-300">ط§ظ„ظˆظ„ط§ظٹط© ط§ظ„ط§ظپطھط±ط§ط¶ظٹط©</label>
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
                ط§ظ„ظ…ظ†ط·ظ‚ط©{' '}
                <span className="text-[11px] text-cyan-400/80 font-normal">
                  (ط§ط®طھط± ظ…ظ† ط§ظ„ظ‚ط§ط¦ظ…ط© ط£ظˆ ط§ظƒطھط¨)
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
                      ? `ط§ط®طھط± ظ…ظ†ط·ظ‚ط© ظپظٹ ${city} ط£ظˆ ط§ظƒطھط¨ظ‡ط§...`
                      : 'ط§ظƒطھط¨ ط§ط³ظ… ط§ظ„ظ…ظ†ط·ظ‚ط©...'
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
                      title="ظ…ط³ط­ ط§ظ„ظ…ظ†ط·ظ‚ط©"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDistrictDropdownOpen((prev) => !prev)}
                    className="p-1 rounded-lg text-slate-400 hover:text-cyan-300 transition cursor-pointer"
                    title="ط¹ط±ط¶ ظ‚ط§ط¦ظ…ط© ط§ظ„ظ…ظ†ط§ط·ظ‚"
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
                    ظ…ظ†ط§ط·ظ‚ {city} ط§ظ„ظ…طھط§ط­ط© (ط£ظˆ ط§ظƒطھط¨ ط§ط³ظ… ظ…ظ†ط·ظ‚طھظƒ ط£ط¹ظ„ط§ظ‡)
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
            <span>{saving ? 'ط¬ط§ط±ظٹ ط­ظپط¸ ط§ظ„طھط؛ظٹظٹط±ط§طھ...' : 'ط­ظپط¸ ط§ظ„طھط؛ظٹظٹط±ط§طھ'}</span>
          </button>
        </form>

        <div className="relative z-10 bg-[#0a101d]/75 backdrop-blur-xl border border-white/[0.08] rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm sm:text-base font-black text-white">ط§ظ„ط£ظ…ط§ظ† ظˆط¥ط¯ط§ط±ط© ط§ظ„ط¬ظ„ط³ط©</h3>
            <p className="text-xs text-slate-400">
              طھط؛ظٹظٹط± ظƒظ„ظ…ط© ط§ظ„ظ…ط±ظˆط± ط£ظˆ ط§ط³طھط¹ط§ط¯طھظ‡ط§ ط¨ط±ظ…ط² طھط­ظ‚ظ‚طŒ ط£ظˆ ط¥ظ†ظ‡ط§ط، ط¬ظ„ط³طھظƒ ط§ظ„ط­ط§ظ„ظٹط© ط¹ظ„ظ‰ ظ‡ط°ط§ ط§ظ„ط¬ظ‡ط§ط²
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setPasswordModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-slate-800/90 hover:bg-slate-800 border border-white/10 hover:border-cyan-400/40 text-cyan-300 font-extrabold text-xs transition cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>طھط؛ظٹظٹط± ظƒظ„ظ…ط© ط§ظ„ظ…ط±ظˆط±</span>
            </button>

            <button
              type="button"
              onClick={() => setLogoutConfirmOpen(true)}
              disabled={loggingOut}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-extrabold text-xs transition cursor-pointer disabled:opacity-60"
            >
              <LogOut className="w-4 h-4" />
              <span>طھط³ط¬ظٹظ„ ط§ظ„ط®ط±ظˆط¬</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
=== C:\smart-pharmacy\src\components\Navbar.tsx ===
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Pill,
  Home,
  Building2,
  Layers,
  Info,
  Phone,
  LogIn,
  UserPlus,
  LogOut,
  User,
  Truck,
  ShieldCheck,
  ClipboardList,
  MessageSquare,
  Sparkles,
  X,
  ChevronLeft,
  Activity,
  MapPin,
  HeartPulse,
} from 'lucide-react';
import { useUserRole } from '@/lib/useUserRole';
import { getSupabaseBrowserClient } from '@/lib/supabaseBrowser';

function BrandLogo({ sizeClass = 'w-10 h-10 sm:w-11 sm:h-11' }: { sizeClass?: string }) {
  return (
    <div
      className={`relative ${sizeClass} rounded-2xl overflow-hidden bg-gradient-to-br from-cyan-400/25 via-teal-500/20 to-[#071322] border border-cyan-400/50 flex items-center justify-center shadow-[0_0_25px_rgba(34,211,238,0.32)] shrink-0`}
    >
      <svg
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-7 h-7 sm:w-8 sm:h-8 drop-shadow-[0_0_8px_rgba(34,211,238,0.65)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="capCyan" x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#67e8f9" />
            <stop offset="50%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
          <linearGradient id="capGlass" x1="12" y1="12" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#a5f3fc" stopOpacity="0.25" />
          </linearGradient>
        </defs>
        {/* ط¯ط±ط¹ ط·ط¨ظٹ ط³ط¯ط§ط³ظٹ ط®ظپظٹظپ */}
        <path
          d="M24 4L40 12V25C40 34.5 33.2 42.1 24 44.5C14.8 42.1 8 34.5 8 25V12L24 4Z"
          fill="url(#capCyan)"
          fillOpacity="0.16"
          stroke="url(#capCyan)"
          strokeWidth="2"
        />
        {/* ظƒط¨ط³ظˆظ„ط© ط¯ظˆط§ط¦ظٹط© 3D ظ…ط§ط¦ظ„ط© */}
        <g transform="rotate(-38 24 24)">
          <rect
            x="17"
            y="10"
            width="14"
            height="28"
            rx="7"
            fill="url(#capCyan)"
            stroke="#cffafe"
            strokeWidth="1.5"
          />
          <path
            d="M17 24H31V31C31 34.866 27.866 38 24 38C20.134 38 17 34.866 17 31V24Z"
            fill="#061423"
            fillOpacity="0.72"
          />
          <rect x="20" y="13" width="3" height="8" rx="1.5" fill="url(#capGlass)" />
        </g>
        {/* ط¹ظ„ط§ظ…ط© + ط·ط¨ظٹط© ظ…طھظˆظ‡ط¬ط© */}
        <path
          d="M34 11V17M31 14H37"
          stroke="#6ee7b7"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const { user, role, loading } = useUserRole();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const normalizedRole = String(role || 'guest').toLowerCase();
  const isLoggedIn = !loading && Boolean(user) && normalizedRole !== 'guest';
  const isAdmin = normalizedRole === 'admin' || normalizedRole === 'super_admin';
  const isCourier = normalizedRole === 'courier';

  const smartOrderHref = isLoggedIn
    ? '/requests'
    : `/login?redirectTo=${encodeURIComponent('/requests')}`;

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  async function handleSignOut() {
    setLoggingOut(true);
    try {
      await supabase.auth.signOut();
      setMobileMenuOpen(false);
      router.replace('/login');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const exploreLinks = [
    {
      href: '/',
      label: 'ط§ظ„ط±ط¦ظٹط³ظٹط©',
      subtitle: 'ظ†ط¸ط±ط© ط¹ط§ظ…ط© ظˆط§ظ„ظˆطµظˆظ„ ط§ظ„ط³ط±ظٹط¹',
      icon: Home,
    },
    {
      href: '/pharmacies',
      label: 'ط§ظ„طµظٹط¯ظ„ظٹط§طھ ط§ظ„ظ…ظ†ط§ظˆط¨ط©',
      subtitle: 'طھط­ط¯ظٹط« ظ…ط¨ط§ط´ط± ظپظٹ 81 ظˆظ„ط§ظٹط©',
      icon: Building2,
      badge: '24/7',
    },
    {
      href: '/services',
      label: 'ط®ط¯ظ…ط§طھظ†ط§ ظˆظ…ط§ ظ†ظڈظ‚ط¯ظ‘ظ…',
      subtitle: 'ظ…ظ†ط¸ظˆظ…ط© ط§ظ„طھظˆطµظٹظ„ ظˆط§ظ„طھط´ظپظٹط± ط§ظ„ط·ط¨ظٹ',
      icon: Layers,
    },
    {
      href: '/about',
      label: 'ظ†ط¨ط°ط© ط¹ظ†ط§',
      subtitle: 'ط±ط¤ظٹطھظ†ط§ ظˆظ…ط¹ط§ظٹظٹط± ط§ظ„ط¬ظˆط¯ط© ط§ظ„ط·ط¨ظٹط©',
      icon: Info,
    },
    {
      href: '/contact',
      label: 'طھظˆط§طµظ„ ظ…ط¹ظ†ط§',
      subtitle: 'ط§ظ„ط¯ط¹ظ… ط§ظ„ظپظ†ظٹ ظˆط®ط¯ظ…ط© ط§ظ„ط¹ظ…ظ„ط§ط،',
      icon: Phone,
    },
  ];

  const portalLinks = useMemo(() => {
    if (isAdmin) {
      return [
        {
          href: '/admin',
          label: 'ظ„ظˆط­ط© ط§ظ„ظ‚ظٹط§ط¯ط© ظˆط§ظ„ط§ط¹طھظ…ط§ط¯',
          subtitle: 'ظ…ط±ط§ط¬ط¹ط© ظˆط«ط§ط¦ظ‚ ط§ظ„ظ…ظ†ط§ط¯ظٹط¨ ظˆط§ظ„ط¥ط¯ط§ط±ط©',
          icon: ShieldCheck,
          accent: 'text-amber-300',
        },
        {
          href: '/requests',
          label: 'ظ…ط±ط§ظ‚ط¨ط© ط§ظ„ط·ظ„ط¨ط§طھ ظˆط§ظ„ظ…ط­ط§ط¯ط«ط§طھ',
          subtitle: 'ط؛ط±ظپط© ط§ظ„طھط¯ظ‚ظٹظ‚ ط§ظ„ط­ظٹط© ظ„ظ„ط¹ظ…ظ„ظٹط§طھ',
          icon: ClipboardList,
          accent: 'text-cyan-300',
        },
        {
          href: '/messages',
          label: 'ظ…ط±ظƒط² ط§ظ„ط±ط³ط§ط¦ظ„',
          subtitle: 'ظ…طھط§ط¨ط¹ط© ط§ظ„ظ…ط­ط§ط¯ط«ط§طھ ط§ظ„ط¬ط§ط±ظٹط©',
          icon: MessageSquare,
          accent: 'text-teal-300',
        },
      ];
    }

    if (isCourier) {
      return [
        {
          href: '/messages',
          label: 'ظ…ط­ط§ط¯ط«ط§طھ ط§ظ„ظ…ط±ط¶ظ‰',
          subtitle: 'ط§ظ„طھظˆط§طµظ„ ط§ظ„ظ…ط¨ط§ط´ط± ظ„طھظ†ط³ظٹظ‚ ط§ظ„طھط³ظ„ظٹظ…',
          icon: MessageSquare,
          accent: 'text-emerald-300',
        },
        {
          href: '/account',
          label: 'ط­ط³ط§ط¨ ط§ظ„ظ…ظ†ط¯ظˆط¨ ظˆط§ظ„ط§ط´طھط±ط§ظƒ',
          subtitle: 'ط­ط§ظ„ط© ط§ظ„ط§ط¹طھظ…ط§ط¯ ظˆط§ظ„ظ…ظ„ظپ ط§ظ„ط´ط®طµظٹ',
          icon: User,
          accent: 'text-teal-300',
        },
      ];
    }

    if (isLoggedIn) {
      return [
        {
          href: '/messages',
          label: 'ط§ظ„ظ…ط­ط§ط¯ط«ط§طھ ظ…ط¹ ط§ظ„ظ…ظ†ط¯ظˆط¨',
          subtitle: 'ظ…طھط§ط¨ط¹ط© ط§ظ„طھظˆطµظٹظ„ ظˆط§ظ„طھظˆط§طµظ„ ط§ظ„ظپظˆط±ظٹ',
          icon: MessageSquare,
          accent: 'text-emerald-300',
        },
        {
          href: '/account',
          label: 'ظ…ظ„ظپظٹ ط§ظ„ط´ط®طµظٹ ظˆط¹ظ†ظˆط§ظ†ظٹ',
          subtitle: 'ط¥ط¯ط§ط±ط© ط¨ظٹط§ظ†ط§طھ ط§ظ„ط­ط³ط§ط¨ ظˆط§ظ„ظˆظ„ط§ظٹط©',
          icon: User,
          accent: 'text-teal-300',
        },
      ];
    }

    return [
      {
        href: '/auth/courier',
        label: 'ط§ظ†ط¶ظ… ظƒظ…ظ†ط¯ظˆط¨ طھظˆطµظٹظ„',
        subtitle: 'ط§ط¹ظ…ظ„ ط¶ظ…ظ† ط´ط¨ظƒط© ط§ظ„طھظˆطµظٹظ„ ط§ظ„ظ…ط¹طھظ…ط¯ط©',
        icon: Truck,
        accent: 'text-emerald-300',
      },
    ];
  }, [isAdmin, isCourier, isLoggedIn]);

  const roleBadgeLabel = isAdmin
    ? 'ظ…ط¯ظٹط± ط§ظ„ظ†ط¸ط§ظ…'
    : isCourier
      ? 'ظ…ظ†ط¯ظˆط¨ ظ…ط¹طھظ…ط¯'
      : 'ط­ط³ط§ط¨ ظ…ط±ظٹط¶';

  const userInitials = (user?.fullName || 'ظ…')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part: string) => part[0])
    .join('');

  return (
    <>
      <header
        dir="rtl"
        className="sticky top-0 z-50 w-full bg-[#05080f]/85 backdrop-blur-2xl border-b border-white/[0.08] shadow-[0_10px_35px_rgba(0,0,0,0.55)]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-3 group shrink-0">
            <div className="relative group-hover:scale-105 transition-transform">
              <BrandLogo />
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#05080f]" />
            </div>
            <div className="leading-tight">
              <div className="text-sm sm:text-base font-black text-white tracking-tight group-hover:text-cyan-200 transition-colors">
                طµظٹط¯ظ„ظٹطھظٹ ط§ظ„ط°ظƒظٹط©
              </div>
              <div
                dir="ltr"
                className="text-[9px] sm:text-[10px] font-black tracking-[0.18em] text-cyan-400 uppercase"
              >
                SMART PHARMACY 3D
              </div>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1.5 bg-white/[0.03] border border-white/[0.07] rounded-2xl p-1.5">
            {exploreLinks.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
                    isActive
                      ? 'bg-gradient-to-l from-cyan-500/20 to-teal-500/15 border border-cyan-400/40 text-cyan-200 shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-cyan-300' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5">
            {!isAdmin && (
              <Link
                href={smartOrderHref}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 text-xs font-black transition"
              >
                <Pill className="w-3.5 h-3.5 text-cyan-300" />
                <span>{isCourier ? 'ظ„ظˆط­ط© ط§ظ„طھظˆطµظٹظ„' : 'ط·ظ„ط¨ ط¯ظˆط§ط،'}</span>
              </Link>
            )}

            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-amber-200 text-xs font-black transition"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                <span>ظ„ظˆط­ط© ط§ظ„ط¥ط¯ط§ط±ط©</span>
              </Link>
            )}

            {isLoggedIn ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/account"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs font-extrabold text-white transition"
                >
                  <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-cyan-400 to-teal-400 text-slate-950 font-black text-[11px] flex items-center justify-center">
                    {userInitials}
                  </span>
                  <span className="max-w-[110px] truncate">{user?.fullName || 'ط­ط³ط§ط¨ظٹ'}</span>
                </Link>

                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={handleSignOut}
                  title="طھط³ط¬ظٹظ„ ط§ظ„ط®ط±ظˆط¬"
                  className="p-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-l from-cyan-400 to-teal-400 hover:opacity-95 text-slate-950 text-xs font-black shadow-lg shadow-cyan-500/20 transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>ط¯ط®ظˆظ„ / طھط³ط¬ظٹظ„</span>
              </Link>
            )}
          </div>

          <div className="flex lg:hidden items-center gap-2">
            {isLoggedIn ? (
              <Link
                href={isAdmin ? '/admin' : '/account'}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/90 border border-cyan-400/35 text-xs font-extrabold text-cyan-200"
              >
                <span className="w-5 h-5 rounded-md bg-gradient-to-br from-cyan-400 to-teal-400 text-slate-950 font-black text-[10px] flex items-center justify-center">
                  {userInitials}
                </span>
                <span className="max-w-[76px] truncate">
                  {isAdmin ? 'ط§ظ„ط¥ط¯ط§ط±ط©' : user?.fullName?.split(' ')[0] || 'ط­ط³ط§ط¨ظٹ'}
                </span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-l from-cyan-400 to-teal-400 text-slate-950 text-xs font-black shadow-md shadow-cyan-500/20"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>ط¯ط®ظˆظ„ / طھط³ط¬ظٹظ„</span>
              </Link>
            )}

            <button
              type="button"
              aria-label={mobileMenuOpen ? 'ط¥ط؛ظ„ط§ظ‚ ط§ظ„ظ‚ط§ط¦ظ…ط© ط§ظ„ط±ط¦ظٹط³ظٹط©' : 'ظپطھط­ ط§ظ„ظ‚ط§ط¦ظ…ط© ط§ظ„ط±ط¦ظٹط³ظٹط©'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className={`relative h-10 px-3 rounded-xl border flex items-center gap-2 transition-all duration-300 cursor-pointer ${
                mobileMenuOpen
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.25)]'
                  : 'bg-[#0b1324]/95 hover:bg-slate-800/90 border-white/15 hover:border-cyan-400/45 text-white'
              }`}
            >
              <div className="w-4 h-3.5 flex flex-col justify-between items-end">
                <span
                  className={`block h-[2px] rounded-full bg-current transition-all duration-300 origin-center ${
                    mobileMenuOpen ? 'w-4 translate-y-[6px] rotate-45' : 'w-4'
                  }`}
                />
                <span
                  className={`block h-[2px] rounded-full bg-cyan-400 transition-all duration-300 ${
                    mobileMenuOpen ? 'w-0 opacity-0' : 'w-3'
                  }`}
                />
                <span
                  className={`block h-[2px] rounded-full bg-current transition-all duration-300 origin-center ${
                    mobileMenuOpen ? 'w-4 -translate-y-[6px] -rotate-45' : 'w-3.5'
                  }`}
                />
              </div>
              <span className="text-[11px] font-black tracking-tight">
                {mobileMenuOpen ? 'ط¥ط؛ظ„ط§ظ‚' : 'ط§ظ„ظ‚ط§ط¦ظ…ط©'}
              </span>
            </button>
          </div>
        </div>
      </header>

      <div
        dir="rtl"
        className={`fixed inset-0 z-[100] lg:hidden transition-all duration-300 ${
          mobileMenuOpen ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
        }`}
      >
        <div
          onClick={() => setMobileMenuOpen(false)}
          className={`absolute inset-0 bg-[#02040a]/85 backdrop-blur-xl transition-opacity duration-300 ${
            mobileMenuOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <aside
          className={`relative mr-auto h-full w-full sm:max-w-md bg-gradient-to-b from-[#091122] via-[#060b16] to-[#04070e] border-r border-cyan-400/25 shadow-[0_0_80px_rgba(0,0,0,0.9)] flex flex-col transition-transform duration-300 ease-out ${
            mobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="px-5 py-4 bg-[#05080f]/95 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3"
            >
              <BrandLogo sizeClass="w-10 h-10" />
              <div>
                <div className="text-sm font-black text-white">طµظٹط¯ظ„ظٹطھظٹ ط§ظ„ط°ظƒظٹط©</div>
                <div
                  dir="ltr"
                  className="text-[9px] font-black tracking-[0.18em] text-cyan-400 uppercase"
                >
                  SMART PHARMACY 3D
                </div>
              </div>
            </Link>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-extrabold text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                <span>24/7</span>
              </span>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="ط¥ط؛ظ„ط§ظ‚"
                className="w-9 h-9 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-white/10 text-slate-200 hover:text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
            {isLoggedIn ? (
              <div className="rounded-3xl bg-gradient-to-br from-cyan-500/15 via-slate-900/90 to-teal-500/10 border border-cyan-400/35 p-4 space-y-3.5 shadow-xl">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-400 to-teal-400 text-slate-950 font-black text-base flex items-center justify-center shrink-0 shadow-lg">
                      {userInitials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-black text-white truncate">
                        {user?.fullName || 'ظ…ط³طھط®ط¯ظ… ظ…ط³ط¬ظ„'}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate" dir="ltr">
                        {user?.email || ''}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 border ${
                      isAdmin
                        ? 'bg-amber-500/20 border-amber-400/45 text-amber-200'
                        : isCourier
                          ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                          : 'bg-cyan-500/20 border-cyan-400/45 text-cyan-200'
                    }`}
                  >
                    {roleBadgeLabel}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Link
                    href="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2.5 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-xs font-extrabold text-white flex items-center justify-center gap-1.5 transition"
                  >
                    <User className="w-3.5 h-3.5 text-cyan-300" />
                    <span>ط¥ط¹ط¯ط§ط¯ط§طھ ط§ظ„ط­ط³ط§ط¨</span>
                  </Link>

                  <button
                    type="button"
                    disabled={loggingOut}
                    onClick={handleSignOut}
                    className="py-2.5 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-xs font-extrabold text-rose-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{loggingOut ? 'ط¬ط§ط±ظٹ ط§ظ„ط®ط±ظˆط¬...' : 'طھط³ط¬ظٹظ„ ط§ظ„ط®ط±ظˆط¬'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-3xl bg-gradient-to-br from-[#0e1b33] via-[#0a1324] to-[#070d19] border border-cyan-400/30 p-4 space-y-3.5 shadow-xl">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-sm font-black text-white">ط£ظ‡ظ„ط§ظ‹ ط¨ظƒ ظپظٹ طµظٹط¯ظ„ظٹطھظٹ ط§ظ„ط°ظƒظٹط©</div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      ط³ط¬ظ‘ظ„ ط§ظ„ط¯ط®ظˆظ„ ظ„ط¥ط±ط³ط§ظ„ ظˆطµظپطھظƒ ط§ظ„ط·ط¨ظٹط© ظˆظ…طھط§ط¨ط¹ط© ط§ظ„طھظˆطµظٹظ„ ط§ظ„ظپظˆط±ظٹ ظپظٹ ط¬ظ…ظٹط¹ ط§ظ„ظˆظ„ط§ظٹط§طھ.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-3 px-3 rounded-xl bg-gradient-to-l from-cyan-400 to-teal-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 shadow-lg shadow-cyan-500/20"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>طھط³ط¬ظٹظ„ ط§ظ„ط¯ط®ظˆظ„</span>
                  </Link>

                  <Link
                    href="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-3 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-white/10 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-cyan-300" />
                    <span>ط­ط³ط§ط¨ ط¬ط¯ظٹط¯</span>
                  </Link>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-[11px] font-black text-slate-400 px-1">ط£ظ‚ط³ط§ظ… ط§ظ„ظ…ظ†طµط©</div>
              <div className="space-y-1.5">
                {exploreLinks.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center justify-between gap-3 p-3 rounded-2xl border transition ${
                        isActive
                          ? 'bg-gradient-to-l from-cyan-500/20 to-teal-500/10 border-cyan-400/50 text-cyan-200'
                          : 'bg-white/[0.02] hover:bg-white/[0.05] border-white/[0.05] text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            isActive
                              ? 'bg-cyan-400 text-slate-950'
                              : 'bg-slate-900/90 border border-white/10 text-cyan-300'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-white truncate">
                              {item.label}
                            </span>
                            {item.badge && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[9px] font-black">
                                {item.badge}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">{item.subtitle}</div>
                        </div>
                      </div>
                      <ChevronLeft
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-cyan-300' : 'text-slate-500'
                        }`}
                      />
                    </Link>
                  );
                })}
              </div>
            </div>

            {portalLinks.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-white/10">
                <div className="text-[11px] font-black text-slate-400 px-1">
                  {isAdmin
                    ? 'ظ…ط±ظƒط² ط§ظ„ط¥ط´ط±ط§ظپ ظˆط§ظ„ط±ظ‚ط§ط¨ط©'
                    : isCourier
                      ? 'ط¨ظˆط§ط¨ط© ظ…ظ†ط¯ظˆط¨ ط§ظ„طھظˆطµظٹظ„'
                      : 'ط§ظ„ط®ط¯ظ…ط§طھ ط§ظ„ط°ظƒظٹط© ظˆط§ظ„ط­ط³ط§ط¨'}
                </div>
                <div className="space-y-1.5">
                  {portalLinks.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.label}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center justify-between gap-3 p-3 rounded-2xl border transition ${
                          isActive
                            ? 'bg-cyan-500/15 border-cyan-400/45 shadow-sm'
                            : 'bg-white/[0.025] hover:bg-white/[0.06] border-white/[0.06]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-slate-900 border border-white/10 flex items-center justify-center shrink-0">
                            <Icon className={`w-4 h-4 ${item.accent}`} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-black text-white truncate">
                              {item.label}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {item.subtitle}
                            </div>
                          </div>
                        </div>
                        <ChevronLeft className="w-4 h-4 text-slate-500 shrink-0" />
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            {!isAdmin && (
              <div className="space-y-2.5 pt-1">
                <div className="text-[11px] font-black text-slate-400 px-1">ط¥ط¬ط±ط§ط،ط§طھ ظپظˆط±ظٹط©</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href={smartOrderHref}
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-3.5 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-teal-500/10 border border-cyan-400/45 hover:border-cyan-300 transition space-y-2"
                  >
                    <div className="w-9 h-9 rounded-xl bg-cyan-400 text-slate-950 flex items-center justify-center shadow-md">
                      <Pill className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-black text-white">
                        {isCourier ? 'ظ„ظˆط­ط© ط§ظ„ط±ط­ظ„ط§طھ' : 'ط·ظ„ط¨ ط¯ظˆط§ط، ط§ظ„ط¢ظ†'}
                      </div>
                      <div className="text-[10px] text-cyan-200/80 mt-0.5">
                        {isCourier ? 'ظ‚ط¨ظˆظ„ ط·ظ„ط¨ط§طھ ط§ظ„طھظˆطµظٹظ„' : 'ط¥ط±ظپط§ظ‚ ط±ط§ط´ظٹطھط§ ط£ظˆ ط§ط³ظ… ط¯ظˆط§ط،'}
                      </div>
                    </div>
                  </Link>

                  <Link
                    href="/pharmacies"
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500/15 to-slate-900/90 border border-emerald-400/35 hover:border-emerald-300 transition space-y-2"
                  >
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-black text-white">طµظٹط¯ظ„ظٹط© ظ…ظ†ط§ظˆط¨ط©</div>
                      <div className="text-[10px] text-emerald-300/85 mt-0.5">
                        ظ…ظپطھظˆط­ط© ط§ظ„ط¢ظ† â€¢ 81 ظˆظ„ط§ظٹط©
                      </div>
                    </div>
                  </Link>
                </div>
              </div>
            )}
          </div>

          <div className="px-5 py-3.5 bg-[#04070d] border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400 shrink-0">
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-300">
              <Activity className="w-3.5 h-3.5 animate-pulse" />
              <span>ط§ظ„ظ†ط¸ط§ظ… ظ…طھطµظ„ ظˆظٹط¹ظ…ظ„ ط¨ظƒظپط§ط،ط©</span>
            </span>
            <span className="inline-flex items-center gap-1 font-bold text-slate-400">
              <HeartPulse className="w-3.5 h-3.5 text-cyan-400" />
              <span>81 ظˆظ„ط§ظٹط© طھط±ظƒظٹط©</span>
            </span>
          </div>
        </aside>
      </div>

      <nav
        dir="rtl"
        aria-hidden={mobileMenuOpen}
        className={`lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#060b16]/92 backdrop-blur-2xl border-t border-white/10 px-2 py-1.5 shadow-[0_-10px_30px_rgba(0,0,0,0.65)] transition-all duration-300 ${
          mobileMenuOpen
            ? 'translate-y-full opacity-0 pointer-events-none'
            : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          {[
            { href: '/', label: 'ط§ظ„ط±ط¦ظٹط³ظٹط©', icon: Home },
            { href: '/pharmacies', label: 'ط§ظ„طµظٹط¯ظ„ظٹط§طھ', icon: Building2 },
            {
              href: smartOrderHref,
              label: isAdmin ? 'ط§ظ„ط¥ط¯ط§ط±ط©' : isCourier ? 'ط§ظ„ط±ط­ظ„ط§طھ' : 'ط·ظ„ط¨ ط¯ظˆط§ط،',
              icon: isAdmin ? ShieldCheck : Pill,
              overrideHref: isAdmin ? '/admin' : smartOrderHref,
            },
            { href: '/services', label: 'ط®ط¯ظ…ط§طھظ†ط§', icon: Layers },
          ].map((tab) => {
            const targetHref = tab.overrideHref || tab.href;
            const Icon = tab.icon;
            const isActive = pathname === targetHref;
            return (
              <Link
                key={tab.label}
                href={targetHref}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-2xl transition ${
                  isActive
                    ? 'bg-cyan-500/15 border border-cyan-400/35 text-cyan-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-300' : ''}`} />
                <span className="text-[10px] font-extrabold truncate">{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}