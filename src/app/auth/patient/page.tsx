"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import {
  Pill,
  Mail,
  Lock,
  User,
  Phone,
  MapPin,
  ShieldCheck,
  Clock,
  Sparkles,
  Loader2,
  CheckCircle2,
  HeartHandshake,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";

const PRIMARY_ADMIN_EMAIL = "aborame5230200@icloud.com";

const TURKEY_CITIES = [
  "Adana", "Adıyaman", "Afyonkarahisar", "Ağrı", "Aksaray", "Amasya", "Ankara", "Antalya",
  "Ardahan", "Artvin", "Aydın", "Balıkesir", "Bartın", "Batman", "Bayburt", "Bilecik",
  "Bingöl", "Bitlis", "Bolu", "Burdur", "Bursa", "Çanakkale", "Çankırı", "Çorum",
  "Denizli", "Diyarbakır", "Düzce", "Edirne", "Elazığ", "Erzincan", "Erzurum", "Eskişehir",
  "Gaziantep", "Giresun", "Gümüşhane", "Hakkari", "Hatay", "Iğdır", "Isparta", "İstanbul",
  "İzmir", "Kahramanmaraş", "Karabük", "Karaman", "Kars", "Kastamonu", "Kayseri", "Kilis",
  "Kırıkkale", "Kırklareli", "Kırşehir", "Kocaeli", "Konya", "Kütahya", "Malatya", "Manisa",
  "Mardin", "Mersin", "Muğla", "Muş", "Nevşehir", "Niğde", "Ordu", "Osmaniye", "Rize",
  "Sakarya", "Samsun", "Şanlıurfa", "Siirt", "Sinop", "Şırnak", "Sivas", "Tekirdağ",
  "Tokat", "Trabzon", "Tunceli", "Uşak", "Van", "Yalova", "Yozgat", "Zonguldak",
];

function getSupabaseBrowser() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    "";
  return createBrowserClient(url, key);
}

function isAdminAccount(userEmail?: string | null, profile?: any) {
  const normalized = (userEmail || "").trim().toLowerCase();
  const envAdmin = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || "").trim().toLowerCase();
  return (
    normalized === PRIMARY_ADMIN_EMAIL ||
    (envAdmin !== "" && normalized === envAdmin) ||
    profile?.is_admin === true ||
    profile?.role === "admin"
  );
}

