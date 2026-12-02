"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { UserPlus, UserCheck } from "lucide-react";

export default function AuthButton() {
  const [userName, setUserName] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        const meta = (user.user_metadata || {}) as Record<string, string>;
        setUserName(meta.full_name || meta.name || user.email?.split("@")[0] || "حسابي");
      }
    });
  }, []);

  if (userName) {
    return (
      <Link
        href="/account"
        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold bg-slate-800/90 hover:bg-slate-800 text-cyan-300 border border-cyan-500/35 transition-all"
      >
        <UserCheck className="w-4 h-4 text-emerald-400" />
        <span className="max-w-[110px] truncate">{userName}</span>
      </Link>
    );
  }

  return (
    <Link
      href="/account"
      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-600 text-white hover:opacity-95 shadow-lg shadow-cyan-500/20 transition-all"
    >
      <UserPlus className="w-4 h-4" />
      <span>إنشاء حساب / دخول</span>
    </Link>
  );
}