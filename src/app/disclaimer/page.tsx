'use client';

import Link from 'next/link';
import {
  ArrowRight,
  AlertCircle,
  Stethoscope,
  PhoneCall,
  Building2,
  ShieldCheck,
  Scale,
  ArrowLeft,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function MedicalDisclaimerPage() {
  const { t, dir, isRTL } = useLanguage();

  const sections = [
    {
      id: 'medical-advice',
      title: t('disclaimer.sec1Title'),
      icon: Stethoscope,
      content: t('disclaimer.sec1Content'),
    },
    {
      id: 'emergency-112',
      title: t('disclaimer.sec2Title'),
      icon: PhoneCall,
      content: t('disclaimer.sec2Content'),
      hasEmergencyAction: true,
    },
    {
      id: 'pharmacy-data',
      title: t('disclaimer.sec3Title'),
      icon: Building2,
      content: t('disclaimer.sec3Content'),
    },
  ];

  return (
    <div dir={dir} className="max-w-4xl mx-auto py-4 sm:py-8 space-y-6 sm:space-y-8">
      {/* شريط التنقل العلوي */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-400 hover:text-cyan-300 transition-colors"
        >
          {isRTL ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
          <span>{t('disclaimer.backHome')}</span>
        </Link>

        <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-[11px] font-extrabold text-amber-300">
          <AlertCircle className="w-3.5 h-3.5" />
          <span>{t('disclaimer.govBadge')}</span>
        </span>
      </div>

      {/* ترويسة الصفحة */}
      <header className="relative rounded-[2rem] bg-gradient-to-br from-[#17121c]/95 via-[#080e1c]/95 to-[#05080f] border border-amber-400/25 p-6 sm:p-9 shadow-[0_25px_70px_rgba(0,0,0,0.6)] overflow-hidden">
        <div
          className={`pointer-events-none absolute -top-24 ${
            isRTL ? '-left-24' : '-right-24'
          } w-72 h-72 rounded-full bg-amber-500/12 blur-3xl`}
        />

        <div className="relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-xs font-extrabold">
            <span>{t('disclaimer.heroBadge')}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-white leading-tight">
            {t('disclaimer.heroTitle1')}{' '}
            <span
              className={`text-transparent bg-clip-text ${
                isRTL ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
              } from-amber-300 via-orange-300 to-rose-400`}
            >
              {t('disclaimer.heroTitle2')}
            </span>
          </h1>

          <p className="text-xs sm:text-sm text-slate-300/90 max-w-2xl leading-relaxed">
            {t('disclaimer.heroDesc')}
          </p>

          {/* أزرار التنقل بين الصفحات القانونية */}
          <div className="pt-2 flex flex-wrap items-center gap-2.5">
            <Link
              href="/privacy"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-slate-300 hover:text-white text-xs font-extrabold transition"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
              <span>{t('disclaimer.tabPrivacy')}</span>
            </Link>
            <Link
              href="/terms"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-slate-300 hover:text-white text-xs font-extrabold transition"
            >
              <Scale className="w-3.5 h-3.5 text-cyan-400" />
              <span>{t('disclaimer.tabTerms')}</span>
            </Link>
            <Link
              href="/disclaimer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/20 border border-amber-400/60 text-amber-200 text-xs font-black"
            >
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{t('disclaimer.tabDisclaimer')}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* البنود التفصيلية في عمود واحد */}
      <div className="space-y-5">
        {sections.map((sec) => {
          const Icon = sec.icon;
          return (
            <section
              key={sec.id}
              id={sec.id}
              className="rounded-[2rem] bg-[#080e1c]/90 backdrop-blur-2xl border border-white/10 p-6 sm:p-8 space-y-3 shadow-xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="text-base sm:text-lg font-black text-white">{sec.title}</h2>
                </div>

                {sec.hasEmergencyAction && (
                  <a
                    href="tel:112"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 text-xs font-black transition"
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-rose-400" />
                    <span>{t('disclaimer.call112Btn')}</span>
                  </a>
                )}
              </div>

              <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed">{sec.content}</p>
            </section>
          );
        })}
      </div>

      {/* شريط العودة إلى الصيدليات المناوبة */}
      <div className="rounded-[2rem] bg-[#080e1c]/90 border border-white/10 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <div className="text-[11px] text-slate-400 font-bold">{t('disclaimer.ctaLabel')}</div>
          <div className="text-sm sm:text-base font-black text-white mt-0.5">
            {t('disclaimer.ctaTitle')}
          </div>
        </div>
        <Link
          href="/pharmacies"
          className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl ${
            isRTL ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
          } from-cyan-400 to-teal-400 text-slate-950 text-xs sm:text-sm font-black hover:brightness-105 transition`}
        >
          <span>{t('disclaimer.ctaBtn')}</span>
          {isRTL ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
        </Link>
      </div>
    </div>
  );
}