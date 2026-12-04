'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createBrowserClient } from '@supabase/ssr';
import {
  Bike,
  Car,
  IdCard,
  Upload,
  CheckCircle2,
  Clock,
  XCircle,
  Loader2,
  ShieldCheck,
  CreditCard,
  ExternalLink,
  AlertTriangle,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

const SHOPIER_SUBSCRIPTION_URL =
  process.env.NEXT_PUBLIC_SHOPIER_PRODUCT_URL || 'https://www.shopier.com/sanad2026/53504496';

const PRIMARY_ADMIN_EMAIL = 'aborame5230200@icloud.com';

function getSupabaseBrowser() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    '';
  return createBrowserClient(url, key);
}

async function compressDocumentImage(file: File, maxDimension = 1280): Promise<Blob> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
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
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob((blob) => resolve(blob || file), 'image/jpeg', 0.85);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

export default function CourierAuthPage() {
  const router = useRouter();
  const { t, dir, isRTL } = useLanguage();
  const supabase = useMemo(() => getSupabaseBrowser(), []);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string>('');
  const [profile, setProfile] = useState<any>(null);

  // حقول نموذج التوثيق
  const [fullName, setFullName] = useState('');
  const [kimlikNumber, setKimlikNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Bursa');
  const [district, setDistrict] = useState('');
  const [vehicleType, setVehicleType] = useState<'motorcycle' | 'car' | 'bicycle'>('motorcycle');
  const [idFile, setIdFile] = useState<File | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadCourierState = useCallback(async () => {
    setLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const user = session?.user;
      if (!user) {
        router.replace('/login');
        return;
      }

      const { data: p } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      // عزل الأدوار: منع المريض أو الإدارة من الدخول لبوابة المندوبين
      const normalizedEmail = (user.email || '').trim().toLowerCase();
      const rawRole = String(p?.role || user.user_metadata?.role || 'patient').toLowerCase();

      if (normalizedEmail === PRIMARY_ADMIN_EMAIL || rawRole === 'admin') {
        router.replace('/admin');
        return;
      }

      if (rawRole !== 'courier') {
        router.replace('/');
        return;
      }

      setUserId(user.id);
      setUserEmail(user.email || '');
      setProfile(p);

      if (p) {
        if (p.full_name) setFullName(p.full_name);
        if (p.kimlik_number) setKimlikNumber(p.kimlik_number);
        if (p.phone) setPhone(p.phone);
        if (p.city) setCity(p.city);
        if (p.district) setDistrict(p.district);
        if (p.vehicle_type) setVehicleType(p.vehicle_type);
      }
    } finally {
      setLoading(false);
    }
  }, [router, supabase]);

  useEffect(() => {
    loadCourierState();
  }, [loadCourierState]);

  async function handleSubmitVerification(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!userId) return;

    const cleanName = fullName.trim();
    const cleanKimlik = kimlikNumber.replace(/\D/g, '');
    const cleanPhone = phone.trim();

    if (cleanName.split(/\s+/).length < 2) {
      setErrorMsg(t('courAuth.errFullName'));
      return;
    }

    if (cleanKimlik.length !== 11) {
      setErrorMsg(t('courAuth.errKimlikLength'));
      return;
    }

    if (!cleanPhone || !district.trim()) {
      setErrorMsg(t('courAuth.errPhoneDistrict'));
      return;
    }

    if (!idFile && !profile?.id_document_url) {
      setErrorMsg(t('courAuth.errIdFileRequired'));
      return;
    }

    setSubmitting(true);
    try {
      let uploadedPath = profile?.id_document_url || '';

      if (idFile) {
        const compressed = await compressDocumentImage(idFile, 1280);
        const filePath = `${userId}/kimlik-${Date.now()}.jpg`;

        const { error: uploadError } = await supabase.storage
          .from('courier-docs')
          .upload(filePath, compressed, { contentType: 'image/jpeg', upsert: true });

        if (uploadError) {
          setErrorMsg(t('courAuth.errUploadFailed', { message: uploadError.message }));
          return;
        }
        uploadedPath = filePath;
      }

      const { error: updateError } = await supabase.from('profiles').upsert({
        id: userId,
        role: 'courier',
        full_name: cleanName,
        kimlik_number: cleanKimlik,
        phone: cleanPhone,
        city: city.trim() || 'Bursa',
        district: district.trim(),
        vehicle_type: vehicleType,
        id_document_url: uploadedPath,
        approval_status: 'pending',
        rejection_reason: null,
      });

      if (updateError) {
        setErrorMsg(t('courAuth.errSaveFailed', { message: updateError.message }));
        return;
      }

      setSuccessMsg(t('courAuth.successSubmitted'));
      await loadCourierState();
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div
        dir={dir}
        className="min-h-[65vh] flex flex-col items-center justify-center gap-3 text-cyan-300"
      >
        <Loader2 className="w-8 h-8 animate-spin" />
        <span className="text-xs font-bold text-slate-400">{t('courAuth.loadingState')}</span>
      </div>
    );
  }

  const isApproved = profile?.approval_status === 'approved';
  const isPending = profile?.approval_status === 'pending' && Boolean(profile?.id_document_url);
  const isRejected = profile?.approval_status === 'rejected';

  const now = Date.now();
  const expiryTime = profile?.trial_ends_at ? new Date(profile.trial_ends_at).getTime() : 0;
  const isExpired = isApproved && (!expiryTime || expiryTime <= now);
  const remainingDays =
    isApproved && !isExpired
      ? Math.max(1, Math.ceil((expiryTime - now) / (1000 * 60 * 60 * 24)))
      : 0;

  return (
    <div dir={dir} className="max-w-2xl mx-auto py-8 pb-28 px-4 space-y-6">
      <div
        className={`${
          isRTL ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
        } from-slate-900 via-slate-900 to-cyan-950/50 border border-cyan-500/35 rounded-3xl p-6 shadow-xl space-y-3`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-extrabold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t('courAuth.freeTrialBadge')}</span>
          </span>
          <span className="text-sm font-black text-cyan-300">
            {t('courAuth.monthlyPriceNote')}
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl font-black text-white">{t('courAuth.mainTitle')}</h1>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          {t('courAuth.heroDescPart1')}{' '}
          <strong className="text-emerald-400">{t('courAuth.heroDescHighlight1')}</strong>.{' '}
          {t('courAuth.heroDescPart2')}{' '}
          <strong className="text-amber-300">{t('courAuth.heroDescHighlight2')}</strong>{' '}
          {t('courAuth.heroDescPart3')}
        </p>
      </div>

      {isApproved && (
        <div className="bg-slate-900/90 border border-emerald-500/40 rounded-3xl p-6 space-y-5 shadow-xl">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400 shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-black text-white">{t('courAuth.approvedTitle')}</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {isExpired
                    ? t('courAuth.trialExpiredSubtitle')
                    : remainingDays === 1
                    ? t('courAuth.activeDaysLeftSingular', { days: remainingDays })
                    : t('courAuth.activeDaysLeftPlural', { days: remainingDays })}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-[#080c14] border border-slate-800 rounded-2xl p-4 space-y-2 text-xs text-slate-300">
            <p>
              {t('courAuth.shopierNotePart1')}{' '}
              <strong className="text-cyan-300">Shopier</strong>
              {t('courAuth.shopierNotePart2')}{' '}
              <span dir="ltr" className="font-mono text-amber-300 font-bold">
                {userEmail}
              </span>{' '}
              {t('courAuth.shopierNotePart3')}{' '}
              <span dir="ltr" className="font-mono text-amber-300 font-bold">
                {profile?.phone}
              </span>{' '}
              {t('courAuth.shopierNotePart4')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={SHOPIER_SUBSCRIPTION_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl ${
                isRTL ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
              } from-amber-400 to-orange-400 text-slate-950 text-xs font-black hover:opacity-95 transition`}
            >
              <CreditCard className="w-4 h-4 shrink-0" />
              <span>{t('courAuth.activateRenewBtn')}</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>

            {!isExpired && (
              <Link
                href="/requests"
                className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-emerald-400 text-slate-950 text-xs font-black hover:bg-emerald-300 transition"
              >
                <span>{t('courAuth.goToRequestsBtn')}</span>
                <ArrowLeft className={`w-4 h-4 shrink-0 ${isRTL ? '' : 'rotate-180'}`} />
              </Link>
            )}
          </div>
        </div>
      )}

      {isPending && (
        <div className="bg-slate-900/90 border border-amber-500/40 rounded-3xl p-6 text-center space-y-3">
          <Clock className="w-10 h-10 text-amber-400 mx-auto" />
          <h2 className="text-lg font-black text-white">{t('courAuth.pendingTitle')}</h2>
          <p className="text-xs text-slate-300 leading-relaxed max-w-md mx-auto">
            {t('courAuth.pendingDesc')}
          </p>
        </div>
      )}

      {isRejected && (
        <div className="bg-rose-950/30 border border-rose-500/40 rounded-3xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-rose-300 text-sm font-extrabold">
            <XCircle className="w-5 h-5 shrink-0" />
            <span>{t('courAuth.rejectedTitle')}</span>
          </div>
          <p className="text-xs text-rose-200">
            {t('courAuth.rejectionReasonText', {
              reason: profile?.rejection_reason || t('courAuth.defaultRejectionReason'),
            })}
          </p>
        </div>
      )}

      {!isApproved && !isPending && (
        <form
          onSubmit={handleSubmitVerification}
          className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl"
        >
          <h2 className="text-base font-extrabold text-white">{t('courAuth.formTitle')}</h2>

          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-300">
                {t('courAuth.fullNameLabel')}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t('courAuth.fullNamePlaceholder')}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080c14] border border-slate-800 text-xs text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-300">
                {t('courAuth.kimlikLabel')}
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={11}
                required
                dir="ltr"
                value={kimlikNumber}
                onChange={(e) => setKimlikNumber(e.target.value.replace(/\D/g, '').slice(0, 11))}
                placeholder="99XXXXXXXXX"
                className={`w-full px-3.5 py-2.5 rounded-xl bg-[#080c14] border border-slate-800 text-xs font-mono text-white focus:border-cyan-500 focus:outline-none ${
                  isRTL ? 'text-right' : 'text-left'
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-300">
                {t('courAuth.phoneLabel')}
              </label>
              <input
                type="tel"
                required
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="05XXXXXXXXX"
                className={`w-full px-3.5 py-2.5 rounded-xl bg-[#080c14] border border-slate-800 text-xs text-white focus:border-cyan-500 focus:outline-none ${
                  isRTL ? 'text-right' : 'text-left'
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-300">
                {t('courAuth.cityDistrictLabel')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder={t('courAuth.cityPlaceholder')}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#080c14] border border-slate-800 text-xs text-white focus:border-cyan-500 focus:outline-none"
                />
                <input
                  type="text"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder={t('courAuth.districtPlaceholder')}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#080c14] border border-slate-800 text-xs text-white focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-300">
              {t('courAuth.vehicleLabel')}
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { id: 'motorcycle', label: t('courAuth.vehicleMotorcycle'), icon: Bike },
                { id: 'car', label: t('courAuth.vehicleCar'), icon: Car },
                { id: 'bicycle', label: t('courAuth.vehicleBicycle'), icon: Bike },
              ].map((item) => {
                const Icon = item.icon;
                const active = vehicleType === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setVehicleType(item.id as any)}
                    className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'bg-cyan-500/15 border-cyan-400 text-cyan-300'
                        : 'bg-[#080c14] border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-300">
              {t('courAuth.idImageLabel')}
            </label>
            <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-2xl border-2 border-dashed border-slate-700 hover:border-cyan-500/60 bg-[#080c14] cursor-pointer transition">
              <Upload className="w-6 h-6 text-cyan-400" />
              <span className="text-xs font-bold text-slate-300 text-center">
                {idFile ? idFile.name : t('courAuth.idImageDropzone')}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setIdFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl ${
              isRTL ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
            } from-cyan-400 to-teal-400 text-slate-950 font-black text-sm hover:opacity-95 transition disabled:opacity-60 cursor-pointer`}
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('courAuth.submittingBtn')}</span>
              </>
            ) : (
              <>
                <IdCard className="w-4 h-4" />
                <span>{t('courAuth.submitBtn')}</span>
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}