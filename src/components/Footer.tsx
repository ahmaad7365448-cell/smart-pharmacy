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
} from 'lucide-react';

const PLATFORM_LINKS = [
  { href: '/', label: 'الرئيسية' },
  { href: '/pharmacies', label: 'الصيدليات المناوبة' },
  { href: '/services', label: 'خدماتنا وآلية العمل' },
  { href: '/about', label: 'نبذة عن المنصة' },
];

const LEGAL_LINKS = [
  { href: '/privacy', label: 'سياسة الخصوصية', icon: ShieldCheck },
  { href: '/terms', label: 'الشروط وحقوق الملكية', icon: Scale },
  { href: '/disclaimer', label: 'إخلاء المسؤولية الطبية', icon: AlertCircle },
];

export default function Footer() {
  const pathname = usePathname();

  // إخفاء التذييل العام بالكامل في صفحات الإدارة
  if (pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <footer
      dir="rtl"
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
                  alt="شعار صيدليتي الذكية"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <div className="text-base sm:text-lg font-black text-white flex items-center gap-1.5">
                  <span>صيدليتي الذكية</span>
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                </div>
                <div className="text-[10px] font-extrabold tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-l from-cyan-300 to-teal-400 uppercase">
                  SMART PHARMACY • TÜRKİYE
                </div>
              </div>
            </Link>

            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-md">
              منصة رقمية متكاملة للبحث الفوري عن الصيدليات المناوبة في 81 ولاية تركية وتنسيق
              توصيل الأدوية وفق أعلى معايير الأمان والخصوصية الطبية.
            </p>

            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/25 text-[11px] font-extrabold text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>جميع الأنظمة تعمل بكفاءة • 24/7</span>
            </div>
          </div>

          {/* روابط المنصة */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-xs font-black text-white tracking-wider uppercase">المنصة</h3>
            <ul className="space-y-3 text-xs sm:text-sm">
              {PLATFORM_LINKS.map((item) => (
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
              الخصوصية والحوكمة
            </h3>
            <ul className="space-y-3 text-xs sm:text-sm">
              {LEGAL_LINKS.map((item) => {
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
              الدعم والطوارئ
            </h3>
            <div className="space-y-2.5">
              <Link
                href="/contact"
                className="w-full inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 text-xs font-extrabold transition"
              >
                <span>تواصل معنا</span>
                <ArrowUpLeft className="w-3.5 h-3.5" />
              </Link>

              <a
                href="tel:112"
                className="w-full inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/30 text-rose-200 text-xs font-extrabold transition"
              >
                <span className="inline-flex items-center gap-1.5">
                  <PhoneCall className="w-3.5 h-3.5 text-rose-400" />
                  <span>طوارئ الإسعاف</span>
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
            <strong className="text-white font-black">صيدليتي الذكية</strong> (Smart Pharmacy).
            جميع الحقوق محفوظة.
          </p>
        </div>
      </div>
    </footer>
  );
}