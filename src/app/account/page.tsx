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
  Receipt,
  Star,
  Trophy,
} from 'lucide-react';
import ChangePasswordModal from '@/components/ChangePasswordModal';
import { useLanguage } from '@/context/LanguageContext';

const SHOPIER_PAYMENT_URL =
  process.env.NEXT_PUBLIC_SHOPIER_PRODUCT_URL || 'https://www.shopier.com/sanad2026/53504496';

const PRIMARY_ADMIN_EMAIL = 'aborame5230200@icloud.com';
const HIGH_TRUST_MIN_RATING = 4.7;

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

const INVOICE_LABELS = {
  ar: {
    barTitle: 'شريط صلاحية اشتراك المندوب',
    invoiceTitle: 'فاتورة الاشتراك وبيانات الباقة',
    invoiceSub: 'تفاصيل الفترة التجريبية المجانية والمدفوعات المعتمدة',
    invoiceNo: 'رقم الفاتورة',
    planLabel: 'نوع الباقة',
    planFreeTrial: 'باقة المندوب التأسيسية (7 أيام مجانية)',
    planMonthlyPaid: 'باقة المندوب المعتمدة (30 يوماً)',
    startDate: 'تاريخ بدء الاشتراك',
    endDate: 'تاريخ انتهاء الصلاحية',
    remainingLabel: 'المدة المتبقية',
    amountPaid: 'المبلغ المدفوع',
    freeAmount: '0.00 ₺ (مجاناً - 7 أيام هدية)',
    paidAmount: '350.00 ₺',
    paymentMethod: 'طريقة الدفع',
    methodTrial: 'تفعيل تجريبي مجاني تلقائي',
    methodShopier: 'بطاقة بنكية / Shopier',
    copyInvoice: 'نسخ الفاتورة',
    copiedInvoice: 'تم النسخ',
    daysUnit: 'يوم',
    daysRemainingText: (rem: number, total: number) => `متبقي ${rem} من أصل ${total} أيام`,
    expiredText: 'انتهت المهلة المجانية (0 أيام متبقية)',
    reputationTitle: 'تقييمك العام ومستوى الموثوقية بين الموصلين',
    reputationSub: 'يُحدَّث تلقائياً من تقييمات طالبي الدواء ويظهر علناً لتعزيز ثقة العملاء بك',
    trustedBadge: 'موصل موثوق جداً',
    trustedHintActive: 'تهانينا! تقييمك المرتفع يمنحك شارة «موصل موثوق جداً» أمام جميع طالبي الدواء.',
    trustedHintGoal: 'حافظ على تقييم 4.7 نجوم فأعلى للحصول على شارة «موصل موثوق جداً» أمام طالبي الدواء.',
    rankText: (rank: number, total: number) => `المركز #${rank} من أصل ${total} موصلين`,
    reviewsText: (count: number) => (count === 1 ? 'تقييم واحد من مريض' : `${count} تقييمات من المرضى`),
    noReviewsText: 'لا توجد تقييمات بعد',
  },
  en: {
    barTitle: 'Courier Subscription Validity Bar',
    invoiceTitle: 'Subscription Invoice & Billing Summary',
    invoiceSub: '7-day free trial details and verified payment breakdown',
    invoiceNo: 'Invoice No.',
    planLabel: 'Plan Type',
    planFreeTrial: 'Starter Courier Plan (7 Days Free)',
    planMonthlyPaid: 'Verified Courier Monthly Plan (30 Days)',
    startDate: 'Start Date',
    endDate: 'Expiration Date',
    remainingLabel: 'Remaining Time',
    amountPaid: 'Amount Paid',
    freeAmount: '0.00 ₺ (Free 7-Day Trial)',
    paidAmount: '350.00 ₺',
    paymentMethod: 'Payment Method',
    methodTrial: 'Automatic Free Trial Grant',
    methodShopier: 'Online Card / Shopier',
    copyInvoice: 'Copy Invoice',
    copiedInvoice: 'Copied',
    daysUnit: 'days',
    daysRemainingText: (rem: number, total: number) => `${rem} of ${total} days remaining`,
    expiredText: 'Free trial expired (0 days left)',
    reputationTitle: 'Public Rating & Courier Trust Standing',
    reputationSub: 'Automatically updated from patient delivery ratings and displayed publicly',
    trustedBadge: 'Highly Trusted Courier',
    trustedHintActive: 'Your high score displays the "Highly Trusted Courier" badge to all patients.',
    trustedHintGoal: 'Maintain a 4.7+ star rating to earn the "Highly Trusted Courier" badge.',
    rankText: (rank: number, total: number) => `Rank #${rank} out of ${total} couriers`,
    reviewsText: (count: number) => (count === 1 ? '1 patient rating' : `${count} patient ratings`),
    noReviewsText: 'No ratings yet',
  },
  tr: {
    barTitle: 'Kurye Abonelik Süre Çubuğu',
    invoiceTitle: 'Abonelik Faturası ve Ödeme Detayları',
    invoiceSub: '7 günlük ücretsiz deneme ve onaylı ödeme bilgileri',
    invoiceNo: 'Fatura No',
    planLabel: 'Paket Türü',
    planFreeTrial: 'Başlangıç Kurye Paketi (7 Gün Ücretsiz)',
    planMonthlyPaid: 'Onaylı Aylık Kurye Paketi (30 Gün)',
    startDate: 'Başlangıç Tarihi',
    endDate: 'Bitiş Tarihi',
    remainingLabel: 'Kalan Süre',
    amountPaid: 'Ödenen Tutar',
    freeAmount: '0.00 ₺ (Ücretsiz 7 Gün Deneme)',
    paidAmount: '350.00 ₺',
    paymentMethod: 'Ödeme Yöntemi',
    methodTrial: 'Otomatik Ücretsiz Deneme',
    methodShopier: 'Online Kart / Shopier',
    copyInvoice: 'Faturayı Kopyala',
    copiedInvoice: 'Kopyalandı',
    daysUnit: 'gün',
    daysRemainingText: (rem: number, total: number) => `${total} günden ${rem} gün kaldı`,
    expiredText: 'Ücretsiz deneme süresi doldu (0 gün)',
    reputationTitle: 'Genel Puanınız ve Kuryeler Arası Güven Sıralamanız',
    reputationSub: 'Hasta değerlendirmelerinden otomatik güncellenir ve hastalara görünür',
    trustedBadge: 'Çok Güvenilir Kurye',
    trustedHintActive: 'Yüksek puanınız sayesinde tüm hastalara «Çok Güvenilir Kurye» rozetiyle görünüyorsunuz.',
    trustedHintGoal: '«Çok Güvenilir Kurye» rozeti kazanmak için 4.7 ve üzeri puan ortalamasını koruyun.',
    rankText: (rank: number, total: number) => `${total} kurye arasında #${rank}. sıra`,
    reviewsText: (count: number) => `${count} hasta değerlendirmesi`,
    noReviewsText: 'Henüz değerlendirme yok',
  },
} as const;

