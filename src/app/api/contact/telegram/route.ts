import { NextRequest, NextResponse } from "next/server";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const ticketId = String(body.ticketId || "").trim().slice(0, 50);
    const name = String(body.name || body.fullName || "").trim().slice(0, 120);
    const contact = String(body.contact || body.contactInfo || "").trim().slice(0, 150);
    const category = String(body.category || "تواصل عام").trim().slice(0, 100);
    const priority = String(body.priority || "عادي").trim().slice(0, 50);
    const message = String(body.message || "").trim().slice(0, 3000);

    if (!name || !message) {
      return NextResponse.json(
        { ok: false, error: "يرجى إدخال الاسم ونص الرسالة." },
        { status: 400 }
      );
    }

    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const chatId = process.env.TELEGRAM_CHAT_ID?.trim();

    if (!botToken || !chatId) {
      return NextResponse.json(
        {
          ok: false,
          error: "متغيرات TELEGRAM_BOT_TOKEN أو TELEGRAM_CHAT_ID غير مضافة في ملف .env.local",
        },
        { status: 500 }
      );
    }

    const formattedHtml = [
      "📩 <b>تذكرة دعم جديدة — صيدليتي الذكية</b>",
      ticketId ? `🎫 <b>رقم التذكرة:</b> <code>${escapeHtml(ticketId)}</code>` : null,
      `📂 <b>التصنيف:</b> ${escapeHtml(category)}`,
      `⚡ <b>الأولوية:</b> ${escapeHtml(priority)}`,
      `👤 <b>المرسل:</b> ${escapeHtml(name)}`,
      contact ? `📱 <b>للتواصل:</b> <code>${escapeHtml(contact)}</code>` : null,
      "━━━━━━━━━━━━━━━━━━",
      `📝 <b>التفاصيل:</b>\n${escapeHtml(message)}`,
    ]
      .filter((line): line is string => line !== null)
      .join("\n");

    const tgRes = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          chat_id: chatId,
          text: formattedHtml,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
      }
    );

    const tgData = await tgRes.json().catch(() => null);

    if (!tgRes.ok || !tgData?.ok) {
      return NextResponse.json(
        {
          ok: false,
          error:
            tgData?.description ||
            "تعذر الإرسال إلى بوت تلغرام. تأكد من صحة التوكن و Chat ID.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, mode: "bot" });
  } catch (error) {
    console.error("Contact route error:", error);
    return NextResponse.json(
      { ok: false, error: "حدث خطأ غير متوقع أثناء إرسال الرسالة." },
      { status: 500 }
    );
  }
}