import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: NextRequest) {
  try {
    const apiSecret = process.env.SHOPIER_API_SECRET;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!apiSecret || !supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({ error: 'Missing server credentials' }, { status: 500 });
    }

    const rawBody = await req.text();
    const params = new URLSearchParams(rawBody);

    const status = (params.get('status') || '').toLowerCase();
    const platformOrderId = params.get('platform_order_id') || '';
    const randomNr = params.get('random_nr') || '';
    const incomingHash = params.get('hash') || '';
    const resBase64 = params.get('res') || '';

    // التحقق من التوقيع الأمني القادم من Shopier
    if (incomingHash && randomNr && platformOrderId) {
      const expectedHash = crypto
        .createHmac('sha256', apiSecret)
        .update(`${randomNr}${platformOrderId}`)
        .digest('hex');

      if (expectedHash.toLowerCase() !== incomingHash.toLowerCase()) {
        return NextResponse.redirect(
          new URL('/auth/courier?payment=invalid_signature', req.url),
          303
        );
      }
    }

    if (status !== 'success') {
      return NextResponse.redirect(
        new URL('/auth/courier?payment=failed', req.url),
        303
      );
    }

    // استخراج معرّف المندوب من platform_order_id
    let courierId = platformOrderId.includes('_') ? platformOrderId.split('_')[0] : '';

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // خطة احتياطية: البحث عبر البريد الإلكتروني داخل حقل res المشفر بـ Base64
    if (!courierId && resBase64) {
      try {
        const decoded = JSON.parse(Buffer.from(resBase64, 'base64').toString('utf-8'));
        const buyerEmail = String(decoded.email || '').trim().toLowerCase();
        if (buyerEmail) {
          const { data: usersData } = await supabaseAdmin.auth.admin.listUsers({
            page: 1,
            perPage: 1000,
          });
          const foundUser = usersData?.users?.find(
            (u) => (u.email || '').trim().toLowerCase() === buyerEmail
          );
          if (foundUser) courierId = foundUser.id;
        }
      } catch {
        // تجاهل خطأ فك الترميز
      }
    }

    if (!courierId) {
      return NextResponse.redirect(
        new URL('/auth/courier?payment=user_not_found', req.url),
        303
      );
    }

    const { data: currentProfile } = await supabaseAdmin
      .from('profiles')
      .select('trial_ends_at')
      .eq('id', courierId)
      .maybeSingle();

    const now = Date.now();
    const existingEnd = currentProfile?.trial_ends_at
      ? new Date(currentProfile.trial_ends_at).getTime()
      : 0;
    const baseTime = existingEnd > now ? existingEnd : now;
    const newExpiry = new Date(baseTime + 30 * 24 * 60 * 60 * 1000).toISOString();

    await supabaseAdmin
      .from('profiles')
      .update({
        subscription_status: 'active',
        trial_ends_at: newExpiry,
      })
      .eq('id', courierId);

    // إعادة توجيه المندوب مباشرة إلى صفحة الطلبات بعد التفعيل
    return NextResponse.redirect(
      new URL('/requests?payment=success', req.url),
      303
    );
  } catch {
    return NextResponse.redirect(
      new URL('/auth/courier?payment=error', req.url),
      303
    );
  }
}