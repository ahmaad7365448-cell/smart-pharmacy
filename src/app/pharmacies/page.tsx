"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import {
  MapPin,
  Navigation,
  Search,
  Phone,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ExternalLink,
  ArrowRight,
  ArrowLeft,
  ShoppingBag,
  Building2,
  Filter,
  Sparkles,
  TableProperties,
  Map as MapIcon,
  ShieldCheck,
} from "lucide-react";
import { useUserRole } from "@/lib/useUserRole";
import { useLanguage } from "@/context/LanguageContext";

const DUTY_PHARMACY_HERO_IMAGE = "/images/Smartphone_displ.jpg";

function getBrowserSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    "";
  return createBrowserClient(url, key);
}

interface Pharmacy {
  id: string;
  name: string;
  dist: string;
  address: string;
  phone: string;
  lat: number;
  lng: number;
  distance: number;
  isOpen: boolean;
  verifiedStatus?: string;
}

const TURKEY_CITIES: Record<string, { label: string; districts: string[] }> = {
  Bursa: {
    label: "Bursa - بورصة",
    districts: [
      "الكل", "Osmangazi", "Nilüfer", "Yıldırım", "İnegöl", "Gemlik", "Mudanya",
      "Gürsu", "Kestel", "Karacabey", "Mustafakemalpaşa", "Orhangazi", "İznik", "Yenişehir",
    ],
  },
  İstanbul: {
    label: "İstanbul - إسطنبول",
    districts: [
      "الكل", "Fatih", "Esenyurt", "Başakşehir", "Bağcılar", "Küçükçekmece", "Bahçelievler",
      "Avcılar", "Beylikdüzü", "Kadıköy", "Üsküdar", "Beşiktaş", "Şişli", "Bakırköy",
      "Zeytinburnu", "Gaziosmanpaşa", "Sultangazi", "Ümraniye", "Maltepe", "Pendik",
      "Kartal", "Ataşehir", "Sarıyer", "Beyoğlu", "Eyüpsultan", "Kâğıthane",
    ],
  },
  Ankara: {
    label: "Ankara - أنقرة",
    districts: [
      "الكل", "Çankaya", "Keçiören", "Yenimahalle", "Mamak", "Etimesgut",
      "Sincan", "Altındağ", "Pursaklar", "Gölbaşı",
    ],
  },
  İzmir: {
    label: "İzmir - إزمير",
    districts: [
      "الكل", "Konak", "Karşıyaka", "Bornova", "Buca", "Bayraklı",
      "Çiğli", "Karabağlar", "Gaziemir",
    ],
  },
  Antalya: {
    label: "Antalya - أنطاليا",
    districts: ["الكل", "Muratpaşa", "Kepez", "Konyaaltı", "Alanya", "Manavgat", "Serik", "Kemer"],
  },
  Gaziantep: {
    label: "Gaziantep - غازي عنتاب",
    districts: ["الكل", "Şahinbey", "Şehitkamil", "Nizip", "İslahiye"],
  },
  Hatay: {
    label: "Hatay - هاتاي",
    districts: ["الكل", "Antakya", "İskenderun", "Defne", "Dörtyol", "Kırıkhan", "Samandağ"],
  },
  Mersin: {
    label: "Mersin - مرسين",
    districts: ["الكل", "Yenişehir", "Mezitli", "Toroslar", "Akdeniz", "Tarsus", "Erdemli"],
  },
  Adana: {
    label: "Adana - أضنة",
    districts: ["الكل", "Seyhan", "Çukurova", "Yüreğir", "Sarıçam", "Ceyhan"],
  },
  Konya: {
    label: "Konya - قونية",
    districts: ["الكل", "Selçuklu", "Meram", "Karatay", "Ereğli", "Akşehir"],
  },
  Kocaeli: {
    label: "Kocaeli - قوجة إيلي",
    districts: ["الكل", "İzmit", "Gebze", "Darıca", "Gölcük", "Körfez", "Derince"],
  },
  Sakarya: {
    label: "Sakarya - سكاريا",
    districts: ["الكل", "Adapazarı", "Serdivan", "Erenler", "Hendek", "Akyazı"],
  },
  Samsun: {
    label: "Samsun - سامسون",
    districts: ["الكل", "İlkadım", "Atakum", "Canik", "Bafra", "Çarşamba"],
  },
  Trabzon: {
    label: "Trabzon - طرابزون",
    districts: ["الكل", "Ortahisar", "Akçaabat", "Yomra", "Of"],
  },
  Şanlıurfa: {
    label: "Şanlıurfa - شانلي أورفا",
    districts: ["الكل", "Haliliye", "Eyyübiye", "Karaköprü", "Siverek", "Viranşehir"],
  },
  Kayseri: {
    label: "Kayseri - قيصري",
    districts: ["الكل", "Melikgazi", "Kocasinan", "Talas"],
  },
  Eskişehir: {
    label: "Eskişehir - إسكي شهير",
    districts: ["الكل", "Odunpazarı", "Tepebaşı"],
  },
  Diyarbakır: {
    label: "Diyarbakır - ديار بكر",
    districts: ["الكل", "Bağlar", "Kayapınar", "Yenişehir", "Sur", "Ergani"],
  },
  Muğla: {
    label: "Muğla - موغلا",
    districts: ["الكل", "Menteşe", "Bodrum", "Fethiye", "Marmaris", "Milas"],
  },
  Yalova: {
    label: "Yalova - يالوفا",
    districts: ["الكل", "Merkez", "Çınarcık"],
  },
  Adıyaman: { label: "Adıyaman - أديامان", districts: ["الكل", "Merkez", "Kahta", "Besni"] },
  Afyonkarahisar: { label: "Afyonkarahisar - أفيون قره حصار", districts: ["الكل", "Merkez", "Sandıklı", "Dinar"] },
  Ağrı: { label: "Ağrı - أغري", districts: ["الكل", "Merkez", "Doğubayazıt", "Patnos"] },
  Aksaray: { label: "Aksaray - آق سراي", districts: ["الكل", "Merkez", "Ortaköy"] },
  Amasya: { label: "Amasya - أماسيا", districts: ["الكل", "Merkez", "Merzifon", "Suluova"] },
  Ardahan: { label: "Ardahan - أردهان", districts: ["الكل", "Merkez", "Göle"] },
  Artvin: { label: "Artvin - أرتفين", districts: ["الكل", "Merkez", "Hopa", "Arhavi"] },
  Aydın: { label: "Aydın - أيدن", districts: ["الكل", "Efeler", "Nazilli", "Kuşadası", "Söke", "Didim"] },
  Balıkesir: { label: "Balıkesir - باليكسير", districts: ["الكل", "Altıeylül", "Karesi", "Bandırma", "Edremit", "Ayvalık"] },
  Bartın: { label: "Bartın - بارطن", districts: ["الكل", "Merkez", "Amasra"] },
  Batman: { label: "Batman - بطمان", districts: ["الكل", "Merkez", "Kozluk"] },
  Bayburt: { label: "Bayburt - بايبورت", districts: ["الكل", "Merkez"] },
  Bilecik: { label: "Bilecik - بيله جك", districts: ["الكل", "Merkez", "Bozüyük"] },
  Bingöl: { label: "Bingöl - بينغول", districts: ["الكل", "Merkez", "Genç"] },
  Bitlis: { label: "Bitlis - بتليس", districts: ["الكل", "Merkez", "Tatvan", "Ahlat"] },
  Bolu: { label: "Bolu - بولو", districts: ["الكل", "Merkez", "Gerede"] },
  Burdur: { label: "Burdur - بوردور", districts: ["الكل", "Merkez", "Bucak"] },
  Çanakkale: { label: "Çanakkale - جناق قلعة", districts: ["الكل", "Merkez", "Biga", "Gelibolu"] },
  Çankırı: { label: "Çankırı - جانقري", districts: ["الكل", "Merkez"] },
  Çorum: { label: "Çorum - جوروم", districts: ["الكل", "Merkez", "Sungurlu", "Osmancık"] },
  Denizli: { label: "Denizli - دنيزلي", districts: ["الكل", "Pamukkale", "Merkezefendi", "Çivril"] },
  Düzce: { label: "Düzce - دوزجة", districts: ["الكل", "Merkez", "Akçakoca"] },
  Edirne: { label: "Edirne - أدرنة", districts: ["الكل", "Merkez", "Keşan", "Uzunköprü"] },
  Elazığ: { label: "Elazığ - إلازيغ", districts: ["الكل", "Merkez", "Kovancılar"] },
  Erzincan: { label: "Erzincan - أرزنجان", districts: ["الكل", "Merkez"] },
  Erzurum: { label: "Erzurum - أرضروم", districts: ["الكل", "Yakutiye", "Palandöken", "Aziziye"] },
  Giresun: { label: "Giresun - غيرسون", districts: ["الكل", "Merkez", "Bulancak"] },
  Gümüşhane: { label: "Gümüşhane - غوموش خانة", districts: ["الكل", "Merkez", "Kelkit"] },
  Hakkari: { label: "Hakkari - هكاري", districts: ["الكل", "Merkez", "Yüksekova"] },
  Iğdır: { label: "Iğdır - إغدير", districts: ["الكل", "Merkez"] },
  Isparta: { label: "Isparta - إسبرطة", districts: ["الكل", "Merkez", "Yalvaç"] },
  Kahramanmaraş: { label: "Kahramanmaraş - قهرمان مرعش", districts: ["الكل", "Onikişubat", "Dulkadiroğlu", "Elbistan"] },
  Karabük: { label: "Karabük - كارابوك", districts: ["الكل", "Merkez", "Safranbolu"] },
  Karaman: { label: "Karaman - كارامان", districts: ["الكل", "Merkez"] },
  Kars: { label: "Kars - قارص", districts: ["الكل", "Merkez", "Kağızman"] },
  Kastamonu: { label: "Kastamonu - قسطموني", districts: ["الكل", "Merkez", "Tosya"] },
  Kilis: { label: "Kilis - كليس", districts: ["الكل", "Merkez"] },
  Kırıkkale: { label: "Kırıkkale - قيريق قلعة", districts: ["الكل", "Merkez"] },
  Kırklareli: { label: "Kırklareli - قرقلر إيلي", districts: ["الكل", "Merkez", "Lüleburgaz", "Çorlu"] },
  Kırşehir: { label: "Kırşehir - قرشهر", districts: ["الكل", "Merkez"] },
  Kütahya: { label: "Kütahya - كوتاهيا", districts: ["الكل", "Merkez", "Tavşanlı"] },
  Malatya: { label: "Malatya - ملاطية", districts: ["الكل", "Battalgazi", "Yeşilyurt"] },
  Manisa: { label: "Manisa - مانيسا", districts: ["الكل", "Yunusemre", "Şehzadeler", "Akhisar", "Turgutlu", "Salihli"] },
  Mardin: { label: "Mardin - ماردين", districts: ["الكل", "Artuklu", "Kızıltepe", "Midyat", "Nusaybin"] },
  Muş: { label: "Muş - موش", districts: ["الكل", "Merkez", "Bulanık"] },
  Nevşehir: { label: "Nevşehir - نوشهر", districts: ["الكل", "Merkez", "Ürgüp"] },
  Niğde: { label: "Niğde - نيغدة", districts: ["الكل", "Merkez", "Bor"] },
  Ordu: { label: "Ordu - أوردو", districts: ["الكل", "Altınordu", "Ünye", "Fatsa"] },
  Osmaniye: { label: "Osmaniye - عثمانية", districts: ["الكل", "Merkez", "Kadirli"] },
  Rize: { label: "Rize - ريزا", districts: ["الكل", "Merkez", "Çayeli", "Ardeşen"] },
  Siirt: { label: "Siirt - سعرد", districts: ["الكل", "Merkez", "Kurtalan"] },
  Sinop: { label: "Sinop - سينوب", districts: ["الكل", "Merkez", "Boyabat"] },
  Şırnak: { label: "Şırnak - شرناق", districts: ["الكل", "Merkez", "Cizre", "Silopi"] },
  Sivas: { label: "Sivas - سيواس", districts: ["الكل", "Merkez", "Şarkışla"] },
  Tekirdağ: { label: "Tekirdağ - تكيرداغ", districts: ["الكل", "Süleymanpaşa", "Çorlu", "Çerkezköy", "Kapaklı"] },
  Tokat: { label: "Tokat - توقات", districts: ["الكل", "Merkez", "Turhal", "Erbaa"] },
  Tunceli: { label: "Tunceli - تونجلي", districts: ["الكل", "Merkez"] },
  Uşak: { label: "Uşak - أوشاك", districts: ["الكل", "Merkez"] },
  Van: { label: "Van - وان", districts: ["الكل", "İpekyolu", "Tuşba", "Edremit", "Erciş"] },
  Yozgat: { label: "Yozgat - يوزغات", districts: ["الكل", "Merkez", "Sorgun"] },
  Zonguldak: { label: "Zonguldak - زونغولداك", districts: ["الكل", "Merkez", "Ereğli", "Çaycuma"] },
};

