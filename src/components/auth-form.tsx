"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail } from "lucide-react";
import { LiquidButton } from "@/components/ui/liquid-glass-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { useLanguage } from "@/components/ui/language-provider";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { locale, t } = useLanguage();
  const [account, setAccount] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (!countdown) return;
    const timer = window.setInterval(() => setCountdown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  const sendCode = async () => {
    setError("");
    setMessage("");
    setSendingCode(true);
    try {
      const response = await fetch("/api/sendEmailCode", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Locale": locale },
        body: JSON.stringify({ email: account }),
      });
      const data = await response.json();
      if (!response.ok) return setError(data.msg || t("serviceUnavailable"));
      setMessage(data.msg || t("codeSent"));
      setCountdown(60);
    } catch {
      setError(t("serviceUnavailable"));
    } finally {
      setSendingCode(false);
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (mode === "register" && !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/.test(password)) {
      setError(t("passwordRule"));
      return;
    }
    setSubmitting(true);
    try {
      const isRegister = mode === "register";
      const response = await fetch(isRegister ? "/api/emailRegister" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Locale": locale },
        body: JSON.stringify(isRegister ? { email: account, code, password } : { account, password }),
      });
      const contentType = response.headers.get("content-type") || "";
      const data = contentType.includes("application/json") ? await response.json() : null;
      if (!response.ok) {
        setError(data?.msg || data?.error || t("serviceUnavailable"));
        return;
      }
      if (isRegister) router.push("/login");
      else {
        localStorage.setItem("ics_auto_logged_in", "1");
        router.push("/");
        router.refresh();
      }
    } catch {
      setError(t("serviceUnavailable"));
    } finally {
      setSubmitting(false);
    }
  };

  const isRegister = mode === "register";
  return (
    <Card>
      <CardHeader><CardTitle>{isRegister ? t("createAccount") : t("welcome")}</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm">{isRegister ? t("registrationEmail") : t("account")}</label>
            <Input
              required
              type={isRegister ? "email" : "text"}
              value={account}
              onChange={(event) => setAccount(event.target.value)}
              placeholder={isRegister ? "name@example.com" : t("accountHint")}
            />
          </div>
          {isRegister && (
            <div>
              <label className="mb-1 block text-sm">{t("verificationCode")}</label>
              <div className="flex gap-2">
                <Input
                  required
                  inputMode="numeric"
                  maxLength={6}
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
                  placeholder={t("codeHint")}
                />
                <LiquidButton
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-w-28"
                  disabled={sendingCode || countdown > 0}
                  onClick={sendCode}
                >
                  <Mail />
                  {sendingCode ? "…" : countdown ? `${countdown}s` : t("sendCode")}
                </LiquidButton>
              </div>
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm">{t("password")}</label>
            <Input required type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder={t("passwordHint")} />
          </div>
          {error && <Alert>{error}</Alert>}
          {message && <Alert>{message}</Alert>}
          <LiquidButton className="w-full" type="submit" disabled={submitting}>
            {submitting ? "…" : isRegister ? t("registerAction") : t("loginAction")}
          </LiquidButton>
        </form>
        <div className="mt-4 flex justify-between text-sm text-blue-700 dark:text-blue-300">
          {!isRegister ? <><Link href="/forgot-password">{t("forgot")}</Link><Link href="/register">{t("register")}</Link></> : <Link href="/login">{t("existing")}</Link>}
        </div>
      </CardContent>
    </Card>
  );
}
