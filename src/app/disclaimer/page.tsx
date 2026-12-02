import type { Metadata } from 'next';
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

export const metadata: Metadata = {
  title: 'إخلاء المسؤولية الطبية | صيدليتي الذكية',
  description:
    'إرشادات السلامة الدوائية وبروتوكول الحالات الطبية الطارئة في منصة صيدليتي الذكية.',
};

const SECTIONS = [
  {
    id: 'medical-advice',
    title: '1. عدم تقديم استشارات أو تشخيصات طبية',
    icon: Stethoscope,
    content:
      'المعلومات والبيانات المعروضة في منصة «صيدليتي الذكية» مخصصة لتسهيل الوصول إلى الصيدليات المناوبة وتنسيق توصيل المستلزمات الدوائية فقط، ولا تُعد بأي حال من الأحوال استشارة طبية أو تشخيصاً علاجياً أو بديلاً عن مراجعة الطبيب المختص.',
  },
  {
    id: 'emergency-112',
    title: '2. بروتوكول الحالات الطبية الإسعافية (112)',
    icon: PhoneCall,
    content:
      'في الحالات الصحية الطارئة التي تهدد الحياة أو تتطلب تدخلاً إسعافياً فورياً، يجب عدم الاعتماد على طلبات التوصيل الإلكترونية والاتصال فوراً برقم الطوارئ الموحد في الجمهورية التركية (112) أو التوجه إلى أقرب قسم طوارئ مستشفى.',
    hasEmergencyAction: true,
  },
  {
    id: 'pharmacy-data',
    title: '3. دقة بيانات الصيدليات المناوبة وتوفرية الأدوية',
    icon: Building2,
    content:
      'تُحدَّث جداول الصيدليات المناوبة يومياً بالاعتماد على القوائم الرسمية لغرف الصيادلة في الولايات التركية. ومع ذلك، قد تطرأ تغييرات استثنائية في جدول المناوبة أو نفاد صنف دوائي محدد لدى الصيدلية، لذا يُنصح دائماً بالتواصل المباشر مع الصيدلية عند الحاجة العاجلة.',
  },
];

export default function MedicalDisclaimerPage() {
  return (
    <div dir="rtl" className="max-w-4xl mx-auto py-4 sm:py-8 space-y-6 sm:space-y-8">
      {/* شريط التنقل العلوي */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-400 hover:text-cyan-300 transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة للرئيسية</span>
        </Link>

        <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-[11px] font-extrabold text-amber-300">
          <AlertCircle className="w-3.5 h-3.5" />
          <span>إرشادات السلامة الصحية • نوفمبر 2026</span>
        </span>
      </div>

      {/* ترويسة الصفحة */}
      <header className="relative rounded-[2rem] bg-gradient-to-br from-[#17121c]/95 via-[#080e1c]/95 to-[#05080f] border border-amber-400/25 p-6 sm:p-9 shadow-[0_25px_70px_rgba(0,0,0,0.6)] overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-amber-500/12 blur-3xl" />

        <div className="relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-xs font-extrabold">
            <span>إخلاء المسؤولية الطبية • MEDICAL DISCLAIMER</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-white leading-tight">
            إخلاء المسؤولية{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-l from-amber-300 via-orange-300 to-rose-400">
              الطبية والصحية
            </span>
          </h1>

          <p className="text-xs sm:text-sm text-slate-300/90 max-w-2xl leading-relaxed">
            حرصاً على سلامتك، يرجى قراءة هذه الضوابط الصحية بعناية لفهم الحدود المهنية والتقنية
            لخدمات المنصة والتعامل الصحيح مع الحالات الإسعافية.
          </p>

          {/* أزرار التنقل بين الصفحات القانونية */}
          <div className="pt-2 flex flex-wrap items-center gap-2.5">
            <Link
              href="/privacy"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-slate-300 hover:text-white text-xs font-extrabold transition"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
              <span>سياسة الخصوصية</span>
            </Link>
            <Link
              href="/terms"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-slate-300 hover:text-white text-xs font-extrabold transition"
            >
              <Scale className="w-3.5 h-3.5 text-cyan-400" />
              <span>الشروط والحقوق</span>
            </Link>
            <Link
              href="/disclaimer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/20 border border-amber-400/60 text-amber-200 text-xs font-black"
            >
              <AlertCircle className="w-3.5 h-3.5" />
              <span>إخلاء المسؤولية الطبية</span>
            </Link>
          </div>
        </div>
      </header>

      {/* البنود التفصيلية في عمود واحد */}
      <div className="space-y-5">
        {SECTIONS.map((sec) => {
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
                    <span>اتصال مباشر 112</span>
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
          <div className="text-[11px] text-slate-400 font-bold">هل تبحث عن صيدلية مفتوحة الآن؟</div>
          <div className="text-sm sm:text-base font-black text-white mt-0.5">
            استعرض الصيدليات المناوبة في ولايتك مباشرة
          </div>
        </div>
        <Link
          href="/pharmacies"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-l from-cyan-400 to-teal-400 text-slate-950 text-xs sm:text-sm font-black hover:brightness-105 transition"
        >
          <span>الصيدليات المناوبة</span>
          <ArrowLeft className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}