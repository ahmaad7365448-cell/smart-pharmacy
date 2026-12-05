'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  ChevronRight,
  Activity,
  MapPin,
  HeartPulse,
  Hourglass,
  Globe,
  Check,
} from 'lucide-react';
import { useUserRole } from '@/lib/useUserRole';
import { getSupabaseBrowserClient } from '@/lib/supabaseBrowser';
import { Language, useLanguage } from '@/context/LanguageContext';

const LANG_OPTIONS: { code: Language; label: string; short: string }[] = [
  { code: 'ar', label: 'العربية', short: 'عربي' },
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'tr', label: 'Türkçe', short: 'TR' },
];

function BrandLogo({ sizeClass = 'w-9 h-9 sm:w-11 sm:h-11' }: { sizeClass?: string }) {
  return (
    <div
      className={`relative ${sizeClass} rounded-2xl overflow-hidden bg-gradient-to-br from-cyan-400/25 via-teal-500/20 to-[#071322] border border-cyan-400/50 flex items-center justify-center shadow-[0_0_25px_rgba(34,211,238,0.32)] shrink-0`}
    >
      <svg
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-6 h-6 sm:w-8 sm:h-8 drop-shadow-[0_0_8px_rgba(34,211,238,0.65)]"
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
        <path
          d="M24 4L40 12V25C40 34.5 33.2 42.1 24 44.5C14.8 42.1 8 34.5 8 25V12L24 4Z"
          fill="url(#capCyan)"
          fillOpacity="0.16"
          stroke="url(#capCyan)"
          strokeWidth="2"
        />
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

function LanguageDropdown() {
  const { lang, setLang, isRTL, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(e: MouseEvent | TouchEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t('nav.language')}
        aria-expanded={open}
        aria-haspopup="listbox"
        title={t('nav.language')}
        className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
          open
            ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200 shadow-[0_0_18px_rgba(34,211,238,0.28)]'
            : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/15 hover:border-cyan-400/45 text-cyan-300'
        }`}
      >
        <Globe className="w-4 h-4" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t('nav.language')}
          className={`absolute top-full mt-2 ${
            isRTL ? 'left-0' : 'right-0'
          } z-[90] min-w-[148px] rounded-2xl bg-[#091224]/98 backdrop-blur-2xl border border-cyan-400/35 shadow-[0_20px_50px_rgba(0,0,0,0.88)] p-1.5 flex flex-col gap-1`}
        >
          {LANG_OPTIONS.map((opt) => {
            const active = lang === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  setLang(opt.code);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-cyan-400 to-teal-400 text-slate-950 shadow-sm'
                    : 'text-slate-200 hover:text-white hover:bg-white/[0.08]'
                }`}
              >
                <span>{opt.label}</span>
                {active && <Check className="w-3.5 h-3.5 stroke-[2.75] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function DrawerLanguageSwitcher() {
  const { lang, setLang } = useLanguage();

  return (
    <div
      dir="ltr"
      className="inline-flex items-center gap-1 rounded-xl bg-white/[0.04] border border-white/10 p-0.5 shrink-0"
    >
      {LANG_OPTIONS.map((opt) => {
        const active = lang === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => setLang(opt.code)}
            className={`px-2 py-1 text-[11px] rounded-lg font-black transition cursor-pointer ${
              active
                ? 'bg-gradient-to-r from-cyan-400 to-teal-400 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            {opt.short}
          </button>
        );
      })}
    </div>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const { user, role, loading } = useUserRole();
  const { dir, isRTL, t } = useLanguage();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [courierApproval, setCourierApproval] = useState<string>('pending');

  const normalizedRole = String(role || 'guest').toLowerCase();
  const isLoggedIn = !loading && Boolean(user);
  const isAdmin = normalizedRole === 'admin' || normalizedRole === 'super_admin';
  const isCourier = normalizedRole === 'courier';

  useEffect(() => {
    if (!isLoggedIn || !isCourier || !user?.id) {
      setCourierApproval('approved');
      return;
    }

    const fallback = String(user.approvalStatus || 'pending').toLowerCase();
    setCourierApproval(fallback === 'approved' ? 'approved' : 'pending');

    let cancelled = false;
    supabase
      .from('profiles')
      .select('approval_status, verification_status, courier_status')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled || !data) return;
        const raw = String(
          data.approval_status || data.verification_status || data.courier_status || 'pending'
        )
          .trim()
          .toLowerCase();
        setCourierApproval(
          raw === 'approved' || raw === 'active' || raw === 'verified' ? 'approved' : raw
        );
      });

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, isCourier, user, supabase]);

  const isApprovedCourier = isCourier && courierApproval === 'approved';
  const isPendingCourier = isCourier && !isAdmin && !isApprovedCourier;

  const homeHref = !isLoggedIn ? '/' : isAdmin ? '/admin' : '/hub';

  const smartOrderHref = !isLoggedIn
    ? `/login?redirectTo=${encodeURIComponent('/requests')}`
    : isPendingCourier
      ? '/account'
      : '/requests';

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
    } finally {
      setLoggingOut(false);
    }
  }

  const exploreLinks = [
    {
      href: homeHref,
      label: t('nav.home'),
      subtitle: isLoggedIn ? t('nav.homeSubAuth') : t('nav.homeSubGuest'),
      icon: Home,
    },
    {
      href: '/pharmacies',
      label: t('nav.pharmacies'),
      subtitle: t('nav.pharmaciesSub'),
      icon: Building2,
      badge: '24/7',
    },
    {
      href: '/services',
      label: t('nav.services'),
      subtitle: t('nav.servicesSub'),
      icon: Layers,
    },
    {
      href: '/about',
      label: t('nav.about'),
      subtitle: t('nav.aboutSub'),
      icon: Info,
    },
    {
      href: '/contact',
      label: t('nav.contact'),
      subtitle: t('nav.contactSub'),
      icon: Phone,
    },
  ];

  const portalLinks = useMemo(() => {
    if (isAdmin) {
      return [
        {
          href: '/admin',
          label: t('nav.adminDashboard'),
          subtitle: t('nav.adminDashboardSub'),
          icon: ShieldCheck,
          accent: 'text-amber-300',
        },
        {
          href: '/requests',
          label: t('nav.adminRequests'),
          subtitle: t('nav.adminRequestsSub'),
          icon: ClipboardList,
          accent: 'text-cyan-300',
        },
        {
          href: '/messages',
          label: t('nav.messagesCenter'),
          subtitle: t('nav.messagesCenterSub'),
          icon: MessageSquare,
          accent: 'text-teal-300',
        },
      ];
    }

    if (isApprovedCourier) {
      return [
        {
          href: '/messages',
          label: t('nav.courierMessages'),
          subtitle: t('nav.courierMessagesSub'),
          icon: MessageSquare,
          accent: 'text-emerald-300',
        },
        {
          href: '/account',
          label: t('nav.courierAccount'),
          subtitle: t('nav.courierAccountSub'),
          icon: User,
          accent: 'text-teal-300',
        },
      ];
    }

    if (isPendingCourier) {
      return [
        {
          href: '/account',
          label: t('nav.pendingAccount'),
          subtitle: t('nav.pendingAccountSub'),
          icon: Hourglass,
          accent: 'text-amber-300',
        },
      ];
    }

    if (isLoggedIn) {
      return [
        {
          href: '/messages',
          label: t('nav.patientMessages'),
          subtitle: t('nav.patientMessagesSub'),
          icon: MessageSquare,
          accent: 'text-emerald-300',
        },
        {
          href: '/account',
          label: t('nav.patientAccount'),
          subtitle: t('nav.patientAccountSub'),
          icon: User,
          accent: 'text-teal-300',
        },
      ];
    }

    return [
      {
        href: '/auth/courier',
        label: t('nav.joinCourier'),
        subtitle: t('nav.joinCourierSub'),
        icon: Truck,
        accent: 'text-emerald-300',
      },
    ];
  }, [isAdmin, isApprovedCourier, isPendingCourier, isLoggedIn, t]);

  const roleBadgeLabel = isAdmin
    ? t('nav.roleAdmin')
    : isApprovedCourier
      ? t('nav.roleCourierApproved')
      : isPendingCourier
        ? t('nav.roleCourierPending')
        : t('nav.rolePatient');

  const exactAccountName = (user?.fullName || '').trim();

  const userInitials = useMemo(() => {
    if (!exactAccountName) return 'U';
    const words = exactAccountName.split(/\s+/).filter(Boolean);
    return words
      .slice(0, 2)
      .map((part) => Array.from(part)[0] || '')
      .join('');
  }, [exactAccountName]);

  const ForwardChevron = isRTL ? ChevronLeft : ChevronRight;

  return (
    <>
      <header
        dir={dir}
        className="sticky top-0 z-50 w-full max-w-full bg-[#05080f]/85 backdrop-blur-2xl border-b border-white/[0.08] shadow-[0_10px_35px_rgba(0,0,0,0.55)]"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-1.5 sm:gap-2 min-w-0">
          <Link href={homeHref} className="flex items-center gap-2 sm:gap-2.5 group shrink-0">
            <div className="relative group-hover:scale-105 transition-transform">
              <BrandLogo />
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#05080f]" />
            </div>
            <div className="leading-tight">
              <div className="text-[13px] sm:text-base font-black text-white tracking-tight whitespace-nowrap group-hover:text-cyan-200 transition-colors">
                {t('brand.name')}
              </div>
              <div
                dir="ltr"
                className="text-[8px] sm:text-[10px] font-black tracking-[0.12em] sm:tracking-[0.18em] text-cyan-400 uppercase whitespace-nowrap"
              >
                SMART PHARMACY 3D
              </div>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1 bg-white/[0.03] border border-white/[0.07] rounded-2xl p-1.5">
            {exploreLinks.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href + item.label}
                  href={item.href}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-extrabold transition ${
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

          <div className="hidden lg:flex items-center gap-2">
            <LanguageDropdown />

            {!isAdmin && (
              <Link
                href={smartOrderHref}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-black transition ${
                  isPendingCourier
                    ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/40 text-amber-200'
                    : 'bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-400/40 text-cyan-200'
                }`}
              >
                {isPendingCourier ? (
                  <>
                    <Hourglass className="w-3.5 h-3.5 text-amber-300" />
                    <span>{t('nav.pendingBtn')}</span>
                  </>
                ) : (
                  <>
                    <Pill className="w-3.5 h-3.5 text-cyan-300" />
                    <span>
                      {isApprovedCourier ? t('nav.deliveryDashboard') : t('nav.orderMedicine')}
                    </span>
                  </>
                )}
              </Link>
            )}

            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-amber-200 text-xs font-black transition"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                <span>{t('nav.adminDashboardShort')}</span>
              </Link>
            )}

            {isLoggedIn ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/account"
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs font-extrabold text-white transition"
                >
                  <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-cyan-400 to-teal-400 text-slate-950 font-black text-[11px] flex items-center justify-center shrink-0 overflow-hidden">
                    {userInitials}
                  </span>
                  <span className="max-w-[120px] truncate leading-normal">
                    {exactAccountName || t('nav.myAccount')}
                  </span>
                </Link>

                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={handleSignOut}
                  title={t('nav.signOut')}
                  className="p-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-l from-cyan-400 to-teal-400 hover:opacity-95 text-slate-950 text-xs font-black shadow-lg shadow-cyan-500/20 transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{t('nav.loginRegister')}</span>
              </Link>
            )}
          </div>

          <div className="flex lg:hidden items-center gap-1.5 min-w-0 shrink">
            <LanguageDropdown />

            {isLoggedIn ? (
              <Link
                href={isAdmin ? '/admin' : '/account'}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-cyan-400/35 text-xs font-extrabold text-cyan-200 min-w-0 overflow-hidden"
              >
                <span className="w-5 h-5 rounded-md bg-gradient-to-br from-cyan-400 to-teal-400 text-slate-950 font-black text-[10px] flex items-center justify-center shrink-0 overflow-hidden">
                  {userInitials}
                </span>
                <span className="max-w-[68px] sm:max-w-[96px] truncate block leading-normal">
                  {isAdmin ? t('nav.adminTabShort') : exactAccountName || t('nav.myAccount')}
                </span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-gradient-to-l from-cyan-400 to-teal-400 text-slate-950 text-[11px] font-black shadow-md shadow-cyan-500/20 shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{t('nav.signIn')}</span>
              </Link>
            )}

            <button
              type="button"
              aria-label={mobileMenuOpen ? t('nav.close') : t('nav.menu')}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className={`relative w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-all duration-300 cursor-pointer ${
                mobileMenuOpen
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.25)]'
                  : 'bg-[#0b1324]/95 hover:bg-slate-800/90 border-white/15 hover:border-cyan-400/45 text-white'
              }`}
            >
              <div className="w-4 h-3.5 flex flex-col justify-between items-end shrink-0">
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
            </button>
          </div>
        </div>
      </header>

      <div
        dir={dir}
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
          className={`relative ${
            isRTL ? 'mr-auto border-r' : 'ml-auto border-l'
          } h-full w-full sm:max-w-md bg-gradient-to-b from-[#091122] via-[#060b16] to-[#04070e] border-cyan-400/25 shadow-[0_0_80px_rgba(0,0,0,0.9)] flex flex-col transition-transform duration-300 ease-out ${
            mobileMenuOpen
              ? 'translate-x-0'
              : isRTL
                ? 'translate-x-full'
                : '-translate-x-full'
          }`}
        >
          <div className="px-5 py-4 bg-[#05080f]/95 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
            <Link
              href={homeHref}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3"
            >
              <BrandLogo sizeClass="w-10 h-10" />
              <div>
                <div className="text-sm font-black text-white">{t('brand.name')}</div>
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
                aria-label={t('nav.close')}
                className="w-9 h-9 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-white/10 text-slate-200 hover:text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10">
              <span className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-300">
                <Globe className="w-4 h-4 text-cyan-400" />
                <span>{t('nav.language')}</span>
              </span>
              <DrawerLanguageSwitcher />
            </div>

            {isLoggedIn ? (
              <div className="rounded-3xl bg-gradient-to-br from-cyan-500/15 via-slate-900/90 to-teal-500/10 border border-cyan-400/35 p-4 space-y-3.5 shadow-xl">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-400 to-teal-400 text-slate-950 font-black text-base flex items-center justify-center shrink-0 shadow-lg overflow-hidden">
                      {userInitials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-black text-white truncate leading-normal">
                        {exactAccountName || t('nav.registeredUser')}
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
                        : isApprovedCourier
                          ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                          : isPendingCourier
                            ? 'bg-amber-500/20 border-amber-400/45 text-amber-200'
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
                    <span>{t('nav.accountSettings')}</span>
                  </Link>

                  <button
                    type="button"
                    disabled={loggingOut}
                    onClick={handleSignOut}
                    className="py-2.5 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-xs font-extrabold text-rose-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{loggingOut ? t('nav.signingOut') : t('nav.signOut')}</span>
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
                    <div className="text-sm font-black text-white">{t('nav.welcomeTitle')}</div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      {t('nav.welcomeDesc')}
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
                    <span>{t('nav.signIn')}</span>
                  </Link>

                  <Link
                    href="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-3 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-white/10 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-cyan-300" />
                    <span>{t('nav.newAccount')}</span>
                  </Link>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-[11px] font-black text-slate-400 px-1">{t('nav.sections')}</div>
              <div className="space-y-1.5">
                {exploreLinks.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href + item.label}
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
                      <ForwardChevron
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
                    ? t('nav.portalAdmin')
                    : isCourier
                      ? t('nav.portalCourier')
                      : t('nav.portalPatient')}
                </div>
                <div className="space-y-1.5">
                  {portalLinks.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.href + item.label}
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
                        <ForwardChevron className="w-4 h-4 text-slate-500 shrink-0" />
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            {!isAdmin && (
              <div className="space-y-2.5 pt-1">
                <div className="text-[11px] font-black text-slate-400 px-1">
                  {t('nav.quickActions')}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href={smartOrderHref}
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-3.5 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-teal-500/10 border border-cyan-400/45 hover:border-cyan-300 transition space-y-2"
                  >
                    <div className="w-9 h-9 rounded-xl bg-cyan-400 text-slate-950 flex items-center justify-center shadow-md">
                      {isPendingCourier ? (
                        <Hourglass className="w-4 h-4" />
                      ) : (
                        <Pill className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-black text-white">
                        {isPendingCourier
                          ? t('nav.approvalStatus')
                          : isApprovedCourier
                            ? t('nav.tripsPanel')
                            : t('nav.orderNow')}
                      </div>
                      <div className="text-[10px] text-cyan-200/80 mt-0.5">
                        {isPendingCourier
                          ? t('nav.pendingBtn')
                          : isApprovedCourier
                            ? t('nav.tripsSub')
                            : t('nav.orderNowSub')}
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
                      <div className="text-xs font-black text-white">{t('nav.dutyPharmacy')}</div>
                      <div className="text-[10px] text-emerald-300/85 mt-0.5">
                        {t('nav.dutyPharmacySub')}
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
              <span>{t('nav.systemOnline')}</span>
            </span>
            <span className="inline-flex items-center gap-1 font-bold text-slate-400">
              <HeartPulse className="w-3.5 h-3.5 text-cyan-400" />
              <span>{t('nav.provinces81')}</span>
            </span>
          </div>
        </aside>
      </div>

      <nav
        dir={dir}
        aria-hidden={mobileMenuOpen}
        className={`lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#060b16]/92 backdrop-blur-2xl border-t border-white/10 px-2 py-1.5 shadow-[0_-10px_30px_rgba(0,0,0,0.65)] transition-all duration-300 ${
          mobileMenuOpen
            ? 'translate-y-full opacity-0 pointer-events-none'
            : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          {[
            { href: homeHref, label: t('nav.home'), icon: Home },
            { href: '/pharmacies', label: t('nav.pharmaciesShort'), icon: Building2 },
            {
              href: smartOrderHref,
              label: isAdmin
                ? t('nav.adminTabShort')
                : isPendingCourier
                  ? t('nav.myAccount')
                  : isApprovedCourier
                    ? t('nav.tripsTab')
                    : t('nav.orderMedicine'),
              icon: isAdmin ? ShieldCheck : Pill,
              overrideHref: isAdmin ? '/admin' : smartOrderHref,
            },
            { href: '/services', label: t('nav.servicesShort'), icon: Layers },
          ].map((tab) => {
            const targetHref = tab.overrideHref || tab.href;
            const Icon = tab.icon;
            const isActive = pathname === targetHref;
            return (
              <Link
                key={targetHref + tab.label}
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