import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  emailPattern,
  generateEmailCode,
  hashEmailCode,
  normalizeEmail,
  sendRegistrationEmail,
} from "@/lib/email-registration";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  if (!emailPattern.test(email) || email.length > 255) {
    return NextResponse.json({ success: false, msg: "邮箱格式不正确" }, { status: 400 });
  }
  if (!process.env.QQ_EMAIL || !process.env.QQ_EMAIL_AUTH_CODE) {
    return NextResponse.json({ success: false, msg: "邮件服务尚未配置" }, { status: 503 });
  }
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
    return NextResponse.json({ success: false, msg: "该邮箱已注册" }, { status: 409 });
  }

  const now = new Date();
  const threshold = new Date(now.getTime() - 60_000);
  const expiresAt = new Date(now.getTime() + 5 * 60_000);
  const code = generateEmailCode();
  const codeHash = hashEmailCode(email, code);
  let claimed = false;

  const existing = await prisma.emailVerification.findUnique({ where: { email } });
  if (existing) {
    const updated = await prisma.emailVerification.updateMany({
      where: { email, sentAt: { lte: threshold } },
      data: { codeHash, sentAt: now, expiresAt, attempts: 0 },
    });
    claimed = updated.count === 1;
  } else {
    try {
      await prisma.emailVerification.create({ data: { email, codeHash, sentAt: now, expiresAt } });
      claimed = true;
    } catch {
      claimed = false;
    }
  }

  if (!claimed) {
    return NextResponse.json({ success: false, msg: "同一邮箱60秒内只能发送一次验证码" }, { status: 429 });
  }

  try {
    await sendRegistrationEmail(email, code);
    await prisma.emailVerification.deleteMany({ where: { expiresAt: { lt: now } } });
    return NextResponse.json({ success: true, msg: "验证码已发送" });
  } catch (error) {
    console.error("QQ SMTP send failed", error);
    await prisma.emailVerification.deleteMany({ where: { email, codeHash } });
    return NextResponse.json({ success: false, msg: "验证码邮件发送失败，请稍后重试" }, { status: 502 });
  }
}
