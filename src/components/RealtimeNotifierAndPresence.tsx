'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import {
  MessageSquare,
  BellRing,
  X,
  ArrowLeft,
  Truck,
  PhoneIncoming,
  PhoneCall,
  PhoneOff,
  Radio,
} from 'lucide-react';
import { useUserRole } from '@/lib/useUserRole';

interface LiveToastItem {
  id: string;
  title: string;
  body: string;
  href: string;
  kind: 'message' | 'request';
}

interface IncomingGlobalCall {
  requestId: string;
  callerId: string;
  callerName: string;
  receivedAt: number;
}

let sharedOnlineIds = new Set<string>();
const presenceListeners = new Set<() => void>();

function notifyOnlineListeners(nextIds: Set<string>) {
  sharedOnlineIds = nextIds;
  presenceListeners.forEach((listener) => listener());
}

export function useOnlineUsers(): Set<string> {
  const [ids, setIds] = useState<Set<string>>(() => new Set(sharedOnlineIds));

  useEffect(() => {
    const sync = () => setIds(new Set(sharedOnlineIds));
    sync();
    presenceListeners.add(sync);
    return () => {
      presenceListeners.delete(sync);
    };
  }, []);

  return ids;
}

function getSupabaseBrowser() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    '';
  return createBrowserClient(url, key);
}

function playNotificationChime() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [659.25, 880, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);

      gain.gain.setValueAtTime(0.001, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.25);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.28);
    });
  } catch {
    // تجاهل في حال حظر التشغيل التلقائي قبل أول نقرة
  }
}

function playRingtonePulse() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.13);

      gain.gain.setValueAtTime(0.001, now + i * 0.13);
      gain.gain.exponentialRampToValueAtTime(0.15, now + i * 0.13 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.13 + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.13);
      osc.stop(now + i * 0.13 + 0.27);
    });
  } catch {
    // تجاهل
  }
}

