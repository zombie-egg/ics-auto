"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type Locale = "zh" | "en";

const copy = {
  zh: {
    home: "首页", library: "我的日历文件", settings: "账号设置", help: "使用帮助", theme: "深浅模式", language: "切换为 English",
    smartConvert: "AI 智能文件转 ICS", hero: "让每一份日程，准时抵达日历", heroSub: "上传 PDF、图片、Excel、Word、CSV 或 TXT，自动解析后可随时人工校正。",
    uploadTitle: "上传待转换文件", dropFiles: "拖拽多个文件到此处，或点击选择", fileHint: "PDF、JPG/PNG、Excel、CSV、Word、TXT · 单个最大 20MB",
    analyze: "AI 解析全部日程", downloadIcs: "生成并下载 ICS", downloadCsv: "导出 CSV", saved: "ICS 已下载并保存至个人文件库。", downloaded: "ICS 已成功下载。", downloadedNotSaved: "ICS 已下载，但历史记录暂时未能保存。", invalidDates: "无法生成 ICS，请检查所有日程的开始与结束时间。", tooLarge: "超过 20MB 限制",
    results: "识别结果", items: "条", addEvent: "添加日程", eventName: "事件名称", startEnd: "开始 / 结束", location: "地点", notes: "备注", recurrence: "重复规则", recurrenceHint: "如 FREQ=WEEKLY", review: "待确认", newEvent: "新日程",
    welcome: "欢迎回来", createAccount: "创建账号", account: "邮箱或手机号码", accountHint: "name@example.com / 手机号", registrationEmail: "注册邮箱", verificationCode: "邮箱验证码", codeSent: "验证码已发送", password: "密码", passwordHint: "至少 8 位", loginAction: "登录", registerAction: "注册并前往登录", forgot: "忘记密码？", register: "注册账号", existing: "已有账号，去登录", passwordRule: "密码至少 8 位，并包含大小写字母与数字。",
    forgotTitle: "找回密码", boundEmail: "绑定邮箱", sendCode: "发送验证码", resend: "后可重发", codeHint: "6 位验证码", newPassword: "新密码（大小写+数字）", resetPassword: "重置密码",
    libraryTitle: "我的日历文件", search: "按文件名或日程关键词搜索", eventsCount: "条日程", emptyLibrary: "暂无历史文件", emptyLibraryHint: "从首页上传并生成 ICS 后，记录会安全地保存在这里。",
    settingsTitle: "账号设置", profile: "个人资料", boundPhone: "绑定手机", saveProfile: "保存绑定信息", changePassword: "修改密码", passwordLongHint: "新密码（需含大小写字母和数字）", sendBoundCode: "向绑定邮箱发送验证码", updated: "资料已更新", bindFirst: "请先绑定邮箱，再进行邮件验证码重置。", logout: "退出登录",
    helpTitle: "使用帮助", help1Title: "1. 上传并校对", help1: "在首页拖入 PDF、图片、Excel、Word、CSV 或 TXT，等待 AI 提取日程。带有“待确认”的项目说明原始信息可能模糊，请先手动核对。", help2Title: "2. 导出 ICS / CSV", help2: "ICS 可直接导入日历；CSV 会根据当前所选语言生成对应表头。生成 ICS 后记录会保存至个人文件库。", help3Title: "3. 导入日历", appleHelp: "Apple 日历：双击 .ics 文件，选择目标日历后导入。", googleHelp: "Google 日历：网页端“设置 → 导入和导出 → 导入”。", outlookHelp: "Outlook：文件 → 打开和导出 → 导入/导出 → 导入 iCalendar。", mobileHelp: "Windows/安卓：在日历应用中选择导入文件或分享 .ics 文件打开。",
    csvTitle: "事件名称", csvStart: "开始时间", csvEnd: "结束时间", csvLocation: "地点", csvNotes: "备注", csvRecurrence: "重复规则", csvReminder: "提醒时间（分钟）", csvReview: "待确认", yes: "是", no: "否", parseFailed: "解析失败", serviceUnavailable: "服务暂时不可用，请稍后重试或联系管理员检查数据库配置。",
  },
  en: {
    home: "Home", library: "My Calendar Files", settings: "Account Settings", help: "Help", theme: "Light / Dark", language: "切换为中文",
    smartConvert: "AI File to ICS", hero: "Turn every schedule into time well kept", heroSub: "Upload PDF, images, Excel, Word, CSV or TXT files, then review and refine every detected event.",
    uploadTitle: "Upload files to convert", dropFiles: "Drop multiple files here, or click to browse", fileHint: "PDF, JPG/PNG, Excel, CSV, Word, TXT · 20MB maximum per file",
    analyze: "Analyze all events", downloadIcs: "Generate & download ICS", downloadCsv: "Export CSV", saved: "ICS downloaded and saved to your library.", downloaded: "ICS downloaded successfully.", downloadedNotSaved: "ICS downloaded, but the history record could not be saved.", invalidDates: "Unable to generate ICS. Check every event's start and end time.", tooLarge: "exceeds the 20MB limit",
    results: "Detected events", items: "items", addEvent: "Add event", eventName: "Event", startEnd: "Start / End", location: "Location", notes: "Notes", recurrence: "Recurrence", recurrenceHint: "e.g. FREQ=WEEKLY", review: "Review needed", newEvent: "New event",
    welcome: "Welcome back", createAccount: "Create account", account: "Email or phone number", accountHint: "name@example.com / phone", registrationEmail: "Registration email", verificationCode: "Email verification code", codeSent: "Verification code sent", password: "Password", passwordHint: "At least 8 characters", loginAction: "Sign in", registerAction: "Register and continue", forgot: "Forgot password?", register: "Create account", existing: "Already registered? Sign in", passwordRule: "Use at least 8 characters with uppercase, lowercase and a number.",
    forgotTitle: "Reset password", boundEmail: "Email address", sendCode: "Send verification code", resend: "until resend", codeHint: "6-digit code", newPassword: "New password (upper/lowercase + number)", resetPassword: "Reset password",
    libraryTitle: "My Calendar Files", search: "Search by filename or event keyword", eventsCount: "events", emptyLibrary: "No files yet", emptyLibraryHint: "Generate an ICS file from Home and it will be stored securely here.",
    settingsTitle: "Account Settings", profile: "Profile", boundPhone: "Phone number", saveProfile: "Save profile", changePassword: "Change password", passwordLongHint: "New password (uppercase, lowercase and number)", sendBoundCode: "Send code to bound email", updated: "Profile updated", bindFirst: "Bind an email address before resetting your password.", logout: "Sign out",
    helpTitle: "Help", help1Title: "1. Upload and review", help1: "Drop PDF, image, Excel, Word, CSV or TXT files on the Home page. Review any item marked “Review needed” because its source may be ambiguous.", help2Title: "2. Export ICS / CSV", help2: "ICS imports directly into calendars. CSV headers follow your selected language. Generated ICS files are also saved to your private library.", help3Title: "3. Import your calendar", appleHelp: "Apple Calendar: double-click the .ics file and choose a destination calendar.", googleHelp: "Google Calendar: Settings → Import & export → Import.", outlookHelp: "Outlook: File → Open & Export → Import/Export → Import an iCalendar file.", mobileHelp: "Windows / Android: choose Import in your calendar app or open the shared .ics file.",
    csvTitle: "Event", csvStart: "Start", csvEnd: "End", csvLocation: "Location", csvNotes: "Notes", csvRecurrence: "Recurrence", csvReminder: "Reminder (minutes)", csvReview: "Review needed", yes: "Yes", no: "No", parseFailed: "Parsing failed", serviceUnavailable: "The service is temporarily unavailable. Please try again or ask the administrator to check the database configuration.",
  },
} as const;

type Copy = typeof copy.zh;
type CopyKey = keyof Copy;
type LanguageContextValue = { locale: Locale; setLocale: (locale: Locale) => void; toggleLocale: () => void; t: (key: CopyKey) => string };
const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("zh");
  useEffect(() => {
    const saved = localStorage.getItem("ics_auto_locale");
    if (saved === "zh" || saved === "en") setLocaleState(saved);
  }, []);
  const setLocale = (next: Locale) => {
    setLocaleState(next);
    localStorage.setItem("ics_auto_locale", next);
  };
  useEffect(() => { document.documentElement.lang = locale === "zh" ? "zh-CN" : "en"; }, [locale]);
  const value = useMemo<LanguageContextValue>(() => ({ locale, setLocale, toggleLocale: () => setLocale(locale === "zh" ? "en" : "zh"), t: (key) => copy[locale][key] }), [locale]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider");
  return context;
}
