import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';
import { IBM_Plex_Sans_Arabic } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import RealtimeNotifierAndPresence from '@/components/RealtimeNotifierAndPresence';
import DomStabilityGuard from '@/components/DomStabilityGuard';
import { LanguageProvider } from '@/context/LanguageContext';

const ibmPlex = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-ibm-plex',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'صيدليتي الذكية | Smart Pharmacy',
  description:
    'المنصة الذكية للبحث عن الصيدليات المناوبة وطلب وتوصيل الأدوية في 81 ولاية تركية بمعايير سرعة وأمان عالمية',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#05080f',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      suppressHydrationWarning
      className={`dark ${ibmPlex.variable} w-full max-w-full overflow-x-hidden`}
    >
      <body
        suppressHydrationWarning
        className={`${ibmPlex.className} bg-[#05080f] text-slate-100 w-full max-w-full min-h-dvh flex flex-col selection:bg-cyan-500/30 selection:text-cyan-200 overflow-x-hidden antialiased`}
      >
        <LanguageProvider>
          <DomStabilityGuard />

          {/* إضاءة محيطية ثابتة في الخلفية */}
          <div
            aria-hidden="true"
            className="fixed inset-0 -z-10 pointer-events-none overflow-hidden bg-[#05080f]"
          >
            <div className="absolute -top-36 right-1/4 w-[34rem] h-[34rem] rounded-full bg-cyan-500/12 blur-[120px] animate-aurora" />
            <div
              className="absolute top-1/3 -left-24 w-[28rem] h-[28rem] rounded-full bg-teal-500/10 blur-[110px] animate-aurora"
              style={{ animationDelay: '3s' }}
            />
            <div className="absolute bottom-0 inset-x-0 h-72 bg-gradient-to-t from-cyan-950/20 to-transparent" />
          </div>

          <Suspense fallback={null}>
            <RealtimeNotifierAndPresence />
          </Suspense>

          <Navbar />

          <main className="flex-1 min-w-0 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 pb-10">
            {children}
          </main>

          <div className="pb-20 lg:pb-0">
            <Footer />
          </div>
        </LanguageProvider>
      </body>
    </html>
  );
}