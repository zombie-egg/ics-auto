"use client";
import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/ui/language-provider";
export function LanguageToggle(){const {locale,t,toggleLocale}=useLanguage();return <Button type="button" variant="outline" size="sm" onClick={toggleLocale} aria-label={t("language")}><Languages className="mr-1" size={15}/>{locale==="zh"?"EN":"中文"}</Button>}