export default function RealtimeNotifierAndPresence() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeRequestId = searchParams?.get('requestId') || '';

  const supabase = useMemo(() => getSupabaseBrowser(), []);
  const { user, role } = useUserRole();

  const [toasts, setToasts] = useState<LiveToastItem[]>([]);
  const [incomingCall, setIncomingCall] = useState<IncomingGlobalCall | null>(null);
  const myRequestIdsRef = useRef<Set<string>>(new Set());

  const pushToast = useCallback((item: Omit<LiveToastItem, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [{ ...item, id }, ...prev].slice(0, 3));
    playNotificationChime();

    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted' && document.hidden) {
        new Notification(item.title, { body: item.body });
      }
    }

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 6500);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission === 'default') {
      const askPermission = () => {
        Notification.requestPermission().catch(() => {});
        window.removeEventListener('pointerdown', askPermission);
      };
      window.addEventListener('pointerdown', askPermission, { once: true });
      return () => window.removeEventListener('pointerdown', askPermission);
    }
  }, []);

  useEffect(() => {
    const uid = user?.id;
    if (!uid) return;

    const updateLastSeen = async () => {
      await supabase
        .from('profiles')
        .update({ last_seen_at: new Date().toISOString() })
        .eq('id', uid);
    };

    updateLastSeen();
    const heartbeat = setInterval(updateLastSeen, 20000);

    const handleVisibility = () => {
      updateLastSeen();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', handleVisibility);

    const existingPresence = supabase
      .getChannels()
      .find((ch) => ch.topic === 'realtime:global-pharmacy-presence');
    if (existingPresence) {
      supabase.removeChannel(existingPresence);
    }

    const presenceChannel = supabase.channel('global-pharmacy-presence', {
      config: { presence: { key: uid } },
    });

    const syncPresence = () => {
      const state = presenceChannel.presenceState();
      const onlineIds = new Set<string>();
      Object.keys(state).forEach((key) => {
        onlineIds.add(key.toLowerCase());
      });
      notifyOnlineListeners(onlineIds);
    };

    presenceChannel
      .on('presence', { event: 'sync' }, syncPresence)
      .on('presence', { event: 'join' }, syncPresence)
      .on('presence', { event: 'leave' }, syncPresence)
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({
            user_id: uid,
            online_at: new Date().toISOString(),
          });
        }
      });

    return () => {
      clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleVisibility);
      updateLastSeen();
      supabase.removeChannel(presenceChannel);
    };
  }, [supabase, user?.id]);

  useEffect(() => {
    const uid = user?.id;
    if (!uid) return;
    const lowerUid = uid.toLowerCase();

    const ringTopic = `call-ring-${lowerUid}`;
    const existingRing = supabase
      .getChannels()
      .find((ch) => ch.topic === `realtime:${ringTopic}`);
    if (existingRing) {
      supabase.removeChannel(existingRing);
    }

    const ringChannel = supabase
      .channel(ringTopic)
      .on('broadcast', { event: 'incoming-call' }, ({ payload }) => {
        if (!payload?.requestId) return;
        const isInsideSameChat =
          (pathname?.startsWith('/messages') || pathname?.startsWith('/chat')) &&
          activeRequestId === String(payload.requestId);

        if (isInsideSameChat) return;

        setIncomingCall({
          requestId: String(payload.requestId),
          callerId: String(payload.callerId || ''),
          callerName: String(payload.callerName || 'طرف الطلب'),
          receivedAt: Date.now(),
        });
      })
      .on('broadcast', { event: 'cancel-call' }, ({ payload }) => {
        setIncomingCall((prev) =>
          prev && prev.requestId === String(payload?.requestId) ? null : prev
        );
      })
      .subscribe();

    return () => {
      supabase.removeChannel(ringChannel);
    };
  }, [activeRequestId, pathname, supabase, user?.id]);

  useEffect(() => {
    if (!incomingCall) return;
    playRingtonePulse();
    const ringTimer = setInterval(playRingtonePulse, 2500);
    const timeoutTimer = setTimeout(() => {
      setIncomingCall(null);
    }, 30000);

    return () => {
      clearInterval(ringTimer);
      clearTimeout(timeoutTimer);
    };
  }, [incomingCall]);

  useEffect(() => {
    const uid = user?.id;
    if (!uid) return;
    const lowerUid = uid.toLowerCase();

    let cancelled = false;

    async function refreshRelevantRequestIds() {
      const { data } = await supabase
        .from('requests')
        .select('id, patient_id, courier_id')
        .or(`patient_id.eq.${uid},courier_id.eq.${uid}`);

      if (!cancelled && data) {
        myRequestIdsRef.current = new Set(data.map((r: any) => String(r.id)));
      }
    }

    refreshRelevantRequestIds();

    const channelTopic = `global-alerts-${uid}`;
    const existingAlerts = supabase
      .getChannels()
      .find((ch) => ch.topic === `realtime:${channelTopic}`);
    if (existingAlerts) {
      supabase.removeChannel(existingAlerts);
    }

    const channel = supabase
      .channel(channelTopic)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        async (payload) => {
          const msg = payload.new as Record<string, any>;
          const senderId = String(msg.sender_id || msg.user_id || '').toLowerCase();
          if (!senderId || senderId === lowerUid) return;

          const reqId = String(msg.request_id || msg.room_id || '');
          if (!reqId) return;

          if (!myRequestIdsRef.current.has(reqId)) {
            await refreshRelevantRequestIds();
            if (!myRequestIdsRef.current.has(reqId)) return;
          }

          const isViewingThisChat =
            (pathname?.startsWith('/messages') || pathname?.startsWith('/chat')) &&
            activeRequestId === reqId &&
            !document.hidden;

          if (isViewingThisChat) return;

          const rawContent = String(msg.content || msg.message || '');
          const preview =
            rawContent.startsWith('[VOICE_NOTE|') || msg.audio_url
              ? '🎤 رسالة صوتية جديدة'
              : rawContent.startsWith('[LOCATION|')
                ? '📍 موقع جغرافي للتوصيل'
                : rawContent.slice(0, 75) || 'رسالة جديدة';

          pushToast({
            title: 'رسالة جديدة في المحادثة',
            body: preview,
            href: `/messages?requestId=${reqId}`,
            kind: 'message',
          });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'requests' },
        (payload) => {
          const row = payload.new as Record<string, any>;
          if (!row?.id) return;
          const reqId = String(row.id);

          if (payload.eventType === 'INSERT' && role === 'courier') {
            pushToast({
              title: 'طلب توصيل دواء جديد',
              body: `${row.medicine_name || 'وصفة طبية'} • ${row.city || ''}`,
              href: '/requests',
              kind: 'request',
            });
          } else if (
            payload.eventType === 'UPDATE' &&
            String(row.patient_id || '').toLowerCase() === lowerUid
          ) {
            myRequestIdsRef.current.add(reqId);
            if (row.status === 'accepted') {
              pushToast({
                title: 'تم قبول طلبك من مندوب معتمد!',
                body: 'اضغط هنا لفتح المحادثة المباشرة مع المندوب.',
                href: `/messages?requestId=${reqId}`,
                kind: 'request',
              });
            } else if (row.status === 'completed' || row.status === 'delivered') {
              pushToast({
                title: 'تم تسليم طلبك الدوائي بنجاح',
                body: row.medicine_name || 'نتمنى لك الشفاء العاجل',
                href: '/requests',
                kind: 'request',
              });
            }
          }
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [activeRequestId, pathname, pushToast, role, supabase, user?.id]);

  return (
    <>
      <style jsx global>{`
        @keyframes toastSlideIn {
          0% {
            opacity: 0;
            transform: translateY(-16px) scale(0.95);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes callRingFloat {
          0%,
          100% {
            transform: translateX(50%) translateY(0px);
          }
          50% {
            transform: translateX(50%) translateY(-4px);
          }
        }
        .animate-toast-in {
          animation: toastSlideIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-call-float {
          animation: callRingFloat 2s ease-in-out infinite;
        }
      `}</style>

      {incomingCall && (
        <div
          dir="rtl"
          className="fixed top-4 right-1/2 translate-x-1/2 z-[100] w-[calc(100vw-2rem)] max-w-md rounded-3xl bg-[#091322]/95 backdrop-blur-2xl border border-emerald-400/60 shadow-[0_0_40px_rgba(16,185,129,0.28)] p-4 flex items-center justify-between gap-3 animate-call-float"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 flex items-center justify-center shrink-0">
              <span className="absolute inset-0 rounded-2xl bg-emerald-400/25 animate-ping" />
              <PhoneIncoming className="w-6 h-6 relative z-10" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold text-emerald-300 flex items-center gap-1">
                <Radio className="w-3 h-3 animate-pulse" />
                <span>مكالمة صوتية مباشرة واردة...</span>
              </p>
              <h4 className="text-sm font-black text-white truncate">{incomingCall.callerName}</h4>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                const reqId = incomingCall.requestId;
                setIncomingCall(null);
                router.push(`/messages?requestId=${reqId}&autoAnswer=1`);
              }}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/35 transition cursor-pointer"
            >
              <PhoneCall className="w-4 h-4" />
              <span>رد</span>
            </button>
            <button
              type="button"
              onClick={() => setIncomingCall(null)}
              className="p-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 active:scale-95 border border-rose-500/40 text-rose-300 transition cursor-pointer"
              title="رفض المكالمة"
            >
              <PhoneOff className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {toasts.length > 0 && (
        <div
          dir="rtl"
          className="fixed top-4 left-4 z-[90] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              onClick={() => {
                setToasts((prev) => prev.filter((t) => t.id !== toast.id));
                router.push(toast.href);
              }}
              className="pointer-events-auto animate-toast-in group rounded-2xl bg-[#09111e]/95 backdrop-blur-2xl border border-cyan-400/50 shadow-[0_12px_35px_rgba(34,211,238,0.2)] p-4 flex items-start gap-3 cursor-pointer hover:border-cyan-300 hover:-translate-y-0.5 transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400/25 to-teal-400/15 border border-cyan-400/40 text-cyan-300 flex items-center justify-center shrink-0">
                {toast.kind === 'message' ? (
                  <MessageSquare className="w-5 h-5" />
                ) : (
                  <Truck className="w-5 h-5" />
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-white flex items-center gap-1.5">
                    <BellRing className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                    <span>{toast.title}</span>
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setToasts((prev) => prev.filter((t) => t.id !== toast.id));
                    }}
                    className="p-1 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">{toast.body}</p>
                <div className="text-[11px] font-extrabold text-cyan-300 inline-flex items-center gap-1 pt-0.5">
                  <span>فتح الآن</span>
                  <ArrowLeft className="w-3 h-3 group-hover:-translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}