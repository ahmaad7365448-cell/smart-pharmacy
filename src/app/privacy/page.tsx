'use client';

import Link from 'next/link';
import {
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Lock,
  EyeOff,
  FileCheck2,
  UserCheck,
  Scale,
  AlertCircle,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function PrivacyPolicyPage() {
  const { t, dir, isRTL } = useLanguage();

  const sections = [
    {
      id: 'collection',
      title: t('privacy.sec1Title'),
      icon: FileCheck2,
      content: (
        <>
          {t('privacy.sec1Part1')}
          <strong className="text-cyan-300 font-extrabold">{t('privacy.sec1Bold1')}</strong>
          {t('privacy.sec1Part2')}
          <strong className="text-cyan-300 font-extrabold">{t('privacy.sec1Bold2')}</strong>
          {t('privacy.sec1Part3')}
          <strong className="text-cyan-300 font-extrabold">{t('privacy.sec1Bold3')}</strong>
          {t('privacy.sec1Part4')}
        </>
      ),
    },
    {
      id: 'encryption',
      title: t('privacy.sec2Title'),
      icon: Lock,
      content: (
        <>
          {t('privacy.sec2Part1')}
          <strong className="text-cyan-300 font-extrabold">{t('privacy.sec2Bold1')}</strong>
          {t('privacy.sec2Part2')}
          <strong className="text-white font-extrabold">{t('privacy.sec2Bold2')}</strong>
          {t('privacy.sec2Part3')}
        </>
      ),
    },
    {
      id: 'no-sharing',
      title: t('privacy.sec3Title'),
      icon: EyeOff,
      content: (
        <>
          {t('privacy.sec3Part1')}
          <strong className="text-cyan-300 font-extrabold">{t('privacy.sec3Bold1')}</strong>
          {t('privacy.sec3Part2')}
        </>
      ),
    },
    {
      id: 'rights',
      title: t('privacy.sec4Title'),
      icon: UserCheck,
      content: (
        <>
          {t('privacy.sec4Part1')}
          <strong className="text-cyan-300 font-extrabold">{t('privacy.sec4Bold1')}</strong>
          {t('privacy.sec4Part2')}
          <strong className="text-white font-extrabold">{t('privacy.sec4Bold2')}</strong>
          {t('privacy.sec4Part3')}
        </>
      ),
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
          <span>{t('privacy.backHome')}</span>
        </Link>

        <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-[11px] font-extrabold text-cyan-300">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{t('privacy.govBadge')}</span>
        </span>
      </div>

      {/* بطاقة التعريف الرئيسية (Hero Card) */}
      <header className="relative rounded-[2rem] bg-gradient-to-br from-[#0c172b]/95 via-[#080e1c]/95 to-[#05080f] border border-cyan-400/25 p-6 sm:p-9 shadow-[0_25px_70px_rgba(0,0,0,0.6)] overflow-hidden">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent absolute top-0 inset-x-0" />
        <div
          className={`pointer-events-none absolute -top-24 ${
            isRTL ? '-left-24' : '-right-24'
          } w-72 h-72 rounded-full bg-cyan-500/15 blur-3xl`}
        />

        <div className="relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 text-xs font-extrabold">
            <span>{t('privacy.heroBadge')}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-white leading-tight">
            {t('privacy.heroTitle1')}{' '}
            <span
              className={`text-transparent bg-clip-text ${
                isRTL ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
              } from-cyan-300 via-teal-300 to-emerald-400`}
            >
              {t('privacy.heroTitle2')}
            </span>
          </h1>

          <p className="text-xs sm:text-sm text-slate-300/90 max-w-2xl leading-relaxed">
            {t('privacy.heroDesc')}
          </p>

          {/* أزرار التنقل المدمجة بين الصفحات القانونية */}
          <div className="pt-2 flex flex-wrap items-center gap-2.5">
            <Link
              href="/privacy"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500/20 border border-cyan-400/60 text-cyan-200 text-xs font-black shadow-[0_0_20px_rgba(34,211,238,0.15)]"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t('privacy.tabPrivacy')}</span>
            </Link>
            <Link
              href="/terms"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-emerald-500/10 border border-white/10 hover:border-emerald-400/40 text-slate-300 hover:text-emerald-200 text-xs font-extrabold transition"
            >
              <Scale className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('privacy.tabTerms')}</span>
            </Link>
            <Link
              href="/disclaimer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-amber-500/10 border border-white/10 hover:border-amber-400/40 text-slate-300 hover:text-amber-200 text-xs font-extrabold transition"
            >
              <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
              <span>{t('privacy.tabDisclaimer')}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* البنود التفصيلية */}
      <div className="space-y-5">
        {sections.map((sec) => {
          const Icon = sec.icon;
          return (
            <section
              key={sec.id}
              id={sec.id}
              className="rounded-[2rem] bg-[#080e1c]/90 backdrop-blur-2xl border border-white/10 hover:border-cyan-400/25 p-6 sm:p-8 space-y-3 shadow-xl transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-base sm:text-lg font-black text-white">{sec.title}</h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed">{sec.content}</p>
            </section>
          );
        })}
      </div>

      {/* شريط الانتقال السفلي */}
      <div className="rounded-[2rem] bg-[#080e1c]/90 border border-white/10 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <div className="text-[11px] text-slate-400 font-bold">{t('privacy.nextDocLabel')}</div>
          <div className="text-sm sm:text-base font-black text-white mt-0.5">
            {t('privacy.nextDocTitle')}
          </div>
        </div>
        <Link
          href="/terms"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-400/35 text-xs sm:text-sm font-black text-emerald-300 transition"
        >
          <span>{t('privacy.nextDocBtn')}</span>
          {isRTL ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
        </Link>
      </div>
    </div>
  );
}