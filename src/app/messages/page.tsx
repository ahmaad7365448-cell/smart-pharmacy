'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import {
  MessageSquare,
  Send,
  ArrowRight,
  ArrowLeft,
  Search,
  MapPin,
  Navigation,
  ExternalLink,
  Copy,
  FileImage,
  ZoomIn,
  X,
  Check,
  CheckCheck,
  Clock,
  Truck,
  CheckCircle2,
  ShieldCheck,
  Loader2,
  ReceiptText,
  Sparkles,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneOff,
  Mic,
  MicOff,
  Square,
  Play,
  Pause,
  Trash2,
  User,
  AlertTriangle,
  ChevronRight,
  ChevronLeft,
  Volume2,
  VolumeX,
  PackageCheck,
  Lock,
  LogIn,
} from 'lucide-react';
import { useUserRole } from '@/lib/useUserRole';
import { useOnlineUsers } from '@/components/RealtimeNotifierAndPresence';
import { useLanguage } from '@/context/LanguageContext';

const REQUEST_TABLES = ['requests', 'delivery_requests', 'medicine_requests', 'orders'] as const;
const MESSAGE_TABLES = ['messages', 'request_messages', 'chat_messages', 'order_messages'] as const;
const ROOM_TABLES = ['chat_rooms', 'rooms', 'conversations'] as const;

type RequestTable = (typeof REQUEST_TABLES)[number];
type MessageTable = (typeof MESSAGE_TABLES)[number];
type RoomTable = (typeof ROOM_TABLES)[number];
type CallState = 'idle' | 'calling' | 'ringing' | 'connected';

interface ChatThreadItem {
  id: string;
  patient_id: string;
  courier_id: string | null;
  medicine_name: string;
  pharmacy_name?: string | null;
  city: string;
  district?: string | null;
  address?: string | null;
  prescription_image_url?: string | null;
  status: string;
  created_at: string;
  peer_id?: string;
  peer_name?: string;
  peer_phone?: string;
  peer_last_seen?: string | null;
  peer_role_label?: string;
  unread_count?: number;
}

interface LocationPayload {
  lat: number;
  lng: number;
  label: string;
}

interface ChatMessageItem {
  id: string;
  request_id: string;
  sender_id: string;
  content: string;
  audio_url?: string | null;
  audio_duration?: number;
  location?: LocationPayload | null;
  created_at: string;
  is_read: boolean;
  read_at: string | null;
  optimistic?: boolean;
}

// محرك المؤثرات الصوتية التفاعلية عبر Web Audio API
function playChatSoundEffect(
  type: 'send' | 'receive' | 'recordStart' | 'recordStop' | 'location' | 'callConnected',
  enabled: boolean
) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'send') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(860, now + 0.09);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'receive') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(784, now);
      osc.frequency.setValueAtTime(1046.5, now + 0.08);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.23);
    } else if (type === 'recordStart') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.12);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'recordStop') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.12);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'location') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.07);
      osc.frequency.setValueAtTime(1174.66, now + 0.14);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'callConnected') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(783.99, now + 0.1);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.start(now);
      osc.stop(now + 0.28);
    }
  } catch {
    // تجاهل
  }
}

function getAuthenticatedSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    '';
  return createBrowserClient(url, key);
}

function isMissingRelationError(error: { message?: string; code?: string } | null): boolean {
  if (!error) return false;
  const msg = (error.message || '').toLowerCase();
  return (
    error.code === 'PGRST205' ||
    error.code === '42P01' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table') ||
    msg.includes('schema cache')
  );
}

function normalizeThread(
  raw: Record<string, any>,
  defaultMedicineLabel: string
): ChatThreadItem {
  let imageUrl =
    raw.prescription_image_url ||
    raw.prescription_url ||
    raw.image_url ||
    raw.recete_image_url ||
    '';
  const notes = raw.notes || raw.recete_code || '';

  if (!imageUrl && typeof notes === 'string') {
    const match = notes.match(/\[صورة الوصفة:\s*((?:https?:\/\/|data:image\/)[^\]]+)\]/);
    if (match?.[1]) imageUrl = match[1];
  }

  return {
    id: String(raw.id),
    patient_id: String(raw.patient_id || raw.user_id || ''),
    courier_id:
      raw.courier_id || raw.assigned_courier_id
        ? String(raw.courier_id || raw.assigned_courier_id)
        : null,
    medicine_name:
      raw.medicine_name || raw.medication_name || raw.title || defaultMedicineLabel,
    pharmacy_name: raw.pharmacy_name || '',
    city: raw.city || 'Bursa',
    district: raw.district || '',
    address: raw.address || raw.delivery_address || '',
    prescription_image_url: imageUrl || null,
    status: String(raw.status || 'pending').toLowerCase(),
    created_at: raw.created_at || new Date().toISOString(),
  };
}

function normalizeMessage(
  raw: Record<string, any>,
  defaultLocationLabel: string
): ChatMessageItem {
  const readAt = raw.read_at || null;
  const isRead = Boolean(raw.is_read || readAt);
  let content = String(raw.content || raw.message || raw.text || raw.body || '');
  let audioUrl: string | null = raw.audio_url || null;
  let audioDuration = Number(raw.audio_duration || 0);
  let location: LocationPayload | null = null;

  const voiceMatch = content.match(/^\[VOICE_NOTE\|([^|\]]+)\|(\d+)\]$/);
  if (voiceMatch) {
    audioUrl = audioUrl || voiceMatch[1];
    audioDuration = audioDuration || Number(voiceMatch[2] || 0);
    content = '';
  }

  const locMatch = content.match(
    /^\[LOCATION\|(-?\d+(?:\.\d+)?)\|(-?\d+(?:\.\d+)?)(?:\|([^\]]*))?\]$/
  );
  if (locMatch) {
    location = {
      lat: parseFloat(locMatch[1]),
      lng: parseFloat(locMatch[2]),
      label: locMatch[3] ? decodeURIComponent(locMatch[3]) : defaultLocationLabel,
    };
    content = '';
  }

  return {
    id: String(raw.id || `${raw.sender_id}-${raw.created_at || Date.now()}`),
    request_id: String(
      raw.request_id || raw.room_id || raw.order_id || raw.delivery_request_id || ''
    ),
    sender_id: String(raw.sender_id || raw.user_id || raw.author_id || ''),
    content,
    audio_url: audioUrl,
    audio_duration: audioDuration,
    location,
    created_at: raw.created_at || raw.sent_at || raw.inserted_at || new Date().toISOString(),
    is_read: isRead,
    read_at: readAt,
  };
}

function sortMessagesChronologically(items: ChatMessageItem[]): ChatMessageItem[] {
  return [...items].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
}

function buildMessagesSignature(items: ChatMessageItem[]): string {
  return items
    .map((m) => `${m.id}:${m.is_read ? 1 : 0}:${m.optimistic ? 1 : 0}`)
    .join('|');
}