export default function PharmaciesPage() {
  const router = useRouter();
  const supabase = useMemo(() => getBrowserSupabase(), []);
  const { user, loading: authLoading } = useUserRole();
  const { lang, dir, isRTL, t } = useLanguage();

  const [selectedCity, setSelectedCity] = useState("Bursa");
  const [selectedDistrict, setSelectedDistrict] = useState("Osmangazi");
  const [quickFilter, setQuickFilter] = useState("");
  const [viewMode, setViewMode] = useState<"split" | "table">("split");
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  const [selectedPharmacy, setSelectedPharmacy] = useState<Pharmacy | null>(null);
  const [center, setCenter] = useState<{ lat: number; lng: number }>({
    lat: 40.1885,
    lng: 29.061,
  });
  const [loading, setLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [orderingPharmacyId, setOrderingPharmacyId] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const formatVerifiedStatus = useCallback(
    (status?: string) => {
      const translatedCertified = t("pharmacies.certifiedDailyDuty24h");
      const certifiedLabel =
        translatedCertified !== "pharmacies.certifiedDailyDuty24h"
          ? translatedCertified
          : lang === "tr"
          ? "Onaylı Günlük Nöbetçi • 24 Saat Açık"
          : lang === "en"
          ? "Certified Daily On-Duty • Open 24 Hours"
          : "مناوبة اليوم المعتمدة • مفتوحة 24 ساعة";

      if (!status) {
        return lang === "ar" ? t("pharmacies.onDutyOpenNow") : certifiedLabel;
      }

      // إذا كان النص القادم من الـ API بالعربية والمستخدم اختار لغة أخرى
      if (lang !== "ar" && /[\u0600-\u06FF]/.test(status)) {
        return certifiedLabel;
      }

      return status;
    },
    [lang, t]
  );

  const formatPharmacyAddress = useCallback(
    (address?: string) => {
      if (!address) return "";
      if (lang === "ar") return address;

      // استخراج اسم المدينة إذا كان بصيغة "OSMANGAZİ / Bursa - غرفة صيادلة بورصة"
      const slashCityMatch = address.match(/\/\s*([^-\n]+?)\s*-\s*غرفة صيادلة/);
      const cityName = (slashCityMatch?.[1] || selectedCity || "").trim();

      const translatedChamber = t("pharmacies.chamberOfPharmacists", { city: cityName });
      const chamberLabel =
        translatedChamber !== "pharmacies.chamberOfPharmacists"
          ? translatedChamber
          : lang === "tr"
          ? `${cityName} Eczacı Odası`.trim()
          : `${cityName} Chamber of Pharmacists`.trim();

      return address
        .replace(/\s*-\s*غرفة صيادلة\s+[^\n]+$/u, ` - ${chamberLabel}`)
        .replace(/^غرفة صيادلة\s+[^\n]+$/u, chamberLabel);
    },
    [lang, selectedCity, t]
  );

  const fetchPharmaciesByArea = useCallback(
    async (city: string, district: string) => {
      setLoading(true);
      setApiError(null);
      setQuickFilter("");
      try {
        const res = await fetch(
          `/api/pharmacies?city=${encodeURIComponent(city)}&district=${encodeURIComponent(
            district
          )}&lang=${encodeURIComponent(lang)}`
        );
        const data = await res.json();
        if (!res.ok || data.error) {
          setApiError(data.error || t("pharmacies.errFetch"));
          setPharmacies([]);
        } else {
          setPharmacies(data.pharmacies || []);
          if (data.center) setCenter(data.center);
          if (data.pharmacies?.length > 0) {
            setSelectedPharmacy(data.pharmacies[0]);
          } else {
            setSelectedPharmacy(null);
          }
        }
      } catch {
        setApiError(t("pharmacies.errServer"));
      } finally {
        setLoading(false);
      }
    },
    [lang, t]
  );

  useEffect(() => {
    fetchPharmaciesByArea("Bursa", "Osmangazi");
  }, [fetchPharmaciesByArea]);

  function handleGpsSearch() {
    if (!navigator.geolocation) {
      setApiError(t("pharmacies.errGeoUnsupported"));
      return;
    }
    setGpsLoading(true);
    setApiError(null);
    setQuickFilter("");

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setCenter({ lat: latitude, lng: longitude });
        try {
          const res = await fetch(
            `/api/pharmacies?lat=${latitude}&lng=${longitude}&lang=${encodeURIComponent(lang)}`
          );
          const data = await res.json();
          if (!res.ok || data.error) {
            setApiError(data.error || t("pharmacies.errGpsFetch"));
            setPharmacies([]);
          } else {
            setPharmacies(data.pharmacies || []);
            if (data.pharmacies?.length > 0) {
              setSelectedPharmacy(data.pharmacies[0]);
            }
          }
        } catch {
          setApiError(t("pharmacies.errGpsSearch"));
        } finally {
          setGpsLoading(false);
        }
      },
      () => {
        setGpsLoading(false);
        setApiError(t("pharmacies.errGpsPermission"));
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleOrderDelivery(e: React.MouseEvent, ph: Pharmacy) {
    e.preventDefault();
    e.stopPropagation();

    const params = new URLSearchParams();
    if (ph.name) params.set("pharmacy", ph.name);
    if (selectedCity) params.set("city", selectedCity);
    const effectiveDistrict =
      ph.dist || (selectedDistrict === "الكل" ? "" : selectedDistrict);
    if (effectiveDistrict) params.set("district", effectiveDistrict);

    const targetUrl = `/requests?${params.toString()}`;

    if (!authLoading && !user) {
      router.push(`/login?redirectTo=${encodeURIComponent(targetUrl)}`);
      return;
    }

    setOrderingPharmacyId(ph.id);
    try {
      const {
        data: { user: activeUser },
      } = await supabase.auth.getUser();

      if (!activeUser) {
        router.push(`/login?redirectTo=${encodeURIComponent(targetUrl)}`);
        return;
      }

      router.push(targetUrl);
    } finally {
      setOrderingPharmacyId(null);
    }
  }

  const filteredPharmacies = pharmacies.filter((ph) => {
    if (!quickFilter.trim()) return true;
    const q = quickFilter.toLowerCase();
    const localizedAddress = formatPharmacyAddress(ph.address);
    return (
      ph.name?.toLowerCase().includes(q) ||
      ph.address?.toLowerCase().includes(q) ||
      localizedAddress.toLowerCase().includes(q) ||
      ph.dist?.toLowerCase().includes(q)
    );
  });

  const activeLat = selectedPharmacy ? selectedPharmacy.lat : center.lat;
  const activeLng = selectedPharmacy ? selectedPharmacy.lng : center.lng;

  const osmEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${
    activeLng - 0.008
  }%2C${activeLat - 0.006}%2C${activeLng + 0.008}%2C${
    activeLat + 0.006
  }&layer=mapnik&marker=${activeLat}%2C${activeLng}`;

  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  return (
    <div dir={dir} className="space-y-7 perspective-1200">
      {/* شريط التنقل العلوي */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-300 hover:text-cyan-300 transition-colors"
        >
          <BackArrow className="w-4 h-4" />
          <span>{t("common.backHome")}</span>
        </Link>

        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-xs text-emerald-300 font-extrabold shadow-sm">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>{t("pharmacies.liveBadge")}</span>
        </span>
      </div>

      {/* القسم الافتتاحي البصري 3D لدليل الصيدليات المناوبة */}
      <section className="rounded-[2rem] bg-gradient-to-br from-[#0d182d]/90 via-[#080f1e]/95 to-[#05080f] border border-cyan-400/20 p-6 sm:p-8 shadow-2xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 text-[11px] font-extrabold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t("pharmacies.heroBadge")}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white leading-tight">
              {t("pharmacies.heroTitle")}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300/90 max-w-2xl leading-relaxed">
              {t("pharmacies.heroDesc")}
            </p>
          </div>

          <div className="lg:col-span-4">
            <div className="animate-float-3d relative h-40 sm:h-44 rounded-2xl overflow-hidden border border-cyan-400/35 shadow-[0_15px_40px_rgba(34,211,238,0.18)]">
              <img
                src={DUTY_PHARMACY_HERO_IMAGE}
                alt={t("pharmacies.heroImgAlt")}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#05080f] via-[#05080f]/30 to-transparent" />
              <div className="absolute bottom-3 right-3 left-3 flex items-center justify-between text-[11px] font-extrabold text-white">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t("pharmacies.verifiedBadge")}</span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px]">
                  {t("pharmacies.provincesBadge")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* بطاقة البحث */}
      <div className="bg-slate-900/80 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 shadow-2xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
              <MapPin className="w-5 h-5 text-cyan-400 shrink-0" />
              <span>{t("pharmacies.searchTitle")}</span>
            </h2>
            <p className="text-xs text-slate-400">{t("pharmacies.searchSubtitle")}</p>
          </div>

          <button
            type="button"
            onClick={handleGpsSearch}
            disabled={gpsLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-extrabold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/25 disabled:opacity-60 transition-all cursor-pointer"
          >
            {gpsLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Navigation className="w-4 h-4" />
            )}
            <span>{t("pharmacies.gpsBtn")}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              {t("pharmacies.provinceLabel")}
            </label>
            <select
              value={selectedCity}
              onChange={(e) => {
                const newCity = e.target.value;
                setSelectedCity(newCity);
                setSelectedDistrict(TURKEY_CITIES[newCity]?.districts[0] || "الكل");
              }}
              className="w-full bg-[#070c16] border border-slate-800 focus:border-cyan-400 rounded-xl px-3.5 py-3 text-sm text-white outline-none transition cursor-pointer"
            >
              {Object.entries(TURKEY_CITIES).map(([key, val]) => (
                <option key={key} value={key}>
                  {lang === "ar" ? val.label : key}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              {t("pharmacies.districtLabel")}
            </label>
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="w-full bg-[#070c16] border border-slate-800 focus:border-cyan-400 rounded-xl px-3.5 py-3 text-sm text-white outline-none transition cursor-pointer"
            >
              {(TURKEY_CITIES[selectedCity]?.districts || ["الكل"]).map((dist) => (
                <option key={dist} value={dist}>
                  {dist === "الكل" ? t("pharmacies.allDistricts") : dist}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => fetchPharmaciesByArea(selectedCity, selectedDistrict)}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-xl text-sm font-black bg-gradient-to-l from-cyan-400 to-teal-400 text-slate-950 hover:opacity-95 disabled:opacity-60 transition-all shadow-lg shadow-cyan-500/20 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>{t("pharmacies.searchBtn")}</span>
          </button>
        </div>
      </div>

      {apiError && (
        <div className="bg-amber-500/10 backdrop-blur-md border border-amber-500/35 rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-200 space-y-1">
            <p className="font-extrabold">{t("pharmacies.systemAlert")}</p>
            <p>{apiError}</p>
          </div>
        </div>
      )}

      {/* شريط العداد والفلترة السريعة وتبديل الجدول/الخريطة */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-300 font-bold flex items-center gap-2">
          <Building2 className="w-4 h-4 text-cyan-400" />
          <span>
            {t("pharmacies.foundPrefix")}
            <span className="text-cyan-300 font-black">{filteredPharmacies.length}</span>
            {t("pharmacies.foundSuffix")}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          {pharmacies.length > 0 && (
            <div className="relative flex-1 sm:w-64">
              <Filter
                className={`w-3.5 h-3.5 text-slate-500 absolute ${
                  isRTL ? "right-3" : "left-3"
                } top-3`}
              />
              <input
                type="text"
                value={quickFilter}
                onChange={(e) => setQuickFilter(e.target.value)}
                placeholder={t("pharmacies.filterPlaceholder")}
                className={`w-full ${
                  isRTL ? "pr-9 pl-3" : "pl-9 pr-3"
                } py-2 rounded-xl bg-slate-900/90 border border-slate-800 focus:border-cyan-400 text-xs text-white outline-none transition`}
              />
            </div>
          )}

          {/* زر التبديل بين الخريطة التفاعلية والجدول الشامل */}
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-900 border border-white/10">
            <button
              type="button"
              onClick={() => setViewMode("split")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                viewMode === "split"
                  ? "bg-cyan-500/20 text-cyan-300"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>{t("pharmacies.viewSplit")}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                viewMode === "table"
                  ? "bg-cyan-500/20 text-cyan-300"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <TableProperties className="w-3.5 h-3.5" />
              <span>{t("pharmacies.viewTable")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* العرض حسب الوضع المختار: جدول أسطوري أو بطاقات 3D + خريطة حية */}
      {viewMode === "table" ? (
        <div className="rounded-3xl bg-slate-900/75 backdrop-blur-2xl border border-white/10 overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table
              className={`w-full ${
                isRTL ? "text-right" : "text-left"
              } border-collapse min-w-[780px]`}
            >
              <thead>
                <tr className="bg-gradient-to-l from-slate-900 via-[#0c1629] to-slate-900 border-b border-cyan-400/20 text-[11px] font-black text-cyan-300">
                  <th className="py-4 px-5">{t("pharmacies.colName")}</th>
                  <th className="py-4 px-5">{t("pharmacies.colDistrict")}</th>
                  <th className="py-4 px-5">{t("pharmacies.colAddress")}</th>
                  <th className="py-4 px-5">{t("pharmacies.colDistance")}</th>
                  <th className="py-4 px-5">{t("pharmacies.colStatus")}</th>
                  <th className={`py-4 px-5 ${isRTL ? "text-left" : "text-right"}`}>
                    {t("pharmacies.colActions")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-14 text-center">
                      <Loader2 className="w-7 h-7 animate-spin text-cyan-400 mx-auto" />
                    </td>
                  </tr>
                ) : filteredPharmacies.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 font-bold">
                      {t("pharmacies.emptyTable")}
                    </td>
                  </tr>
                ) : (
                  filteredPharmacies.map((ph) => (
                    <tr key={ph.id} className="hover:bg-cyan-500/[0.04] transition-colors">
                      <td className="py-4 px-5 font-black text-sm text-white whitespace-nowrap">
                        {ph.name}
                      </td>
                      <td className="py-4 px-5 text-cyan-300 font-extrabold whitespace-nowrap">
                        {ph.dist ||
                          (selectedDistrict === "الكل"
                            ? t("pharmacies.allDistricts")
                            : selectedDistrict)}
                      </td>
                      <td className="py-4 px-5 text-slate-300 max-w-xs leading-relaxed">
                        {formatPharmacyAddress(ph.address)}
                      </td>
                      <td className="py-4 px-5 whitespace-nowrap">
                        {ph.distance < 900 ? (
                          <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 font-extrabold">
                            {ph.distance < 1
                              ? `${Math.round(ph.distance * 1000)} ${t("pharmacies.unitMeter")}`
                              : `${ph.distance} ${t("pharmacies.unitKm")}`}
                          </span>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </td>
                      <td className="py-4 px-5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-extrabold">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{t("pharmacies.openNow")}</span>
                        </span>
                      </td>
                      <td
                        className={`py-4 px-5 ${
                          isRTL ? "text-left" : "text-right"
                        } whitespace-nowrap`}
                      >
                        <div className="inline-flex items-center gap-2">
                          <a
                            href={`https://www.google.com/maps/dir/?api=1&destination=${ph.lat},${ph.lng}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold transition"
                          >
                            {t("pharmacies.directions")}
                          </a>
                          {ph.phone && (
                            <a
                              href={`tel:${ph.phone}`}
                              className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 font-bold transition"
                            >
                              {t("pharmacies.call")}
                            </a>
                          )}
                          <button
                            type="button"
                            disabled={orderingPharmacyId === ph.id}
                            onClick={(e) => handleOrderDelivery(e, ph)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-l from-cyan-400 to-teal-400 hover:opacity-95 text-slate-950 font-black transition cursor-pointer disabled:opacity-60"
                          >
                            {orderingPharmacyId === ph.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <ShoppingBag className="w-3.5 h-3.5" />
                            )}
                            <span>{t("pharmacies.orderDelivery")}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div
            className={`lg:col-span-5 space-y-3.5 max-h-[570px] overflow-y-auto ${
              isRTL ? "pl-1" : "pr-1"
            }`}
          >
            {loading ? (
              <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-12 text-center space-y-3">
                <Loader2 className="w-8 h-8 animate-spin text-cyan-400 mx-auto" />
                <p className="text-xs text-slate-400">{t("pharmacies.loadingList")}</p>
              </div>
            ) : filteredPharmacies.length === 0 ? (
              <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-10 text-center space-y-2 text-xs text-slate-400">
                <Building2 className="w-8 h-8 text-slate-600 mx-auto" />
                <p>{t("pharmacies.emptyCards")}</p>
              </div>
            ) : (
              filteredPharmacies.map((ph) => {
                const isSelected = selectedPharmacy?.id === ph.id;
                return (
                  <div
                    key={ph.id}
                    onClick={() => setSelectedPharmacy(ph)}
                    className={`card-3d-tilt cursor-pointer rounded-3xl p-4 sm:p-5 border backdrop-blur-xl space-y-3.5 ${
                      isSelected
                        ? "bg-cyan-500/15 border-cyan-400/65 shadow-xl shadow-cyan-950/35"
                        : "bg-slate-900/80 border-white/10 hover:border-cyan-400/35"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{formatVerifiedStatus(ph.verifiedStatus)}</span>
                        </span>
                        <h3 className="text-sm sm:text-base font-black text-white pt-0.5">
                          {ph.name}
                        </h3>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {formatPharmacyAddress(ph.address)}
                        </p>
                      </div>

                      {ph.distance < 900 && (
                        <span className="shrink-0 px-2.5 py-1 rounded-xl text-xs font-extrabold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                          {ph.distance < 1
                            ? `${Math.round(ph.distance * 1000)} ${t("pharmacies.unitMeter")}`
                            : `${ph.distance} ${t("pharmacies.unitKm")}`}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-white/10">
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${ph.lat},${ph.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold bg-slate-800/90 hover:bg-slate-800 text-cyan-300 border border-slate-700/80 transition"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>{t("pharmacies.directions")}</span>
                      </a>

                      <button
                        type="button"
                        disabled={orderingPharmacyId === ph.id}
                        onClick={(e) => handleOrderDelivery(e, ph)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-black bg-gradient-to-l from-cyan-400 to-teal-400 text-slate-950 hover:opacity-95 transition shadow-md shadow-cyan-500/15 cursor-pointer disabled:opacity-60"
                      >
                        {orderingPharmacyId === ph.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ShoppingBag className="w-3.5 h-3.5" />
                        )}
                        <span>{t("pharmacies.orderDelivery")}</span>
                      </button>

                      {ph.phone && (
                        <a
                          href={`tel:${ph.phone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/25 transition"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{t("pharmacies.call")}</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* الخريطة التفاعلية */}
          <div className="lg:col-span-7 bg-slate-900/85 backdrop-blur-2xl border border-cyan-400/25 rounded-3xl overflow-hidden flex flex-col shadow-2xl">
            <div className="px-5 py-3.5 border-b border-white/10 bg-[#070c16]/85 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-extrabold text-cyan-300 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-cyan-400" />
                <span>
                  {selectedPharmacy
                    ? `${t("pharmacies.selectedPrefix")} ${selectedPharmacy.name}`
                    : `${t("pharmacies.mapOfPrefix")} ${selectedCity}`}
                </span>
              </span>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${activeLat},${activeLng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-300 hover:text-cyan-300 inline-flex items-center gap-1 font-semibold transition"
              >
                <span>{t("pharmacies.openGoogleMaps")}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <iframe
              key={`${activeLat}-${activeLng}`}
              title="Pharmacy Live Map"
              className="w-full h-[515px] border-0 bg-slate-900"
              src={osmEmbedUrl}
            />
          </div>
        </div>
      )}
    </div>
  );
}