export default function PatientAuthPage() {
  const router = useRouter();
  const supabase = useMemo(() => getSupabaseBrowser(), []);

  const [checkingSession, setCheckingSession] = useState(true);
  const [isSignUp, setIsSignUp] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Bursa");
  const [district, setDistrict] = useState("");
  const [defaultAddress, setDefaultAddress] = useState("");

  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "facebook" | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const redirectByRole = useCallback(
    (userEmail?: string | null, profile?: any) => {
      if (isAdminAccount(userEmail, profile)) {
        router.replace("/admin");
      } else if (profile?.role === "courier") {
        router.replace(profile?.approval_status === "approved" ? "/requests" : "/auth/courier");
      } else {
        router.replace("/requests");
      }
      router.refresh();
    },
    [router]
  );

  useEffect(() => {
    async function checkExistingUser() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        const user = session?.user;
        if (user) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .maybeSingle();

          redirectByRole(user.email, profile);
          return;
        }
      } finally {
        setCheckingSession(false);
      }
    }

    checkExistingUser();
  }, [redirectByRole, supabase]);

  async function handleOAuth(provider: "google" | "facebook") {
    setErrorMsg("");
    setSuccessMsg("");
    setOauthLoading(provider);
    const redirectTo =
      typeof window !== "undefined" ? `${window.location.origin}/requests` : undefined;

    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo },
    });

    if (error) {
      setErrorMsg(`تعذر تسجيل الدخول عبر ${provider}: ${error.message}`);
      setOauthLoading(null);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);

    try {
      if (isSignUp) {
        const cleanName = fullName.trim() || email.split("@")[0];
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              role: "patient",
              full_name: cleanName,
              phone: phone.trim(),
              city,
              district: district.trim(),
              default_address: defaultAddress.trim(),
            },
          },
        });

        if (error) throw error;

        if (data.user) {
          await supabase.from("profiles").upsert(
            {
              id: data.user.id,
              full_name: cleanName,
              phone: phone.trim(),
              city,
              district: district.trim(),
              role: "patient",
              approval_status: "approved",
            },
            { onConflict: "id" }
          );

          if (!data.session) {
            setSuccessMsg("تم إنشاء حسابك بنجاح! يرجى تأكيد بريدك الإلكتروني ثم تسجيل الدخول.");
            setIsSignUp(false);
            return;
          }

          redirectByRole(data.user.email, { role: "patient" });
        }
      } else {
        const { data: signInData, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error || !signInData.user) {
          throw new Error("البريد الإلكتروني أو كلمة المرور غير صحيحة.");
        }

        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", signInData.user.id)
          .maybeSingle();

        redirectByRole(signInData.user.email, profile);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "حدث خطأ غير متوقع، يرجى المحاولة مرة أخرى.");
    } finally {
      setLoading(false);
    }
  }

  if (checkingSession) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
      </div>
    );
  }

  return (
    <div dir="rtl" className="relative py-6 sm:py-10 pb-28 px-4 max-w-6xl mx-auto">
      {/* إضاءات خلفية طبية ناعمة */}
      <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-cyan-500/10 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-indigo-600/10 blur-[120px]" />

      {/* شريط علوي معزول بالكامل لطالبي الأدوية فقط */}
      <div className="relative z-10 flex items-center justify-between gap-3 mb-8 pb-4 border-b border-slate-800/70">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-bold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>بوابة المرضى وطالبي الأدوية — مجانية 100%</span>
        </div>
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-6">
          <h1 className="text-3xl md:text-4xl font-extrabold text-white leading-snug">
            اطلب دواءك من أقرب{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-l from-cyan-400 to-teal-300">
              صيدلية مناوبة
            </span>{" "}
            إلى باب منزلك
          </h1>

          <p className="text-sm text-slate-300 leading-relaxed">
            منصة صيدليتي الذكية تربطك مباشرة بأقرب مندوب توصيل معتمد في ولايتك لإحضار الأدوية
            والوصفات الطبية ليلاً ونهاراً بكل سرعة وأمان، دون أي رسوم اشتراك على المريض.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            <div className="bg-slate-900/75 backdrop-blur-md border border-slate-800/90 rounded-2xl p-4 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="text-xs font-bold text-white">تغطية 81 ولاية تركية</h3>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                بيانات محدثة لحظياً لجميع الصيدليات المناوبة (Nöbetçi Eczane) مع العنوان والهاتف.
              </p>
            </div>

            <div className="bg-slate-900/75 backdrop-blur-md border border-slate-800/90 rounded-2xl p-4 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-teal-500/15 text-teal-400 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-xs font-bold text-white">خصوصية ومحادثة خاصة</h3>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                أرفق صورة الوصفة أو كودها (Reçete Kodu) وتواصل مع المندوب المكلّف فقط.
              </p>
            </div>
          </div>

          <div className="bg-cyan-950/30 border border-cyan-500/25 rounded-2xl p-4 flex items-start gap-3">
            <HeartHandshake className="w-6 h-6 text-cyan-400 shrink-0 mt-0.5" />
            <p className="text-xs text-cyan-100 leading-relaxed">
              <strong>استخدام مجاني بالكامل للمرضى:</strong> لا يدفع طالب الدواء أي اشتراك للمنصة،
              فقط قيمة الدواء حسب فاتورة الصيدلية الرسمية.
            </p>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="max-w-md mx-auto bg-slate-900/85 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl shadow-cyan-950/30 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-cyan-500 to-teal-500 flex items-center justify-center text-slate-950 shadow-lg shadow-cyan-500/25">
                <Pill className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-white">
                  {isSignUp ? "حساب طالب دواء جديد" : "تسجيل الدخول"}
                </h2>
                <p className="text-xs text-slate-400">
                  {isSignUp
                    ? "أنشئ حسابك المجاني خلال ثوانٍ لطلب الأدوية"
                    : "أهلاً بعودتك إلى صيدليتي الذكية"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#080c14] rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(false);
                  setErrorMsg("");
                }}
                className={`py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  !isSignUp
                    ? "bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 shadow"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                تسجيل الدخول
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(true);
                  setErrorMsg("");
                }}
                className={`py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  isSignUp
                    ? "bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 shadow"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                إنشاء حساب مجاني
              </button>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/35 text-rose-300 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 text-emerald-300 text-xs flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={oauthLoading !== null}
                onClick={() => handleOAuth("google")}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white text-slate-900 hover:bg-slate-100 disabled:opacity-60 text-xs font-bold transition-all shadow cursor-pointer"
              >
                {oauthLoading === "google" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                )}
                <span>Google</span>
              </button>

              <button
                type="button"
                disabled={oauthLoading !== null}
                onClick={() => handleOAuth("facebook")}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#1877F2] text-white hover:bg-[#166FE5] disabled:opacity-60 text-xs font-bold transition-all shadow cursor-pointer"
              >
                {oauthLoading === "facebook" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                )}
                <span>Facebook</span>
              </button>
            </div>

            <div className="relative flex items-center">
              <div className="flex-grow border-t border-slate-800" />
              <span className="mx-3 text-[11px] text-slate-500">أو عبر البريد الإلكتروني</span>
              <div className="flex-grow border-t border-slate-800" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {isSignUp && (
                <>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">الاسم الكامل *</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-500 absolute right-3.5 top-3" />
                      <input
                        type="text"
                        required
                        placeholder="أدخل اسمك الكامل"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full bg-[#080c14] border border-slate-800 rounded-xl pr-10 pl-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-300 mb-1">رقم الهاتف *</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-500 absolute right-3.5 top-3" />
                      <input
                        type="tel"
                        required
                        dir="ltr"
                        placeholder="05XX XXX XX XX"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full bg-[#080c14] border border-slate-800 rounded-xl pr-10 pl-3.5 py-2.5 text-sm text-white text-left focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">الولاية *</label>
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full bg-[#080c14] border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      >
                        {TURKEY_CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">المنطقة *</label>
                      <input
                        type="text"
                        required
                        placeholder="مثال: Osmangazi"
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="w-full bg-[#080c14] border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-300 mb-1">
                      عنوان التوصيل الافتراضي (اختياري)
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-slate-500 absolute right-3.5 top-3" />
                      <input
                        type="text"
                        placeholder="الحي، الشارع، رقم البناء"
                        value={defaultAddress}
                        onChange={(e) => setDefaultAddress(e.target.value)}
                        className="w-full bg-[#080c14] border border-slate-800 rounded-xl pr-10 pl-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs text-slate-300 mb-1">البريد الإلكتروني *</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute right-3.5 top-3" />
                  <input
                    type="email"
                    required
                    dir="ltr"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-[#080c14] border border-slate-800 rounded-xl pr-10 pl-3.5 py-2.5 text-sm text-white text-left focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">كلمة المرور *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute right-3.5 top-3" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    dir="ltr"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-[#080c14] border border-slate-800 rounded-xl pr-10 pl-10 py-2.5 text-sm text-white text-left focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute left-3 top-3 text-slate-400 hover:text-white transition"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-extrabold bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 hover:opacity-95 disabled:opacity-60 transition-all shadow-lg shadow-cyan-500/25 cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>{isSignUp ? "إنشاء حساب طالب دواء مجاناً" : "دخول إلى حسابي"}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}