'use client';

import React, { useState } from 'react';
import {
  CreditCard,
  ExternalLink,
  Clock,
  Lock,
  CheckCircle2,
  Copy,
  Check,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export const SHOPIER_SUBSCRIPTION_URL =
  process.env.NEXT_PUBLIC_SHOPIER_PRODUCT_URL || 'https://www.shopier.com/sanad2026/53504496';

interface CourierSubscriptionGateProps {
  profile: {
    id: string;
    full_name?: string | null;
    phone?: string | null;
    approval_status?: string | null;
    trial_ends_at?: string | null;
    subscription_status?: string | null;
  };
  userEmail?: string | null;
  onRefreshStatus?: () => Promise<void> | void;
  children?: React.ReactNode;
}

export default function CourierSubscriptionGate({
  profile,
  userEmail,
  onRefreshStatus,
  children,
}: CourierSubscriptionGateProps) {
  const { t, dir } = useLanguage();
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | null>(null);
  const [checking, setChecking] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const now = Date.now();
  const expiryTime = profile.trial_ends_at ? new Date(profile.trial_ends_at).getTime() : 0;
  const isExpired = !expiryTime || expiryTime <= now;
  const remainingDays = isExpired
    ? 0
    : Math.max(1, Math.ceil((expiryTime - now) / (1000 * 60 * 60 * 24)));

  const isTrial = profile.subscription_status !== 'active';

  function handleCopy(value: string, field: 'email' | 'phone') {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  }

  async function handleRecheck() {
    setChecking(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/shopier/verify-pat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courierId: profile.id,
          email: userEmail || '',
        }),
      });

      const data = await res.json();

      if (data?.activated) {
        if (onRefreshStatus) {
          await onRefreshStatus();
        } else {
          window.location.reload();
        }
        return;
      }

      setStatusMessage(data?.message || data?.error || t('courSub.paymentNotDetected'));

      if (onRefreshStatus) {
        await onRefreshStatus();
      }
    } catch {
      setStatusMessage(t('courSub.serverCheckError'));
    } finally {
      setChecking(false);
    }
  }

  if (isExpired) {
    return (
      <div dir={dir} className="max-w-xl mx-auto my-8 px-4">
        <div className="bg-slate-900/95 backdrop-blur-xl border border-amber-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-extrabold">
              <Lock className="w-3.5 h-3.5" />
              <span>{t('courSub.trialEndedBadge')}</span>
            </span>

            <span
              dir="ltr"
              className="text-xs font-extrabold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-3 py-1 rounded-full"
            >
              {t('courSub.monthlyPriceBadge')}
            </span>
          </div>

          <div className="space-y-2">
            <h2 className="text-xl sm:text-2xl font-black text-white">
              {t('courSub.expiredTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {t('courSub.expiredDesc')}
            </p>
          </div>

          <div className="bg-[#080c14] border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{t('courSub.sameCredentialsNote')}</span>
            </div>

            {userEmail && (
              <div className="flex items-center justify-between gap-2 bg-slate-900/90 px-3.5 py-2.5 rounded-xl border border-slate-800 text-xs">
                <span className="text-slate-400">{t('courSub.emailLabel')}</span>
                <div className="flex items-center gap-2">
                  <span dir="ltr" className="font-mono font-bold text-white">
                    {userEmail}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(userEmail, 'email')}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 transition cursor-pointer"
                    title={t('courSub.copyEmailTitle')}
                  >
                    {copiedField === 'email' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {profile.phone && (
              <div className="flex items-center justify-between gap-2 bg-slate-900/90 px-3.5 py-2.5 rounded-xl border border-slate-800 text-xs">
                <span className="text-slate-400">{t('courSub.phoneLabel')}</span>
                <div className="flex items-center gap-2">
                  <span dir="ltr" className="font-mono font-bold text-white">
                    {profile.phone}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(profile.phone || '', 'phone')}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 transition cursor-pointer"
                    title={t('courSub.copyPhoneTitle')}
                  >
                    {copiedField === 'phone' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {statusMessage && (
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/35 text-amber-200 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{statusMessage}</span>
            </div>
          )}

          <div className="space-y-3">
            <a
              href={SHOPIER_SUBSCRIPTION_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-2xl bg-gradient-to-l from-amber-400 to-orange-400 text-slate-950 font-black text-sm shadow-lg shadow-amber-500/20 hover:opacity-95 transition"
            >
              <CreditCard className="w-5 h-5" />
              <span>{t('courSub.payShopierBtn')}</span>
              <ExternalLink className="w-4 h-4" />
            </a>

            <button
              type="button"
              onClick={handleRecheck}
              disabled={checking}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-extrabold transition disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
              <span>
                {checking ? t('courSub.checkingPaymentBtn') : t('courSub.verifyPaymentBtn')}
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div
        dir={dir}
        className="bg-slate-900/90 border border-cyan-500/30 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
      >
        <div className="flex items-center gap-2.5">
          {isTrial ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 font-extrabold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('courSub.freeTrialBadge')}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-extrabold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{t('courSub.activeSubBadge')}</span>
            </span>
          )}

          <span className="text-slate-300 font-semibold flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span>
              {remainingDays === 1
                ? t('courSub.remainingDaySingle', { days: remainingDays })
                : t('courSub.remainingDaysPlural', { days: remainingDays })}
            </span>
          </span>
        </div>

        <a
          href={SHOPIER_SUBSCRIPTION_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold transition"
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>{isTrial ? t('courSub.activateSubBtn') : t('courSub.extendSubBtn')}</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {children}
    </div>
  );
}