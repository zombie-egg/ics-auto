export type RequestLocale = "zh" | "en";
export function requestLocale(request: Request): RequestLocale { return request.headers.get("x-locale") === "en" ? "en" : "zh"; }
export function localized(locale: RequestLocale, zh: string, en: string) { return locale === "en" ? en : zh; }
