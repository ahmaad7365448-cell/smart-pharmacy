'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import {
  KeyRound,
  Lock,
  Mail,
  Eye,
  EyeOff,
  X,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ShieldCheck,
  RefreshCw,
  Hash,
} from 'lucide-react';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail?: string;
  userPhone?: string;
  onSuccess?: (message: string) => void;
}

type ModalStep = 'change' | 'forgot_email' | 'forgot_verify';

function getBrowserSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    '';
  return createBrowserClient(url, key);
}

export default function ChangePasswordModal({
  isOpen,
  onClose,
  userEmail = '',
  onSuccess,
}: ChangePasswordModalProps) {
  const supabase = useMemo(() => getBrowserSupabase(), []);

  const [step, setStep] = useState<ModalStep>('change');

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [otpCode, setOtpCode] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const codeInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setStep('change');
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowOld(false);
    setShowNew(false);
    setShowConfirm(false);
    setOtpCode('');
    setResetNewPassword('');
    setResetConfirmPassword('');
    setErrorMsg(null);
    setInfoMsg(null);
  }, [isOpen]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  async function handleStandardPasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!oldPassword.trim()) {
      setErrorMsg('يرجى إدخال كلمة المرور القديمة الحالية.');
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg('يجب أن تتكون كلمة المرور الجديدة من 6 أحرف أو أرقام على الأقل.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('كلمة المرور الجديدة وتأكيدها غير متطابقتين.');
      return;
    }
    if (oldPassword === newPassword) {
      setErrorMsg('كلمة المرور الجديدة يجب أن تختلف عن كلمة المرور القديمة.');
      return;
    }
    if (!userEmail) {
      setErrorMsg('لا يوجد بريد إلكتروني مرتبط بهذا الحساب.');
      return;
    }

    setLoading(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: userEmail,
        password: oldPassword,
      });

      if (signInError) {
        setErrorMsg(
          'كلمة المرور القديمة غير صحيحة. تأكد منها أو اضغط على «نسيت كلمة المرور؟».'
        );
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        setErrorMsg(`تعذر تحديث كلمة المرور: ${updateError.message}`);
        return;
      }

      onSuccess?.('تم تغيير كلمة المرور بنجاح.');
      onClose();
    } finally {
      setLoading(false);
    }
  }

  async function handleSendVerificationCode() {
    setErrorMsg(null);
    setInfoMsg(null);

    if (!userEmail) {
      setErrorMsg('لا يوجد بريد إلكتروني مسجل في حسابك.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send', email: userEmail }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'تعذر إرسال رمز التحقق.');
        return;
      }

      setInfoMsg(`تم إرسال رمز التحقق من صيدليتي الذكية إلى: ${userEmail}`);
      setOtpCode('');
      setShowNew(false);
      setShowConfirm(false);
      setResendCooldown(60);
      setStep('forgot_verify');
      setTimeout(() => codeInputRef.current?.focus(), 100);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyCodeAndReset(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const cleanCode = otpCode.trim();
    if (cleanCode.length !== 6) {
      setErrorMsg('يرجى إدخال رمز التحقق المكوّن من 6 أرقام.');
      return;
    }
    if (resetNewPassword.length < 6) {
      setErrorMsg('يجب أن تتكون كلمة المرور الجديدة من 6 أحرف أو أرقام على الأقل.');
      return;
    }
    if (resetNewPassword !== resetConfirmPassword) {
      setErrorMsg('كلمة المرور الجديدة وتأكيدها غير متطابقتين.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify',
          code: cleanCode,
          newPassword: resetNewPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'تعذر التحقق من الرمز.');
        return;
      }

      onSuccess?.('تم التحقق وتعيين كلمة المرور الجديدة بنجاح.');
      onClose();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      dir="rtl"
      onClick={() => !loading && onClose()}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-[2rem] bg-[#080e1c] border border-cyan-400/35 p-6 sm:p-7 shadow-[0_25px_80px_rgba(0,0,0,0.85)] space-y-5 relative overflow-hidden"
      >
        <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent absolute top-0 inset-x-0" />

        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white">
                {step === 'change' && 'تغيير كلمة المرور'}
                {step === 'forgot_email' && 'استعادة كلمة المرور'}
                {step === 'forgot_verify' && 'إدخال رمز التحقق'}
              </h3>
              <p className="text-[11px] text-slate-400 font-semibold">
                {step === 'change' && 'أدخل كلمة المرور الحالية ثم اختر كلمة مرور جديدة'}
                {step === 'forgot_email' && 'إرسال رمز تحقق من صيدليتي الذكية إلى بريدك'}
                {step === 'forgot_verify' && 'أدخل الرمز المرسل لبريدك ثم عيّن كلمة مرورك الجديدة'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs font-bold flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{infoMsg}</span>
          </div>
        )}

        {step === 'change' && (
          <form onSubmit={handleStandardPasswordChange} className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-extrabold text-slate-300">
                  كلمة المرور القديمة (الحالية)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setInfoMsg(null);
                    setStep('forgot_email');
                  }}
                  className="text-[11px] font-black text-cyan-300 hover:text-cyan-200 hover:underline cursor-pointer"
                >
                  نسيت كلمة المرور؟
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showOld ? 'text' : 'password'}
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="أدخل كلمة المرور الحالية"
                  className="w-full pr-10 pl-10 py-3 rounded-2xl bg-[#050912] border border-white/10 focus:border-cyan-400/60 text-xs sm:text-sm text-white placeholder:text-slate-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowOld((v) => !v)}
                  className="text-slate-400 hover:text-white absolute left-3.5 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  {showOld ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="h-px bg-white/[0.08]" />

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-slate-300 block">
                كلمة المرور الجديدة
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-cyan-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="6 أحرف أو أرقام على الأقل"
                  className="w-full pr-10 pl-10 py-3 rounded-2xl bg-[#050912] border border-white/10 focus:border-cyan-400/60 text-xs sm:text-sm text-white placeholder:text-slate-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  className="text-slate-400 hover:text-white absolute left-3.5 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-slate-300 block">
                تأكيد كلمة المرور الجديدة
              </label>
              <div className="relative">
                <ShieldCheck className="w-4 h-4 text-emerald-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="أعد كتابة كلمة المرور الجديدة"
                  className="w-full pr-10 pl-10 py-3 rounded-2xl bg-[#050912] border border-white/10 focus:border-cyan-400/60 text-xs sm:text-sm text-white placeholder:text-slate-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="text-slate-400 hover:text-white absolute left-3.5 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="pt-2 flex items-center gap-2.5">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-gradient-to-l from-cyan-400 to-teal-400 hover:brightness-105 text-slate-950 text-xs sm:text-sm font-black transition cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>حفظ كلمة المرور الجديدة</span>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={onClose}
                className="px-4 py-3.5 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </form>
        )}

        {step === 'forgot_email' && (
          <div className="space-y-4">
            <p className="text-xs text-slate-300 leading-relaxed">
              سنرسل <strong className="text-cyan-300">رمز تحقق رقمي</strong> من{' '}
              <strong className="text-white">صيدليتي الذكية</strong> إلى بريدك الإلكتروني
              لتعيين كلمة مرور جديدة:
            </p>

            <div className="p-4 rounded-2xl bg-[#050912] border border-cyan-400/25 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-slate-400">
                  البريد الإلكتروني المستلم
                </div>
                <div
                  dir="ltr"
                  className="text-xs sm:text-sm text-cyan-300 font-black truncate text-right mt-0.5"
                >
                  {userEmail || 'لا يوجد بريد مسجل'}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={loading || !userEmail}
              onClick={handleSendVerificationCode}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-gradient-to-l from-cyan-400 to-teal-400 hover:brightness-105 text-slate-950 text-xs sm:text-sm font-black transition cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>جاري إرسال الرمز...</span>
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4" />
                  <span>إرسال رمز التحقق إلى البريد</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setErrorMsg(null);
                setStep('change');
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-extrabold text-slate-400 hover:text-white transition cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>العودة لإدخال كلمة المرور القديمة</span>
            </button>
          </div>
        )}

        {step === 'forgot_verify' && (
          <form onSubmit={handleVerifyCodeAndReset} className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-extrabold text-slate-300">
                  رمز التحقق المرسل للبريد
                </label>
                {resendCooldown > 0 ? (
                  <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                    إعادة الإرسال خلال {resendCooldown} ث
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleSendVerificationCode}
                    className="inline-flex items-center gap-1 text-[11px] font-black text-cyan-300 hover:underline cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>إعادة إرسال الرمز</span>
                  </button>
                )}
              </div>

              <div className="relative">
                <Hash className="w-4 h-4 text-cyan-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  ref={codeInputRef}
                  dir="ltr"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="one-time-code"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="أدخل الرمز المكون من 6 أرقام"
                  className="w-full pr-10 pl-4 py-3.5 rounded-2xl bg-[#050912] border border-cyan-400/35 focus:border-cyan-400 text-center text-base sm:text-lg font-black tracking-[0.25em] text-cyan-300 placeholder:text-slate-500 placeholder:tracking-normal placeholder:text-xs outline-none tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-slate-300 block">
                كلمة المرور الجديدة
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-cyan-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showNew ? 'text' : 'password'}
                  value={resetNewPassword}
                  onChange={(e) => setResetNewPassword(e.target.value)}
                  placeholder="أدخل كلمة المرور الجديدة"
                  className="w-full pr-10 pl-10 py-3 rounded-2xl bg-[#050912] border border-white/10 focus:border-cyan-400/60 text-xs sm:text-sm text-white placeholder:text-slate-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  className="text-slate-400 hover:text-white absolute left-3.5 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-slate-300 block">
                تأكيد كلمة المرور الجديدة
              </label>
              <div className="relative">
                <ShieldCheck className="w-4 h-4 text-emerald-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={resetConfirmPassword}
                  onChange={(e) => setResetConfirmPassword(e.target.value)}
                  placeholder="أعد كتابة كلمة المرور الجديدة"
                  className="w-full pr-10 pl-10 py-3 rounded-2xl bg-[#050912] border border-white/10 focus:border-cyan-400/60 text-xs sm:text-sm text-white placeholder:text-slate-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="text-slate-400 hover:text-white absolute left-3.5 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="pt-2 flex items-center gap-2.5">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-gradient-to-l from-cyan-400 to-teal-400 hover:brightness-105 text-slate-950 text-xs sm:text-sm font-black transition cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>تأكيد وتعيين كلمة المرور</span>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setErrorMsg(null);
                  setInfoMsg(null);
                  setStep('forgot_email');
                }}
                className="px-4 py-3.5 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 text-xs font-bold cursor-pointer"
              >
                رجوع
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}