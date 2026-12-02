import { NextResponse } from 'next/server';

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      type = 'courier_signup',
      fullName,
      phone,
      city,
      district,
      vehicleType,
      medicineName,
      pharmacyName,
      deliveryFee,
    } = body;

    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const chatId = process.env.TELEGRAM_CHAT_ID?.trim();

    if (!botToken || !chatId) {
      return NextResponse.json(
        {
          ok: false,
          skipped: true,
          error: 'Telegram credentials are not configured in environment variables.',
        },
        { status: 200 }
      );
    }

    const vehicleLabels: Record<string, string> = {
      motorcycle: 'دراجة نارية 🏍️',
      car: 'سيارة 🚗',
      bicycle: 'دراجة هوائية 🚲',
    };

    let text = '';

    if (type === 'new_order') {
      text = `
💊 <b>طلب توصيل دواء جديد</b>

🧪 <b>الدواء:</b> ${escapeHtml(medicineName || 'غير محدد')}
🏥 <b>الصيدلية:</b> ${escapeHtml(pharmacyName || 'أقرب صيدلية مناوبة')}
📍 <b>الموقع:</b> ${escapeHtml(city || '-')} - ${escapeHtml(district || '-')}
💵 <b>أجرة التوصيل:</b> ${escapeHtml(deliveryFee ? `${deliveryFee} TL` : 'حسب الاتفاق')}
      `.trim();
    } else {
      if (!fullName && !phone) {
        return NextResponse.json(
          { ok: false, error: 'Missing required courier fields' },
          { status: 400 }
        );
      }

      const safeVehicle =
        vehicleLabels[String(vehicleType || '')] || escapeHtml(vehicleType || 'غير محدد');

      text = `
🆕 <b>طلب انضمام مندوب دليفري جديد</b>

👤 <b>الاسم:</b> ${escapeHtml(fullName || 'بدون اسم')}
📞 <b>الهاتف:</b> ${escapeHtml(phone || '-')}
📍 <b>المنطقة:</b> ${escapeHtml(city || '-')} - ${escapeHtml(district || '-')}
🚚 <b>الوسيلة:</b> ${safeVehicle}

🔍 <i>يرجى الدخول إلى لوحة الإدارة (/admin) لمراجعة صورة الهوية والموافقة أو الرفض.</i>
      `.trim();
    }

    const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(5000),
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });

    const tgData = await tgRes.json().catch(() => null);

    if (!tgRes.ok || !tgData?.ok) {
      console.error('Telegram API error:', tgData);
      return NextResponse.json(
        {
          ok: false,
          error: tgData?.description || 'Failed to deliver Telegram notification',
        },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Notify route error:', error);
    return NextResponse.json(
      { ok: false, error: 'Internal notification error' },
      { status: 500 }
    );
  }
}