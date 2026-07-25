import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import nodemailer from "nodemailer";

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/;

export const normalizeEmail = (value: unknown) => String(value || "").trim().toLowerCase();

export function generateEmailCode() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function hashEmailCode(email: string, code: string) {
  return createHash("sha256")
    .update(`${email}:${code}:${process.env.JWT_SECRET || "ics-auto-email-code"}`)
    .digest("hex");
}

export function emailCodeMatches(expectedHash: string, email: string, code: string) {
  const actualHash = hashEmailCode(email, code);
  return timingSafeEqual(Buffer.from(expectedHash, "hex"), Buffer.from(actualHash, "hex"));
}

export async function sendRegistrationEmail(email: string, code: string) {
  const user = process.env.QQ_EMAIL;
  const pass = process.env.QQ_EMAIL_AUTH_CODE;
  if (!user || !pass) throw new Error("QQ SMTP is not configured");

  const transporter = nodemailer.createTransport({
    host: "smtp.qq.com",
    port: 465,
    secure: true,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from: `ICS Auto <${user}>`,
    to: email,
    subject: "ICS Auto 注册验证码",
    text: `验证码${code}，有效期5分钟，仅限本站注册使用。`,
    html: `<p>验证码<strong>${code}</strong>，有效期5分钟，仅限本站注册使用。</p>`,
  });
}
