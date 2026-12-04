'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ShieldCheck,
  Scale,
  AlertCircle,
  Sparkles,
  PhoneCall,
  ArrowUpLeft,
  ArrowUpRight,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function Footer() {
  const pathname = usePathname();
  const { dir, isRTL, t } = useLanguage();

  // إخفاء التذييل العام بالكامل في صفحات الإدارة
  if (pathname?.startsWith('/admin')) {
    return null;
  }

  const platformLinks = [
    { href: '/', label: t('footer.linkHome') },
    { href: '/pharmacies', label: t('footer.linkPharmacies') },
    { href: '/services', label: t('footer.linkServices') },
    { href: '/about', label: t('footer.linkAbout') },
  ];

  const legalLinks = [
    { href: '/privacy', label: t('footer.linkPrivacy'), icon: ShieldCheck },
    { href: '/terms', label: t('footer.linkTerms'), icon: Scale },
    { href: '/disclaimer', label: t('footer.linkDisclaimer'), icon: AlertCircle },
  ];

  const CornerArrow = isRTL ? ArrowUpLeft : ArrowUpRight;

  return (
    <footer
      dir={dir}
      className="relative mt-20 border-t border-white/10 bg-[#050912]/95 backdrop-blur-2xl pb-24 lg:pb-0"
    >
      <div className="h-px w-full bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-8 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* الهوية والرسالة */}
          <div className="lg:col-span-5 space-y-4">
            <Link href="/" className="inline-flex items-center gap-3.5 group">
              <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-cyan-300/40 overflow-hidden shadow-[0_10px_28px_rgba(34,211,238,0.18)] shrink-0">
                <img
                  src="/images/logo.jpg"
                  alt={t('footer.logoAlt')}
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <div className="text-base sm:text-lg font-black text-white flex items-center gap-1.5">
                  <span>{t('brand.name')}</span>
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                </div>
                <div
                  dir="ltr"
                  className={`text-[10px] font-extrabold tracking-[0.2em] text-transparent bg-clip-text ${
                    isRTL ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
                  } from-cyan-300 to-teal-400 uppercase`}
                >
                  SMART PHARMACY • TÜRKİYE
                </div>
              </div>
            </Link>

            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-md">
              {t('footer.desc')}
            </p>

            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/25 text-[11px] font-extrabold text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{t('footer.statusBadge')}</span>
            </div>
          </div>

          {/* روابط المنصة */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-xs font-black text-white tracking-wider uppercase">
              {t('footer.platformTitle')}
            </h3>
            <ul className="space-y-3 text-xs sm:text-sm">
              {platformLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-slate-400 hover:text-cyan-300 font-semibold transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* المركز القانوني والحوكمة */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-xs font-black text-white tracking-wider uppercase">
              {t('footer.legalTitle')}
            </h3>
            <ul className="space-y-3 text-xs sm:text-sm">
              {legalLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-2 text-slate-400 hover:text-cyan-300 font-semibold transition-colors"
                    >
                      <Icon className="w-3.5 h-3.5 text-cyan-400/75 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* الدعم والطوارئ */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-xs font-black text-white tracking-wider uppercase">
              {t('footer.supportTitle')}
            </h3>
            <div className="space-y-2.5">
              <Link
                href="/contact"
                className="w-full inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 text-xs font-extrabold transition"
              >
                <span>{t('footer.contactBtn')}</span>
                <CornerArrow className="w-3.5 h-3.5" />
              </Link>

              <a
                href="tel:112"
                className="w-full inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/30 text-rose-200 text-xs font-extrabold transition"
              >
                <span className="inline-flex items-center gap-1.5">
                  <PhoneCall className="w-3.5 h-3.5 text-rose-400" />
                  <span>{t('footer.emergencyBtn')}</span>
                </span>
                <span dir="ltr" className="font-black text-rose-300">
                  112
                </span>
              </a>
            </div>
          </div>
        </div>

        {/* سطر حقوق الملكية */}
        <div className="border-t border-white/10 pt-6 text-center">
          <p className="text-xs text-slate-400 font-medium">
            © {new Date().getFullYear()}{' '}
            <strong className="text-white font-black">{t('brand.name')}</strong> (Smart Pharmacy).{' '}
            {t('footer.rightsReserved')}
          </p>
        </div>
      </div>
    </footer>
  );
}