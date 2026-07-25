"use client";

import Link from "next/link";
import { CalendarDays, CircleHelp, Home, Languages, Moon, Settings, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { AuroraBackground } from "@/components/ui/aurora-background";
import { Dock, DockIcon, DockItem, DockLabel } from "@/components/ui/dock";
import { useLanguage } from "@/components/ui/language-provider";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { theme, setTheme } = useTheme();
  const { t, toggleLocale } = useLanguage();
  const links = [
    { href: "/", label: t("home"), Icon: Home },
    { href: "/library", label: t("library"), Icon: CalendarDays },
    { href: "/settings", label: t("settings"), Icon: Settings },
    { href: "/help", label: t("help"), Icon: CircleHelp },
  ];
  return <AuroraBackground className="h-auto min-h-screen justify-start overflow-y-auto"><div className="relative z-10 w-full flex-1 px-4 pb-28 pt-8 sm:px-8">{children}</div><div className="fixed inset-x-0 bottom-3 z-30"><Dock magnification={64} distance={110} panelHeight={56} className="gap-1 border border-white/70 bg-white/70 px-2 shadow-[0_14px_40px_rgba(15,23,42,0.16),inset_1px_1px_0_rgba(255,255,255,0.95),inset_-1px_-1px_0_rgba(15,23,42,0.08)] backdrop-blur-2xl dark:border-white/10 dark:bg-slate-900/65 sm:gap-3 sm:px-3">{links.map(({href,label,Icon})=><DockItem key={href}><DockLabel>{label}</DockLabel><DockIcon><Link href={href} aria-label={label} className="grid h-10 w-10 place-items-center rounded-xl text-slate-600 transition hover:bg-blue-100 hover:text-blue-700 dark:text-slate-300 dark:hover:bg-blue-950"><Icon size={21}/></Link></DockIcon></DockItem>)}<DockItem><DockLabel>{t("theme")}</DockLabel><DockIcon><button aria-label={t("theme")} onClick={()=>setTheme(theme==="dark"?"light":"dark")} className="grid h-10 w-10 place-items-center rounded-xl text-slate-600 hover:bg-blue-100 dark:text-slate-300 dark:hover:bg-blue-950">{theme==="dark"?<Sun size={21}/>:<Moon size={21}/>}</button></DockIcon></DockItem><DockItem><DockLabel>{t("language")}</DockLabel><DockIcon><button aria-label={t("language")} onClick={toggleLocale} className="grid h-10 w-10 place-items-center rounded-xl text-slate-600 hover:bg-blue-100 dark:text-slate-300 dark:hover:bg-blue-950"><Languages size={21}/></button></DockIcon></DockItem></Dock></div></AuroraBackground>;
}
