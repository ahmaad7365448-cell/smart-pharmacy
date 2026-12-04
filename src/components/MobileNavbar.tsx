"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase, getUserWithProfile, ADMIN_EMAIL } from "@/lib/supabase";
import { useLanguage } from "@/context/LanguageContext";
import {
  Pill,
  MapPin,
  ClipboardList,
  MessageSquare,
  Home,
  PhoneCall,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Truck,
  X,
  ChevronLeft,
  UserPlus,
  UserCheck,
  User,
  LogOut,
} from "lucide-react";

export default function MobileNavbar() {
  const { t, dir, isRTL } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    syncUser();

    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      syncUser();
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [pathname]);

  async function syncUser() {
    const { user: currentUser, profile: currentProfile } = await getUserWithProfile();
    setUser(currentUser);
    setProfile(currentProfile);
  }

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setMenuOpen(false);
    router.replace("/");
    router.refresh();
  }

  const isAdmin = user?.email === ADMIN_EMAIL || profile?.is_admin === true;
  const isCourier = profile?.role === "courier";
  const isApprovedCourier = isCourier && profile?.approval_status === "approved";
  const isPendingCourier = isCourier && profile?.approval_status !== "approved";

  const displayName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split("@")[0] ||
    t("nav.myAccount");

  const roleBadge = isAdmin
    ? t("nav.roleAdmin")
    : isApprovedCourier
    ? t("nav.roleApprovedCourier")
    : isPendingCourier
    ? t("nav.rolePendingCourier")
    : t("nav.rolePatient");

  const accountHref = isPendingCourier ? "/auth/courier" : user ? "/account" : "/auth/patient";

  // بناء الروابط ديناميكياً حسب نوع الحساب وصلاحيته
  const navPages = [
    {
      desktopLabel: t("nav.home"),
      mobileLabel: t("nav.homeMobile"),
      href: "/",
      icon: <Home className="w-4 h-4 text-cyan-400 shrink-0" />,
    },
    {
      desktopLabel: t("nav.pharmacies"),
      mobileLabel: t("nav.pharmaciesMobile"),
      href: "/pharmacies",
      icon: <MapPin className="w-4 h-4 text-sky-400 shrink-0" />,
    },
    ...(isPendingCourier
      ? [
          {
            desktopLabel: t("nav.verificationStatus"),
            mobileLabel: t("nav.verificationStatusMobile"),
            href: "/auth/courier",
            icon: <Clock className="w-4 h-4 text-amber-400 shrink-0" />,
          },
        ]
      : user
      ? [
          {
            desktopLabel: isApprovedCourier ? t("nav.deliveryRequests") : t("nav.myRequests"),
            mobileLabel: isApprovedCourier
              ? t("nav.deliveryRequestsMobile")
              : t("nav.myRequestsMobile"),
            href: "/requests",
            icon: isApprovedCourier ? (
              <Truck className="w-4 h-4 text-cyan-400 shrink-0" />
            ) : (
              <ClipboardList className="w-4 h-4 text-indigo-400 shrink-0" />
            ),
          },
          {
            desktopLabel: t("nav.messages"),
            mobileLabel: t("nav.messagesMobile"),
            href: "/messages",
            icon: <MessageSquare className="w-4 h-4 text-teal-400 shrink-0" />,
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            desktopLabel: t("nav.admin"),
            mobileLabel: t("nav.adminMobile"),
            href: "/admin",
            icon: <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />,
          },
        ]
      : []),
    {
      desktopLabel: t("nav.contact"),
      mobileLabel: t("nav.contactMobile"),
      href: "/contact",
      icon: <PhoneCall className="w-4 h-4 text-emerald-400 shrink-0" />,
    },
    {
      desktopLabel: t("nav.privacy"),
      mobileLabel: t("nav.privacyMobile"),
      href: "/privacy",
      icon: <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0" />,
    },
  ];

  // شريط التنقل السفلي للهاتف متكيف حسب الحالة
  const bottomTabs = [
    { label: t("nav.home"), href: "/", icon: Home },
    { label: t("nav.pharmacies"), href: "/pharmacies", icon: MapPin },
    isPendingCourier
      ? { label: t("nav.tabVerification"), href: "/auth/courier", icon: Clock }
      : user
      ? {
          label: isApprovedCourier ? t("nav.tabDelivery") : t("nav.myRequests"),
          href: "/requests",
          icon: isApprovedCourier ? Truck : ClipboardList,
        }
      : { label: t("nav.tabSupport"), href: "/contact", icon: PhoneCall },
    {
      label: user ? t("nav.myAccount") : t("nav.tabLogin"),
      href: accountHref,
      icon: user ? User : UserPlus,
    },
  ];

  return (
    <>
      {/* الشريط العلوي المتجاوب */}
      <header
        dir={dir}
        className="sticky top-0 z-40 border-b border-slate-800/70 bg-[#090d16]/90 backdrop-blur-xl"
      >
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          {/* الشعار */}
          <Link className="flex items-center gap-2.5 group shrink-0" href="/">
            <div className="p-2 bg-gradient-to-tr from-cyan-500/20 to-indigo-500/20 rounded-xl border border-cyan-400/30 group-hover:border-cyan-400/60 transition">
              <Pill className="w-5 h-5 sm:w-6 sm:h-6 text-cyan-400" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-base sm:text-lg tracking-tight whitespace-nowrap bg-gradient-to-l from-white via-slate-200 to-cyan-300 bg-clip-text text-transparent">
                {t("nav.brandName")}
              </span>
              <span
                dir="ltr"
                className="text-[9px] text-slate-400 -mt-1 tracking-wider whitespace-nowrap"
              >
                SMART PHARMACY
              </span>
            </div>
          </Link>

          {/* الوسط: روابط شاشة الكمبيوتر (سطر واحد متناسق) */}
          <nav className="hidden lg:flex items-center gap-1">
            {navPages.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs xl:text-sm font-medium whitespace-nowrap transition ${
                    active
                      ? "bg-slate-800/90 text-cyan-300 border border-slate-700/80"
                      : "text-slate-300 hover:text-cyan-300 hover:bg-slate-800/50"
                  }`}
                >
                  {item.icon}
                  <span>{item.desktopLabel}</span>
                </Link>
              );
            })}
          </nav>

          {/* زر الحساب الموحّد + زر القائمة للهاتف */}
          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <Link
                href={accountHref}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-cyan-500/35 text-xs font-bold text-cyan-200 transition"
              >
                <UserCheck className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="max-w-[100px] sm:max-w-[130px] truncate">{displayName}</span>
              </Link>
            ) : (
              <Link
                href="/auth/patient"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-l from-cyan-500 to-teal-500 text-slate-950 font-extrabold text-xs hover:opacity-95 transition shadow-md shadow-cyan-500/20"
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span>{t("nav.loginRegister")}</span>
              </Link>
            )}

            {/* زر الثلاث شخطات للهاتف والتابلت فقط */}
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={t("nav.menuAriaLabel")}
              aria-expanded={menuOpen}
              className="lg:hidden w-11 h-11 rounded-xl bg-slate-900/95 hover:bg-slate-800 border border-slate-700/90 hover:border-cyan-500/50 flex flex-col items-center justify-center gap-1.5 transition-all active:scale-95"
            >
              <span
                className={`block h-0.5 w-5 rounded-full bg-cyan-300 transition-all duration-300 ${
                  menuOpen ? "translate-y-2 rotate-45" : ""
                }`}
              />
              <span
                className={`block h-0.5 w-5 rounded-full bg-white transition-all duration-300 ${
                  menuOpen ? "opacity-0 scale-0" : "opacity-100"
                }`}
              />
              <span
                className={`block h-0.5 w-5 rounded-full bg-emerald-300 transition-all duration-300 ${
                  menuOpen ? "-translate-y-2 -rotate-45" : ""
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      {/* القائمة الجانبية للهاتف فقط */}
      {menuOpen && (
        <div dir={dir} className="lg:hidden fixed inset-0 z-50 flex justify-end">
          <div
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 bg-[#04070E]/80 backdrop-blur-sm"
          />

          <aside
            className={`relative z-10 w-full max-w-xs sm:max-w-sm h-full bg-[#0A101E] ${
              isRTL ? "border-r" : "border-l"
            } border-slate-800 shadow-2xl flex flex-col justify-between overflow-y-auto`}
          >
            <div className="p-4 space-y-5">
              {/* رأس القائمة */}
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center">
                    <Pill className="w-5 h-5 text-cyan-400" />
                  </div>
                  <span className="text-sm font-extrabold text-white">{t("nav.brandName")}</span>
                </div>

                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label={t("nav.closeAriaLabel")}
                  className="w-9 h-9 rounded-xl bg-slate-800/90 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-slate-700 flex items-center justify-center transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* بطاقة الحساب في القائمة الجانبية */}
              {user ? (
                <Link
                  href={accountHref}
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-900 border border-cyan-500/40"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-300 flex items-center justify-center">
                      <UserCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-white">{displayName}</p>
                      <p className="text-[11px] text-emerald-300">
                        {roleBadge} • {t("nav.manageAccount")}
                      </p>
                    </div>
                  </div>
                  <ChevronLeft
                    className={`w-4 h-4 text-cyan-400 ${isRTL ? "" : "rotate-180"}`}
                  />
                </Link>
              ) : (
                <div className="space-y-2">
                  <Link
                    href="/auth/patient"
                    className="flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-extrabold shadow-lg shadow-cyan-500/20 transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-slate-950/15 flex items-center justify-center">
                        <UserPlus className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-extrabold">{t("nav.patientLoginTitle")}</p>
                        <p className="text-[10px] opacity-80">{t("nav.patientLoginSub")}</p>
                      </div>
                    </div>
                    <ChevronLeft className={`w-4 h-4 ${isRTL ? "" : "rotate-180"}`} />
                  </Link>

                  <Link
                    href="/auth/courier"
                    className="flex items-center justify-between p-3 rounded-2xl bg-slate-900 border border-slate-800 hover:border-cyan-500/40 text-cyan-300 transition"
                  >
                    <div className="flex items-center gap-2.5">
                      <Truck className="w-4 h-4 text-cyan-400" />
                      <span className="text-xs font-bold">{t("nav.courierPortal")}</span>
                    </div>
                    <ChevronLeft
                      className={`w-4 h-4 text-slate-500 ${isRTL ? "" : "rotate-180"}`}
                    />
                  </Link>
                </div>
              )}

              {/* قائمة صفحات الموقع */}
              <div className="space-y-1.5">
                {navPages.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center justify-between p-3.5 rounded-2xl border transition ${
                        active
                          ? "bg-cyan-500/15 border-cyan-500/40 text-white"
                          : "bg-[#0E1628]/85 border-slate-800/80 hover:border-slate-700 text-slate-200"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center">
                          {item.icon}
                        </div>
                        <span className="text-xs font-bold">{item.mobileLabel}</span>
                      </div>
                      <ChevronLeft
                        className={`w-4 h-4 text-slate-500 ${isRTL ? "" : "rotate-180"}`}
                      />
                    </Link>
                  );
                })}
              </div>

              {user && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full flex items-center justify-center gap-2 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20 text-xs font-bold transition"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t("nav.signOut")}</span>
                </button>
              )}
            </div>

            <div className="p-4 border-t border-slate-800/80 text-center text-[10px] text-slate-500">
              {t("nav.copyright")}
            </div>
          </aside>
        </div>
      )}

      {/* شريط التنقل السفلي للهاتف فقط */}
      <nav
        dir={dir}
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#090d16]/95 backdrop-blur-xl border-t border-slate-800/80 px-2 py-1.5"
      >
        <div className="grid grid-cols-4 gap-1">
          {bottomTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold transition ${
                  isActive
                    ? "bg-cyan-500/15 text-cyan-300"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Icon className={`w-4 h-4 mb-0.5 ${isActive ? "text-cyan-400" : ""}`} />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}