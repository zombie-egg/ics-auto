const express = require("express");
const nodemailer = require("nodemailer");
const bcrypt = require("bcrypt");
const crypto = require("node:crypto");

const { config } = require("../config");
const { pool } = require("./db");

const router = express.Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/;

const transporter = nodemailer.createTransport({
  host: config.email.host,
  port: config.email.port,
  secure: config.email.secure,
  auth: {
    user: config.email.user,
    pass: config.email.authorizationCode,
  },
});

const normalizeEmail = (value) => String(value || "").trim().toLowerCase();
const send = (response, status, success, msg) => response.status(status).json({ success, msg });

router.post("/sendEmailCode", async (request, response) => {
  const email = normalizeEmail(request.body?.email);
  if (!emailPattern.test(email) || email.length > 255) {
    return send(response, 400, false, "邮箱格式不正确");
  }
  if (!config.email.user || !config.email.authorizationCode) {
    return send(response, 503, false, "邮件服务尚未配置");
  }

  const connection = await pool.getConnection();
  const lockName = `email-code:${crypto.createHash("sha256").update(email).digest("hex")}`;
  let insertedId;

  try {
    const [lockRows] = await connection.query("SELECT GET_LOCK(?, 5) AS acquired", [lockName]);
    if (lockRows[0]?.acquired !== 1) return send(response, 429, false, "请求过于频繁，请稍后再试");

    const [recentRows] = await connection.execute(
      "SELECT create_time FROM email_code WHERE email = ? ORDER BY id DESC LIMIT 1",
      [email],
    );
    if (recentRows.length && Date.now() - new Date(recentRows[0].create_time).getTime() < 60_000) {
      return send(response, 429, false, "同一邮箱60秒内只能发送一次验证码");
    }

    const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
    const expireTime = new Date(Date.now() + 5 * 60_000);
    const [result] = await connection.execute(
      "INSERT INTO email_code (email, code, create_time, expire_time) VALUES (?, ?, UTC_TIMESTAMP(), ?)",
      [email, code, expireTime],
    );
    insertedId = result.insertId;

    try {
      await transporter.sendMail({
        from: `ICS Auto <${config.email.user}>`,
        to: email,
        subject: "ICS Auto 注册验证码",
        text: `验证码${code}，有效期5分钟，仅限本站注册使用。`,
        html: `<p>验证码<strong>${code}</strong>，有效期5分钟，仅限本站注册使用。</p>`,
      });
    } catch (error) {
      await connection.execute("DELETE FROM email_code WHERE id = ?", [insertedId]);
      console.error("QQ SMTP send failed", error);
      return send(response, 502, false, "验证码邮件发送失败，请稍后重试");
    }

    await connection.execute("DELETE FROM email_code WHERE email = ? AND expire_time < UTC_TIMESTAMP()", [email]);
    return send(response, 200, true, "验证码已发送");
  } catch (error) {
    console.error("sendEmailCode failed", error);
    return send(response, 500, false, "验证码发送失败");
  } finally {
    try { await connection.query("SELECT RELEASE_LOCK(?)", [lockName]); } catch {}
    connection.release();
  }
});

router.post("/emailRegister", async (request, response) => {
  const email = normalizeEmail(request.body?.email);
  const code = String(request.body?.code || "").trim();
  const password = String(request.body?.password || "");

  if (!emailPattern.test(email) || email.length > 255) return send(response, 400, false, "邮箱格式不正确");
  if (!/^\d{6}$/.test(code)) return send(response, 400, false, "验证码必须是6位数字");
  if (!passwordPattern.test(password)) return send(response, 400, false, "密码需为8-72位，并包含大小写字母和数字");

  const connection = await pool.getConnection();
  try {
    await connection.query("SET TRANSACTION ISOLATION LEVEL READ COMMITTED");
    await connection.beginTransaction();

    const [codeRows] = await connection.execute(
      "SELECT id, code, expire_time FROM email_code WHERE email = ? ORDER BY id DESC LIMIT 1 FOR UPDATE",
      [email],
    );
    const latestCode = codeRows[0];
    if (!latestCode || latestCode.code !== code) {
      await connection.rollback();
      return send(response, 400, false, "验证码不正确");
    }
    if (new Date(latestCode.expire_time).getTime() <= Date.now()) {
      await connection.execute("DELETE FROM email_code WHERE email = ?", [email]);
      await connection.commit();
      return send(response, 400, false, "验证码已超时，请重新获取");
    }

    const [userRows] = await connection.execute("SELECT id FROM `user` WHERE user_email = ? LIMIT 1 FOR UPDATE", [email]);
    if (userRows.length) {
      await connection.rollback();
      return send(response, 409, false, "该邮箱已注册");
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await connection.execute(
      "INSERT INTO `user` (user_email, password, create_time) VALUES (?, ?, UTC_TIMESTAMP())",
      [email, passwordHash],
    );
    await connection.execute("DELETE FROM email_code WHERE email = ?", [email]);
    await connection.commit();
    return send(response, 201, true, "注册成功");
  } catch (error) {
    await connection.rollback();
    if (error?.code === "ER_DUP_ENTRY") return send(response, 409, false, "该邮箱已注册");
    console.error("emailRegister failed", error);
    return send(response, 500, false, "注册失败，请稍后重试");
  } finally {
    connection.release();
  }
});

module.exports = router;
