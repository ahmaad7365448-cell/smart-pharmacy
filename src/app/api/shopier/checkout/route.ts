import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.SHOPIER_API_KEY;
    const apiSecret = process.env.SHOPIER_API_SECRET;
    const websiteIndex = process.env.SHOPIER_WEBSITE_INDEX || '1';
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!apiKey || !apiSecret || !supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { error: 'إعدادات Shopier API أو Supabase غير مكتملة في ملف .env.local' },
        { status: 500 }
      );
    }

    const body = await req.json();
    const courierId = String(body.courierId || '').trim();
    const email = String(body.email || '').trim();

    if (!courierId) {
      return NextResponse.json({ error: 'معرّف المندوب مطلوب' }, { status: 400 });
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('full_name, phone, city, district')
      .eq('id', courierId)
      .maybeSingle();

    const fullName = (profile?.full_name || 'Smart Pharmacy Courier').trim();
    const nameParts = fullName.split(/\s+/);
    const buyerName = nameParts[0] || 'Courier';
    const buyerSurname = nameParts.slice(1).join(' ') || 'Member';
    const buyerPhone = (profile?.phone || '05000000000').replace(/\s+/g, '');
    const buyerCity = profile?.city || 'Bursa';
    const buyerAddress = `${profile?.district || 'Merkez'}, ${buyerCity}, Turkiye`;

    // تمرير معرّف المندوب داخل رقم الطلب ليتعرف عليه مسار callback تلقائياً
    const platformOrderId = `${courierId}_${Date.now()}`;
    const totalOrderValue = '499';
    const currency = '0'; // 0 = ليرة تركية (TRY)
    const randomNr = Math.floor(100000 + Math.random() * 900000).toString();

    const signatureData = `${randomNr}${platformOrderId}${totalOrderValue}${currency}`;
    const signature = crypto
      .createHmac('sha256', apiSecret)
      .update(signatureData)
      .digest('base64');

    const fields: Record<string, string> = {
      API_key: apiKey,
      website_index: websiteIndex,
      platform_order_id: platformOrderId,
      product_name: 'Smart Pharmacy - Kurye Aylik Abonelik (30 Gun)',
      product_type: '1', // 1 = منتج رقمي بدون شحن
      buyer_name: buyerName,
      buyer_surname: buyerSurname,
      buyer_email: email || 'courier@smartpharmacy.tr',
      buyer_account_age: '1',
      buyer_id_nr: courierId.slice(0, 11),
      buyer_phone: buyerPhone,
      billing_address: buyerAddress,
      billing_city: buyerCity,
      billing_country: 'Turkey',
      billing_postcode: '16000',
      shipping_address: buyerAddress,
      shipping_city: buyerCity,
      shipping_country: 'Turkey',
      shipping_postcode: '16000',
      total_order_value: totalOrderValue,
      currency,
      platform: '0',
      is_in_frame: '0',
      current_language: '0',
      modul_version: '1.0.4',
      random_nr: randomNr,
      signature,
    };

    return NextResponse.json({
      actionUrl: 'https://www.shopier.com/ShowProduct/api_pay4.php',
      fields,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'فشل تجهيز جلسة الدفع عبر Shopier' },
      { status: 500 }
    );
  }
}