import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { parseCalendarFiles } from "@/lib/ai-calendar-parser";
import { localized, requestLocale } from "@/lib/request-locale";

export const runtime = "nodejs";

const supportedTypes = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "text/plain",
  "text/csv",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export async function POST(request: Request) {
  const locale = requestLocale(request);
  if (!(await getUserId())) {
    return NextResponse.json({ error: localized(locale, "请先登录", "Please sign in") }, { status: 401 });
  }

  const data = await request.formData();
  const files = data
    .getAll("files")
    .filter((item): item is File => item instanceof File);

  if (!files.length) {
    return NextResponse.json({ error: localized(locale, "请选择文件", "Please select at least one file") }, { status: 400 });
  }

  const invalid = files.find(
    (file) =>
      file.size > 20 * 1024 * 1024 ||
      (!supportedTypes.has(file.type) &&
        !/\.(pdf|jpe?g|png|xlsx?|csv|docx?|txt)$/i.test(file.name)),
  );
  if (invalid) {
    return NextResponse.json(
      { error: `${invalid.name} ${localized(locale, "格式不支持或超过 20MB", "is unsupported or exceeds 20MB")}` },
      { status: 400 },
    );
  }

  try {
    const result = await parseCalendarFiles(files, locale);
    return NextResponse.json(result);
  } catch (error) {
    console.error("All AI calendar routes failed", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : localized(locale, "AI 解析失败，请稍后重试", "AI parsing failed. Please try again."),
      },
      { status: 502 },
    );
  }
}
