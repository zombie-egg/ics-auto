import type { CalendarEvent } from "@/lib/ics";

type TextPart = { type: "text"; text: string };
type ImagePart = { type: "image_url"; image_url: { url: string } };
type MessagePart = TextPart | ImagePart;

type Candidate = {
  provider: "codexapis" | "findcg";
  baseUrl: string;
  apiKey: string;
  model: string;
};

function candidates(): Candidate[] {
  const terra = process.env.AI_MODEL_TERRA || "gpt-5.6-terra";
  const standard = process.env.AI_MODEL_STANDARD || "gpt-5.4";
  const primaryUrl = process.env.AI_PRIMARY_BASE_URL || "https://codexapis.com/";
  const fallbackUrl =
    process.env.AI_FALLBACK_BASE_URL || "https://www.findcg.com/";

  return [
    {
      provider: "codexapis",
      baseUrl: primaryUrl,
      apiKey: process.env.AI_PRIMARY_API_KEY || "",
      model: terra,
    },
    {
      provider: "codexapis",
      baseUrl: primaryUrl,
      apiKey: process.env.AI_PRIMARY_API_KEY || "",
      model: standard,
    },
    {
      provider: "findcg",
      baseUrl: fallbackUrl,
      apiKey: process.env.AI_FALLBACK_API_KEY || "",
      model: terra,
    },
    {
      provider: "findcg",
      baseUrl: fallbackUrl,
      apiKey: process.env.AI_FALLBACK_API_KEY || "",
      model: standard,
    },
  ];
}

async function extractText(file: File): Promise<string> {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (file.type.startsWith("text/") || extension === "csv" || extension === "txt") {
    return file.text();
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (extension === "pdf") {
    const pdf = (await import("pdf-parse")).default;
    return (await pdf(buffer)).text;
  }
  if (extension === "xlsx" || extension === "xls") {
    const XLSX = await import("xlsx");
    const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
    return workbook.SheetNames.map((name) => {
      const csv = XLSX.utils.sheet_to_csv(workbook.Sheets[name]);
      return `工作表：${name}\n${csv}`;
    }).join("\n\n");
  }
  if (extension === "docx" || extension === "doc") {
    const mammoth = await import("mammoth");
    return (await mammoth.extractRawText({ buffer })).value;
  }
  return "";
}

async function createMessage(files: File[], locale: "zh" | "en"): Promise<MessagePart[]> {
  const parts: MessagePart[] = [];
  const documents: Array<{ name: string; content: string }> = [];

  for (const file of files) {
    if (file.type === "image/jpeg" || file.type === "image/png") {
      const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
      parts.push({
        type: "image_url",
        image_url: { url: `data:${file.type};base64,${base64}` },
      });
      documents.push({ name: file.name, content: "图片内容见随附图像" });
      continue;
    }

    try {
      const content = await extractText(file);
      documents.push({
        name: file.name,
        content: content.slice(0, 250_000) || "未提取到可读文字，请标记待确认",
      });
    } catch (error) {
      console.warn(`Text extraction failed for ${file.name}`, error);
      documents.push({
        name: file.name,
        content: "本地文字提取失败，请根据其他文件判断，并标记待确认",
      });
    }
  }

  const today = new Date().toISOString();
  const instruction = locale === "en"
    ? `You are a professional calendar extraction assistant. Current time: ${today}. Extract every event from the supplied text and images. Return only a JSON array without Markdown. Every object must contain title, start, end, location, notes, recurrence, reminder and needsReview. Use timezone-aware ISO 8601 for start/end, minutes for reminder, and RFC5545 RRULE for recurrence. Infer reasonable missing years and end times, but set needsReview=true for anything uncertain or inferred. Return event content in English and do not omit valid spreadsheet rows.`
    : `你是专业日程识别器。当前时间是 ${today}。从文件文字和图像中提取所有日程，补全可合理推断的年份与结束时间。只返回 JSON 数组，不要 Markdown。每项字段必须为：title、start、end、location、notes、recurrence、reminder、needsReview。start/end 使用带时区的 ISO 8601；reminder 为提前分钟数；重复规则使用 RFC5545 RRULE（无重复则空字符串）；任何不确定或经过推断的项目 needsReview=true。不得遗漏表格中的任何有效日程。`;
  parts.unshift({
    type: "text",
    text: `${instruction}\n\n${locale === "en" ? "File contents" : "文件内容"}：${JSON.stringify(documents)}`,
  });
  return parts;
}

function parseEvents(raw: string): CalendarEvent[] {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  const parsed = JSON.parse(cleaned) as CalendarEvent[] | { events?: CalendarEvent[] };
  const events = Array.isArray(parsed) ? parsed : parsed.events;
  if (!Array.isArray(events)) throw new Error("模型未返回有效的日程数组");
  return events.filter((event) => event?.title && event?.start && event?.end);
}

export async function parseCalendarFiles(files: File[], locale: "zh" | "en" = "zh") {
  const content = await createMessage(files, locale);
  const failures: string[] = [];

  for (const candidate of candidates()) {
    if (!candidate.apiKey) continue;
    try {
      const response = await fetch(
        `${candidate.baseUrl.replace(/\/$/, "")}/v1/chat/completions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${candidate.apiKey}`,
          },
          body: JSON.stringify({
            model: candidate.model,
            messages: [{ role: "user", content }],
            temperature: 0.1,
          }),
          signal: AbortSignal.timeout(90_000),
        },
      );

      if (!response.ok) {
        const detail = (await response.text()).slice(0, 300);
        throw new Error(`HTTP ${response.status}: ${detail}`);
      }
      const payload = await response.json();
      const raw = payload.choices?.[0]?.message?.content;
      if (typeof raw !== "string") throw new Error("响应中没有文本内容");
      const events = parseEvents(raw);
      console.info(`AI parse succeeded: ${candidate.provider}/${candidate.model}`);
      return { events, provider: candidate.provider, model: candidate.model };
    } catch (error) {
      const reason = error instanceof Error ? error.message : "未知错误";
      failures.push(`${candidate.provider}/${candidate.model}: ${reason}`);
      console.warn(`AI route failed: ${candidate.provider}/${candidate.model}`, reason);
    }
  }

  throw new Error(locale === "en" ? `All four AI routes failed: ${failures.join("; ")}` : `四条 AI 路由均不可用：${failures.join("；")}`);
}
