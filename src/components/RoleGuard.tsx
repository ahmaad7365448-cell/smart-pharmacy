'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { useUserRole, UserRole } from '@/lib/useUserRole';

interface RoleGuardProps {
  allowedRoles: UserRole[];
  redirectTo?: string;
  children: React.ReactNode;
}

export default function RoleGuard({
  allowedRoles,
  redirectTo = '/',
  children,
}: RoleGuardProps) {
  const router = useRouter();
  const { role, loading } = useUserRole();

  const isAuthorized = !loading && allowedRoles.includes(role);

  useEffect(() => {
    if (!loading && !allowedRoles.includes(role)) {
      router.replace(redirectTo);
    }
  }, [allowedRoles, loading, redirectTo, role, router]);

  if (loading) {
    return (
      <div dir="rtl" className="min-h-[65vh] flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
        <p className="text-xs text-slate-400 font-bold">جاري التحقق من الجلسة...</p>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div
        dir="rtl"
        className="min-h-[65vh] flex flex-col items-center justify-center gap-3 px-4 text-center"
      >
        <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-white/10 text-slate-400 flex items-center justify-center">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="text-base font-black text-white">هذه الصفحة غير متاحة لحسابك</h2>
        <p className="text-xs text-slate-400">جاري توجيهك إلى بوابتك الخاصة...</p>
      </div>
    );
  }

  return <>{children}</>;
}