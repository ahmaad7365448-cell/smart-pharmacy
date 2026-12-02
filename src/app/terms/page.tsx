import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  Scale,
  Copyright,
  FileSpreadsheet,
  Truck,
  Ban,
  ShieldCheck,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'الشروط وحقوق الملكية | صيدليتي الذكية',
  description:
    'اتفاقية استخدام منصة صيدليتي الذكية، حقوق الملكية الفكرية، وضوابط طلب وتوصيل الأدوية.',
};

const SECTIONS = [
  {
    id: 'ip-rights',
    title: '1. حقوق الملكية الفكرية والعلامة التجارية',
    icon: Copyright,
    content:
      'جميع التصاميم، الأكواد البرمجية، الواجهات البصرية، الشعار الرسمي، قواعد البيانات، والمحتوى الرقمي لمنصة «صيدليتي الذكية» (Smart Pharmacy) هي ملكية فكرية حصرية ومحمية بموجب قوانين حقوق المؤلف والعلامات التجارية. يُحظر نسخ أو اقتباس أو إعادة نشر أي جزء من المنصة دون تصريح خطي مسبق.',
  },
  {
    id: 'prescriptions',
    title: '2. ضوابط الوصفات الطبية وصرف الأدوية',
    icon: FileSpreadsheet,
    content:
      'يلتزم المستخدم بإرفاق صورة واضحة لوصفة طبية رسمية (راشيتا) عند طلب أي مستحضر دوائي يخضع للرقابة الصيدلانية، ويحتفظ الصيدلي المناوب بالحق القانوني الكامل في رفض صرف أي دواء لا يستوفي الشروط الطبية المعتمدة في تركيا.',
  },
  {
    id: 'service-scope',
    title: '3. نطاق عمل المنصة والتنسيق اللوجستي',
    icon: Truck,
    content:
      'تعمل المنصة كبيئة تقنية ذكية لربط المستخدمين بأقرب الصيدليات المناوبة وتنسيق عمليات التوصيل عبر مناديب معتمدين. تخضع توفرية الأصناف الدوائية لمخزون الصيدلية المناوبة وقت إنشاء الطلب.',
  },
  {
    id: 'prohibited',
    title: '4. الاستخدامات المحظورة وأمن الحساب',
    icon: Ban,
    content:
      'يُحظر استخدام المنصة لإنشاء طلبات وهمية، أو انتحال صفة طبية أو صيدلانية، أو محاولة الوصول غير المصرح به إلى أنظمة المنصة وبيانات المستخدمين. تحتفظ الإدارة بحق إيقاف أي حساب يخالف هذه الشروط فوراً.',
  },
];

export default function TermsPage() {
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

        <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-[11px] font-extrabold text-cyan-300">
          <Scale className="w-3.5 h-3.5" />
          <span>اتفاقية الاستخدام وحفظ الحقوق • نوفمبر 2026</span>
        </span>
      </div>

      {/* ترويسة الصفحة */}
      <header className="relative rounded-[2rem] bg-gradient-to-br from-[#0c172b]/95 via-[#080e1c]/95 to-[#05080f] border border-cyan-400/25 p-6 sm:p-9 shadow-[0_25px_70px_rgba(0,0,0,0.6)] overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-teal-500/15 blur-3xl" />

        <div className="relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 text-xs font-extrabold">
            <span>الشروط والأحكام وحقوق الملكية • TERMS & COPYRIGHT</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-white leading-tight">
            شروط الاستخدام{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-l from-cyan-300 via-teal-300 to-emerald-400">
              وحقوق الملكية
            </span>
          </h1>

          <p className="text-xs sm:text-sm text-slate-300/90 max-w-2xl leading-relaxed">
            تنظم هذه الاتفاقية العلاقة القانونية والتشغيلية بين منصة «صيدليتي الذكية» وجميع
            المستخدمين والمناديب، وتحدد حقوق الملكية الفكرية وضوابط استخدام الخدمات الرقمية.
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
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500/20 border border-cyan-400/60 text-cyan-200 text-xs font-black"
            >
              <Scale className="w-3.5 h-3.5" />
              <span>الشروط والحقوق</span>
            </Link>
            <Link
              href="/disclaimer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-slate-300 hover:text-white text-xs font-extrabold transition"
            >
              <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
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
          <div className="text-[11px] text-slate-400 font-bold">الوثيقة القانونية التالية</div>
          <div className="text-sm sm:text-base font-black text-white mt-0.5">
            إخلاء المسؤولية الطبية وبروتوكول الطوارئ
          </div>
        </div>
        <Link
          href="/disclaimer"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-white/5 hover:bg-amber-500/15 border border-white/10 hover:border-amber-400/40 text-xs sm:text-sm font-black text-amber-300 transition"
        >
          <span>الانتقال إلى إخلاء المسؤولية</span>
          <ArrowLeft className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}