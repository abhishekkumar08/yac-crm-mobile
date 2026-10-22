import { COPY } from "./copy.ts";
import type { CrmRecord, Field, FormValues, Mention, Segment } from "./types.ts";

const MENTION = /@\[([^\]]+)\]\(([^)\s]{1,40})\)/g;
const NUMERIC = new Set(["currency", "number", "percent"]);
const COMPUTED = new Set(["formula", "rollup", "autonumber"]);

const valueOf = (f: Field, r: CrmRecord) => r[f.key ?? f.name];
const blank = (v: unknown) => v === null || v === undefined || v === "";

export function money(amount: number, code = "USD") {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: code, maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(amount);
  } catch {
    return `${code} ${amount.toLocaleString("en-US")}`;
  }
}

export function formatDate(iso: string, withTime = false) {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}) });
}

export function formatValue(f: Field, r: CrmRecord, corporate = "USD"): string {
  const v = valueOf(f, r);
  if (f.type === "lookup") return r.$names?.[f.name] ?? (blank(v) ? "" : String(v));
  if (f.type === "checkbox") return v ? "Yes" : "No";
  if (blank(v)) return "";
  const type = COMPUTED.has(f.type) ? f.returnType ?? "text" : f.type;
  if (type === "currency") return money(Number(v), (r.currency_iso_code as string | undefined) ?? corporate);
  if (type === "percent") return `${Number(v)}%`;
  if (type === "number") return Number(v).toLocaleString("en-US");
  if (type === "date") return formatDate(String(v));
  if (type === "datetime") return formatDate(String(v), true);
  return String(v);
}

export function formatLoose(r: CrmRecord, column: string): string {
  const v = r[column];
  if (r.$names?.[column]) return r.$names[column]!;
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (typeof v === "number") return v.toLocaleString("en-US");
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v)) return formatDate(v, v.length > 10);
  return blank(v) ? "" : String(v);
}

export const isEditable = (f: Field) => !f.readonly && !f.system && !COMPUTED.has(f.type);

function fromForm(f: Field, v: unknown) {
  if (f.type === "checkbox") return Boolean(v);
  if (blank(v)) return null;
  if (NUMERIC.has(f.type)) return Number(String(v).replace(/,/g, ""));
  if (f.type === "datetime") {
    const d = new Date(String(v));
    return Number.isNaN(d.getTime()) ? v : d.toISOString();
  }
  return v;
}

const pad = (n: number) => String(n).padStart(2, "0");
const localDateTime = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

export function toPatch(fields: Field[], form: FormValues, before: Partial<CrmRecord> = {}) {
  const patch: Record<string, unknown> = {};
  for (const f of fields) {
    if (!isEditable(f) || !(f.name in form)) continue;
    const next = fromForm(f, form[f.name]);
    const prev = before[f.name] ?? (f.type === "checkbox" ? false : null);
    if (next !== prev) patch[f.name] = next;
  }
  return patch;
}

export function toForm(f: Field, r: Partial<CrmRecord>): unknown {
  const v = r[f.name];
  if (f.type === "checkbox") return Boolean(v);
  if (blank(v)) return "";
  if (f.type === "datetime") return localDateTime(new Date(String(v)));
  return NUMERIC.has(f.type) ? String(v) : v;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function encodeMentions(text: string, mentions: Mention[]) {
  return mentions.reduce((out, m) => out.replace(new RegExp(`@${escape(m.name)}(?!\\]\\()`, "g"), `@[${m.name}](${m.id})`), text);
}

export function mentionSegments(body: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  for (const m of body.matchAll(MENTION)) {
    if (m.index! > last) out.push({ text: body.slice(last, m.index) });
    out.push({ text: `@${m[1]}`, userId: m[2] });
    last = m.index! + m[0].length;
  }
  if (last < body.length) out.push({ text: body.slice(last) });
  return out;
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : COPY.COMMON.ERROR);

export const todayIso = () => new Date().toLocaleDateString("en-CA");

export function timeAgo(iso: string) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  if (mins < 1440) return `${Math.round(mins / 60)}h ago`;
  return formatDate(iso);
}