function formatSafeDate(isoString: string | null, lang: string): string {
  if (!isoString) return '—';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return '—';
  const locale = lang === 'tr' ? 'tr-TR' : lang === 'en' ? 'en-US' : 'ar-EG';
  try {
    return parsed.toLocaleDateString(locale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return parsed.toISOString().slice(0, 10);
  }
}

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
        reject(new Error('ERR_CANVAS'));
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('ERR_COMPRESS'));
        },
        'image/jpeg',
        0.85
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(imageUrl);
      reject(new Error('ERR_INVALID_IMAGE'));
    };

    img.src = imageUrl;
  });
}

export default function AccountPage() {
  const supabase = useMemo(() => getBrowserSupabase(), []);
  const { t, dir, isRTL, lang } = useLanguage();
  const inv = INVOICE_LABELS[lang === 'tr' ? 'tr' : lang === 'en' ? 'en' : 'ar'];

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
  const [trialStartedAt, setTrialStartedAt] = useState<string | null>(null);
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null);
  const [paidAmountRecord, setPaidAmountRecord] = useState<string | null>(null);

  // بيانات التقييم وترتيب المندوب بين الموصلين
  const [courierRating, setCourierRating] = useState<number>(0);
  const [courierRatingCount, setCourierRatingCount] = useState<number>(0);
  const [courierRank, setCourierRank] = useState<number>(1);
  const [totalCouriersCount, setTotalCouriersCount] = useState<number>(1);

  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [districtDropdownOpen, setDistrictDropdownOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | 'ref' | 'invoice' | null>(null);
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

  const grantInitialSevenDayTrial = useCallback(
    async (
      targetUserId: string,
      existingProfile: Record<string, unknown> | null,
      fallbackStartIso: string
    ): Promise<string> => {
      const baseMs = Number.isNaN(new Date(fallbackStartIso).getTime())
        ? Date.now()
        : new Date(fallbackStartIso).getTime();
      const trialEndIso = new Date(baseMs + 7 * 24 * 60 * 60 * 1000).toISOString();

      if (existingProfile && 'trial_ends_at' in existingProfile) {
        try {
          const payload: Record<string, unknown> = {
            trial_ends_at: trialEndIso,
          };
          if ('subscription_status' in existingProfile) {
            payload.subscription_status = 'trial';
          }
          if ('subscription_expires_at' in existingProfile) {
            payload.subscription_expires_at = trialEndIso;
          }
          await supabase.from('profiles').update(payload).eq('id', targetUserId);
        } catch {
          // الاعتماد على الحساب المحلي دون إثارة أخطاء شبكة
        }
      }

      return trialEndIso;
    },
    [supabase]
  );

  const loadCourierReputation = useCallback(
    async (targetCourierId: string) => {
      try {
        const { data: allCouriers } = await supabase
          .from('profiles')
          .select('*')
          .eq('role', 'courier')
          .limit(200);

        const ratingAggMap = new Map<string, { sum: number; count: number }>();
        try {
          const { data: ratingsRows, error: ratingsErr } = await supabase
            .from('courier_ratings')
            .select('courier_id, rating')
            .limit(1000);

          if (!ratingsErr && Array.isArray(ratingsRows)) {
            for (const r of ratingsRows as Array<Record<string, unknown>>) {
              const cid = String(r.courier_id || '');
              const val = Number(r.rating || 0);
              if (cid && val > 0) {
                const prev = ratingAggMap.get(cid) || { sum: 0, count: 0 };
                ratingAggMap.set(cid, { sum: prev.sum + val, count: prev.count + 1 });
              }
            }
          }
        } catch {
          // تجاهل
        }

        let localRatingsStore: Record<string, { sum: number; count: number }> = {};
        try {
          const rawLocal = window.localStorage.getItem('sp_courier_ratings_agg');
          if (rawLocal) localRatingsStore = JSON.parse(rawLocal);
        } catch {
          // تجاهل
        }

        const list = (Array.isArray(allCouriers) ? allCouriers : []).map(
          (row: Record<string, unknown>) => {
            const id = String(row.id || '');
            const profileAvg = Number(
              row.rating ?? row.average_rating ?? row.avg_rating ?? row.courier_rating ?? 0
            );
            const profileCount = Number(
              row.rating_count ?? row.ratings_count ?? row.total_ratings ?? row.reviews_count ?? 0
            );

            const dbAgg = ratingAggMap.get(id);
            const localAgg = localRatingsStore[id];

            let finalRating = profileAvg;
            let finalCount = profileCount;

            if (dbAgg && dbAgg.count >= finalCount) {
              finalCount = dbAgg.count;
              finalRating = Number((dbAgg.sum / dbAgg.count).toFixed(2));
            }
            if (localAgg && localAgg.count > finalCount) {
              finalCount = localAgg.count;
              finalRating = Number((localAgg.sum / localAgg.count).toFixed(2));
            }

            return {
              id,
              rating: finalRating > 0 ? Number(finalRating.toFixed(1)) : 0,
              ratingCount: finalCount,
            };
          }
        );

        list.sort((a, b) => {
          if (b.rating !== a.rating) return b.rating - a.rating;
          return b.ratingCount - a.ratingCount;
        });

        setTotalCouriersCount(Math.max(1, list.length));
        const myIndex = list.findIndex((c) => c.id === targetCourierId);
        if (myIndex !== -1) {
          setCourierRank(myIndex + 1);
          setCourierRating(list[myIndex].rating);
          setCourierRatingCount(list[myIndex].ratingCount);
        }
      } catch {
        // الحفاظ على القيم الحالية
      }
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

      const accountCreatedIso =
        (typeof profile?.created_at === 'string' && profile.created_at) ||
        user.created_at ||
        new Date().toISOString();
      setTrialStartedAt(accountCreatedIso);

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

        if (strictRole === 'courier') {
          await loadCourierReputation(user.id);

          if (!resolvedExpiry && rawSubStatus !== 'expired' && rawSubStatus !== 'active') {
            resolvedExpiry = await grantInitialSevenDayTrial(
              user.id,
              profile as Record<string, unknown>,
              accountCreatedIso
            );
            setTrialEndsAt(resolvedExpiry);
            setSubscriptionStatus('trial');
          } else {
            setTrialEndsAt(resolvedExpiry);
            setSubscriptionStatus(profile.subscription_status || 'trial');
          }

          if (profile.amount_paid !== undefined && profile.amount_paid !== null) {
            setPaidAmountRecord(`${profile.amount_paid} ₺`);
          } else {
            setPaidAmountRecord(null);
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
        if (strictRole === 'courier') {
          await loadCourierReputation(user.id);
          const defaultTrialEnd = new Date(
            new Date(accountCreatedIso).getTime() + 7 * 24 * 60 * 60 * 1000
          ).toISOString();
          setTrialEndsAt(defaultTrialEnd);
          setSubscriptionStatus('trial');
        } else {
          setTrialEndsAt(null);
          setSubscriptionStatus(null);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [supabase, grantInitialSevenDayTrial, loadCourierReputation]);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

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
      // تجاهل
    }
  }, [userId, role, trialEndsAt]);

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
      setFeedback({ type: 'success', text: t('acc.okAvatarUpdated') });
    } catch (err: unknown) {
      setAvatarUrl(previousAvatar);
      let msg = t('acc.errStorageSetup');
      if (err instanceof Error) {
        if (err.message === 'ERR_CANVAS') msg = t('acc.errCanvasInit');
        else if (err.message === 'ERR_COMPRESS') msg = t('acc.errImageCompress');
        else if (err.message === 'ERR_INVALID_IMAGE') msg = t('acc.errInvalidImageFile');
        else msg = err.message;
      }
      setFeedback({
        type: 'error',
        text: t('acc.errUploadAvatar', { msg }),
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
      setFeedback({ type: 'error', text: t('acc.errInvalidImageType') });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setFeedback({ type: 'error', text: t('acc.errImageTooLarge') });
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
      setFeedback({ type: 'success', text: t('acc.okAvatarRemoved') });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('acc.errUnexpected');
      setFeedback({ type: 'error', text: t('acc.errRemoveAvatar', { msg }) });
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
    formattedStartDate,
    formattedExpiryDate,
    barColorClass,
    barTextColorClass,
    barBorderClass,
  } = useMemo(() => {
    const paid = subscriptionStatus === 'active';
    const total = paid ? 30 : 7;
    const startFmt = formatSafeDate(trialStartedAt, lang);

    if (!trialEndsAt) {
      return {
        remainingDays: 0,
        totalCycleDays: total,
        progressPercent: 4,
        isExpired: true,
        isActivePaid: paid,
        formattedStartDate: startFmt,
        formattedExpiryDate: null,
        barColorClass: 'bg-rose-500 shadow-[0_0_14px_rgba(244,63,94,0.55)]',
        barTextColorClass: 'text-rose-300',
        barBorderClass: 'border-rose-500/45',
      };
    }

    const expiryDate = new Date(trialEndsAt);
    const diff = expiryDate.getTime() - Date.now();
    const formatted = Number.isNaN(expiryDate.getTime()) ? null : formatSafeDate(trialEndsAt, lang);

    if (diff <= 0) {
      return {
        remainingDays: 0,
        totalCycleDays: total,
        progressPercent: 4,
        isExpired: true,
        isActivePaid: false,
        formattedStartDate: startFmt,
        formattedExpiryDate: formatted,
        barColorClass: 'bg-rose-500 shadow-[0_0_14px_rgba(244,63,94,0.55)]',
        barTextColorClass: 'text-rose-300',
        barBorderClass: 'border-rose-500/45',
      };
    }

    const days = Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)));
    const effectiveTotal = Math.max(total, days);
    const ratio = days / effectiveTotal;
    const pct = Math.min(100, Math.max(10, Math.round(ratio * 100)));

    let colorClass =
      'bg-gradient-to-l from-emerald-400 to-green-500 shadow-[0_0_14px_rgba(16,185,129,0.5)]';
    let textClass = 'text-emerald-300';
    let borderClass = 'border-emerald-500/40';

    if (ratio <= 0.29) {
      colorClass =
        'bg-gradient-to-l from-orange-500 to-rose-600 shadow-[0_0_14px_rgba(244,63,94,0.55)]';
      textClass = 'text-rose-300';
      borderClass = 'border-rose-500/45';
    } else if (ratio <= 0.58) {
      colorClass =
        'bg-gradient-to-l from-yellow-400 to-amber-500 shadow-[0_0_14px_rgba(245,158,11,0.5)]';
      textClass = 'text-amber-300';
      borderClass = 'border-amber-500/45';
    }

    return {
      remainingDays: days,
      totalCycleDays: effectiveTotal,
      progressPercent: pct,
      isExpired: false,
      isActivePaid: paid,
      formattedStartDate: startFmt,
      formattedExpiryDate: formatted,
      barColorClass: colorClass,
      barTextColorClass: textClass,
      barBorderClass: borderClass,
    };
  }, [trialEndsAt, trialStartedAt, subscriptionStatus, lang]);

  function copyText(text: string, field: 'email' | 'phone' | 'ref' | 'invoice') {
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
        setFeedback({ type: 'error', text: t('acc.errSaveChanges', { msg: error.message }) });
      } else {
        setFeedback({ type: 'success', text: t('acc.okProfileSaved') });
      }
    } catch {
      setFeedback({ type: 'error', text: t('acc.errUnexpectedSave') });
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
          text: t('acc.okPaymentActivated'),
        });
        await loadAccountData();
      } else {
        setPaymentFeedback({
          type: 'warning',
          text: data?.message || data?.error || t('acc.warnPaymentNotFound'),
        });
      }
    } catch {
      setPaymentFeedback({
        type: 'warning',
        text: t('acc.errPaymentVerifyNetwork'),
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

  const invoiceNumber = useMemo(
    () => (userId ? `INV-${userId.slice(0, 6).toUpperCase()}-26` : 'INV-000000'),
    [userId]
  );

  const isHighlyTrustedCourier =
    role === 'courier' && courierRating >= HIGH_TRUST_MIN_RATING && courierRatingCount >= 1;

  if (loading) {
    return (
      <div
        dir={dir}
        className="min-h-[70vh] bg-[#04070d] flex flex-col items-center justify-center gap-3"
      >
        <div className="w-9 h-9 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
        <p className="text-xs sm:text-sm text-slate-400 font-medium">
          {t('acc.loadingAccount')}
        </p>
      </div>
    );
  }

  return (
    <div
      dir={dir}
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
                <span>{t('acc.cameraModalTitle')}</span>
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
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={handleCaptureSnapshot}
                className="flex-[2] py-3 px-5 rounded-2xl bg-gradient-to-l from-cyan-400 to-teal-400 hover:opacity-95 text-slate-950 text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/25 transition cursor-pointer"
              >
                <Aperture className="w-4 h-4" />
                <span>{t('acc.captureAndSave')}</span>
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
                  <h3 className="text-base font-black text-white">{t('acc.logoutConfirmTitle')}</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">{t('acc.logoutConfirmSub')}</p>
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
              {t('acc.logoutConfirmDesc')}
            </p>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(false)}
                disabled={loggingOut}
                className="flex-1 py-3 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-extrabold transition cursor-pointer disabled:opacity-50"
              >
                {t('common.cancel')}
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
                    <span>{t('nav.signingOut')}</span>
                  </>
                ) : (
                  <>
                    <LogOut className="w-4 h-4" />
                    <span>{t('acc.logoutConfirmYes')}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="relative max-w-3xl mx-auto space-y-6">
        {/* الشريط المستقيم العلوي للمندوب: يتدرج من الأخضر إلى الأصفر ثم الأحمر */}
        {role === 'courier' && (
          <div
            className={`relative z-20 bg-[#0a101d]/95 backdrop-blur-xl border ${barBorderClass} rounded-2xl px-4 py-3.5 shadow-xl space-y-2`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-2 font-black text-white">
                <Clock className={`w-4 h-4 ${barTextColorClass}`} />
                <span>{inv.barTitle}</span>
              </span>
              <span className={`font-black tabular-nums ${barTextColorClass}`}>
                {isExpired
                  ? inv.expiredText
                  : inv.daysRemainingText(remainingDays, totalCycleDays)}
              </span>
            </div>

            <div className="w-full h-3 rounded-full bg-slate-800/95 p-0.5 overflow-hidden">
              <div
                style={{ width: `${progressPercent}%` }}
                className={`h-full rounded-full transition-all duration-700 ${barColorClass}`}
              />
            </div>
          </div>
        )}

        <div className="relative z-30 bg-[#0a101d]/85 backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-6 sm:p-7 shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div ref={avatarMenuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => !uploadingAvatar && setAvatarMenuOpen((prev) => !prev)}
                disabled={uploadingAvatar}
                aria-label={t('acc.avatarOptionsAria')}
                className="group relative w-20 h-20 sm:w-24 sm:h-24 rounded-full p-[2.5px] bg-gradient-to-br from-cyan-400 via-teal-400 to-slate-700 shadow-lg shadow-cyan-500/15 block cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-400"
              >
                <div className="w-full h-full rounded-full bg-[#09111e] overflow-hidden flex items-center justify-center relative">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={fullName || t('acc.avatarAlt')}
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
                title={t('acc.instantCameraTitle')}
                aria-label={t('acc.instantCameraTitle')}
                className={`absolute bottom-0 ${isRTL ? 'left-0' : 'right-0'} z-10 w-8 h-8 rounded-full bg-cyan-400 hover:bg-cyan-300 active:scale-95 text-slate-950 border-2 border-[#0a101d] flex items-center justify-center shadow-lg transition cursor-pointer disabled:opacity-60`}
              >
                <Camera className="w-4 h-4" />
              </button>

              {avatarMenuOpen && (
                <>
                  <div
                    onClick={() => setAvatarMenuOpen(false)}
                    className="fixed inset-0 z-40 bg-black/60 sm:hidden"
                  />

                  <div
                    className={`fixed inset-x-3 bottom-4 z-50 sm:absolute sm:inset-auto ${isRTL ? 'sm:right-0' : 'sm:left-0'} sm:top-full sm:mt-2.5 sm:w-56 rounded-3xl sm:rounded-2xl bg-[#0d1626] border border-cyan-500/30 shadow-2xl overflow-hidden`}
                  >
                    <div className="sm:hidden flex justify-center pt-2.5 pb-1">
                      <span className="w-10 h-1 rounded-full bg-slate-700" />
                    </div>

                    <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-300">
                        {t('acc.avatarMenuTitle')}
                      </span>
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
                        className={`w-full flex items-center gap-3 px-3.5 py-3 sm:py-2.5 rounded-xl ${isRTL ? 'text-right' : 'text-left'} text-xs sm:text-sm font-bold text-slate-100 hover:bg-cyan-500/15 hover:text-cyan-300 transition cursor-pointer`}
                      >
                        <span className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 flex items-center justify-center shrink-0">
                          <ImagePlus className="w-4 h-4" />
                        </span>
                        <span>{avatarUrl ? t('acc.changePhoto') : t('acc.choosePhoto')}</span>
                      </button>

                      {avatarUrl && (
                        <>
                          <div className="my-1 border-t border-white/10" />
                          <button
                            type="button"
                            onClick={handleRemoveAvatar}
                            className={`w-full flex items-center gap-3 px-3.5 py-3 sm:py-2.5 rounded-xl ${isRTL ? 'text-right' : 'text-left'} text-xs sm:text-sm font-bold text-rose-400 hover:bg-rose-500/15 transition cursor-pointer`}
                          >
                            <span className="w-8 h-8 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
                              <Trash2 className="w-4 h-4" />
                            </span>
                            <span>{t('acc.removePhoto')}</span>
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
                  {fullName || t('acc.profileSettingsFallback')}
                </h1>

                {role === 'admin' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px] font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{t('acc.roleAdmin')}</span>
                  </span>
                )}

                {role === 'courier' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-500/15 border border-teal-400/40 text-teal-300 text-[11px] font-bold">
                    <Truck className="w-3.5 h-3.5" />
                    <span>{t('acc.roleCourier')}</span>
                  </span>
                )}

                {role === 'patient' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 text-[11px] font-bold">
                    <HeartPulse className="w-3.5 h-3.5" />
                    <span>{t('acc.rolePatient')}</span>
                  </span>
                )}

                {isHighlyTrustedCourier && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[11px] font-black shadow-[0_0_16px_rgba(16,185,129,0.25)]">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                    <span>{inv.trustedBadge}</span>
                  </span>
                )}

                {role === 'courier' && approvalStatus === 'approved' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    <span>{t('acc.statusApproved')}</span>
                  </span>
                )}

                {role === 'courier' && approvalStatus === 'pending' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[11px] font-bold">
                    <Hourglass className="w-3.5 h-3.5 animate-pulse" />
                    <span>{t('acc.statusPending')}</span>
                  </span>
                )}

                {role === 'courier' && approvalStatus === 'rejected' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/40 text-rose-300 text-[11px] font-bold">
                    <Ban className="w-3.5 h-3.5" />
                    <span>{t('acc.statusRejected')}</span>
                  </span>
                )}
              </div>

              <p
                dir="ltr"
                className={`text-xs text-slate-400 font-mono ${isRTL ? 'text-right' : 'text-left'}`}
              >
                {email}
              </p>

              {shortAccountRef && (
                <button
                  type="button"
                  onClick={() => copyText(shortAccountRef, 'ref')}
                  className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-500 hover:text-cyan-300 transition cursor-pointer"
                >
                  <Fingerprint className="w-3.5 h-3.5 text-cyan-400/80" />
                  <span>{t('acc.accountIdLabel', { id: shortAccountRef })}</span>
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

        {/* بطاقة تقييم المندوب وترتيبه بين الموصلين */}
        {role === 'courier' && (
          <div className="relative z-10 rounded-3xl bg-gradient-to-b from-[#0d1728] to-[#080e1a] border border-amber-400/35 p-6 shadow-2xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-300">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-white">
                    {inv.reputationTitle}
                  </h2>
                  <p className="text-[11px] text-slate-400">{inv.reputationSub}</p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 text-xs font-black">
                <Trophy className="w-3.5 h-3.5 text-cyan-300" />
                <span>{inv.rankText(courierRank, totalCouriersCount)}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="text-3xl sm:text-4xl font-black text-amber-300 tabular-nums">
                  {courierRatingCount > 0 ? courierRating.toFixed(1) : '—'}
                </span>
                <div className="space-y-1">
                  <div dir="ltr" className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-4 h-4 ${
                          courierRating >= n - 0.3 && courierRatingCount > 0
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-600'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs font-bold text-slate-400">
                    {courierRatingCount > 0
                      ? inv.reviewsText(courierRatingCount)
                      : inv.noReviewsText}
                  </p>
                </div>
              </div>

              {isHighlyTrustedCourier && (
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-500/15 border border-emerald-400/45 text-emerald-200 text-xs font-black">
                  <ShieldCheck className="w-4 h-4 text-emerald-300" />
                  <span>{inv.trustedBadge}</span>
                </div>
              )}
            </div>

            <p className="text-xs text-slate-300 bg-[#050912] border border-white/10 rounded-2xl px-4 py-3">
              {isHighlyTrustedCourier ? inv.trustedHintActive : inv.trustedHintGoal}
            </p>
          </div>
        )}

        {/* تنبيه حالة اعتماد المندوب عند المراجعة أو الرفض */}
        {role === 'courier' && approvalStatus !== 'approved' && (
          <div
            className={`relative z-10 rounded-3xl border p-5 sm:p-6 shadow-2xl space-y-3 ${
              approvalStatus === 'rejected'
                ? 'bg-gradient-to-b from-rose-500/15 to-[#080e1a] border-rose-400/45'
                : 'bg-gradient-to-b from-amber-500/15 to-[#080e1a] border-amber-400/45'
            }`}
          >
            <div className="flex items-start gap-3.5">
              <div
                className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${
                  approvalStatus === 'rejected'
                    ? 'bg-rose-500/20 border-rose-400/40 text-rose-300'
                    : 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                }`}
              >
                {approvalStatus === 'rejected' ? (
                  <Ban className="w-5 h-5" />
                ) : (
                  <Hourglass className="w-5 h-5 animate-pulse" />
                )}
              </div>

              <div className="space-y-1">
                <h2
                  className={`text-sm sm:text-base font-black ${
                    approvalStatus === 'rejected' ? 'text-rose-200' : 'text-amber-200'
                  }`}
                >
                  {approvalStatus === 'rejected'
                    ? t('acc.gateRejectedTitle')
                    : t('acc.gatePendingTitle')}
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {approvalStatus === 'rejected'
                    ? rejectionReason
                      ? t('acc.gateRejectedReason', { reason: rejectionReason })
                      : t('acc.gateRejectedDefault')
                    : t('acc.gatePendingDesc')}
                </p>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={loadAccountData}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-amber-200 text-xs font-black transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t('acc.refreshApprovalBtn')}</span>
              </button>
            </div>
          </div>
        )}

        {/* بطاقة الفاتورة الرقمية وبيانات الاشتراك للمندوب */}
        {role === 'courier' && (
          <div
            id="subscription"
            className="relative z-10 overflow-hidden bg-gradient-to-b from-[#0d1626] to-[#080e1a] backdrop-blur-xl border border-cyan-500/35 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5 scroll-mt-24"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-white">{inv.invoiceTitle}</h2>
                  <p className="text-[11px] text-slate-400">{inv.invoiceSub}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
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
                      ? t('acc.subExpired')
                      : isActivePaid
                        ? t('acc.subActivePaid', { days: remainingDays })
                        : remainingDays === 1
                          ? t('acc.subTrialOneDay')
                          : t('acc.subTrialDays', { days: remainingDays })}
                  </span>
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-[#050912] border border-white/10 overflow-hidden divide-y divide-white/[0.07] text-xs sm:text-sm">
              <div className="flex items-center justify-between px-4 py-3 bg-white/[0.02]">
                <span className="text-slate-400 font-bold">{inv.invoiceNo}</span>
                <div className="flex items-center gap-2">
                  <span dir="ltr" className="font-mono font-black text-cyan-300">
                    {invoiceNumber}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        `${inv.invoiceNo}: ${invoiceNumber} | ${inv.planLabel}: ${isActivePaid ? inv.planMonthlyPaid : inv.planFreeTrial} | ${inv.amountPaid}: ${isActivePaid ? paidAmountRecord || inv.paidAmount : inv.freeAmount} | ${inv.endDate}: ${formattedExpiryDate || ''}`,
                        'invoice'
                      )
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-200 transition cursor-pointer"
                  >
                    {copiedField === 'invoice' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-300">{inv.copiedInvoice}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 text-cyan-400" />
                        <span>{inv.copyInvoice}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-400 font-bold">{inv.planLabel}</span>
                <span className="font-extrabold text-white">
                  {isActivePaid ? inv.planMonthlyPaid : inv.planFreeTrial}
                </span>
              </div>

              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-400 font-bold">{inv.startDate}</span>
                <span className="font-bold text-slate-200">{formattedStartDate}</span>
              </div>

              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-400 font-bold">{inv.endDate}</span>
                <span className="font-bold text-slate-200 flex items-center gap-1.5">
                  <CalendarCheck2 className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{formattedExpiryDate || '—'}</span>
                </span>
              </div>

              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-400 font-bold">{inv.remainingLabel}</span>
                <span className={`font-black tabular-nums ${barTextColorClass}`}>
                  {remainingDays} {inv.daysUnit} / {totalCycleDays} {inv.daysUnit}
                </span>
              </div>

              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-400 font-bold">{inv.paymentMethod}</span>
                <span className="font-bold text-slate-300">
                  {isActivePaid ? inv.methodShopier : inv.methodTrial}
                </span>
              </div>

              <div className="flex items-center justify-between px-4 py-3.5 bg-cyan-500/[0.06]">
                <span className="text-slate-200 font-black">{inv.amountPaid}</span>
                <span
                  dir="ltr"
                  className="font-mono font-black text-sm sm:text-base text-emerald-300"
                >
                  {isActivePaid ? paidAmountRecord || inv.paidAmount : inv.freeAmount}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold">
                <span>{t('acc.subCurrentCycle', { days: totalCycleDays })}</span>
                <span className={`font-bold tabular-nums ${barTextColorClass}`}>
                  {t('acc.subDaysRatio', { remaining: remainingDays, total: totalCycleDays })}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-800/90 overflow-hidden">
                <div
                  style={{ width: `${progressPercent}%` }}
                  className={`h-full rounded-full transition-all duration-500 ${barColorClass}`}
                />
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {t('acc.subDescPart1')}{' '}
              <strong className="text-cyan-300">{t('acc.subDescFreeDays')}</strong>{' '}
              {t('acc.subDescPart2')}{' '}
              <strong className="text-white">{t('acc.subDescPrice')}</strong>{' '}
              {t('acc.subDescPart3')}
            </p>

            <div className="bg-[#05080f] border border-white/10 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-[11px] font-bold text-slate-300">
                <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>{t('acc.subCopyHint')}</span>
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
                  {verifyingPayment ? t('acc.subVerifyingBtn') : t('acc.subVerifyBtn')}
                </span>
              </button>

              <a
                href={SHOPIER_PAYMENT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-l from-cyan-400 to-teal-400 hover:opacity-95 text-slate-950 text-xs sm:text-sm font-black shadow-lg shadow-cyan-500/20 transition"
              >
                <CreditCard className="w-4 h-4" />
                <span>{t('acc.subPayNowBtn')}</span>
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
              {role === 'courier' ? t('acc.formTitleCourier') : t('acc.formTitlePatient')}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {role === 'courier' ? t('acc.formSubCourier') : t('acc.formSubPatient')}
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-400">
              {t('acc.verifiedEmailLabel')}
            </label>
            <div className="relative">
              <Mail
                className={`w-4 h-4 text-slate-500 absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2`}
              />
              <input
                type="email"
                value={email}
                disabled
                dir="ltr"
                className={`w-full bg-[#060a14]/75 border border-slate-800/80 rounded-2xl py-3.5 ${isRTL ? 'pr-11 pl-4 text-right' : 'pl-11 pr-4 text-left'} text-sm text-slate-500 cursor-not-allowed`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-300">
                {t('acc.fullNameLabel')}
              </label>
              <div className="relative">
                <User
                  className={`w-4 h-4 text-slate-400 absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2`}
                />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  placeholder={t('acc.fullNamePlaceholder')}
                  className={`w-full bg-[#060a14] border border-slate-800 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 rounded-2xl py-3.5 ${isRTL ? 'pr-11 pl-4' : 'pl-11 pr-4'} text-sm text-white outline-none transition`}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-300">
                {t('acc.phoneLabel')}
              </label>
              <div className="relative">
                <Phone
                  className={`w-4 h-4 text-slate-400 absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2`}
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  dir="ltr"
                  placeholder="05XX XXX XX XX"
                  className={`w-full bg-[#060a14] border border-slate-800 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 rounded-2xl py-3.5 ${isRTL ? 'pr-11 pl-4 text-right' : 'pl-11 pr-4 text-left'} text-sm text-white outline-none transition`}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-300">
                {t('acc.defaultCityLabel')}
              </label>
              <div className="relative">
                <MapPin
                  className={`w-4 h-4 text-cyan-400 absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 pointer-events-none`}
                />
                <select
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setDistrict('');
                    setDistrictDropdownOpen(true);
                  }}
                  className={`w-full appearance-none bg-[#060a14] border border-slate-800 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 rounded-2xl py-3.5 ${isRTL ? 'pr-11 pl-10' : 'pl-11 pr-10'} text-sm text-white outline-none transition cursor-pointer`}
                >
                  {ALL_TURKEY_CITIES.map((cityName) => (
                    <option key={cityName} value={cityName} className="bg-slate-900 text-white">
                      {cityName}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 absolute ${isRTL ? 'left-4' : 'right-4'} top-1/2 -translate-y-1/2 pointer-events-none`}
                />
              </div>
            </div>

            <div ref={districtBoxRef} className="space-y-2 relative">
              <label className="block text-xs font-bold text-slate-300">
                {t('acc.districtLabel')}{' '}
                <span className="text-[11px] text-cyan-400/80 font-normal">
                  {t('acc.districtHint')}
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
                      ? t('acc.districtPlaceholderWithCity', { city })
                      : t('acc.districtPlaceholderEmpty')
                  }
                  className={`w-full bg-[#060a14] border border-slate-800 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 rounded-2xl py-3.5 ${isRTL ? 'pr-4 pl-16' : 'pl-4 pr-16'} text-sm text-white outline-none transition`}
                />

                <div
                  className={`absolute ${isRTL ? 'left-2.5' : 'right-2.5'} top-1/2 -translate-y-1/2 flex items-center gap-1`}
                >
                  {district && (
                    <button
                      type="button"
                      onClick={() => {
                        setDistrict('');
                        setDistrictDropdownOpen(true);
                      }}
                      className="p-1 rounded-lg text-slate-500 hover:text-rose-400 transition cursor-pointer"
                      title={t('acc.clearDistrictTitle')}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDistrictDropdownOpen((prev) => !prev)}
                    className="p-1 rounded-lg text-slate-400 hover:text-cyan-300 transition cursor-pointer"
                    title={t('acc.showDistrictsTitle')}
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
                    {t('acc.districtsDropdownHeader', { city })}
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
                        className={`w-full ${isRTL ? 'text-right' : 'text-left'} px-4 py-2.5 text-xs sm:text-sm transition flex items-center justify-between cursor-pointer ${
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
            <span>{saving ? t('acc.savingBtn') : t('common.save')}</span>
          </button>
        </form>

        <div className="relative z-10 bg-[#0a101d]/75 backdrop-blur-xl border border-white/[0.08] rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm sm:text-base font-black text-white">{t('acc.securityTitle')}</h3>
            <p className="text-xs text-slate-400">{t('acc.securitySub')}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setPasswordModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-slate-800/90 hover:bg-slate-800 border border-white/10 hover:border-cyan-400/40 text-cyan-300 font-extrabold text-xs transition cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>{t('acc.changePasswordBtn')}</span>
            </button>

            <button
              type="button"
              onClick={() => setLogoutConfirmOpen(true)}
              disabled={loggingOut}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-extrabold text-xs transition cursor-pointer disabled:opacity-60"
            >
              <LogOut className="w-4 h-4" />
              <span>{t('nav.signOut')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}