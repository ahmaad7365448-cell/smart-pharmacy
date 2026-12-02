import type { Metadata } from 'next';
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

export const metadata: Metadata = {
  title: 'سياسة الخصوصية وحماية البيانات | صيدليتي الذكية',
  description:
    'تعرف على معايير تشفير الوصفات الطبية وحماية البيانات الشخصية في منصة صيدليتي الذكية.',
};

const SECTIONS = [
  {
    id: 'collection',
    title: '1. مبدأ تقليل البيانات ونطاق الجمع',
    icon: FileCheck2,
    content: (
      <>
        تلتزم منصة «صيدليتي الذكية» بجمع الحد الأدنى الضروري من البيانات لإتمام طلبك بدقة، وتشمل{' '}
        <strong className="text-cyan-300 font-extrabold">الاسم ورقم الهاتف</strong> للتواصل،{' '}
        <strong className="text-cyan-300 font-extrabold">موقع التوصيل</strong>، و
        <strong className="text-cyan-300 font-extrabold">صورة الوصفة الطبية</strong> عند طلب توصيل
        دواء.
      </>
    ),
  },
  {
    id: 'encryption',
    title: '2. تشفير الوصفات الطبية والسرية الصحية',
    icon: Lock,
    content: (
      <>
        تُعامل جميع{' '}
        <strong className="text-cyan-300 font-extrabold">الوصفات الطبية والمحادثات</strong> بوصفها
        بيانات حساسة مشفّرة بالكامل، ولا يُسمح بالاطلاع عليها إلا{' '}
        <strong className="text-white font-extrabold">للصيدلية المناوبة ومندوب التوصيل</strong>{' '}
        المكلف بطلبك حصراً.
      </>
    ),
  },
  {
    id: 'no-sharing',
    title: '3. حظر البيع أو المشاركة الإعلانية',
    icon: EyeOff,
    content: (
      <>
        نؤكد بشكل قاطع أن بياناتك الشخصية والطبية وسجل طلباتك{' '}
        <strong className="text-cyan-300 font-extrabold">لا تُباع ولا تُؤجر</strong> ولا تُشارك مع
        أي شركات إعلانية أو أطراف خارجية تحت أي ظرف.
      </>
    ),
  },
  {
    id: 'rights',
    title: '4. حقوق المستخدم والتحكم الكامل بالبيانات',
    icon: UserCheck,
    content: (
      <>
        يحق لك في أي وقت <strong className="text-cyan-300 font-extrabold">تعديل بياناتك</strong> أو
        طلب <strong className="text-white font-extrabold">حذف حسابك وسجل طلباتك نهائياً</strong> من
        إعدادات الحساب أو عبر مركز الدعم.
      </>
    ),
  },
];

export default function PrivacyPolicyPage() {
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
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>وثيقة حوكمة معتمدة • نوفمبر 2026</span>
        </span>
      </div>

      {/* بطاقة التعريف الرئيسية (Hero Card) */}
      <header className="relative rounded-[2rem] bg-gradient-to-br from-[#0c172b]/95 via-[#080e1c]/95 to-[#05080f] border border-cyan-400/25 p-6 sm:p-9 shadow-[0_25px_70px_rgba(0,0,0,0.6)] overflow-hidden">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent absolute top-0 inset-x-0" />
        <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-cyan-500/15 blur-3xl" />

        <div className="relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 text-xs font-extrabold">
            <span>المركز القانوني وحماية البيانات • PRIVACY & SECURITY</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-white leading-tight">
            سياسة الخصوصية{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-l from-cyan-300 via-teal-300 to-emerald-400">
              وحماية البيانات
            </span>
          </h1>

          <p className="text-xs sm:text-sm text-slate-300/90 max-w-2xl leading-relaxed">
            توضح هذه الوثيقة التزام منصة «صيدليتي الذكية» بحماية خصوصية المرضى والمستخدمين، وآليات
            تشفير الوصفات الطبية وضمان سرية البيانات وفق أعلى المعايير التقنية والتنظيمية.
          </p>

          {/* أزرار التنقل المدمجة بين الصفحات القانونية */}
          <div className="pt-2 flex flex-wrap items-center gap-2.5">
            <Link
              href="/privacy"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500/20 border border-cyan-400/60 text-cyan-200 text-xs font-black shadow-[0_0_20px_rgba(34,211,238,0.15)]"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>سياسة الخصوصية</span>
            </Link>
            <Link
              href="/terms"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-emerald-500/10 border border-white/10 hover:border-emerald-400/40 text-slate-300 hover:text-emerald-200 text-xs font-extrabold transition"
            >
              <Scale className="w-3.5 h-3.5 text-emerald-400" />
              <span>الشروط والحقوق</span>
            </Link>
            <Link
              href="/disclaimer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-amber-500/10 border border-white/10 hover:border-amber-400/40 text-slate-300 hover:text-amber-200 text-xs font-extrabold transition"
            >
              <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
              <span>إخلاء المسؤولية الطبية</span>
            </Link>
          </div>
        </div>
      </header>

      {/* البنود التفصيلية */}
      <div className="space-y-5">
        {SECTIONS.map((sec) => {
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
          <div className="text-[11px] text-slate-400 font-bold">الوثيقة القانونية التالية</div>
          <div className="text-sm sm:text-base font-black text-white mt-0.5">
            شروط الاستخدام وحقوق الملكية الفكرية
          </div>
        </div>
        <Link
          href="/terms"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-400/35 text-xs sm:text-sm font-black text-emerald-300 transition"
        >
          <span>الانتقال إلى الشروط والحقوق</span>
          <ArrowLeft className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}