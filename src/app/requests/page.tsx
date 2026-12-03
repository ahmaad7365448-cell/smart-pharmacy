'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Ban, Hourglass, RefreshCw, ShieldAlert, UserCheck } from 'lucide-react';
import { useUserRole } from '@/lib/useUserRole';
import { getSupabaseBrowserClient } from '@/lib/supabaseBrowser';
import PatientRequestsView from '@/components/requests/PatientRequestsView';
import CourierDeliveryView from '@/components/requests/CourierDeliveryView';
import type { AttachedPhoto, NormalizedRequest } from '@/types/delivery';

const CANDIDATE_TABLES = [
  'requests',
  'drug_requests',
  'delivery_requests',
  'medication_requests',
  'prescription_requests',
  'orders',
];

function mapRowToRequest(row: Record<string, unknown>): NormalizedRequest {
  return {
    id: String(row.id ?? ''),
    userId: (row.patient_id ?? row.user_id ?? row.customer_id ?? null) as string | null,
    courierId: (row.courier_id ?? row.driver_id ?? row.accepted_by ?? null) as string | null,
    courierName: String(row.courier_name ?? row.driver_name ?? 'مندوب توصيل معتمد'),
    patientName: String(
      row.patient_name ?? row.full_name ?? row.user_name ?? row.customer_name ?? 'مريض مسجل'
    ),
    patientPhone: String(row.patient_phone ?? row.phone ?? row.mobile ?? ''),
    medicationName: String(
      row.medicine_name ??
        row.medication_name ??
        row.title ??
        row.prescription_text ??
        row.details ??
        'وصفة طبية E-Reçete'
    ),
    prescriptionCode: String(row.prescription_code ?? row.recete_code ?? row.code ?? ''),
    prescriptionImageUrl: String(
      row.prescription_image_url ?? row.recete_image_url ?? row.prescription_url ?? ''
    ),
    medicationImageUrl: String(
      row.medication_image_url ?? row.medicine_image_url ?? row.drug_image_url ?? ''
    ),
    pharmacyName: String(row.pharmacy_name ?? row.pharmacy ?? 'صيدلية مناوبة معتمدة'),
    city: String(row.city ?? row.province ?? 'Bursa'),
    district: String(row.district ?? row.ilce ?? ''),
    deliveryAddress: String(row.delivery_address ?? row.address ?? row.location ?? ''),
    status: String(row.status ?? 'pending'),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

async function compressImageForUpload(file: File): Promise<Blob> {
  if (typeof window === 'undefined' || !file.type.startsWith('image/')) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDimension = 1400;
      let { width, height } = img;

      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          resolve(blob || file);
        },
        'image/jpeg',
        0.82
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export default function RequestsDeliveryBoardPage() {
  const router = useRouter();
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const { user, role: hookRole, loading: authLoading } = useUserRole();

  const [profileRole, setProfileRole] = useState<string | null>(null);
  const [approvalStatus, setApprovalStatus] = useState<string>('pending');
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [checkingApproval, setCheckingApproval] = useState<boolean>(true);

  const syncProfileAccess = useCallback(async () => {
    if (!user?.id) {
      setCheckingApproval(false);
      return;
    }

    setCheckingApproval(true);
    try {
      const { data } = await supabase
        .from('profiles')
        .select('role, approval_status, verification_status, courier_status, rejection_reason')
        .eq('id', user.id)
        .maybeSingle();

      if (data) {
        if (data.role) {
          setProfileRole(String(data.role));
        }

        const rawApproval = String(
          data.approval_status ||
            data.verification_status ||
            data.courier_status ||
            user.approvalStatus ||
            'pending'
        )
          .trim()
          .toLowerCase();

        const normalizedApproval =
          rawApproval === 'approved' || rawApproval === 'active' || rawApproval === 'verified'
            ? 'approved'
            : rawApproval === 'rejected' || rawApproval === 'suspended' || rawApproval === 'banned'
              ? 'rejected'
              : 'pending';

        setApprovalStatus(normalizedApproval);
        setRejectionReason(String(data.rejection_reason || ''));
      } else {
        const fallbackApproval = String(user.approvalStatus || 'pending').toLowerCase();
        setApprovalStatus(fallbackApproval === 'approved' ? 'approved' : 'pending');
      }
    } finally {
      setCheckingApproval(false);
    }
  }, [supabase, user]);

  useEffect(() => {
    if (!authLoading) {
      syncProfileAccess();
    }
  }, [authLoading, syncProfileAccess]);

  const normalizedRole = String(profileRole || hookRole || 'guest').toLowerCase();
  const isCourier =
    normalizedRole === 'courier' ||
    normalizedRole === 'driver' ||
    normalizedRole === 'delivery';
  const isAdmin = normalizedRole === 'admin' || normalizedRole === 'super_admin';
  const isPatient = !isCourier && !isAdmin;
  const isApprovedCourier = isCourier && approvalStatus === 'approved';
  const isBlockedCourier = isCourier && !isAdmin && !isApprovedCourier;

  const [activeTable, setActiveTable] = useState<string>('requests');
  const [requests, setRequests] = useState<NormalizedRequest[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [badgeRefreshKey, setBadgeRefreshKey] = useState<number>(0);

  useEffect(() => {
    if (!authLoading && (!user || normalizedRole === 'guest')) {
      router.replace(`/login?redirectTo=${encodeURIComponent('/requests')}`);
    }
  }, [authLoading, user, normalizedRole, router]);

  async function uploadRequestPhoto(
    file: File,
    folder: 'prescriptions' | 'medications',
    userId: string
  ): Promise<string> {
    const compressedBlob = await compressImageForUpload(file);
    const filePath = `${userId}/${folder}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;

    const primaryUpload = await supabase.storage
      .from('request-images')
      .upload(filePath, compressedBlob, {
        contentType: 'image/jpeg',
        upsert: true,
      });

    if (!primaryUpload.error) {
      const { data } = supabase.storage.from('request-images').getPublicUrl(filePath);
      return data.publicUrl;
    }

    const fallbackUpload = await supabase.storage
      .from('courier-docs')
      .upload(filePath, compressedBlob, {
        contentType: 'image/jpeg',
        upsert: true,
      });

    if (!fallbackUpload.error) {
      const { data } = supabase.storage.from('courier-docs').getPublicUrl(filePath);
      return data.publicUrl;
    }

    throw new Error(`فشل رفع الصورة: ${primaryUpload.error.message}`);
  }

  const fetchRequests = useCallback(
    async (silent = false) => {
      if (!user || checkingApproval || isBlockedCourier) return;
      if (!silent) setLoadingData(true);
      else setRefreshing(true);

      setErrorMsg(null);

      try {
        let resolvedTable: string | null = null;
        let rawRows: Record<string, unknown>[] = [];

        for (const tableName of CANDIDATE_TABLES) {
          const { data, error } = await supabase.from(tableName).select('*').limit(100);
          if (!error && Array.isArray(data)) {
            resolvedTable = tableName;
            rawRows = data as Record<string, unknown>[];
            break;
          }
        }

        if (!resolvedTable) {
          setErrorMsg('لم يتم العثور على جدول الطلبات في قاعدة البيانات. تأكد من صلاحيات RLS.');
          setRequests([]);
          return;
        }

        setActiveTable(resolvedTable);

        let mapped = rawRows
          .map(mapRowToRequest)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        const courierIds = Array.from(
          new Set(
            mapped
              .filter((item) => item.courierId && item.courierName === 'مندوب توصيل معتمد')
              .map((item) => item.courierId as string)
          )
        );

        if (courierIds.length > 0) {
          const { data: profilesData } = await supabase
            .from('profiles')
            .select('id, full_name')
            .in('id', courierIds);

          if (Array.isArray(profilesData) && profilesData.length > 0) {
            const nameById = new Map<string, string>();
            profilesData.forEach((p: Record<string, unknown>) => {
              const resolvedName = String(p.full_name ?? '').trim();
              if (p.id && resolvedName) {
                nameById.set(String(p.id), resolvedName);
              }
            });

            if (nameById.size > 0) {
              mapped = mapped.map((item) =>
                item.courierId && nameById.has(item.courierId)
                  ? { ...item, courierName: nameById.get(item.courierId)! }
                  : item
              );
            }
          }
        }

        const visibleList = isPatient
          ? mapped.filter((item) => !item.userId || item.userId === user.id)
          : mapped;

        setRequests(visibleList);
      } catch {
        setErrorMsg('تعذر مزامنة الطلبات حالياً. يرجى المحاولة مرة أخرى.');
      } finally {
        setLoadingData(false);
        setRefreshing(false);
      }
    },
    [supabase, user, isPatient, checkingApproval, isBlockedCourier]
  );

  useEffect(() => {
    if (!authLoading && !checkingApproval && user && !isBlockedCourier) {
      fetchRequests();
    }
  }, [authLoading, checkingApproval, user, isBlockedCourier, fetchRequests]);

  useEffect(() => {
    if (!user?.id || !activeTable || isBlockedCourier) return;

    const uniqueTopic = `delivery-board-${activeTable}-${user.id}-${Date.now()}`;
    const channel = supabase
      .channel(uniqueTopic)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: activeTable },
        () => {
          fetchRequests(true);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'courier_reputation' },
        () => {
          setBadgeRefreshKey((k) => k + 1);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, user?.id, activeTable, isBlockedCourier, fetchRequests]);

  async function handleAcceptDelivery(requestId: string) {
    if (!user || isBlockedCourier) return;
    setActionLoadingId(requestId);
    setErrorMsg(null);
    try {
      const courierFullName = user.fullName || 'مندوب توصيل معتمد';
      const { error } = await supabase
        .from(activeTable)
        .update({
          status: 'accepted',
          courier_id: user.id,
          courier_name: courierFullName,
        })
        .eq('id', requestId);

      if (error) {
        const { error: fallbackError } = await supabase
          .from(activeTable)
          .update({
            status: 'accepted',
            courier_id: user.id,
          })
          .eq('id', requestId);

        if (fallbackError) {
          const { error: statusOnlyError } = await supabase
            .from(activeTable)
            .update({ status: 'accepted' })
            .eq('id', requestId);

          if (statusOnlyError) {
            setErrorMsg(`تعذر قبول الطلب: ${statusOnlyError.message}`);
            return;
          }
        }
      }
      await fetchRequests(true);
    } finally {
      setActionLoadingId(null);
    }
  }

  async function handleCompleteDelivery(requestId: string) {
    if (isBlockedCourier) return;
    setActionLoadingId(requestId);
    setErrorMsg(null);
    try {
      const { error } = await supabase
        .from(activeTable)
        .update({ status: 'completed' })
        .eq('id', requestId);

      if (error) {
        setErrorMsg(`تعذر تأكيد التسليم: ${error.message}`);
        return;
      }
      await fetchRequests(true);
    } finally {
      setActionLoadingId(null);
    }
  }

  async function handleCreatePatientRequest(params: {
    medicationName: string;
    prescriptionCode: string;
    pharmacyName: string;
    city: string;
    district: string;
    deliveryAddress: string;
    patientPhone: string;
    notes: string;
    photos: AttachedPhoto[];
  }): Promise<string | null> {
    if (!user) return 'يرجى تسجيل الدخول أولاً.';

    try {
      let prescriptionImageUrl: string | null = null;
      let medicationImageUrl: string | null = null;

      if (params.photos[0]) {
        prescriptionImageUrl = await uploadRequestPhoto(
          params.photos[0].file,
          'prescriptions',
          user.id
        );
      }

      if (params.photos[1]) {
        medicationImageUrl = await uploadRequestPhoto(
          params.photos[1].file,
          'medications',
          user.id
        );
      }

      const resolvedAddress = params.deliveryAddress.trim();

      let resolvedMedication = params.medicationName.trim();
      if (!resolvedMedication) {
        if (params.photos.length > 1) {
          resolvedMedication = 'طلب مرفق بصورتين';
        } else if (params.photos.length === 1) {
          resolvedMedication = 'طلب دواء مرفق بصورة';
        } else {
          resolvedMedication = `وصفة إلكترونية (${params.prescriptionCode.trim()})`;
        }
      }

      const payload: Record<string, unknown> = {
        patient_id: user.id,
        user_id: user.id,
        patient_name: user.fullName || 'مريض مسجل',
        patient_phone: params.patientPhone.trim(),
        phone: params.patientPhone.trim(),
        title: resolvedMedication,
        medicine_name: resolvedMedication,
        medication_name: resolvedMedication,
        prescription_code: params.prescriptionCode.trim() || null,
        prescription_image_url: prescriptionImageUrl,
        medication_image_url: medicationImageUrl,
        pharmacy_name: params.pharmacyName.trim() || 'أقرب صيدلية مناوبة',
        city: params.city,
        district: params.district.trim(),
        delivery_address: resolvedAddress,
        address: resolvedAddress,
        notes: params.notes.trim() || null,
        status: 'pending',
      };

      let insertError: { message: string } | null = null;

      for (let i = 0; i < 15; i++) {
        const { error } = await supabase.from(activeTable).insert(payload);
        if (!error) {
          insertError = null;
          break;
        }
        insertError = error;

        const missingCol = error.message?.match(/Could not find the '([^']+)' column/i)?.[1];
        if (missingCol && missingCol in payload) {
          delete payload[missingCol];
          continue;
        }

        const notNullCol = error.message?.match(
          /null value in column "([^"]+)" of relation/i
        )?.[1];
        if (notNullCol) {
          payload[notNullCol] = notNullCol.endsWith('_id') ? user.id : resolvedMedication;
          continue;
        }

        break;
      }

      if (insertError) {
        return `تعذر حفظ الطلب: ${insertError.message}`;
      }

      await fetchRequests(true);
      return null;
    } catch (err: unknown) {
      return err instanceof Error ? err.message : 'حدث خطأ أثناء رفع الصورة وحفظ الطلب.';
    }
  }

  if (authLoading || checkingApproval || (!user && normalizedRole === 'guest')) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-300">
        <div className="w-10 h-10 rounded-2xl border-2 border-cyan-400 border-t-transparent animate-spin" />
        <p className="text-xs font-extrabold text-cyan-200">جاري التحقق من صلاحيات الوصول...</p>
      </div>
    );
  }

  // بوابة حماية صارمة: منع أي مندوب غير معتمد من دخول لوحة التوصيل أو مشاهدة الطلبات
  if (isBlockedCourier) {
    const isRejected = approvalStatus === 'rejected';
    return (
      <div dir="rtl" className="max-w-2xl mx-auto py-12 px-4">
        <div
          className={`rounded-3xl border p-7 sm:p-9 shadow-2xl space-y-6 ${
            isRejected
              ? 'bg-gradient-to-b from-rose-500/15 to-[#080e1a] border-rose-400/45'
              : 'bg-gradient-to-b from-amber-500/15 to-[#080e1a] border-amber-400/45'
          }`}
        >
          <div className="flex items-start gap-4">
            <div
              className={`w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 ${
                isRejected
                  ? 'bg-rose-500/20 border-rose-400/40 text-rose-300'
                  : 'bg-amber-500/20 border-amber-400/40 text-amber-300'
              }`}
            >
              {isRejected ? (
                <Ban className="w-7 h-7" />
              ) : (
                <Hourglass className="w-7 h-7 animate-pulse" />
              )}
            </div>

            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-black text-slate-200">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-300" />
                <span>بوابة أمان المناديب</span>
              </div>

              <h1
                className={`text-lg sm:text-xl font-black ${
                  isRejected ? 'text-rose-200' : 'text-amber-200'
                }`}
              >
                {isRejected
                  ? 'تم رفض طلب الانضمام أو إيقاف حساب التوصيل'
                  : 'لوحة التوصيل مقفلة لحين اعتماد حسابك من الإدارة'}
              </h1>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {isRejected
                  ? rejectionReason
                    ? `سبب القرار الإداري: ${rejectionReason}`
                    : 'تعذر تفعيل حساب التوصيل الخاص بك. يرجى التواصل مع إدارة المنصة لمراجعة وثائقك.'
                  : 'تم استلام طلب انضمامك وصورة الهوية / الكيملك بنجاح. لا يُسمح بالاطلاع على طلبات المرضى أو قبول أي مهمة توصيل إلا بعد تدقيق وثائقك والموافقة عليها من إدارة صيدليتي الذكية.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={syncProfileAccess}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-amber-200 text-xs font-black transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>التحقق من حالة الموافقة</span>
            </button>

            <Link
              href="/account"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-white text-xs font-extrabold transition"
            >
              <UserCheck className="w-4 h-4 text-cyan-300" />
              <span>العودة إلى ملف الحساب</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (isPatient && user) {
    return (
      <PatientRequestsView
        userId={user.id}
        userFullName={user.fullName || 'مريض مسجل'}
        requests={requests}
        loadingData={loadingData}
        refreshing={refreshing}
        errorMsg={errorMsg}
        badgeRefreshKey={badgeRefreshKey}
        onRefresh={() => fetchRequests(true)}
        onBumpBadgeRefresh={() => setBadgeRefreshKey((k) => k + 1)}
        onSubmitNewRequest={handleCreatePatientRequest}
      />
    );
  }

  return (
    <CourierDeliveryView
      isAdmin={isAdmin}
      requests={requests}
      loadingData={loadingData}
      refreshing={refreshing}
      actionLoadingId={actionLoadingId}
      errorMsg={errorMsg}
      badgeRefreshKey={badgeRefreshKey}
      onRefresh={() => fetchRequests(true)}
      onAcceptDelivery={handleAcceptDelivery}
      onCompleteDelivery={handleCompleteDelivery}
    />
  );
}