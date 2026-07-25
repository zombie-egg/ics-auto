"use client";

import { useRef, useState } from "react";
import { Download, FileSpreadsheet, FileUp, Loader2, Plus, Trash2, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LiquidButton } from "@/components/ui/liquid-glass-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert } from "@/components/ui/alert";
import { generateIcs, type CalendarEvent } from "@/lib/ics";
import { useFindcgParser } from "@/hooks/use-findcg-parser";
import { useLanguage } from "@/components/ui/language-provider";

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  window.setTimeout(() => { URL.revokeObjectURL(url); anchor.remove(); }, 1000);
}

const csvCell = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;

export function Converter() {
  const { locale, t } = useLanguage();
  const blank = (): CalendarEvent => ({ id: crypto.randomUUID(), title: t("newEvent"), start: new Date().toISOString().slice(0, 16), end: new Date(Date.now() + 3600000).toISOString().slice(0, 16), location: "", notes: "", recurrence: "", reminder: 15, needsReview: false });
  const ref = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [message, setMessage] = useState("");
  const { parse, loading, error } = useFindcgParser();

  const handleFiles = (picked: FileList | null) => {
    if (!picked) return;
    const next = Array.from(picked);
    const bad = next.find((file) => file.size > 20 * 1024 * 1024);
    if (bad) { setMessage(`${bad.name} ${t("tooLarge")}`); return; }
    setFiles((current) => [...current, ...next]);
  };
  const aiParse = async () => {
    const result = await parse(files);
    if (result.length) setEvents(result.map((event) => ({ ...blank(), ...event, id: crypto.randomUUID(), start: event.start?.slice(0, 16) || blank().start, end: event.end?.slice(0, 16) || blank().end })));
  };
  const update = (index: number, key: keyof CalendarEvent, value: string | number | boolean) => setEvents((current) => current.map((event, itemIndex) => itemIndex === index ? { ...event, [key]: value } : event));
  const save = async () => {
    if (!events.length) return;
    const name = `calendar-${new Date().toISOString().slice(0, 10)}.ics`;
    try {
      const icsText = generateIcs(events, locale);
      // Trigger the browser download synchronously from the user click.
      download(name, icsText, "text/calendar;charset=utf-8");
      setMessage(t("downloaded"));
      try {
        const response = await fetch("/api/calendar", { method: "POST", headers: { "Content-Type": "application/json", "X-Locale": locale }, body: JSON.stringify({ fileName: files[0]?.name || name, events, locale }) });
        setMessage(response.ok ? t("saved") : t("downloadedNotSaved"));
      } catch {
        setMessage(t("downloadedNotSaved"));
      }
    } catch {
      setMessage(t("invalidDates"));
    }
  };
  const exportCsv = () => {
    const headers = [t("csvTitle"), t("csvStart"), t("csvEnd"), t("csvLocation"), t("csvNotes"), t("csvRecurrence"), t("csvReminder"), t("csvReview")];
    const rows = events.map((event) => [event.title, event.start, event.end, event.location, event.notes, event.recurrence, event.reminder, event.needsReview ? t("yes") : t("no")].map(csvCell).join(","));
    download(`calendar-${new Date().toISOString().slice(0, 10)}-${locale}.csv`, "\uFEFF" + [headers.map(csvCell).join(","), ...rows].join("\r\n"), "text/csv;charset=utf-8");
  };

  return <div className="mx-auto max-w-6xl">
    <div className="mb-7 text-center"><p className="mb-2 text-sm font-medium text-blue-700 dark:text-blue-300">{t("smartConvert")}</p><h1 className="text-3xl font-bold sm:text-5xl">{t("hero")}</h1><p className="mt-3 text-slate-600 dark:text-slate-300">{t("heroSub")}</p></div>
    <Card><CardHeader><CardTitle>{t("uploadTitle")}</CardTitle></CardHeader><CardContent>
      <div onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); handleFiles(event.dataTransfer.files); }} onClick={() => ref.current?.click()} className="cursor-pointer rounded-2xl border border-white/70 bg-blue-50/55 p-8 text-center shadow-[0_12px_32px_rgba(37,99,235,0.08),inset_1px_1px_0_rgba(255,255,255,0.9),inset_-1px_-1px_0_rgba(37,99,235,0.12)] backdrop-blur-xl transition hover:-translate-y-0.5 hover:bg-blue-100/70 dark:border-white/10 dark:bg-blue-950/30"><FileUp className="mx-auto mb-3 text-blue-600" size={34}/><p className="font-medium">{t("dropFiles")}</p><p className="mt-1 text-xs text-slate-500">{t("fileHint")}</p><input ref={ref} className="hidden" type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.xlsx,.xls,.csv,.doc,.docx,.txt" onChange={(event) => handleFiles(event.target.files)} /></div>
      {files.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{files.map((file, index) => <span key={file.name + index} className="rounded-lg bg-slate-100 px-3 py-1 text-sm dark:bg-slate-800">{file.name} <button onClick={() => setFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))}>×</button></span>)}</div>}
      <div className="mt-4 flex flex-wrap gap-3"><LiquidButton disabled={!files.length || loading} onClick={aiParse}>{loading ? <Loader2 className="animate-spin" size={16} /> : <WandSparkles size={16} />} {t("analyze")}</LiquidButton>{events.length > 0 && <><LiquidButton variant="outline" onClick={save}><Download size={16} />{t("downloadIcs")}</LiquidButton><LiquidButton variant="outline" onClick={exportCsv}><FileSpreadsheet size={16} />{t("downloadCsv")}</LiquidButton></>}</div>
      {(error || message) && <Alert className="mt-4">{error || message}</Alert>}
    </CardContent></Card>
    {events.length > 0 && <Card className="mt-5"><CardHeader className="flex flex-row items-center justify-between"><CardTitle>{t("results")}（{events.length} {t("items")}）</CardTitle><Button size="sm" variant="outline" onClick={() => setEvents((current) => [...current, blank()])}><Plus className="mr-1" size={15} />{t("addEvent")}</Button></CardHeader><CardContent><Table><TableHeader><TableRow><TableHead>{t("eventName")}</TableHead><TableHead>{t("startEnd")}</TableHead><TableHead>{t("location")}</TableHead><TableHead>{t("notes")}</TableHead><TableHead>{t("recurrence")}</TableHead><TableHead /></TableRow></TableHeader><TableBody>{events.map((event, index) => <TableRow key={event.id}><TableCell><Input value={event.title} onChange={(input) => update(index, "title", input.target.value)} className="min-w-32" />{event.needsReview && <small className="text-amber-600">{t("review")}</small>}</TableCell><TableCell><Input type="datetime-local" value={event.start} onChange={(input) => update(index, "start", input.target.value)} className="mb-1 min-w-48" /><Input type="datetime-local" value={event.end} onChange={(input) => update(index, "end", input.target.value)} className="min-w-48" /></TableCell><TableCell><Input value={event.location} onChange={(input) => update(index, "location", input.target.value)} /></TableCell><TableCell><Input value={event.notes} onChange={(input) => update(index, "notes", input.target.value)} /></TableCell><TableCell><Input placeholder={t("recurrenceHint")} value={event.recurrence} onChange={(input) => update(index, "recurrence", input.target.value)} /></TableCell><TableCell><Button size="sm" variant="ghost" onClick={() => setEvents((current) => current.filter((_, itemIndex) => itemIndex !== index))}><Trash2 className="text-red-500" size={16} /></Button></TableCell></TableRow>)}</TableBody></Table></CardContent></Card>}
  </div>;
}