function formatSeconds(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function formatTimeOnly(iso: string, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale || 'ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

function formatDayLabel(
  iso: string,
  locale: string,
  t: (key: string) => string
): string {
  try {
    const d = new Date(iso);
    const now = new Date();
    const isToday =
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear();

    if (isToday) return t('msg.today');

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday =
      d.getDate() === yesterday.getDate() &&
      d.getMonth() === yesterday.getMonth() &&
      d.getFullYear() === yesterday.getFullYear();

    if (isYesterday) return t('msg.yesterday');

    return new Intl.DateTimeFormat(locale || 'ar-EG', {
      day: 'numeric',
      month: 'long',
    }).format(d);
  } catch {
    return '';
  }
}

function formatLastSeenWhatsApp(
  lastSeenIso: string | null | undefined,
  locale: string,
  t: (key: string) => string
): string {
  if (!lastSeenIso) return t('msg.offlineNow');
  try {
    const seenDate = new Date(lastSeenIso);
    const now = new Date();
    const diffMs = now.getTime() - seenDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return t('msg.lastSeenJustNow');
    if (diffMins < 60) {
      if (diffMins === 1) return t('msg.lastSeenOneMin');
      if (diffMins === 2) return t('msg.lastSeenTwoMins');
      if (diffMins <= 10) return t('msg.lastSeenFewMins').replace('{mins}', String(diffMins));
      return t('msg.lastSeenManyMins').replace('{mins}', String(diffMins));
    }

    const timeStr = formatTimeOnly(lastSeenIso, locale);
    const isToday =
      seenDate.getDate() === now.getDate() &&
      seenDate.getMonth() === now.getMonth() &&
      seenDate.getFullYear() === now.getFullYear();

    if (isToday) return t('msg.lastSeenTodayAt').replace('{time}', timeStr);

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday =
      seenDate.getDate() === yesterday.getDate() &&
      seenDate.getMonth() === yesterday.getMonth() &&
      seenDate.getFullYear() === yesterday.getFullYear();

    if (isYesterday) return t('msg.lastSeenYesterdayAt').replace('{time}', timeStr);

    const dateStr = new Intl.DateTimeFormat(locale || 'ar-EG', {
      day: 'numeric',
      month: 'short',
    }).format(seenDate);

    return t('msg.lastSeenDateAt')
      .replace('{date}', dateStr)
      .replace('{time}', timeStr);
  } catch {
    return t('msg.offlineNow');
  }
}

// بطاقة الموقع الجغرافي التفاعلية
function LocationMessageCard({
  location,
  isMe,
}: {
  location: LocationPayload;
  isMe: boolean;
}) {
  const { dir, t } = useLanguage();
  const isRtl = dir === 'rtl';
  const [copied, setCopied] = useState(false);
  const googleMapsUrl = `https://www.google.com/maps?q=${location.lat},${location.lng}`;
  const coordsText = `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`;

  const handleCopyCoords = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(`${location.lat}, ${location.lng}`).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="w-[235px] sm:w-[270px] space-y-2 py-0.5">
      <a
        href={googleMapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`block relative h-28 rounded-xl overflow-hidden border transition group ${
          isMe
            ? 'bg-slate-950/90 border-slate-950/25'
            : 'bg-[#060c18] border-cyan-400/30 hover:border-cyan-400/60'
        }`}
      >
        <div
          className="absolute inset-0 opacity-25 group-hover:scale-105 transition-transform duration-500"
          style={{
            backgroundImage:
              'linear-gradient(to right, #22d3ee 1px, transparent 1px), linear-gradient(to bottom, #22d3ee 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.28),transparent_70%)]" />

        <div className="relative h-full flex flex-col items-center justify-center gap-1.5">
          <div className="relative flex items-center justify-center">
            <span className="absolute w-12 h-12 rounded-full bg-emerald-400/25 animate-ping" />
            <span className="absolute w-9 h-9 rounded-full bg-cyan-400/30 animate-pulse" />
            <div className="relative w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-cyan-400 text-slate-950 flex items-center justify-center shadow-lg shadow-emerald-500/40 group-hover:scale-110 transition-transform">
              <MapPin className="w-5 h-5 fill-current" />
            </div>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-slate-950/85 border border-white/10 text-[10px] font-extrabold text-cyan-200 tabular-nums">
            {coordsText}
          </span>
        </div>
      </a>

      <div className="space-y-0.5 px-0.5">
        <div
          className={`text-xs font-black flex items-center gap-1.5 ${
            isMe ? 'text-slate-950' : 'text-white'
          }`}
        >
          <Navigation className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{location.label}</span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 pt-0.5">
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`flex-1 py-2 px-3 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 active:scale-95 transition ${
            isMe
              ? 'bg-slate-950 text-cyan-300 hover:bg-slate-900'
              : `${
                  isRtl ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
                } from-cyan-400 to-teal-400 text-slate-950 hover:opacity-95`
          }`}
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>{t('msg.openInGoogleMaps')}</span>
        </a>

        <button
          type="button"
          onClick={handleCopyCoords}
          className={`p-2 rounded-xl border text-[11px] font-bold active:scale-95 transition cursor-pointer ${
            isMe
              ? 'bg-slate-950/15 border-slate-950/20 text-slate-950 hover:bg-slate-950/25'
              : 'bg-slate-800 border-white/10 text-slate-300 hover:text-white'
          }`}
          title={t('msg.copyCoordsTitle')}
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
}

// مشغل الرسالة الصوتية مع موجة ترددات تفاعلية حية
const WAVEFORM_BARS = [35, 65, 90, 50, 80, 100, 60, 40, 85, 95, 55, 75, 45, 90, 70, 50, 80, 40];

function VoiceMessagePlayer({
  src,
  durationSec,
  isMe,
}: {
  src: string;
  durationSec?: number;
  isMe: boolean;
}) {
  const { dir, t } = useLanguage();
  const isRtl = dir === 'rtl';
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(durationSec || 0);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
    } else {
      el.play().catch(() => {});
    }
  };

  const progressRatio = totalDuration > 0 ? Math.min(1, currentTime / totalDuration) : 0;

  return (
    <div className="flex items-center gap-2.5 min-w-[215px] sm:min-w-[245px] py-0.5">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setCurrentTime(0);
        }}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setTotalDuration(Math.round(d));
        }}
        onTimeUpdate={(e) => {
          setCurrentTime(e.currentTarget.currentTime);
        }}
      />

      <button
        type="button"
        onClick={togglePlay}
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 active:scale-90 transition cursor-pointer ${
          isMe
            ? 'bg-slate-950/15 hover:bg-slate-950/25 text-slate-950'
            : 'bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-400/35'
        }`}
        title={playing ? t('msg.pauseVoice') : t('msg.playVoice')}
      >
        {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
      </button>

      <div className="flex-1 space-y-1.5 min-w-0">
        <div
          onClick={(e) => {
            const el = audioRef.current;
            if (!el || !totalDuration) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const rawRatio = isRtl
              ? (rect.right - e.clientX) / rect.width
              : (e.clientX - rect.left) / rect.width;
            const ratio = Math.max(0, Math.min(1, rawRatio));
            el.currentTime = ratio * totalDuration;
            setCurrentTime(el.currentTime);
          }}
          className="h-6 flex items-center justify-between gap-[2px] cursor-pointer select-none"
        >
          {WAVEFORM_BARS.map((heightPct, idx) => {
            const barRatio = (idx + 1) / WAVEFORM_BARS.length;
            const isPlayed = barRatio <= progressRatio;
            return (
              <span
                key={idx}
                className={`flex-1 rounded-full transition-all duration-150 ${
                  playing ? 'animate-wave-bar' : ''
                } ${
                  isMe
                    ? isPlayed
                      ? 'bg-slate-950'
                      : 'bg-slate-950/25'
                    : isPlayed
                      ? 'bg-cyan-400'
                      : 'bg-slate-600'
                }`}
                style={{
                  height: `${heightPct}%`,
                  animationDelay: `${idx * 0.06}s`,
                }}
              />
            );
          })}
        </div>

        <div
          className={`flex items-center justify-between text-[10px] font-extrabold tabular-nums ${
            isMe ? 'text-slate-900/80' : 'text-slate-400'
          }`}
        >
          <span>{playing ? formatSeconds(currentTime) : formatSeconds(totalDuration)}</span>
          <span className="inline-flex items-center gap-1">
            <Mic className="w-2.5 h-2.5" />
            <span>{t('msg.voiceNoteLabel')}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

function ChatWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedIdFromUrl = searchParams.get('requestId') || '';
  const autoAnswerFromUrl = searchParams.get('autoAnswer') === '1';

  const { dir, t } = useLanguage();
  const isRtl = dir === 'rtl';
  const dateLocale = t('msg.dateLocale');

  const supabase = useMemo(() => getAuthenticatedSupabase(), []);
  const { user, role, loading: authLoading } = useUserRole();
  const onlineUserIds = useOnlineUsers();

  const [verifiedUser, setVerifiedUser] = useState<SupabaseUser | null>(null);
  const [authChecked, setAuthChecked] = useState<boolean>(false);
  const hasRedirectedToLoginRef = useRef<boolean>(false);

  const [reqTable, setReqTable] = useState<RequestTable | null>(null);
  const [msgTable, setMsgTable] = useState<MessageTable | null>(null);
  const [roomTable, setRoomTable] = useState<RoomTable | null>(null);

  const [threads, setThreads] = useState<ChatThreadItem[]>([]);
  const [selectedRequestId, setSelectedRequestId] = useState<string>(requestedIdFromUrl);
  const [activeRoomId, setActiveRoomId] = useState<string>(requestedIdFromUrl);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileShowChat, setMobileShowChat] = useState<boolean>(Boolean(requestedIdFromUrl));

  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [draftText, setDraftText] = useState('');
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendingLocation, setSendingLocation] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useState(true);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);
  const [peerIsTyping, setPeerIsTyping] = useState(false);

  // حالات تسجيل الصوت ومستوى الذبذبة الحي (Voice Note + Live Visualizer)
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [micLevels, setMicLevels] = useState<number[]>(() => Array(14).fill(20));
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingChunksRef = useRef<BlobPart[]>([]);
  const recordingStreamRef = useRef<MediaStream | null>(null);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const recordingSecondsRef = useRef<number>(0);
  const audioAnalyzerCtxRef = useRef<AudioContext | null>(null);
  const micAnimFrameRef = useRef<number | null>(null);

  // حالات المكالمة الصوتية المباشرة (WebRTC Voice Call)
  const [callState, setCallState] = useState<CallState>('idle');
  const [callSeconds, setCallSeconds] = useState(0);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [incomingCallerName, setIncomingCallerName] = useState<string>('');
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localCallStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const pendingOfferRef = useRef<RTCSessionDescriptionInit | null>(null);
  const pendingIceCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const ringBroadcastIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const callTimerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const autoAnsweredRef = useRef(false);

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const roomCacheRef = useRef<Record<string, string>>({});
  const roomChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const selectedIdRef = useRef<string>(requestedIdFromUrl);
  const loadedThreadIdRef = useRef<string>('');
  const lastMessagesSigRef = useRef<string>('');

  const activeUser = verifiedUser || (user as SupabaseUser | null);

  const loginRedirectUrl = useMemo(() => {
    const target = requestedIdFromUrl
      ? `/messages?requestId=${encodeURIComponent(requestedIdFromUrl)}`
      : '/messages';
    return `/login?redirectTo=${encodeURIComponent(target)}`;
  }, [requestedIdFromUrl]);

  const redirectToLoginOnce = useCallback(() => {
    if (hasRedirectedToLoginRef.current) return;
    hasRedirectedToLoginRef.current = true;
    router.replace(loginRedirectUrl);
  }, [loginRedirectUrl, router]);

  useEffect(() => {
    selectedIdRef.current = selectedRequestId;
  }, [selectedRequestId]);

  useEffect(() => {
    if (requestedIdFromUrl && requestedIdFromUrl !== selectedIdRef.current) {
      setSelectedRequestId(requestedIdFromUrl);
      setMobileShowChat(true);
    }
  }, [requestedIdFromUrl]);

  // قفل تمرير الصفحة الخلفية على الهاتف عند فتح المحادثة بملء الشاشة
  useEffect(() => {
    if (!mobileShowChat || typeof window === 'undefined') return;
    if (window.innerWidth >= 768) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileShowChat]);

  const ensureAuthenticatedUser = useCallback(async (): Promise<SupabaseUser | null> => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.user) return session.user;

    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    if (authUser) return authUser;

    if (user?.id) {
      return {
        id: user.id,
        email: user.email || '',
        app_metadata: {},
        user_metadata: {
          full_name: user.fullName || '',
          role: user.role || '',
        },
        aud: 'authenticated',
        created_at: '',
      } as SupabaseUser;
    }

    return null;
  }, [supabase, user]);

  // حارس المصادقة الآمن
  useEffect(() => {
    let cancelled = false;

    async function verifyAuthSession() {
      const resolved = await ensureAuthenticatedUser();
      if (cancelled) return;

      if (resolved?.id) {
        setVerifiedUser(resolved);
        setAuthChecked(true);
      } else if (!authLoading) {
        setVerifiedUser(null);
        setAuthChecked(true);
        redirectToLoginOnce();
      }
    }

    verifyAuthSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (cancelled) return;
      if (session?.user) {
        setVerifiedUser(session.user);
        setAuthChecked(true);
      } else if (event === 'SIGNED_OUT') {
        setVerifiedUser(null);
        setAuthChecked(true);
        redirectToLoginOnce();
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [authLoading, ensureAuthenticatedUser, redirectToLoginOnce, supabase]);

  const resolveTables = useCallback(async () => {
    let foundReq: RequestTable | null = reqTable;
    let foundMsg: MessageTable | null = msgTable;
    let foundRoom: RoomTable | null = roomTable;

    if (!foundReq) {
      for (const candidate of REQUEST_TABLES) {
        const probe = await supabase.from(candidate).select('id').limit(1);
        if (!isMissingRelationError(probe.error)) {
          foundReq = candidate;
          setReqTable(candidate);
          break;
        }
      }
    }

    if (!foundMsg) {
      for (const candidate of MESSAGE_TABLES) {
        const probe = await supabase.from(candidate).select('id').limit(1);
        if (!isMissingRelationError(probe.error)) {
          foundMsg = candidate;
          setMsgTable(candidate);
          break;
        }
      }
    }

    if (!foundRoom) {
      for (const candidate of ROOM_TABLES) {
        const probe = await supabase.from(candidate).select('id').limit(1);
        if (!isMissingRelationError(probe.error)) {
          foundRoom = candidate;
          setRoomTable(candidate);
          break;
        }
      }
    }

    return { foundReq, foundMsg, foundRoom };
  }, [msgTable, reqTable, roomTable, supabase]);

  const ensureRoomIdForRequest = useCallback(
    async (thread: ChatThreadItem | null, fallbackReqId: string): Promise<string> => {
      if (!fallbackReqId) return '';
      if (roomCacheRef.current[fallbackReqId]) {
        return roomCacheRef.current[fallbackReqId];
      }

      const { foundRoom } = await resolveTables();
      if (!foundRoom) {
        roomCacheRef.current[fallbackReqId] = fallbackReqId;
        return fallbackReqId;
      }

      const existingById = await supabase
        .from(foundRoom)
        .select('id')
        .eq('id', fallbackReqId)
        .maybeSingle();

      if (existingById.data?.id) {
        const resolved = String(existingById.data.id);
        roomCacheRef.current[fallbackReqId] = resolved;
        return resolved;
      }

      const roomPayload: Record<string, any> = {
        id: fallbackReqId,
        request_id: fallbackReqId,
        patient_id: thread?.patient_id || null,
        courier_id: thread?.courier_id || null,
      };

      for (let i = 0; i < 6; i++) {
        const created = await supabase
          .from(foundRoom)
          .upsert(roomPayload, { onConflict: 'id' })
          .select('id')
          .maybeSingle();

        if (!created.error && created.data?.id) {
          const resolved = String(created.data.id);
          roomCacheRef.current[fallbackReqId] = resolved;
          return resolved;
        }

        const badCol = created.error?.message?.match(/Could not find the '([^']+)' column/i)?.[1];
        if (badCol) {
          delete roomPayload[badCol];
          continue;
        }
        break;
      }

      roomCacheRef.current[fallbackReqId] = fallbackReqId;
      return fallbackReqId;
    },
    [resolveTables, supabase]
  );

  const loadThreads = useCallback(
    async (silent = false) => {
      const authUser = await ensureAuthenticatedUser();
      const uid = authUser?.id;

      if (!uid) {
        if (!silent) setLoadingThreads(false);
        return;
      }

      if (!silent) setLoadingThreads(true);
      try {
        const { foundReq, foundMsg } = await resolveTables();
        const lowerUid = uid.toLowerCase();
        const defaultMedLabel = t('msg.defaultMedicineName');
        let relevant: ChatThreadItem[] = [];

        if (foundReq) {
          const { data: allRows } = await supabase
            .from(foundReq)
            .select('*')
            .order('created_at', { ascending: false });

          const normalized = (allRows || []).map((row) => normalizeThread(row, defaultMedLabel));

          relevant = normalized.filter((item) => {
            if (requestedIdFromUrl && item.id === requestedIdFromUrl) return true;
            const isPatient = item.patient_id.toLowerCase() === lowerUid;
            const isCourier = (item.courier_id || '').toLowerCase() === lowerUid;
            return isPatient || isCourier;
          });

          if (requestedIdFromUrl && !relevant.some((item) => item.id === requestedIdFromUrl)) {
            const { data: singleRow } = await supabase
              .from(foundReq)
              .select('*')
              .eq('id', requestedIdFromUrl)
              .maybeSingle();

            if (singleRow) {
              relevant = [normalizeThread(singleRow, defaultMedLabel), ...relevant];
            }
          }
        }

        if (requestedIdFromUrl && !relevant.some((item) => item.id === requestedIdFromUrl)) {
          relevant = [
            {
              id: requestedIdFromUrl,
              patient_id: role === 'courier' ? '' : uid,
              courier_id: role === 'courier' ? uid : null,
              medicine_name: t('msg.defaultDeliveryRequest'),
              city: 'Bursa',
              status: 'pending',
              created_at: new Date().toISOString(),
            },
            ...relevant,
          ];
        }

        const peerIds = Array.from(
          new Set(
            relevant
              .map((item) =>
                item.patient_id.toLowerCase() === lowerUid ? item.courier_id : item.patient_id
              )
              .filter((id): id is string => Boolean(id))
          )
        );

        let profilesMap: Record<
          string,
          { full_name?: string; phone?: string; last_seen_at?: string | null }
        > = {};
        if (peerIds.length > 0) {
          const { data: profs } = await supabase
            .from('profiles')
            .select('id, full_name, phone, last_seen_at')
            .in('id', peerIds);

          for (const p of profs || []) {
            profilesMap[String(p.id).toLowerCase()] = {
              full_name: p.full_name,
              phone: p.phone,
              last_seen_at: p.last_seen_at || null,
            };
          }
        }

        const unreadMap: Record<string, number> = {};
        if (foundMsg && relevant.length > 0) {
          const unreadRes = await supabase
            .from(foundMsg)
            .select('request_id, room_id, sender_id, is_read, read_at')
            .neq('sender_id', uid);

          if (unreadRes.data) {
            for (const m of unreadRes.data) {
              if (!m.is_read && !m.read_at) {
                const key = String(m.request_id || m.room_id || '');
                if (key) unreadMap[key] = (unreadMap[key] || 0) + 1;
              }
            }
          }
        }

        const enriched = relevant.map((item) => {
          const amIPatient = item.patient_id
            ? item.patient_id.toLowerCase() === lowerUid
            : role !== 'courier';
          const peerId = (amIPatient ? item.courier_id : item.patient_id) || '';
          const peerInfo = profilesMap[peerId.toLowerCase()];

          return {
            ...item,
            peer_id: peerId,
            peer_name:
              peerInfo?.full_name ||
              (amIPatient
                ? item.courier_id
                  ? t('msg.verifiedCourier')
                  : t('msg.waitingForCourier')
                : t('msg.patientRoleFull')),
            peer_phone: peerInfo?.phone || '',
            peer_last_seen: peerInfo?.last_seen_at || null,
            peer_role_label: amIPatient ? t('msg.courierRoleLabel') : t('msg.patientRoleLabel'),
            unread_count: unreadMap[item.id] || 0,
          };
        });

        setThreads((prev) => {
          if (
            silent &&
            prev.length === enriched.length &&
            prev.every(
              (p, idx) =>
                p.id === enriched[idx].id &&
                p.status === enriched[idx].status &&
                p.courier_id === enriched[idx].courier_id &&
                p.peer_name === enriched[idx].peer_name &&
                p.unread_count === enriched[idx].unread_count
            )
          ) {
            return prev;
          }
          return enriched;
        });

        if (requestedIdFromUrl && enriched.some((item) => item.id === requestedIdFromUrl)) {
          setSelectedRequestId(requestedIdFromUrl);
          setMobileShowChat(true);
        } else if (!selectedIdRef.current && enriched.length > 0) {
          setSelectedRequestId(enriched[0].id);
        }
      } catch {
        // الحفاظ على القائمة الحالية عند أي خطأ شبكي عابر
      } finally {
        if (!silent) setLoadingThreads(false);
      }
    },
    [ensureAuthenticatedUser, requestedIdFromUrl, resolveTables, role, supabase, t]
  );

  useEffect(() => {
    if (authChecked && activeUser?.id) {
      loadThreads(false);
    }
  }, [activeUser?.id, authChecked, loadThreads]);

  const activeThread = useMemo(
    () => threads.find((item) => item.id === selectedRequestId) || null,
    [selectedRequestId, threads]
  );

  const activeThreadRef = useRef<ChatThreadItem | null>(null);
  useEffect(() => {
    activeThreadRef.current = activeThread;
  }, [activeThread]);

  // التحقق الصارم: لا يُسمح بالدردشة أو الاتصال الصوتي إلا بعد قبول الطلب من مندوب
  const isOrderAccepted = useMemo(() => {
    if (!activeThread) return false;
    const blockedStatuses = ['pending', 'cancelled', 'rejected'];
    if (blockedStatuses.includes(activeThread.status)) return false;
    return (
      Boolean(activeThread.courier_id) ||
      ['accepted', 'in_progress', 'picked_up', 'completed', 'delivered'].includes(
        activeThread.status
      )
    );
  }, [activeThread]);

  // تحديث حي لحالة الطلب وبيانات المندوب عند القبول في الوقت الفعلي
  useEffect(() => {
    if (!selectedRequestId || !activeUser?.id) return;
    const targetReqTable = reqTable || 'requests';

    const reqChannel = supabase
      .channel(`live-request-status-${selectedRequestId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: targetReqTable,
          filter: `id=eq.${selectedRequestId}`,
        },
        (payload) => {
          const updated = normalizeThread(
            payload.new as Record<string, any>,
            t('msg.defaultMedicineName')
          );
          setThreads((prev) =>
            prev.map((item) =>
              item.id === updated.id
                ? {
                    ...item,
                    status: updated.status,
                    courier_id: updated.courier_id || item.courier_id,
                  }
                : item
            )
          );
          loadThreads(true);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(reqChannel);
    };
  }, [activeUser?.id, loadThreads, reqTable, selectedRequestId, supabase, t]);

  // فحص دوري تلقائي أثناء انتظار قبول المندوب لفتح الدردشة فور القبول
  useEffect(() => {
    if (!selectedRequestId || !activeUser?.id || isOrderAccepted) return;
    const waitInterval = setInterval(() => {
      loadThreads(true);
    }, 4000);
    return () => clearInterval(waitInterval);
  }, [activeUser?.id, isOrderAccepted, loadThreads, selectedRequestId]);

  useEffect(() => {
    const peerId = activeThread?.peer_id;
    if (!peerId || !activeUser?.id) return;

    const refreshPeerLastSeen = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('last_seen_at')
        .eq('id', peerId)
        .maybeSingle();

      if (data?.last_seen_at) {
        setThreads((prev) =>
          prev.map((item) =>
            item.peer_id === peerId ? { ...item, peer_last_seen: data.last_seen_at } : item
          )
        );
      }
    };

    refreshPeerLastSeen();
    const timer = setInterval(refreshPeerLastSeen, 15000);
    return () => clearInterval(timer);
  }, [activeThread?.peer_id, activeUser?.id, supabase]);

  useEffect(() => {
    if (!selectedRequestId || !activeUser?.id) return;
    let cancelled = false;
    ensureRoomIdForRequest(activeThreadRef.current, selectedRequestId).then((resolvedRoom) => {
      if (!cancelled && resolvedRoom) {
        setActiveRoomId(resolvedRoom);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeUser?.id, ensureRoomIdForRequest, selectedRequestId]);

  const markIncomingAsRead = useCallback(
    async (reqId: string, roomId: string) => {
      const uid = activeUser?.id;
      if (!uid || !reqId) return;
      if (typeof document !== 'undefined' && document.hidden) return;

      try {
        const { foundMsg } = await resolveTables();
        if (!foundMsg) return;

        const nowIso = new Date().toISOString();

        await supabase
          .from(foundMsg)
          .update({ is_read: true, read_at: nowIso })
          .eq('request_id', reqId)
          .neq('sender_id', uid)
          .eq('is_read', false);

        if (roomId && roomId !== reqId) {
          await supabase
            .from(foundMsg)
            .update({ is_read: true, read_at: nowIso })
            .eq('room_id', roomId)
            .neq('sender_id', uid)
            .eq('is_read', false);
        }

        setThreads((prev) =>
          prev.map((item) => (item.id === reqId ? { ...item, unread_count: 0 } : item))
        );
      } catch {
        // تجاهل
      }
    },
    [activeUser?.id, resolveTables, supabase]
  );

  const fetchMessagesForThread = useCallback(
    async (reqId: string, silent = false) => {
      if (!reqId) return;
      const authUser = await ensureAuthenticatedUser();
      if (!authUser?.id) return;

      const isFirstLoadForThread = loadedThreadIdRef.current !== reqId;
      if (!silent && isFirstLoadForThread) {
        setLoadingMessages(true);
      }

      try {
        const { foundMsg } = await resolveTables();
        if (!foundMsg) {
          if (isFirstLoadForThread) {
            setMessages([]);
            loadedThreadIdRef.current = reqId;
          }
          return;
        }

        const roomId = await ensureRoomIdForRequest(activeThreadRef.current, reqId);

        let res = await supabase.from(foundMsg).select('*').eq('room_id', roomId);

        if (res.error) {
          res = await supabase.from(foundMsg).select('*').eq('request_id', reqId);
        } else if (!res.data || res.data.length === 0) {
          const altRes = await supabase.from(foundMsg).select('*').eq('request_id', reqId);
          if (!altRes.error && altRes.data && altRes.data.length > 0) {
            res = altRes;
          }
        }

        if (!res.error) {
          const defaultLocLabel = t('msg.defaultLocationLabel');
          const normalizedList = (res.data || []).map((row) =>
            normalizeMessage(row, defaultLocLabel)
          );
          const sorted = sortMessagesChronologically(normalizedList);
          const nextSig = buildMessagesSignature(sorted);

          if (isFirstLoadForThread || nextSig !== lastMessagesSigRef.current) {
            lastMessagesSigRef.current = nextSig;
            setMessages(sorted);
          }
          loadedThreadIdRef.current = reqId;

          const myId = authUser.id.toLowerCase();
          const hasUnreadIncoming = sorted.some(
            (m) => myId && m.sender_id.toLowerCase() !== myId && !m.is_read
          );
          if (hasUnreadIncoming) {
            markIncomingAsRead(reqId, roomId);
          }
        }
      } finally {
        setLoadingMessages(false);
      }
    },
    [ensureAuthenticatedUser, ensureRoomIdForRequest, markIncomingAsRead, resolveTables, supabase, t]
  );

  // تنظيف موارد المكالمة الصوتية
  const cleanupCallResources = useCallback(() => {
    if (ringBroadcastIntervalRef.current) {
      clearInterval(ringBroadcastIntervalRef.current);
      ringBroadcastIntervalRef.current = null;
    }
    if (callTimerIntervalRef.current) {
      clearInterval(callTimerIntervalRef.current);
      callTimerIntervalRef.current = null;
    }
    if (localCallStreamRef.current) {
      localCallStreamRef.current.getTracks().forEach((track) => track.stop());
      localCallStreamRef.current = null;
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
    }
    pendingOfferRef.current = null;
    pendingIceCandidatesRef.current = [];
    setIsMicMuted(false);
    setCallSeconds(0);
    setCallState('idle');
  }, []);

  const endVoiceCall = useCallback(
    (notifyPeer = true) => {
      if (notifyPeer && roomChannelRef.current && activeUser?.id) {
        roomChannelRef.current.send({
          type: 'broadcast',
          event: 'webrtc-end',
          payload: { senderId: activeUser.id },
        });
      }
      if (notifyPeer && activeThread?.peer_id) {
        const peerRingChannel = supabase.channel(
          `call-ring-${activeThread.peer_id.toLowerCase()}`
        );
        peerRingChannel.subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            peerRingChannel
              .send({
                type: 'broadcast',
                event: 'cancel-call',
                payload: { requestId: selectedRequestId },
              })
              .finally(() => supabase.removeChannel(peerRingChannel));
          }
        });
      }
      cleanupCallResources();
    },
    [activeThread?.peer_id, activeUser?.id, cleanupCallResources, selectedRequestId, supabase]
  );

  const createWebRTCPeerConnection = useCallback(
    (stream: MediaStream, uid: string) => {
      const pc = new RTCPeerConnection({
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
        ],
      });

      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream);
      });

      pc.ontrack = (event) => {
        if (remoteAudioRef.current && event.streams[0]) {
          remoteAudioRef.current.srcObject = event.streams[0];
          remoteAudioRef.current.play().catch(() => {});
        }
      };

      pc.onicecandidate = (event) => {
        if (event.candidate && roomChannelRef.current && uid) {
          roomChannelRef.current.send({
            type: 'broadcast',
            event: 'webrtc-ice',
            payload: {
              senderId: uid,
              candidate: event.candidate.toJSON(),
            },
          });
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          setCallState('connected');
          playChatSoundEffect('callConnected', soundEffectsEnabled);
          if (ringBroadcastIntervalRef.current) {
            clearInterval(ringBroadcastIntervalRef.current);
            ringBroadcastIntervalRef.current = null;
          }
          if (!callTimerIntervalRef.current) {
            callTimerIntervalRef.current = setInterval(() => {
              setCallSeconds((prev) => prev + 1);
            }, 1000);
          }
        } else if (['disconnected', 'failed', 'closed'].includes(pc.connectionState)) {
          cleanupCallResources();
        }
      };

      peerConnectionRef.current = pc;
      return pc;
    },
    [cleanupCallResources, soundEffectsEnabled]
  );

  const startVoiceCall = useCallback(async () => {
    if (!activeThread || !isOrderAccepted || callState !== 'idle') return;

    const authUser = await ensureAuthenticatedUser();
    if (!authUser?.id) {
      setFeedbackError(t('msg.errLoginForCall'));
      redirectToLoginOnce();
      return;
    }
    setFeedbackError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localCallStreamRef.current = stream;
      setCallState('calling');

      const pc = createWebRTCPeerConnection(stream, authUser.id);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      const callerDisplayName =
        authUser.user_metadata?.full_name ||
        (role === 'courier' ? t('msg.courierRoleLabel') : t('msg.patientRoleLabel'));

      const sendOfferBroadcast = () => {
        roomChannelRef.current?.send({
          type: 'broadcast',
          event: 'webrtc-offer',
          payload: {
            senderId: authUser.id,
            callerName: callerDisplayName,
            offer,
          },
        });

        if (activeThread.peer_id) {
          const peerRing = supabase.channel(`call-ring-${activeThread.peer_id.toLowerCase()}`);
          peerRing.subscribe((status) => {
            if (status === 'SUBSCRIBED') {
              peerRing
                .send({
                  type: 'broadcast',
                  event: 'incoming-call',
                  payload: {
                    requestId: selectedRequestId,
                    callerId: authUser.id,
                    callerName: callerDisplayName,
                  },
                })
                .finally(() => supabase.removeChannel(peerRing));
            }
          });
        }
      };

      sendOfferBroadcast();
      ringBroadcastIntervalRef.current = setInterval(sendOfferBroadcast, 2500);
    } catch {
      cleanupCallResources();
      setFeedbackError(t('msg.errMicForCall'));
    }
  }, [
    activeThread,
    callState,
    cleanupCallResources,
    createWebRTCPeerConnection,
    ensureAuthenticatedUser,
    isOrderAccepted,
    redirectToLoginOnce,
    role,
    selectedRequestId,
    supabase,
    t,
  ]);

  const answerVoiceCall = useCallback(async () => {
    const authUser = await ensureAuthenticatedUser();
    if (!authUser?.id) {
      setFeedbackError(t('msg.errLoginForAnswer'));
      redirectToLoginOnce();
      return;
    }
    if (!pendingOfferRef.current) return;
    setFeedbackError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localCallStreamRef.current = stream;

      const pc = createWebRTCPeerConnection(stream, authUser.id);
      await pc.setRemoteDescription(new RTCSessionDescription(pendingOfferRef.current));

      for (const candidate of pendingIceCandidatesRef.current) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
      }
      pendingIceCandidatesRef.current = [];

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      roomChannelRef.current?.send({
        type: 'broadcast',
        event: 'webrtc-answer',
        payload: {
          senderId: authUser.id,
          answer,
        },
      });

      setCallState('connected');
      playChatSoundEffect('callConnected', soundEffectsEnabled);
      if (!callTimerIntervalRef.current) {
        callTimerIntervalRef.current = setInterval(() => {
          setCallSeconds((prev) => prev + 1);
        }, 1000);
      }
    } catch {
      cleanupCallResources();
      setFeedbackError(t('msg.errMicForAnswer'));
    }
  }, [
    cleanupCallResources,
    createWebRTCPeerConnection,
    ensureAuthenticatedUser,
    redirectToLoginOnce,
    soundEffectsEnabled,
    t,
  ]);

  const toggleCallMute = () => {
    if (!localCallStreamRef.current) return;
    const nextMuted = !isMicMuted;
    localCallStreamRef.current.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });
    setIsMicMuted(nextMuted);
  };

  // تثبيت المراجع لمنع إعادة اشتراك القناة أو ارتعاش التحميل المتكرر
  const fetchMessagesRef = useRef(fetchMessagesForThread);
  const markReadRef = useRef(markIncomingAsRead);
  const answerCallRef = useRef(answerVoiceCall);
  const cleanupCallRef = useRef(cleanupCallResources);
  const soundEnabledRef = useRef(soundEffectsEnabled);

  useEffect(() => {
    fetchMessagesRef.current = fetchMessagesForThread;
    markReadRef.current = markIncomingAsRead;
    answerCallRef.current = answerVoiceCall;
    cleanupCallRef.current = cleanupCallResources;
    soundEnabledRef.current = soundEffectsEnabled;
  }, [
    answerVoiceCall,
    cleanupCallResources,
    fetchMessagesForThread,
    markIncomingAsRead,
    soundEffectsEnabled,
  ]);

  useEffect(() => {
    if (!selectedRequestId || !activeUser?.id) return;

    const isSwitchingRoom = loadedThreadIdRef.current !== selectedRequestId;
    if (isSwitchingRoom) {
      lastMessagesSigRef.current = '';
      setMessages([]);
    }

    fetchMessagesRef.current(selectedRequestId, !isSwitchingRoom);
    setPeerIsTyping(false);

    const activeTable = msgTable || 'messages';
    const targetRoom = activeRoomId || selectedRequestId;
    const myId = activeUser.id.toLowerCase();
    const defaultLocLabel = t('msg.defaultLocationLabel');

    const roomTopic = `chat-room-${targetRoom}`;
    const existingRoom = supabase
      .getChannels()
      .find((ch) => ch.topic === `realtime:${roomTopic}`);
    if (existingRoom) {
      supabase.removeChannel(existingRoom);
    }

    const channel = supabase
      .channel(roomTopic)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: activeTable,
        },
        (payload) => {
          const incoming = normalizeMessage(
            payload.new as Record<string, any>,
            defaultLocLabel
          );
          if (incoming.request_id === selectedRequestId || incoming.request_id === targetRoom) {
            setMessages((prev) => {
              if (prev.some((m) => m.id === incoming.id)) return prev;
              const withoutOptimistic = prev.filter(
                (m) =>
                  !(
                    m.optimistic &&
                    (m.content === incoming.content ||
                      Boolean(m.audio_url && incoming.audio_url) ||
                      Boolean(m.location && incoming.location))
                  )
              );
              const updated = sortMessagesChronologically([...withoutOptimistic, incoming]);
              lastMessagesSigRef.current = buildMessagesSignature(updated);
              return updated;
            });

            if (myId && incoming.sender_id.toLowerCase() !== myId) {
              setPeerIsTyping(false);
              playChatSoundEffect('receive', soundEnabledRef.current);
              markReadRef.current(selectedRequestId, targetRoom);
            }
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: activeTable,
        },
        (payload) => {
          const updated = normalizeMessage(
            payload.new as Record<string, any>,
            defaultLocLabel
          );
          if (updated.request_id === selectedRequestId || updated.request_id === targetRoom) {
            setMessages((prev) => {
              const next = prev.map((m) =>
                m.id === updated.id
                  ? { ...m, is_read: updated.is_read, read_at: updated.read_at }
                  : m
              );
              lastMessagesSigRef.current = buildMessagesSignature(next);
              return next;
            });
          }
        }
      )
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (payload?.userId && String(payload.userId).toLowerCase() !== myId) {
          setPeerIsTyping(Boolean(payload.isTyping));
        }
      })
      .on('broadcast', { event: 'webrtc-offer' }, ({ payload }) => {
        if (!payload?.senderId || String(payload.senderId).toLowerCase() === myId) return;
        pendingOfferRef.current = payload.offer;
        setIncomingCallerName(
          payload.callerName || activeThreadRef.current?.peer_name || t('msg.requestPeerFallback')
        );

        setCallState((prev) => {
          if (prev === 'idle') {
            if (autoAnswerFromUrl && !autoAnsweredRef.current) {
              autoAnsweredRef.current = true;
              setTimeout(() => answerCallRef.current(), 150);
              return 'connected';
            }
            return 'ringing';
          }
          return prev;
        });
      })
      .on('broadcast', { event: 'webrtc-answer' }, async ({ payload }) => {
        if (!payload?.senderId || String(payload.senderId).toLowerCase() === myId) return;
        if (peerConnectionRef.current && payload.answer) {
          await peerConnectionRef.current
            .setRemoteDescription(new RTCSessionDescription(payload.answer))
            .catch(() => {});
          for (const candidate of pendingIceCandidatesRef.current) {
            await peerConnectionRef.current
              .addIceCandidate(new RTCIceCandidate(candidate))
              .catch(() => {});
          }
          pendingIceCandidatesRef.current = [];
        }
      })
      .on('broadcast', { event: 'webrtc-ice' }, async ({ payload }) => {
        if (!payload?.senderId || String(payload.senderId).toLowerCase() === myId) return;
        if (payload.candidate) {
          if (peerConnectionRef.current && peerConnectionRef.current.remoteDescription) {
            await peerConnectionRef.current
              .addIceCandidate(new RTCIceCandidate(payload.candidate))
              .catch(() => {});
          } else {
            pendingIceCandidatesRef.current.push(payload.candidate);
          }
        }
      })
      .on('broadcast', { event: 'webrtc-end' }, ({ payload }) => {
        if (!payload?.senderId || String(payload.senderId).toLowerCase() === myId) return;
        cleanupCallRef.current();
      })
      .subscribe();

    roomChannelRef.current = channel;

    const handleVisibilityFocus = () => {
      if (!document.hidden) {
        markReadRef.current(selectedRequestId, targetRoom);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityFocus);
    window.addEventListener('focus', handleVisibilityFocus);

    const pollInterval = setInterval(() => {
      fetchMessagesRef.current(selectedRequestId, true);
    }, 4500);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityFocus);
      window.removeEventListener('focus', handleVisibilityFocus);
      supabase.removeChannel(channel);
      roomChannelRef.current = null;
      clearInterval(pollInterval);
    };
  }, [activeRoomId, activeUser?.id, autoAnswerFromUrl, msgTable, selectedRequestId, supabase, t]);

  // تمرير حاوية الرسائل الداخلية فقط دون تحريك الصفحة أو القفز للأسفل
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    requestAnimationFrame(() => {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: 'smooth',
      });
    });
  }, [messages.length, selectedRequestId, peerIsTyping]);

  function broadcastTypingStatus(isTyping: boolean) {
    if (!roomChannelRef.current || !activeUser?.id || !isOrderAccepted) return;
    roomChannelRef.current.send({
      type: 'broadcast',
      event: 'typing',
      payload: { userId: activeUser.id, isTyping },
    });
  }

  function handleDraftChange(val: string) {
    if (!activeUser?.id || !isOrderAccepted) return;
    setDraftText(val);
    broadcastTypingStatus(val.trim().length > 0);

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      broadcastTypingStatus(false);
    }, 2200);
  }

  async function insertAdaptiveMessage(
    targetTable: MessageTable,
    payloadInit: Record<string, any>,
    contextIds: { roomId: string; requestId: string; senderId: string; peerId?: string }
  ) {
    const payload = { ...payloadInit };
    const defaultLocLabel = t('msg.defaultLocationLabel');

    for (let attempt = 0; attempt < 10; attempt++) {
      const { data, error } = await supabase
        .from(targetTable)
        .insert(payload)
        .select('*')
        .maybeSingle();

      if (!error) return data ? normalizeMessage(data, defaultLocLabel) : null;

      const msg = error.message || '';

      const badCol = msg.match(/Could not find the '([^']+)' column/i)?.[1];
      if (badCol) {
        if (badCol === 'content') {
          payload.message = payload.content;
          delete payload.content;
          continue;
        }
        if (badCol === 'message') {
          payload.text = payload.message;
          delete payload.message;
          continue;
        }
        if (badCol === 'sender_id') {
          payload.user_id = payload.sender_id;
          delete payload.sender_id;
          continue;
        }
        delete payload[badCol];
        continue;
      }

      const nullCol = msg.match(/null value in column "([^"]+)"/i)?.[1];
      if (nullCol) {
        if (nullCol === 'room_id') {
          payload.room_id = contextIds.roomId;
          continue;
        }
        if (nullCol === 'request_id') {
          payload.request_id = contextIds.requestId;
          continue;
        }
        if (nullCol === 'sender_id' || nullCol === 'user_id') {
          payload[nullCol] = contextIds.senderId;
          continue;
        }
        if ((nullCol === 'receiver_id' || nullCol === 'recipient_id') && contextIds.peerId) {
          payload[nullCol] = contextIds.peerId;
          continue;
        }
      }

      throw new Error(msg);
    }
    return null;
  }

  // إرسال رسالة نصية — محمي بالكامل ولا يعمل قبل قبول المندوب
  async function handleSendMessage(customText?: string) {
    if (!isOrderAccepted) return;

    const textToSend = (customText ?? draftText).trim();
    if (!textToSend || !selectedRequestId || sending) return;

    const authUser = await ensureAuthenticatedUser();
    const uid = authUser?.id;

    if (!uid) {
      setFeedbackError(t('msg.errLoginForSend'));
      redirectToLoginOnce();
      return;
    }

    setFeedbackError(null);
    if (!customText) setDraftText('');
    broadcastTypingStatus(false);
    playChatSoundEffect('send', soundEffectsEnabled);

    const tempId = `temp-${Date.now()}`;
    const optimisticMsg: ChatMessageItem = {
      id: tempId,
      request_id: selectedRequestId,
      sender_id: uid,
      content: textToSend,
      created_at: new Date().toISOString(),
      is_read: false,
      read_at: null,
      optimistic: true,
    };

    setMessages((prev) => [...prev, optimisticMsg]);
    setSending(true);

    try {
      const { foundMsg } = await resolveTables();
      if (!foundMsg) {
        throw new Error(t('msg.errNoMessagesTable'));
      }

      const resolvedRoomId = await ensureRoomIdForRequest(activeThread, selectedRequestId);
      setActiveRoomId(resolvedRoomId);

      const saved = await insertAdaptiveMessage(
        foundMsg,
        {
          room_id: resolvedRoomId,
          request_id: selectedRequestId,
          sender_id: uid,
          content: textToSend,
          is_read: false,
        },
        {
          roomId: resolvedRoomId,
          requestId: selectedRequestId,
          senderId: uid,
          peerId: activeThread?.peer_id,
        }
      );

      if (saved) {
        setMessages((prev) => {
          const updated = prev.map((m) => (m.id === tempId ? saved : m));
          lastMessagesSigRef.current = buildMessagesSignature(updated);
          return updated;
        });
      } else {
        await fetchMessagesForThread(selectedRequestId, true);
      }
    } catch (err: any) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setFeedbackError(err?.message || t('msg.errSendFailed'));
    } finally {
      setSending(false);
      inputRef.current?.focus({ preventScroll: true });
    }
  }

  // إرسال الموقع الجغرافي الحالي للمريض عبر GPS — يعمل فقط بعد قبول المندوب
  async function handleSendPatientLocation() {
    if (!isOrderAccepted || !selectedRequestId || sendingLocation) return;

    const authUser = await ensureAuthenticatedUser();
    const uid = authUser?.id;
    if (!uid) {
      setFeedbackError(t('msg.errLoginForLocation'));
      redirectToLoginOnce();
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setFeedbackError(t('msg.errNoGpsSupport'));
      return;
    }

    setFeedbackError(null);
    setSendingLocation(true);

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 0,
        });
      });

      const lat = position.coords.latitude;
      const lng = position.coords.longitude;

      let areaLabel = activeThread?.address || t('msg.defaultGpsLabel');
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2500);
        const geoRes = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=${t(
            'msg.geoAcceptLang'
          )}`,
          { signal: controller.signal }
        );
        clearTimeout(timer);
        if (geoRes.ok) {
          const geoJson = await geoRes.json();
          const addr = geoJson?.address || {};
          const parts = [
            addr.road || addr.neighbourhood || addr.suburb,
            addr.town || addr.city_district || addr.city || addr.province,
          ].filter(Boolean);
          if (parts.length > 0) {
            areaLabel = parts.join(' - ');
          }
        }
      } catch {
        // الإبقاء على الوصف الافتراضي
      }

      playChatSoundEffect('location', soundEffectsEnabled);

      const tempId = `temp-loc-${Date.now()}`;
      const optimisticLocMsg: ChatMessageItem = {
        id: tempId,
        request_id: selectedRequestId,
        sender_id: uid,
        content: '',
        location: { lat, lng, label: areaLabel },
        created_at: new Date().toISOString(),
        is_read: false,
        read_at: null,
        optimistic: true,
      };
      setMessages((prev) => [...prev, optimisticLocMsg]);

      const { foundMsg } = await resolveTables();
      if (!foundMsg) throw new Error(t('msg.errTableMissing'));

      const resolvedRoomId = await ensureRoomIdForRequest(activeThread, selectedRequestId);
      const encodedLocation = `[LOCATION|${lat}|${lng}|${encodeURIComponent(areaLabel)}]`;

      const saved = await insertAdaptiveMessage(
        foundMsg,
        {
          room_id: resolvedRoomId,
          request_id: selectedRequestId,
          sender_id: uid,
          content: encodedLocation,
          is_read: false,
        },
        {
          roomId: resolvedRoomId,
          requestId: selectedRequestId,
          senderId: uid,
          peerId: activeThread?.peer_id,
        }
      );

      if (saved) {
        setMessages((prev) => {
          const updated = prev.map((m) => (m.id === tempId ? saved : m));
          lastMessagesSigRef.current = buildMessagesSignature(updated);
          return updated;
        });
      } else {
        await fetchMessagesForThread(selectedRequestId, true);
      }
    } catch (err: any) {
      if (err?.code === 1) {
        setFeedbackError(t('msg.errLocationDenied'));
      } else if (err?.code === 3) {
        setFeedbackError(t('msg.errLocationTimeout'));
      } else {
        setFeedbackError(err?.message || t('msg.errLocationGeneric'));
      }
    } finally {
      setSendingLocation(false);
    }
  }

  // تحديث حالة الطلب من داخل المحادثة (للمندوب المسجّل)
  async function handleMarkRequestCompleted() {
    if (!selectedRequestId || updatingStatus) return;
    const authUser = await ensureAuthenticatedUser();
    if (!authUser?.id) {
      redirectToLoginOnce();
      return;
    }

    setUpdatingStatus(true);
    setFeedbackError(null);

    try {
      const { foundReq } = await resolveTables();
      if (!foundReq) return;

      const { error } = await supabase
        .from(foundReq)
        .update({ status: 'completed' })
        .eq('id', selectedRequestId);

      if (error) throw error;

      setThreads((prev) =>
        prev.map((item) =>
          item.id === selectedRequestId ? { ...item, status: 'completed' } : item
        )
      );
      await handleSendMessage(t('msg.deliveryCompletedAutoMsg'));
    } catch (err: any) {
      setFeedbackError(err?.message || t('msg.errUpdateStatus'));
    } finally {
      setUpdatingStatus(false);
    }
  }

  function stopMicVisualizer() {
    if (micAnimFrameRef.current) {
      cancelAnimationFrame(micAnimFrameRef.current);
      micAnimFrameRef.current = null;
    }
    if (audioAnalyzerCtxRef.current) {
      audioAnalyzerCtxRef.current.close().catch(() => {});
      audioAnalyzerCtxRef.current = null;
    }
    setMicLevels(Array(14).fill(20));
  }

  // بدء تسجيل رسالة صوتية — يعمل فقط بعد قبول المندوب
  async function startVoiceRecording() {
    if (!isOrderAccepted || isRecording || uploadingAudio || !selectedRequestId) return;

    const authUser = await ensureAuthenticatedUser();
    if (!authUser?.id) {
      setFeedbackError(t('msg.errLoginForVoice'));
      redirectToLoginOnce();
      return;
    }

    setFeedbackError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStreamRef.current = stream;

      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioAnalyzerCtxRef.current = ctx;
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          const dataArray = new Uint8Array(analyser.frequencyBinCount);

          const updateLevels = () => {
            analyser.getByteFrequencyData(dataArray);
            const bars = Array.from({ length: 14 }, (_, i) => {
              const val = dataArray[i * 2] || 0;
              return Math.max(18, Math.min(100, Math.round((val / 255) * 100)));
            });
            setMicLevels(bars);
            micAnimFrameRef.current = requestAnimationFrame(updateLevels);
          };
          updateLevels();
        }
      } catch {
        // تجاهل في حال عدم دعم AnalyserNode
      }

      const supportedTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      let chosenType = '';
      for (const mime of supportedTypes) {
        if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mime)) {
          chosenType = mime;
          break;
        }
      }

      const recorder = chosenType
        ? new MediaRecorder(stream, { mimeType: chosenType })
        : new MediaRecorder(stream);

      recordingChunksRef.current = [];
      recordingSecondsRef.current = 0;
      setRecordingSeconds(0);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordingChunksRef.current.push(e.data);
        }
      };

      recorder.start(200);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      playChatSoundEffect('recordStart', soundEffectsEnabled);

      recordingTimerRef.current = setInterval(() => {
        recordingSecondsRef.current += 1;
        setRecordingSeconds(recordingSecondsRef.current);
        if (recordingSecondsRef.current >= 120) {
          stopAndSendVoiceRecording();
        }
      }, 1000);
    } catch {
      stopMicVisualizer();
      setFeedbackError(t('msg.errMicForVoice'));
    }
  }

  function cancelVoiceRecording() {
    stopMicVisualizer();
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (recordingStreamRef.current) {
      recordingStreamRef.current.getTracks().forEach((track) => track.stop());
      recordingStreamRef.current = null;
    }
    recordingChunksRef.current = [];
    setIsRecording(false);
    setRecordingSeconds(0);
    playChatSoundEffect('recordStop', soundEffectsEnabled);
  }

  async function stopAndSendVoiceRecording() {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === 'inactive') return;

    stopMicVisualizer();
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    const duration = Math.max(1, recordingSecondsRef.current);
    setIsRecording(false);
    setUploadingAudio(true);
    playChatSoundEffect('send', soundEffectsEnabled);

    const mimeType = recorder.mimeType || 'audio/webm';

    await new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
      recorder.stop();
    });

    if (recordingStreamRef.current) {
      recordingStreamRef.current.getTracks().forEach((track) => track.stop());
      recordingStreamRef.current = null;
    }

    const blob = new Blob(recordingChunksRef.current, { type: mimeType });
    recordingChunksRef.current = [];

    if (blob.size < 200 || !isOrderAccepted) {
      setUploadingAudio(false);
      return;
    }

    const authUser = await ensureAuthenticatedUser();
    const uid = authUser?.id;
    if (!uid) {
      setUploadingAudio(false);
      setFeedbackError(t('msg.errLoginForSendVoice'));
      redirectToLoginOnce();
      return;
    }

    const localPreviewUrl = URL.createObjectURL(blob);
    const tempId = `temp-audio-${Date.now()}`;
    const optimisticAudioMsg: ChatMessageItem = {
      id: tempId,
      request_id: selectedRequestId,
      sender_id: uid,
      content: '',
      audio_url: localPreviewUrl,
      audio_duration: duration,
      created_at: new Date().toISOString(),
      is_read: false,
      read_at: null,
      optimistic: true,
    };
    setMessages((prev) => [...prev, optimisticAudioMsg]);

    try {
      const ext = mimeType.includes('mp4') ? 'm4a' : mimeType.includes('ogg') ? 'ogg' : 'webm';
      const filePath = `${selectedRequestId}/${uid}-${Date.now()}.${ext}`;

      let finalAudioUrl = '';

      const uploadRes = await supabase.storage
        .from('chat-audio')
        .upload(filePath, blob, { contentType: mimeType, upsert: true });

      if (!uploadRes.error) {
        const { data: pubData } = supabase.storage.from('chat-audio').getPublicUrl(filePath);
        finalAudioUrl = pubData.publicUrl;
      } else {
        finalAudioUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error(t('msg.errProcessAudio')));
          reader.readAsDataURL(blob);
        });
      }

      const { foundMsg } = await resolveTables();
      if (!foundMsg) throw new Error(t('msg.errTableMissing'));

      const resolvedRoomId = await ensureRoomIdForRequest(activeThread, selectedRequestId);
      const encodedVoiceContent = `[VOICE_NOTE|${finalAudioUrl}|${duration}]`;

      const saved = await insertAdaptiveMessage(
        foundMsg,
        {
          room_id: resolvedRoomId,
          request_id: selectedRequestId,
          sender_id: uid,
          content: encodedVoiceContent,
          audio_url: finalAudioUrl,
          audio_duration: duration,
          is_read: false,
        },
        {
          roomId: resolvedRoomId,
          requestId: selectedRequestId,
          senderId: uid,
          peerId: activeThread?.peer_id,
        }
      );

      if (saved) {
        setMessages((prev) => {
          const updated = prev.map((m) => (m.id === tempId ? saved : m));
          lastMessagesSigRef.current = buildMessagesSignature(updated);
          return updated;
        });
      } else {
        await fetchMessagesForThread(selectedRequestId, true);
      }
    } catch (err: any) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setFeedbackError(err?.message || t('msg.errSendVoiceFailed'));
    } finally {
      setUploadingAudio(false);
    }
  }

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (item) =>
        item.medicine_name.toLowerCase().includes(q) ||
        (item.peer_name || '').toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        (item.district || '').toLowerCase().includes(q)
    );
  }, [searchQuery, threads]);

  const quickReplies = useMemo(() => {
    if (role === 'courier') {
      return [
        t('msg.quickCourier1'),
        t('msg.quickCourier2'),
        t('msg.quickCourier3'),
        t('msg.quickCourier4'),
      ];
    }
    return [
      t('msg.quickPatient1'),
      t('msg.quickPatient2'),
      t('msg.quickPatient3'),
      t('msg.quickPatient4'),
    ];
  }, [role, t]);

  const lockedChatTexts = useMemo(() => {
    const isTurkish = String(dateLocale).toLowerCase().startsWith('tr');
    if (isTurkish) {
      return {
        title: 'Kurye Onayı Bekleniyor',
        desc: 'Onaylı bir kurye talebinizi kabul ettiği anda mesajlaşma, konum paylaşımı ve sesli arama otomatik olarak açılacaktır.',
        barNotice: 'Talep bir kurye tarafından kabul edildiğinde mesajlaşma ve arama açılacaktır.',
      };
    }
    if (isRtl || String(dateLocale).toLowerCase().startsWith('ar')) {
      return {
        title: 'بانتظار قبول أحد المندوبين للطلب',
        desc: 'ستُفتح المحادثة المباشرة، ومشاركة الموقع، والمكالمة الصوتية تلقائياً فور قبول طلبك من قِبل مندوب معتمد.',
        barNotice: 'المحادثة والاتصال مغلقان مؤقتاً حتى يتم قبول طلبك من قِبل مندوب.',
      };
    }
    return {
      title: 'Waiting for Courier Acceptance',
      desc: 'Messaging, GPS location sharing, and voice calls will unlock automatically as soon as a verified courier accepts your request.',
      barNotice: 'Chat and voice calls are locked until a courier accepts your request.',
    };
  }, [dateLocale, isRtl]);

  function renderStatusPill(status: string) {
    if (['accepted', 'in_progress', 'picked_up'].includes(status)) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 text-[10px] font-extrabold shrink-0">
          <Truck className="w-3 h-3 animate-bounce" />
          <span>{t('msg.statusInDelivery')}</span>
        </span>
      );
    }
    if (['completed', 'delivered'].includes(status)) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[10px] font-extrabold shrink-0">
          <CheckCircle2 className="w-3 h-3" />
          <span>{t('msg.statusDelivered')}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[10px] font-extrabold shrink-0">
        <Clock className="w-3 h-3" />
        <span>{t('msg.statusPending')}</span>
      </span>
    );
  }

  // شاشة التحقق أو الحجب الكامل للزوار غير المسجلين
  if (!authChecked) {
    return (
      <div dir={dir} className="min-h-[65vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
        <span className="text-xs sm:text-sm font-bold text-slate-300">
          {t('msg.checkingSession')}
        </span>
      </div>
    );
  }

  if (!activeUser?.id) {
    return (
      <div dir={dir} className="min-h-[65vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-3xl bg-slate-900/85 backdrop-blur-2xl border border-cyan-400/30 p-6 sm:p-8 text-center space-y-4 shadow-2xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-base sm:text-lg font-black text-white">
            {t('msg.loginRequiredTitle')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            {t('msg.loginRequiredDesc')}
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <Link
              href={loginRedirectUrl}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl ${
                isRtl ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
              } from-cyan-400 to-teal-400 text-slate-950 text-xs sm:text-sm font-black shadow-lg shadow-cyan-500/20 hover:opacity-95 transition`}
            >
              <LogIn className="w-4 h-4" />
              <span>{t('msg.loginNowBtn')}</span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-slate-800 border border-white/10 text-slate-200 text-xs font-bold hover:text-white transition"
            >
              <span>{t('msg.homeBtn')}</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentUserId = activeUser.id.toLowerCase();
  const isPeerOnline = Boolean(
    isOrderAccepted &&
      activeThread?.peer_id &&
      onlineUserIds.has(activeThread.peer_id.toLowerCase())
  );

  const isPatientInActiveThread = Boolean(
    activeThread &&
      (activeThread.patient_id
        ? activeThread.patient_id.toLowerCase() === currentUserId
        : role !== 'courier')
  );

  const isDelivered = Boolean(
    activeThread && ['completed', 'delivered'].includes(activeThread.status)
  );
  const isInDelivery = Boolean(
    activeThread && ['accepted', 'in_progress', 'picked_up'].includes(activeThread.status)
  );

  const BackArrowIcon = isRtl ? ArrowRight : ArrowLeft;
  const MobileBackChevronIcon = isRtl ? ChevronRight : ChevronLeft;

  return (
    <div dir={dir} className="w-full max-w-full space-y-4">
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      <style jsx global>{`
        .chat-scroll::-webkit-scrollbar {
          width: 5px;
          height: 5px;
        }
        .chat-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .chat-scroll::-webkit-scrollbar-thumb {
          background: rgba(34, 211, 238, 0.25);
          border-radius: 9999px;
        }
        .chat-scroll::-webkit-scrollbar-thumb:hover {
          background: rgba(34, 211, 238, 0.5);
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        @keyframes msgPopIn {
          0% {
            opacity: 0;
            transform: translateY(10px) scale(0.96);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes wavePulse {
          0%,
          100% {
            transform: scaleY(0.55);
          }
          50% {
            transform: scaleY(1.15);
          }
        }
        @keyframes typingBounce {
          0%,
          60%,
          100% {
            transform: translateY(0);
            opacity: 0.45;
          }
          30% {
            transform: translateY(-4px);
            opacity: 1;
          }
        }
        .animate-msg-pop {
          animation: msgPopIn 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-wave-bar {
          animation: wavePulse 0.75s ease-in-out infinite;
          transform-origin: center;
        }
        .animate-typing-dot {
          animation: typingBounce 1.2s infinite ease-in-out;
        }
      `}</style>

      {lightboxImageUrl && (
        <div
          onClick={() => setLightboxImageUrl(null)}
          className="fixed inset-0 z-[80] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-msg-pop"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full rounded-3xl bg-[#0b1220] border border-cyan-500/35 p-4 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between px-2">
              <span className="text-xs font-extrabold text-cyan-300 flex items-center gap-1.5">
                <ReceiptText className="w-4 h-4" />
                <span>{t('msg.prescriptionModalTitle')}</span>
              </span>
              <button
                type="button"
                onClick={() => setLightboxImageUrl(null)}
                className="p-1.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[75vh] overflow-auto chat-scroll rounded-2xl bg-black flex items-center justify-center">
              <img
                src={lightboxImageUrl}
                alt={t('msg.prescriptionImgAlt')}
                className="w-full h-auto object-contain rounded-xl"
              />
            </div>
          </div>
        </div>
      )}

      {/* شريط التنقل العلوي */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/requests"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-300 hover:text-cyan-300 transition"
        >
          <BackArrowIcon className="w-4 h-4" />
          <span>{t('msg.backToRequests')}</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEffectsEnabled((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition cursor-pointer ${
              soundEffectsEnabled
                ? 'bg-slate-800/80 border-white/10 text-slate-200 hover:border-cyan-400/40'
                : 'bg-slate-900/80 border-white/5 text-slate-500'
            }`}
            title={soundEffectsEnabled ? t('msg.muteSoundsTitle') : t('msg.unmuteSoundsTitle')}
          >
            {soundEffectsEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">
              {soundEffectsEnabled ? t('msg.soundsOn') : t('msg.soundsOff')}
            </span>
          </button>

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 text-xs font-extrabold">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{t('msg.encryptedBadge')}</span>
          </div>
        </div>
      </div>

      {/* مساحة المحادثة الرئيسية */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 h-[calc(100dvh-11.5rem)] min-h-[530px] max-h-[790px]">
        {/* القائمة الجانبية */}
        <aside
          className={`${
            mobileShowChat ? 'hidden md:flex' : 'flex'
          } md:col-span-4 min-w-0 flex-col rounded-3xl bg-slate-900/75 backdrop-blur-2xl border border-white/10 shadow-2xl overflow-hidden`}
        >
          <div className="p-4 border-b border-white/10 space-y-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm font-black text-white truncate">
                  {t('msg.threadsTitle').replace('{count}', String(threads.length))}
                </h1>
                <p className="text-[11px] text-slate-400 truncate">{t('msg.threadsSubtitle')}</p>
              </div>
            </div>

            <div className="relative">
              <Search
                className={`w-4 h-4 text-slate-400 absolute ${
                  isRtl ? 'right-3' : 'left-3'
                } top-1/2 -translate-y-1/2`}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('msg.searchPlaceholder')}
                className={`w-full bg-[#070c16] border border-slate-800 focus:border-cyan-400 rounded-xl py-2 ${
                  isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
                } text-base sm:text-xs text-white outline-none transition`}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto chat-scroll p-2.5 space-y-2">
            {loadingThreads ? (
              <div className="space-y-2.5 p-1">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="p-3.5 rounded-2xl bg-[#070c16]/70 border border-white/5 animate-pulse space-y-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-slate-800" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 w-2/3 rounded bg-slate-800" />
                        <div className="h-2.5 w-1/2 rounded bg-slate-800/70" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredThreads.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-5 space-y-2.5">
                <div className="w-11 h-11 rounded-2xl bg-slate-800/80 text-slate-400 flex items-center justify-center">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold text-slate-300">{t('msg.noThreadsTitle')}</p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {t('msg.noThreadsDesc')}
                </p>
              </div>
            ) : (
              filteredThreads.map((item) => {
                const isSelected = item.id === selectedRequestId;
                const threadPeerOnline = Boolean(
                  item.peer_id && onlineUserIds.has(item.peer_id.toLowerCase())
                );

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedRequestId(item.id);
                      setMobileShowChat(true);
                      router.replace(`/messages?requestId=${item.id}`);
                    }}
                    className={`w-full ${
                      isRtl ? 'text-right' : 'text-left'
                    } p-3 rounded-2xl border transition-all duration-200 cursor-pointer space-y-2 ${
                      isSelected
                        ? `${
                            isRtl ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
                          } from-cyan-500/20 to-teal-500/10 border-cyan-400/50 shadow-lg shadow-cyan-500/10 scale-[1.01]`
                        : 'bg-[#070c16]/80 border-slate-800/80 hover:border-white/15 hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400/25 to-teal-400/15 border border-cyan-400/35 text-cyan-200 flex items-center justify-center font-black text-sm shrink-0">
                          {(item.peer_name || '•').charAt(0)}
                          {threadPeerOnline && (
                            <span
                              className={`absolute -bottom-0.5 ${
                                isRtl ? '-right-0.5' : '-left-0.5'
                              } w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#070c16] animate-pulse`}
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-black text-white truncate">
                            {item.peer_name}
                          </div>
                          <div className="text-[11px] text-cyan-300 font-bold truncate">
                            {item.medicine_name}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        {renderStatusPill(item.status)}
                        {Boolean(item.unread_count && item.unread_count > 0) && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-black tabular-nums animate-bounce">
                            {item.unread_count}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                        {item.city}
                        {item.district ? ` • ${item.district}` : ''}
                      </span>
                      <span className="tabular-nums shrink-0">
                        {formatTimeOnly(item.created_at, dateLocale)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* نافذة المحادثة النشطة — تفتح بملء الشاشة على الهاتف */}
        <main
          className={`${
            mobileShowChat
              ? 'flex fixed inset-0 z-[60] h-[100dvh] w-full rounded-none bg-[#05080f] md:static md:inset-auto md:z-auto md:h-auto md:rounded-3xl md:bg-slate-900/75'
              : 'hidden md:flex md:rounded-3xl md:bg-slate-900/75'
          } md:col-span-8 min-w-0 flex-col backdrop-blur-2xl border-0 md:border md:border-white/10 shadow-2xl overflow-hidden`}
        >
          {loadingThreads && !activeThread ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 p-8">
              <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
              <span className="text-xs font-bold text-slate-400">{t('msg.preparingRoom')}</span>
            </div>
          ) : !activeThread ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 flex items-center justify-center">
                <MessageSquare className="w-8 h-8" />
              </div>
              <div className="space-y-1 max-w-sm">
                <h2 className="text-base sm:text-lg font-black text-white">
                  {t('msg.selectThreadTitle')}
                </h2>
                <p className="text-xs text-slate-400">{t('msg.selectThreadDesc')}</p>
              </div>
            </div>
          ) : (
            <>
              {/* ترويسة المحادثة + أزرار الاتصال الصوتي (تُفعّل فقط بعد قبول المندوب) */}
              <div className="p-3.5 sm:px-5 border-b border-white/10 bg-[#070c16]/90 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowChat(false)}
                    className="md:hidden p-2 rounded-xl bg-slate-800 text-slate-200 hover:text-white transition cursor-pointer shrink-0"
                  >
                    <MobileBackChevronIcon className="w-4 h-4" />
                  </button>

                  <div className="relative w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-400/25 to-teal-400/15 border border-cyan-400/40 text-cyan-200 flex items-center justify-center font-black text-base shrink-0">
                    {isOrderAccepted ? (
                      <User className="w-5 h-5" />
                    ) : (
                      <Clock className="w-5 h-5 text-amber-300" />
                    )}
                    <span
                      className={`absolute -bottom-0.5 ${
                        isRtl ? '-right-0.5' : '-left-0.5'
                      } w-3 h-3 rounded-full ring-2 ring-[#070c16] ${
                        isPeerOnline ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                      }`}
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-black text-white truncate">
                        {activeThread.peer_name}
                      </h2>
                      <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] font-bold text-slate-300 shrink-0">
                        {activeThread.peer_role_label}
                      </span>
                    </div>

                    {!isOrderAccepted ? (
                      <p className="text-[11px] text-amber-300 font-bold truncate">
                        {lockedChatTexts.title}
                      </p>
                    ) : peerIsTyping ? (
                      <p className="text-[11px] text-cyan-300 font-black flex items-center gap-1">
                        <span>{t('msg.typingNow')}</span>
                        <span className="inline-flex gap-0.5">
                          <span className="w-1 h-1 rounded-full bg-cyan-300 animate-typing-dot" />
                          <span
                            className="w-1 h-1 rounded-full bg-cyan-300 animate-typing-dot"
                            style={{ animationDelay: '0.2s' }}
                          />
                          <span
                            className="w-1 h-1 rounded-full bg-cyan-300 animate-typing-dot"
                            style={{ animationDelay: '0.4s' }}
                          />
                        </span>
                      </p>
                    ) : isPeerOnline ? (
                      <p className="text-[11px] text-emerald-400 font-bold flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-ping" />
                        <span>{t('msg.onlineNow')}</span>
                      </p>
                    ) : (
                      <p className="text-[11px] text-slate-400 font-bold truncate">
                        {formatLastSeenWhatsApp(activeThread.peer_last_seen, dateLocale, t)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isOrderAccepted && callState === 'idle' && (
                    <button
                      type="button"
                      onClick={startVoiceCall}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 active:scale-95 border border-cyan-400/40 text-cyan-300 text-xs font-extrabold transition cursor-pointer"
                      title={t('msg.startVoiceCallTitle')}
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{t('msg.voiceCallBtn')}</span>
                    </button>
                  )}

                  {isOrderAccepted && activeThread.peer_phone && (
                    <a
                      href={`tel:${activeThread.peer_phone}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 active:scale-95 border border-emerald-400/35 text-emerald-300 text-xs font-extrabold transition"
                      title={t('msg.gsmCallTitle')}
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </a>
                  )}

                  {renderStatusPill(activeThread.status)}
                </div>
              </div>

              {/* شريط المكالمة الصوتية النشطة / الواردة */}
              {isOrderAccepted && callState !== 'idle' && (
                <div
                  className={`px-4 sm:px-5 py-3 ${
                    isRtl ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
                  } from-cyan-950/90 via-slate-900 to-teal-950/90 border-b border-cyan-400/40 flex flex-wrap items-center justify-between gap-3 animate-msg-pop shrink-0`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`relative w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                        callState === 'connected'
                          ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300'
                          : 'bg-cyan-500/20 border border-cyan-400/40 text-cyan-300'
                      }`}
                    >
                      <span className="absolute inset-0 rounded-2xl bg-current opacity-20 animate-ping" />
                      {callState === 'ringing' ? (
                        <PhoneIncoming className="w-5 h-5 relative z-10" />
                      ) : (
                        <PhoneCall className="w-5 h-5 relative z-10" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-black text-white truncate">
                        {callState === 'ringing'
                          ? t('msg.incomingCallFrom').replace('{name}', incomingCallerName)
                          : activeThread.peer_name}
                      </div>
                      <div className="text-[11px] font-extrabold text-cyan-300 tabular-nums">
                        {callState === 'calling' && t('msg.callCalling')}
                        {callState === 'ringing' && t('msg.callRingingHint')}
                        {callState === 'connected' &&
                          t('msg.callConnectedDuration').replace(
                            '{duration}',
                            formatSeconds(callSeconds)
                          )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {callState === 'ringing' && (
                      <button
                        type="button"
                        onClick={answerVoiceCall}
                        className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/25 transition cursor-pointer"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>{t('msg.answerBtn')}</span>
                      </button>
                    )}

                    {callState === 'connected' && (
                      <button
                        type="button"
                        onClick={toggleCallMute}
                        className={`p-2.5 rounded-xl border text-xs font-bold active:scale-95 transition cursor-pointer ${
                          isMicMuted
                            ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                            : 'bg-slate-800 border-white/10 text-slate-200 hover:text-white'
                        }`}
                        title={isMicMuted ? t('msg.unmuteMicTitle') : t('msg.muteMicTitle')}
                      >
                        {isMicMuted ? (
                          <MicOff className="w-4 h-4" />
                        ) : (
                          <Mic className="w-4 h-4" />
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => endVoiceCall(true)}
                      className="px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 active:scale-95 text-white font-black text-xs flex items-center gap-1.5 shadow-lg shadow-rose-500/25 transition cursor-pointer"
                    >
                      <PhoneOff className="w-3.5 h-3.5" />
                      <span>{t('msg.endCallBtn')}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* شريط تتبع مراحل الطلب الحي + الراشيتا */}
              <div className="px-4 sm:px-5 py-2.5 bg-[#070c16]/75 border-b border-white/10 space-y-2 text-xs shrink-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
                    <span className="font-black text-white truncate">
                      {activeThread.medicine_name}{' '}
                      <span className="text-cyan-300 font-bold">
                        ({activeThread.city}
                        {activeThread.district ? ` • ${activeThread.district}` : ''})
                      </span>
                    </span>
                    {activeThread.address && (
                      <span className="text-slate-300 font-bold truncate">
                        • {activeThread.address}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {activeThread.prescription_image_url && (
                      <button
                        type="button"
                        onClick={() => setLightboxImageUrl(activeThread.prescription_image_url!)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 active:scale-95 border border-cyan-400/40 text-cyan-200 text-xs font-extrabold transition cursor-pointer"
                      >
                        <FileImage className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{t('msg.prescriptionBtn')}</span>
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* زر تأكيد التسليم السريع للمندوب */}
                    {!isPatientInActiveThread && isInDelivery && (
                      <button
                        type="button"
                        onClick={handleMarkRequestCompleted}
                        disabled={updatingStatus}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 text-xs font-black shadow-md shadow-emerald-500/20 transition cursor-pointer disabled:opacity-50"
                      >
                        {updatingStatus ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <PackageCheck className="w-3.5 h-3.5" />
                        )}
                        <span>{t('msg.confirmDeliveryBtn')}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* خط سير التوصيل التفاعلي */}
                <div className="flex items-center gap-2 text-[10px] font-extrabold pt-0.5">
                  {isOrderAccepted ? (
                    <span className="inline-flex items-center gap-1 text-emerald-400">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{t('msg.stepAccepted')}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Clock className="w-3 h-3" />
                      <span>{t('msg.statusPending')}</span>
                    </span>
                  )}

                  <div className="flex-1 h-1 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${
                        isDelivered
                          ? 'w-full bg-emerald-400'
                          : isOrderAccepted
                            ? `w-2/3 ${
                                isRtl ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
                              } from-cyan-400 to-emerald-400 animate-pulse`
                            : 'w-1/5 bg-amber-400'
                      }`}
                    />
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 ${
                      isDelivered
                        ? 'text-emerald-400'
                        : isOrderAccepted
                          ? 'text-cyan-300'
                          : 'text-slate-500'
                    }`}
                  >
                    <Truck className="w-3 h-3" />
                    <span>
                      {isDelivered ? t('msg.stepDelivered') : t('msg.stepInDelivery')}
                    </span>
                  </span>
                </div>
              </div>

              {/* منطقة الرسائل */}
              <div
                ref={messagesContainerRef}
                className="flex-1 overflow-y-auto chat-scroll p-4 sm:p-5 space-y-3.5"
                style={{
                  backgroundImage:
                    'radial-gradient(rgba(34, 211, 238, 0.045) 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              >
                {loadingMessages && messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center gap-2.5">
                    <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
                    <span className="text-xs text-slate-400">{t('msg.loadingMessages')}</span>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto space-y-3 py-6 animate-msg-pop">
                    {!isOrderAccepted ? (
                      <>
                        <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/35 text-amber-300 flex items-center justify-center">
                          <Lock className="w-6 h-6" />
                        </div>
                        <h3 className="text-sm font-black text-white">{lockedChatTexts.title}</h3>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {lockedChatTexts.desc}
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 flex items-center justify-center">
                          <Sparkles className="w-6 h-6 animate-pulse" />
                        </div>
                        <h3 className="text-sm font-black text-white">{t('msg.startChatTitle')}</h3>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {isPatientInActiveThread
                            ? t('msg.startChatPatientHint')
                            : t('msg.startChatCourierHint')}
                        </p>
                      </>
                    )}
                  </div>
                ) : (
                  messages.map((msg, idx) => {
                    const isMe =
                      Boolean(currentUserId) && msg.sender_id.toLowerCase() === currentUserId;
                    const prevMsg = idx > 0 ? messages[idx - 1] : null;
                    const currentDay = formatDayLabel(msg.created_at, dateLocale, t);
                    const prevDay = prevMsg
                      ? formatDayLabel(prevMsg.created_at, dateLocale, t)
                      : '';
                    const showDayDivider = currentDay && currentDay !== prevDay;

                    const bubbleTailClass = isMe
                      ? isRtl
                        ? 'rounded-tr-sm'
                        : 'rounded-tl-sm'
                      : isRtl
                        ? 'rounded-tl-sm'
                        : 'rounded-tr-sm';

                    return (
                      <React.Fragment key={msg.id}>
                        {showDayDivider && (
                          <div className="flex items-center justify-center my-2">
                            <span className="px-3.5 py-1 rounded-full bg-slate-800/85 border border-white/10 text-[11px] font-bold text-slate-300">
                              {currentDay}
                            </span>
                          </div>
                        )}

                        <div
                          className={`flex animate-msg-pop ${
                            isMe ? 'justify-start' : 'justify-end'
                          }`}
                        >
                          <div
                            className={`max-w-[85%] sm:max-w-[72%] rounded-2xl px-4 py-2.5 space-y-1.5 shadow-lg transition-transform hover:scale-[1.005] ${
                              isMe
                                ? `${
                                    isRtl ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
                                  } from-cyan-400 to-teal-400 text-slate-950 ${bubbleTailClass}`
                                : `bg-[#0b1324] border border-white/10 text-white ${bubbleTailClass}`
                            } ${msg.optimistic ? 'opacity-75' : ''}`}
                          >
                            {msg.location ? (
                              <LocationMessageCard location={msg.location} isMe={isMe} />
                            ) : msg.audio_url ? (
                              <VoiceMessagePlayer
                                src={msg.audio_url}
                                durationSec={msg.audio_duration}
                                isMe={isMe}
                              />
                            ) : (
                              <p className="text-xs sm:text-sm font-bold whitespace-pre-wrap break-words leading-relaxed">
                                {msg.content}
                              </p>
                            )}

                            <div
                              className={`flex items-center justify-end gap-1.5 text-[10px] font-extrabold tabular-nums ${
                                isMe ? 'text-slate-900/80' : 'text-slate-400'
                              }`}
                            >
                              <span>{formatTimeOnly(msg.created_at, dateLocale)}</span>

                              {isMe && (
                                <span
                                  title={
                                    msg.optimistic
                                      ? t('msg.statusSending')
                                      : msg.is_read
                                        ? t('msg.statusSeen')
                                        : t('msg.statusSent')
                                  }
                                  className="inline-flex items-center"
                                >
                                  {msg.optimistic ? (
                                    <Clock className="w-3 h-3 text-slate-900/60" />
                                  ) : msg.is_read ? (
                                    <CheckCheck className="w-4 h-4 text-blue-800 stroke-[2.75]" />
                                  ) : (
                                    <Check className="w-3.5 h-3.5 text-slate-900/75 stroke-[2.5]" />
                                  )}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })
                )}

                {/* فقاعة "يكتب الآن..." الحية داخل منطقة الدردشة */}
                {isOrderAccepted && peerIsTyping && (
                  <div className="flex justify-end animate-msg-pop">
                    <div
                      className={`px-4 py-3 rounded-2xl ${
                        isRtl ? 'rounded-tl-sm' : 'rounded-tr-sm'
                      } bg-[#0b1324] border border-cyan-400/30 flex items-center gap-1.5 shadow-md`}
                    >
                      <span className="w-2 h-2 rounded-full bg-cyan-400 animate-typing-dot" />
                      <span
                        className="w-2 h-2 rounded-full bg-cyan-400 animate-typing-dot"
                        style={{ animationDelay: '0.2s' }}
                      />
                      <span
                        className="w-2 h-2 rounded-full bg-cyan-400 animate-typing-dot"
                        style={{ animationDelay: '0.4s' }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {feedbackError && (
                <div className="mx-4 mb-2 p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-2 animate-msg-pop shrink-0">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{feedbackError}</span>
                </div>
              )}

              {/* شريط الإدخال — مغلق تماماً قبل قبول المندوب ويُفتح تلقائياً فور القبول */}
              <div className="p-3 sm:p-4 border-t border-white/10 bg-[#070c16]/95 space-y-2.5 shrink-0">
                {!isOrderAccepted ? (
                  <div className="flex items-center justify-center gap-2.5 rounded-2xl bg-amber-500/10 border border-amber-400/30 px-4 py-3.5 text-center">
                    <Lock className="w-4 h-4 text-amber-300 shrink-0" />
                    <span className="text-xs font-extrabold text-amber-200">
                      {lockedChatTexts.barNotice}
                    </span>
                  </div>
                ) : (
                  <>
                    {!isRecording && (
                      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                        {quickReplies.map((reply) => (
                          <button
                            key={reply}
                            type="button"
                            onClick={() => handleSendMessage(reply)}
                            disabled={!activeUser?.id || sending}
                            className="px-3 py-1.5 rounded-full bg-slate-800/90 hover:bg-cyan-500/20 active:scale-95 disabled:opacity-40 border border-white/10 hover:border-cyan-400/40 text-[11px] font-bold text-slate-200 hover:text-cyan-200 whitespace-nowrap transition cursor-pointer"
                          >
                            {reply}
                          </button>
                        ))}
                      </div>
                    )}

                    {isRecording ? (
                      <div className="flex items-center justify-between gap-3 bg-rose-500/10 border border-rose-500/35 rounded-2xl px-4 py-2.5 animate-msg-pop">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping shrink-0" />
                          <span className="text-xs sm:text-sm font-black text-rose-300 tabular-nums shrink-0">
                            {formatSeconds(recordingSeconds)}
                          </span>

                          {/* موجات الميكروفون الحية */}
                          <div className="hidden sm:flex items-center gap-1 h-6">
                            {micLevels.map((lvl, idx) => (
                              <span
                                key={idx}
                                className="w-1 rounded-full bg-rose-400 transition-all duration-75"
                                style={{ height: `${lvl}%` }}
                              />
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={cancelVoiceRecording}
                            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-300 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{t('msg.cancelBtn')}</span>
                          </button>

                          <button
                            type="button"
                            onClick={stopAndSendVoiceRecording}
                            className={`px-4 py-2 rounded-xl ${
                              isRtl ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
                            } from-cyan-400 to-teal-400 active:scale-95 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-lg shadow-cyan-500/20 transition cursor-pointer`}
                          >
                            <Square className="w-3.5 h-3.5 fill-current" />
                            <span>{t('msg.sendVoiceBtn')}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleSendMessage();
                        }}
                        className="flex items-end gap-2"
                      >
                        {/* زر إرسال الموقع الجغرافي — يظهر لحساب المريض المسجّل */}
                        {isPatientInActiveThread && (
                          <button
                            type="button"
                            onClick={handleSendPatientLocation}
                            disabled={!activeUser?.id || sendingLocation}
                            className="h-11 px-3 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 active:scale-95 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0 disabled:opacity-40"
                            title={t('msg.sendMyLocationTitle')}
                          >
                            {sendingLocation ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>
                                <MapPin className="w-4 h-4" />
                                <span className="hidden sm:inline">{t('msg.myLocationBtn')}</span>
                              </>
                            )}
                          </button>
                        )}

                        {/* زر تسجيل رسالة صوتية */}
                        <button
                          type="button"
                          onClick={startVoiceRecording}
                          disabled={!activeUser?.id || uploadingAudio}
                          className="h-11 w-11 rounded-2xl bg-slate-800 hover:bg-cyan-500/20 active:scale-95 border border-slate-700 hover:border-cyan-400/50 text-cyan-300 flex items-center justify-center transition cursor-pointer shrink-0 disabled:opacity-40"
                          title={t('msg.recordVoiceTitle')}
                        >
                          {uploadingAudio ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Mic className="w-4 h-4" />
                          )}
                        </button>

                        <textarea
                          ref={inputRef}
                          rows={1}
                          value={draftText}
                          disabled={!activeUser?.id}
                          onChange={(e) => handleDraftChange(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleSendMessage();
                            }
                          }}
                          placeholder={t('msg.inputPlaceholder')}
                          className="flex-1 min-w-0 resize-none max-h-28 bg-slate-900 border border-slate-700/90 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 rounded-2xl py-3 px-4 text-base sm:text-sm text-white outline-none transition disabled:opacity-40"
                        />

                        <button
                          type="submit"
                          disabled={!activeUser?.id || !draftText.trim() || sending}
                          className={`h-11 px-4 sm:px-5 rounded-2xl ${
                            isRtl ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
                          } from-cyan-400 to-teal-400 hover:opacity-95 active:scale-95 disabled:opacity-40 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 transition cursor-pointer shrink-0`}
                        >
                          {sending ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <>
                              <Send className="w-4 h-4" />
                              <span className="hidden sm:inline">{t('msg.sendBtn')}</span>
                            </>
                          )}
                        </button>
                      </form>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function MessagesSuspenseFallback() {
  const { dir, t } = useLanguage();
  return (
    <div dir={dir} className="min-h-[60vh] flex items-center justify-center gap-3">
      <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
      <span className="text-xs font-bold text-slate-400">{t('msg.openingRoom')}</span>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<MessagesSuspenseFallback />}>
      <ChatWorkspace />
    </Suspense>
  );
}