import Link from 'next/link';
import { Pill, Home, Search } from 'lucide-react';

export default function NotFound() {
  return (
    <div
      dir="rtl"
      className="min-h-[80vh] bg-[#05080f] text-white flex flex-col items-center justify-center px-4 text-center"
    >
      <div className="max-w-md w-full bg-slate-900/75 backdrop-blur-2xl border border-white/10 rounded-[2rem] p-8 space-y-5 shadow-2xl">
        <div className="w-16 h-16 rounded-3xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center mx-auto">
          <Pill className="w-8 h-8" />
        </div>

        <div className="space-y-1.5">
          <div className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-l from-cyan-400 to-teal-400">
            404
          </div>
          <h1 className="text-xl font-black text-white">الصفحة المطلوبة غير موجودة</h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            ربما تم نقل الرابط أو كتابته بشكل غير صحيح. يمكنك العودة إلى الصفحة الرئيسية أو البحث عن
            أقرب صيدلية مناوبة.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-l from-cyan-400 to-teal-400 text-slate-950 text-xs font-black transition"
          >
            <Home className="w-4 h-4" />
            <span>الصفحة الرئيسية</span>
          </Link>

          <Link
            href="/pharmacies"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-extrabold transition"
          >
            <Search className="w-4 h-4 text-cyan-400" />
            <span>الصيدليات المناوبة</span>
          </Link>
        </div>
      </div>
    </div>
  );
}