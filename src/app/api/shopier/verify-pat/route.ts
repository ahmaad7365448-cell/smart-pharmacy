import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

interface ShopierOrder {
  id?: string | number;
  orderId?: string | number;
  paymentStatus?: string;
  status?: string;
  totalAmount?: string | number;
  price?: string | number;
  amount?: string | number;
  email?: string;
  phone?: string;
  totals?: {
    total?: string | number;
  };
  shippingInfo?: {
    email?: string;
    phone?: string;
  };
  billingInfo?: {
    email?: string;
    phone?: string;
  };
  buyer?: {
    email?: string;
    phone?: string;
  };
}

function normalizeTurkishPhone(raw?: string | null): string {
  const digits = (raw || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function formatShopierIsoDate(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export async function POST(req: NextRequest) {
  try {
    const shopierPat = process.env.SHOPIER_PAT;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!shopierPat || !supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { ok: false, error: 'متغير SHOPIER_PAT أو بيانات Supabase غير مضافة في ملف البيئة' },
        { status: 500 }
      );
    }

    const body = await req.json();
    const courierId = String(body.courierId || '').trim();
    const userEmail = String(body.email || '').trim().toLowerCase();
    const requestPhone = String(body.phone || '').trim();

    if (!courierId) {
      return NextResponse.json({ ok: false, error: 'معرّف المندوب مطلوب' }, { status: 400 });
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // 1. جلب بيانات المندوب باستخدام select('*') لتجنب أخطاء الأعمدة غير الموجودة
    let { data: profile, error: profileErr } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', courierId)
      .maybeSingle();

    if (profileErr) {
      return NextResponse.json(
        { ok: false, error: `خطأ في قراءة جدول profiles: ${profileErr.message}` },
        { status: 500 }
      );
    }

    // 2. إذا لم يكن للمستخدم صف في profiles بعد، نتحقق من Auth وننشئ صفه تلقائياً
    if (!profile) {
      const { data: authData, error: authErr } = await supabaseAdmin.auth.admin.getUserById(courierId);
      const authUser = authData?.user;

      if (authErr || !authUser) {
        return NextResponse.json(
          { ok: false, error: 'تعذر العثور على حساب المندوب في النظام' },
          { status: 404 }
        );
      }

      const defaultTrialEnd = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const newProfilePayload: Record<string, unknown> = {
        id: courierId,
        email: authUser.email || userEmail || null,
        full_name: String(authUser.user_metadata?.full_name || '').trim() || 'مندوب توصيل',
        phone: requestPhone || String(authUser.phone || '').trim() || null,
        role: 'courier',
        trial_ends_at: defaultTrialEnd,
        subscription_status: 'trial',
      };

      // محاولة الإدراج مع تجاوز أي عمود غير موجود في الجدول
      for (let i = 0; i < 8; i++) {
        const { data: inserted, error: insertErr } = await supabaseAdmin
          .from('profiles')
          .upsert(newProfilePayload, { onConflict: 'id' })
          .select('*')
          .maybeSingle();

        if (!insertErr && inserted) {
          profile = inserted;
          break;
        }

        const missingCol = insertErr?.message?.match(/Could not find the '([^']+)' column/i)?.[1];
        if (missingCol && missingCol in newProfilePayload) {
          delete newProfilePayload[missingCol];
          continue;
        }

        return NextResponse.json(
          { ok: false, error: `تعذر إنشاء ملف المندوب: ${insertErr?.message || 'خطأ غير معروف'}` },
          { status: 500 }
        );
      }
    }

    const profileRow = (profile || {}) as Record<string, unknown>;
    const lastShopierOrderId = String(profileRow.last_shopier_order_id || '');
    const courierPhone = normalizeTurkishPhone(
      String(profileRow.phone || requestPhone || '')
    );

    // 3. جلب طلبات آخر 7 أيام من Shopier API
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const url = new URL('https://api.shopier.com/v1/orders');
    url.searchParams.set('dateStart', formatShopierIsoDate(sevenDaysAgo));
    url.searchParams.set('dateEnd', formatShopierIsoDate(now));
    url.searchParams.set('limit', '50');

    const shopierRes = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${shopierPat}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (!shopierRes.ok) {
      const errText = await shopierRes.text();
      return NextResponse.json(
        { ok: false, error: `فشل الاتصال بـ Shopier API (${shopierRes.status}): ${errText}` },
        { status: 502 }
      );
    }

    const ordersPayload = await shopierRes.json();
    const ordersList: ShopierOrder[] = Array.isArray(ordersPayload)
      ? ordersPayload
      : Array.isArray(ordersPayload?.data)
        ? ordersPayload.data
        : [];

    // 4. مطابقة الطلب المدفوع بقيمة 499 ليرة عبر البريد أو رقم الهاتف
    const matchedOrder = ordersList.find((order) => {
      const orderId = String(order?.id || order?.orderId || '');
      if (!orderId || (lastShopierOrderId && orderId === lastShopierOrderId)) return false;

      const paymentStatus = String(order?.paymentStatus || order?.status || '').toLowerCase();
      if (
        paymentStatus.includes('cancel') ||
        paymentStatus.includes('fail') ||
        paymentStatus.includes('refund')
      ) {
        return false;
      }

      const amount = Number(
        order?.totals?.total || order?.totalAmount || order?.price || order?.amount || 0
      );
      if (amount > 0 && amount < 499) return false;

      const buyerEmail = String(
        order?.shippingInfo?.email ||
          order?.billingInfo?.email ||
          order?.buyer?.email ||
          order?.email ||
          ''
      )
        .trim()
        .toLowerCase();

      const buyerPhone = normalizeTurkishPhone(
        order?.shippingInfo?.phone ||
          order?.billingInfo?.phone ||
          order?.buyer?.phone ||
          order?.phone ||
          ''
      );

      const emailMatches = Boolean(userEmail && buyerEmail && userEmail === buyerEmail);
      const phoneMatches = Boolean(courierPhone && buyerPhone && courierPhone === buyerPhone);

      return emailMatches || phoneMatches;
    });

    if (!matchedOrder) {
      return NextResponse.json({
        ok: false,
        activated: false,
        message: 'لم يتم العثور على عملية دفع جديدة بقيمة 499 TL مطابقة لبريدك أو رقم هاتفك بعد.',
      });
    }

    // 5. احتساب 30 يوماً إضافية فوق المدة المتبقية وتحديث قاعدة البيانات بأمان
    const matchedOrderId = String(matchedOrder.id || matchedOrder.orderId);
    const currentExpiryRaw = String(
      profileRow.trial_ends_at || profileRow.subscription_expires_at || ''
    );
    const existingEnd = currentExpiryRaw ? new Date(currentExpiryRaw).getTime() : 0;
    const baseTime = !Number.isNaN(existingEnd) && existingEnd > Date.now() ? existingEnd : Date.now();
    const newExpiry = new Date(baseTime + 30 * 24 * 60 * 60 * 1000).toISOString();

    const updatePayload: Record<string, unknown> = {
      subscription_status: 'active',
      trial_ends_at: newExpiry,
      last_shopier_order_id: matchedOrderId,
    };

    if ('subscription_expires_at' in profileRow) {
      updatePayload.subscription_expires_at = newExpiry;
    }

    let finalUpdateError: string | null = null;
    for (let i = 0; i < 6; i++) {
      const { error: updateErr } = await supabaseAdmin
        .from('profiles')
        .update(updatePayload)
        .eq('id', courierId);

      if (!updateErr) {
        finalUpdateError = null;
        break;
      }

      finalUpdateError = updateErr.message;
      const missingCol = updateErr.message?.match(/Could not find the '([^']+)' column/i)?.[1];
      if (missingCol && missingCol in updatePayload) {
        delete updatePayload[missingCol];
        continue;
      }
      break;
    }

    if (finalUpdateError) {
      return NextResponse.json({ ok: false, error: finalUpdateError }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      activated: true,
      orderId: matchedOrderId,
      trial_ends_at: newExpiry,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'خطأ غير متوقع أثناء التحقق من الطلب';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}