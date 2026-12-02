import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

const COOKIE_NAME = 'sp_reset_otp';

function signPayload(email: string, code: string, expiresAt: number, secret: string) {
  return crypto
    .createHmac('sha256', secret)
    .update(`${email.trim().toLowerCase()}:${code}:${expiresAt}`)
    .digest('hex');
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, email, code, newPassword } = body;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
    const brevoApiKey = process.env.BREVO_API_KEY || '';

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { error: 'مفتاح SUPABASE_SERVICE_ROLE_KEY غير مضاف في ملف .env.local' },
        { status: 500 }
      );
    }

    // 1. توليد رمز من 6 أرقام وإرساله عبر Brevo باسم صيدليتي الذكية
    if (action === 'send') {
      if (!email) {
        return NextResponse.json({ error: 'البريد الإلكتروني مطلوب.' }, { status: 400 });
      }
      if (!brevoApiKey) {
        return NextResponse.json(
          { error: 'مفتاح BREVO_API_KEY غير مضاف في ملف .env.local' },
          { status: 500 }
        );
      }

      const otpCode = String(Math.floor(100000 + Math.random() * 900000));
      const expiresAt = Date.now() + 10 * 60 * 1000; // صلاحية 10 دقائق
      const signature = signPayload(email, otpCode, expiresAt, serviceRoleKey);

      const emailHtml = `
        <div dir="rtl" style="font-family: Tahoma, Arial, sans-serif; background-color: #060a14; color: #f8fafc; padding: 32px 20px; border-radius: 16px; max-width: 480px; margin: auto; border: 1px solid #1e293b;">
          <h2 style="color: #22d3ee; margin-top: 0; font-size: 20px;">صيدليتي الذكية — رمز استعادة كلمة المرور</h2>
          <p style="color: #cbd5e1; font-size: 14px; line-height: 1.7;">
            مرحباً بك، استخدم رمز التحقق التالي لتعيين كلمة مرور جديدة لحسابك في <strong>صيدليتي الذكية</strong>:
          </p>
          <div style="background-color: #0f172a; border: 1px dashed #22d3ee; border-radius: 12px; padding: 18px; text-align: center; margin: 24px 0;">
            <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #22d3ee; font-family: monospace;">
              ${otpCode}
            </span>
          </div>
          <p style="color: #94a3b8; font-size: 12px; margin-bottom: 0;">
            صلاحية الرمز 10 دقائق. إذا لم تطلب تغيير كلمة المرور، تجاهل هذه الرسالة.
          </p>
        </div>
      `;

      const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'api-key': brevoApiKey,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          sender: {
            name: 'صيدليتي الذكية',
            email: 'ahmaad7365448@gmail.com',
          },
          to: [{ email }],
          subject: `${otpCode} هو رمز التحقق الخاص بك - صيدليتي الذكية`,
          htmlContent: emailHtml,
        }),
      });

      if (!brevoRes.ok) {
        const errData = await brevoRes.json().catch(() => ({}));
        return NextResponse.json(
          { error: errData?.message || 'فشل إرسال الرسالة عبر Brevo.' },
          { status: 400 }
        );
      }

      const res = NextResponse.json({ success: true });
      res.cookies.set(
        COOKIE_NAME,
        JSON.stringify({ email: email.trim().toLowerCase(), expiresAt, signature }),
        {
          httpOnly: true,
          sameSite: 'lax',
          path: '/',
          maxAge: 600,
        }
      );
      return res;
    }

    // 2. التحقق من الرمز وتحديث كلمة المرور في Supabase
    if (action === 'verify') {
      const rawCookie = req.cookies.get(COOKIE_NAME)?.value;
      if (!rawCookie) {
        return NextResponse.json(
          { error: 'انتهت صلاحية جلسة التحقق. اطلب رمزاً جديداً.' },
          { status: 400 }
        );
      }

      const parsed = JSON.parse(rawCookie) as {
        email: string;
        expiresAt: number;
        signature: string;
      };

      if (Date.now() > parsed.expiresAt) {
        return NextResponse.json(
          { error: 'انتهت صلاحية الرمز (تجاوز 10 دقائق). اطلب رمزاً جديداً.' },
          { status: 400 }
        );
      }

      const expectedSig = signPayload(
        parsed.email,
        String(code || '').trim(),
        parsed.expiresAt,
        serviceRoleKey
      );

      if (parsed.signature !== expectedSig) {
        return NextResponse.json(
          { error: 'رمز التحقق المدخل غير صحيح. تأكد من الأرقام وأعد المحاولة.' },
          { status: 400 }
        );
      }

      const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      const { data: usersList, error: listError } = await supabaseAdmin.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });

      if (listError) {
        return NextResponse.json(
          { error: `تعذر الوصول لبيانات المستخدم: ${listError.message}` },
          { status: 500 }
        );
      }

      const user = usersList.users.find(
        (u) => u.email?.toLowerCase() === parsed.email.toLowerCase()
      );

      if (!user) {
        return NextResponse.json(
          { error: 'لم يتم العثور على حساب مرتبط بهذا البريد.' },
          { status: 404 }
        );
      }

      const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(user.id, {
        password: newPassword,
      });

      if (updateError) {
        return NextResponse.json(
          { error: `تعذر تحديث كلمة المرور: ${updateError.message}` },
          { status: 400 }
        );
      }

      const res = NextResponse.json({ success: true });
      res.cookies.delete(COOKIE_NAME);
      return res;
    }

    return NextResponse.json({ error: 'طلب غير صالح.' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'حدث خطأ غير متوقع في الخادم.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}