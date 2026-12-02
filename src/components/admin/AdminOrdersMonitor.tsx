'use client';

import React, { useMemo, useState } from 'react';
import {
  ShieldAlert,
  Search,
  MessageSquareEye,
  FileText,
  CheckCircle2,
  Clock,
  Ban,
  Send,
  X,
  Phone,
  MapPin,
  Store,
  Bike,
  AlertTriangle,
  Download,
  Lock,
  Sparkles,
} from 'lucide-react';

export type OrderStatus = 'sent' | 'accepted' | 'completed' | 'frozen';

export interface ChatMessage {
  id: string;
  senderRole: 'customer' | 'pharmacy' | 'courier' | 'admin';
  senderName: string;
  text: string;
  time: string;
  flagged?: boolean;
}

export interface MonitoredOrder {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  district: string;
  pharmacyName: string;
  courierName: string;
  medicineSummary: string;
  hasPrescription: boolean;
  prescriptionCode: string;
  totalAmount: string;
  riskNote?: string;
  messages: ChatMessage[];
}

const INITIAL_ORDERS: MonitoredOrder[] = [
  {
    id: 'ord-1',
    orderNumber: 'SP-2026-8841',
    createdAt: 'منذ 4 دقائق',
    status: 'sent',
    customerName: 'أحمد العلي',
    customerPhone: '+90 534 112 4490',
    district: 'بورصة • عثمان غازي',
    pharmacyName: 'صيدلية الشفاء المناوبة',
    courierName: 'بانتظار التعيين',
    medicineSummary: 'Augmentin 1000mg + Parol 500mg',
    hasPrescription: true,
    prescriptionCode: 'ERC-994821',
    totalAmount: '340 ₺',
    messages: [
      {
        id: 'm1',
        senderRole: 'customer',
        senderName: 'أحمد العلي',
        text: 'السلام عليكم، أرفقت صورة الراشيتا، هل الدواء متوفر لديكم الآن؟',
        time: '19:08',
      },
      {
        id: 'm2',
        senderRole: 'pharmacy',
        senderName: 'صيدلية الشفاء',
        text: 'وعليكم السلام، نعم متوفر وجاري مراجعة رمز الوصفة الإلكترونية.',
        time: '19:10',
      },
    ],
  },
  {
    id: 'ord-2',
    orderNumber: 'SP-2026-8839',
    createdAt: 'منذ 18 دقيقة',
    status: 'accepted',
    customerName: 'سارة محمود',
    customerPhone: '+90 539 881 2031',
    district: 'بورصة • نيلوفر',
    pharmacyName: 'صيدلية الأمل المركزية',
    courierName: 'كريم يلماز (مندوب معتمد)',
    medicineSummary: 'Ventolin Inhaler + بخاخ أنف',
    hasPrescription: true,
    prescriptionCode: 'ERC-994710',
    totalAmount: '485 ₺',
    messages: [
      {
        id: 'm3',
        senderRole: 'pharmacy',
        senderName: 'صيدلية الأمل',
        text: 'تم تجهيز الطلب وتسليمه للمندوب كريم.',
        time: '18:56',
      },
      {
        id: 'm4',
        senderRole: 'courier',
        senderName: 'كريم يلماز',
        text: 'أنا في الطريق إليكِ، الوصول خلال 7 دقائق.',
        time: '19:01',
      },
      {
        id: 'm5',
        senderRole: 'customer',
        senderName: 'سارة محمود',
        text: 'شكراً جزيلاً، بانتظارك عند مدخل البناء.',
        time: '19:02',
      },
    ],
  },
  {
    id: 'ord-3',
    orderNumber: 'SP-2026-8834',
    createdAt: 'منذ 35 دقيقة',
    status: 'accepted',
    customerName: 'مستخدم غير موثق',
    customerPhone: '+90 551 009 7712',
    district: 'بورصة • يلدريم',
    pharmacyName: 'صيدلية النور',
    courierName: 'طارق أصلان',
    medicineSummary: 'طلب دواء مقيد بدون رمز وصفة واضح',
    hasPrescription: false,
    prescriptionCode: 'غير مرفق',
    totalAmount: '620 ₺',
    riskNote: 'تنبيه آلي: محاولة طلب صنف مقيد دون إرفاق رمز E-Reçete صالح',
    messages: [
      {
        id: 'm6',
        senderRole: 'customer',
        senderName: 'مستخدم غير موثق',
        text: 'أرجو إرسال الدواء وسأعطيك الوصفة عند الباب نقداً.',
        time: '18:42',
        flagged: true,
      },
      {
        id: 'm7',
        senderRole: 'pharmacy',
        senderName: 'صيدلية النور',
        text: 'لا يمكننا الصرف بدون رمز الوصفة الرسمي في النظام.',
        time: '18:45',
      },
    ],
  },
];

const STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  sent: {
    label: 'طلب مرسل (بانتظار الاعتماد)',
    badgeClass: 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300',
    icon: Clock,
  },
  accepted: {
    label: 'طلب مقبول (قيد التنفيذ)',
    badgeClass: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300',
    icon: CheckCircle2,
  },
  completed: {
    label: 'مكتمل ومسلّم',
    badgeClass: 'bg-slate-500/15 border-slate-400/30 text-slate-300',
    icon: CheckCircle2,
  },
  frozen: {
    label: 'مجمّد إدارياً (اشتباه / مخالفة)',
    badgeClass: 'bg-rose-500/15 border-rose-400/45 text-rose-300',
    icon: Ban,
  },
};

export default function AdminOrdersMonitor() {
  const [orders, setOrders] = useState<MonitoredOrder[]>(INITIAL_ORDERS);
  const [activeFilter, setActiveFilter] = useState<'all' | OrderStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeChatOrderId, setActiveChatOrderId] = useState<string | null>(null);
  const [prescriptionModalOrder, setPrescriptionModalOrder] = useState<MonitoredOrder | null>(null);
  const [adminMessage, setAdminMessage] = useState('');
  const [toastNotice, setToastNotice] = useState<string | null>(null);

  const triggerNotice = (msg: string) => {
    setToastNotice(msg);
    setTimeout(() => setToastNotice(null), 3500);
  };

  const stats = useMemo(() => {
    return {
      total: orders.length,
      sent: orders.filter((o) => o.status === 'sent').length,
      accepted: orders.filter((o) => o.status === 'accepted').length,
      flagged: orders.filter((o) => o.status === 'frozen' || Boolean(o.riskNote)).length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesFilter = activeFilter === 'all' || order.status === activeFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        order.orderNumber.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.pharmacyName.toLowerCase().includes(q) ||
        order.courierName.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [orders, activeFilter, searchQuery]);

  const activeChatOrder = useMemo(
    () => orders.find((o) => o.id === activeChatOrderId) ?? null,
    [orders, activeChatOrderId]
  );

  // تحديث حالة الطلب (قبول / تجميد / إتمام)
  const handleStatusChange = (orderId: string, newStatus: OrderStatus, logText: string) => {
    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id !== orderId) return ord;
        const systemMsg: ChatMessage = {
          id: `sys-${Date.now()}`,
          senderRole: 'admin',
          senderName: 'إدارة الرقابة والأمان',
          text: logText,
          time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
        };
        return {
          ...ord,
          status: newStatus,
          messages: [...ord.messages, systemMsg],
        };
      })
    );
    triggerNotice(logText);
  };

  // إرسال رسالة تدخل إداري مباشر داخل المحادثة
  const handleSendAdminMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChatOrder || !adminMessage.trim()) return;

    const newMsg: ChatMessage = {
      id: `adm-${Date.now()}`,
      senderRole: 'admin',
      senderName: 'المشرف العام (Admin)',
      text: adminMessage.trim(),
      time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
    };

    setOrders((prev) =>
      prev.map((ord) =>
        ord.id === activeChatOrder.id ? { ...ord, messages: [...ord.messages, newMsg] } : ord
      )
    );
    setAdminMessage('');
    triggerNotice('تم إرسال رسالة التدخل الإداري إلى أطراف المحادثة.');
  };

  // تصدير سجل التدقيق CSV
  const handleExportAuditLog = () => {
    const headers = ['رقم الطلب', 'الحالة', 'العميل', 'الهاتف', 'الصيدلية', 'المندوب', 'المبلغ'];
    const rows = orders.map((o) => [
      o.orderNumber,
      STATUS_META[o.status].label,
      o.customerName,
      o.customerPhone,
      o.pharmacyName,
      o.courierName,
      o.totalAmount,
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `audit-orders-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerNotice('تم تصدير سجل تدقيق الطلبات بنجاح.');
  };

  return (
    <div dir="rtl" className="max-w-7xl mx-auto py-6 space-y-6">
      {/* إشعار تنفيذ العمليات */}
      {toastNotice && (
        <div className="fixed bottom-6 left-6 z-50 flex items-center gap-2.5 px-5 py-3.5 rounded-2xl bg-[#080e1c] border border-cyan-400/50 text-cyan-200 text-xs sm:text-sm font-black shadow-[0_20px_50px_rgba(0,0,0,0.75)]">
          <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>{toastNotice}</span>
        </div>
      )}

      {/* ترويسة مركز الرقابة الإدارية */}
      <header className="relative rounded-[2rem] bg-gradient-to-br from-[#0c172b]/95 via-[#080e1c]/95 to-[#05080f] border border-cyan-400/25 p-6 sm:p-8 shadow-[0_25px_70px_rgba(0,0,0,0.6)] overflow-hidden">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent absolute top-0 inset-x-0" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-xs font-extrabold">
              <Lock className="w-3.5 h-3.5" />
              <span>وضع الإشراف والرقابة الإدارية • إنشاء الطلبات معطّل لحساب الإدارة</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white">
              مركز مراقبة الطلبات{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-l from-cyan-300 to-emerald-400">
                والمحادثات الحية
              </span>
            </h1>

            <p className="text-xs sm:text-sm text-slate-300/90 max-w-2xl leading-relaxed">
              متابعة فورية للطلبات المرسلة والمقبولة، التدقيق في الوصفات الطبية، والدخول المباشر
              لمحادثات العملاء والصيدليات والمناديب لمنع أي احتيال أو مخالفة.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportAuditLog}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-white/[0.05] hover:bg-cyan-500/15 border border-white/15 hover:border-cyan-400/45 text-xs sm:text-sm font-black text-cyan-200 transition shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>تصدير سجل التدقيق (CSV)</span>
          </button>
        </div>

        {/* بطاقات الإحصاء الفورية */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mt-6 pt-6 border-t border-white/10">
          <div className="rounded-2xl bg-[#050912]/80 border border-white/10 p-4">
            <div className="text-xs text-slate-400 font-bold">إجمالي الطلبات النشطة</div>
            <div className="text-2xl font-black text-white mt-1">{stats.total}</div>
          </div>
          <div className="rounded-2xl bg-cyan-500/[0.07] border border-cyan-400/25 p-4">
            <div className="text-xs text-cyan-300 font-bold">الطلبات المرسلة (قيد الانتظار)</div>
            <div className="text-2xl font-black text-cyan-200 mt-1">{stats.sent}</div>
          </div>
          <div className="rounded-2xl bg-emerald-500/[0.07] border border-emerald-400/25 p-4">
            <div className="text-xs text-emerald-300 font-bold">الطلبات المقبولة (قيد التوصيل)</div>
            <div className="text-2xl font-black text-emerald-200 mt-1">{stats.accepted}</div>
          </div>
          <div className="rounded-2xl bg-rose-500/[0.08] border border-rose-400/30 p-4">
            <div className="text-xs text-rose-300 font-bold">تنبيهات الاشتباه والتجميد</div>
            <div className="text-2xl font-black text-rose-200 mt-1">{stats.flagged}</div>
          </div>
        </div>
      </header>

      {/* شريط التصفية والبحث */}
      <div className="rounded-[1.75rem] bg-[#080e1c]/90 border border-white/10 p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'all', label: `الكل (${orders.length})` },
            { key: 'sent', label: `الطلبات المرسلة (${stats.sent})` },
            { key: 'accepted', label: `الطلبات المقبولة (${stats.accepted})` },
            { key: 'frozen', label: `المجمّدة (${orders.filter((o) => o.status === 'frozen').length})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveFilter(tab.key as 'all' | OrderStatus)}
              className={`px-4 py-2 rounded-xl text-xs font-black transition ${
                activeFilter === tab.key
                  ? 'bg-cyan-500/20 border border-cyan-400/60 text-cyan-200'
                  : 'bg-white/[0.03] border border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث برقم الطلب، العميل، الصيدلية..."
            className="w-full pr-10 pl-4 py-2.5 rounded-xl bg-[#050912] border border-white/10 focus:border-cyan-400/60 text-xs text-white placeholder:text-slate-500 outline-none"
          />
        </div>
      </div>

      {/* قائمة الطلبات الخاضعة للرقابة */}
      <div className="space-y-4">
        {filteredOrders.map((order) => {
          const meta = STATUS_META[order.status];
          const StatusIcon = meta.icon;
          return (
            <div
              key={order.id}
              className={`rounded-[2rem] bg-[#080e1c]/90 backdrop-blur-2xl border p-6 transition-all ${
                order.riskNote || order.status === 'frozen'
                  ? 'border-rose-400/40 shadow-[0_15px_45px_rgba(244,63,94,0.12)]'
                  : 'border-white/10 hover:border-cyan-400/30'
              }`}
            >
              {/* تنبيه مكافحة الاحتيال إن وجد */}
              {order.riskNote && (
                <div className="mb-4 px-4 py-2.5 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs font-extrabold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{order.riskNote}</span>
                </div>
              )}

              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
                {/* تفاصيل الطلب والأطراف */}
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span dir="ltr" className="text-sm sm:text-base font-black text-white">
                      #{order.orderNumber}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-black ${meta.badgeClass}`}
                    >
                      <StatusIcon className="w-3.5 h-3.5" />
                      <span>{meta.label}</span>
                    </span>
                    <span className="text-xs text-slate-400 font-bold">{order.createdAt}</span>
                    <span className="text-xs font-black text-emerald-300 bg-emerald-500/10 border border-emerald-400/25 px-2.5 py-0.5 rounded-lg">
                      {order.totalAmount}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
                      <div className="text-slate-400 font-bold">العميل</div>
                      <div className="text-white font-black">{order.customerName}</div>
                      <div dir="ltr" className="text-slate-400 text-[11px] text-right">
                        {order.customerPhone}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
                      <div className="text-slate-400 font-bold flex items-center gap-1">
                        <Store className="w-3.5 h-3.5 text-cyan-400" />
                        <span>الصيدلية المناوبة</span>
                      </div>
                      <div className="text-cyan-200 font-black">{order.pharmacyName}</div>
                      <div className="text-slate-400 text-[11px] flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        <span>{order.district}</span>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
                      <div className="text-slate-400 font-bold flex items-center gap-1">
                        <Bike className="w-3.5 h-3.5 text-emerald-400" />
                        <span>مندوب التوصيل</span>
                      </div>
                      <div className="text-emerald-200 font-black">{order.courierName}</div>
                      <div className="text-slate-400 text-[11px]">تتبع حي مفعل</div>
                    </div>

                    <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
                      <div className="text-slate-400 font-bold">الأصناف والوصفة</div>
                      <div className="text-white font-bold line-clamp-1">{order.medicineSummary}</div>
                      <div
                        className={`text-[11px] font-extrabold ${
                          order.hasPrescription ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        رمز الوصفة: {order.prescriptionCode}
                      </div>
                    </div>
                  </div>
                </div>

                {/* أزرار الإجراءات الإدارية العاملة */}
                <div className="flex flex-wrap xl:flex-col items-stretch justify-end gap-2.5 shrink-0 xl:w-52">
                  {/* زر دخول المحادثة لمراقبتها */}
                  <button
                    type="button"
                    onClick={() => setActiveChatOrderId(order.id)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200 text-xs font-black transition"
                  >
                    <MessageSquareEye className="w-4 h-4" />
                    <span>مراقبة المحادثة ({order.messages.length})</span>
                  </button>

                  {/* زر فحص الراشيتا */}
                  <button
                    type="button"
                    onClick={() => setPrescriptionModalOrder(order)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-slate-200 text-xs font-extrabold transition"
                  >
                    <FileText className="w-4 h-4 text-amber-300" />
                    <span>فحص الوصفة الطبية</span>
                  </button>

                  {/* اعتماد الطلب المرسل */}
                  {order.status === 'sent' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleStatusChange(
                          order.id,
                          'accepted',
                          'تم اعتماد الطلب إدارياً وتوجيهه للتنفيذ.'
                        )
                      }
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 text-xs font-black transition"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>اعتماد الطلب</span>
                    </button>
                  )}

                  {/* تجميد الطلب للاشتباه */}
                  {order.status !== 'frozen' ? (
                    <button
                      type="button"
                      onClick={() =>
                        handleStatusChange(
                          order.id,
                          'frozen',
                          'تم تجميد الطلب مؤقتاً من قبل الإدارة لمراجعة الوصفة ومنع أي مخالفة.'
                        )
                      }
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 text-xs font-black transition"
                    >
                      <ShieldAlert className="w-4 h-4" />
                      <span>تجميد للاشتباه</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        handleStatusChange(
                          order.id,
                          'accepted',
                          'تم رفع التجميد الإداري بعد التحقق من سلامة الطلب.'
                        )
                      }
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-xs font-black transition"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>رفع التجميد</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* نافذة مراقبة المحادثة الحية والتدخل الإداري */}
      {activeChatOrder && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-[2rem] bg-[#080e1c] border border-cyan-400/35 shadow-[0_30px_90px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col max-h-[88vh]">
            <div className="px-6 py-4 bg-[#050912] border-b border-white/10 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-extrabold text-cyan-300">
                  غرفة المراقبة الحية • #{activeChatOrder.orderNumber}
                </div>
                <div className="text-sm font-black text-white mt-0.5">
                  {activeChatOrder.customerName} ↔ {activeChatOrder.pharmacyName}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveChatOrderId(null)}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* سجل الرسائل */}
            <div className="p-6 space-y-3.5 overflow-y-auto flex-1">
              {activeChatOrder.messages.map((msg) => {
                const isAdmin = msg.senderRole === 'admin';
                return (
                  <div
                    key={msg.id}
                    className={`p-4 rounded-2xl border text-xs sm:text-sm space-y-1.5 ${
                      isAdmin
                        ? 'bg-amber-500/15 border-amber-400/45 text-amber-100'
                        : msg.flagged
                        ? 'bg-rose-500/15 border-rose-400/45 text-rose-100'
                        : 'bg-white/[0.03] border-white/10 text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-black">
                        {msg.senderName}
                        {msg.flagged && ' ⚠️ (رسالة مشبوهة)'}
                      </span>
                      <span className="text-slate-400">{msg.time}</span>
                    </div>
                    <p className="leading-relaxed">{msg.text}</p>
                  </div>
                );
              })}
            </div>

            {/* نموذج التدخل الإداري المباشر */}
            <form
              onSubmit={handleSendAdminMessage}
              className="p-4 bg-[#050912] border-t border-white/10 flex items-center gap-2.5"
            >
              <input
                type="text"
                value={adminMessage}
                onChange={(e) => setAdminMessage(e.target.value)}
                placeholder="اكتب رسالة تنبيه أو تدخل إداري تظهر لجميع أطراف الطلب..."
                className="flex-1 px-4 py-3 rounded-xl bg-[#080e1c] border border-white/15 focus:border-amber-400/60 text-xs text-white placeholder:text-slate-500 outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>إرسال كإدارة</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* نافذة فحص الوصفة الطبية */}
      {prescriptionModalOrder && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-[2rem] bg-[#080e1c] border border-white/15 p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-white">
                تدقيق الوصفة الطبية • #{prescriptionModalOrder.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setPrescriptionModalOrder(null)}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs sm:text-sm">
              <div className="p-4 rounded-2xl bg-[#050912] border border-white/10 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">رمز الوصفة (E-Reçete):</span>
                  <span className="font-black text-cyan-300">
                    {prescriptionModalOrder.prescriptionCode}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">الأدوية المطلوبة:</span>
                  <span className="font-bold text-white">
                    {prescriptionModalOrder.medicineSummary}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">حالة التحقق:</span>
                  <span
                    className={`font-black ${
                      prescriptionModalOrder.hasPrescription ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {prescriptionModalOrder.hasPrescription
                      ? 'موثقة ومطابقة للنظام'
                      : 'مخالفة — لا توجد وصفة مرفقة'}
                  </span>
                </div>
              </div>

              <a
                href={`tel:${prescriptionModalOrder.customerPhone}`}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-black text-white transition"
              >
                <Phone className="w-4 h-4 text-cyan-400" />
                <span>اتصال هاتفي مباشر بالعميل للتحقق</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}