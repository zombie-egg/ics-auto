import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  emailCodeMatches,
  emailPattern,
  normalizeEmail,
  passwordPattern,
} from "@/lib/email-registration";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  const code = String(body.code || "").trim();
  const password = String(body.password || "");

  if (!emailPattern.test(email) || email.length > 255) {
    return NextResponse.json({ success: false, msg: "邮箱格式不正确" }, { status: 400 });
  }
  if (!/^\d{6}$/.test(code)) {
    return NextResponse.json({ success: false, msg: "验证码必须是6位数字" }, { status: 400 });
  }
  if (!passwordPattern.test(password)) {
    return NextResponse.json({ success: false, msg: "密码需为8-72位，并包含大小写字母和数字" }, { status: 400 });
  }

  const verification = await prisma.emailVerification.findUnique({ where: { email } });
  if (!verification || !emailCodeMatches(verification.codeHash, email, code)) {
    if (verification) {
      await prisma.emailVerification.update({ where: { email }, data: { attempts: { increment: 1 } } });
    }
    return NextResponse.json({ success: false, msg: "验证码不正确" }, { status: 400 });
  }
  if (verification.attempts >= 5) {
    await prisma.emailVerification.delete({ where: { email } });
    return NextResponse.json({ success: false, msg: "验证码尝试次数过多，请重新获取" }, { status: 429 });
  }
  if (verification.expiresAt.getTime() <= Date.now()) {
    await prisma.emailVerification.delete({ where: { email } });
    return NextResponse.json({ success: false, msg: "验证码已超时，请重新获取" }, { status: 400 });
  }

  try {
    await prisma.$transaction(async (transaction) => {
      if (await transaction.user.findUnique({ where: { email } })) {
        throw new Error("EMAIL_EXISTS");
      }
      await transaction.user.create({
        data: { email, passwordHash: await bcrypt.hash(password, 12) },
      });
      await transaction.emailVerification.delete({ where: { email } });
    });
    return NextResponse.json({ success: true, msg: "注册成功" }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "EMAIL_EXISTS") {
      return NextResponse.json({ success: false, msg: "该邮箱已注册" }, { status: 409 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ success: false, msg: "该邮箱已注册" }, { status: 409 });
    }
    console.error("Email registration failed", error);
    return NextResponse.json({ success: false, msg: "注册失败，请稍后重试" }, { status: 500 });
  }
}
