import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, BadgeCheck, Building2, CalendarDays, FileCheck2, Trash2, UserCheck } from "lucide-react";
import { LEVEL_META, isLevel, thaiDate } from "@/lib/academy";

// ประวัติการแก้ไขแบบอ่านง่าย: แยกตามวัน · ไอคอนสีตามประเภท · ข้อความเต็มขนาดปกติ · ถ้าแก้ข้อมูล แสดง "เดิม → ใหม่" เป็นภาษาไทย

export type HistoryLog = { id: number; action: string; summary: string; actorEmail: string; createdAt: Date; details: unknown };

export const HISTORY_TYPES = {
  info: { label: "ข้อมูลอคาเดมี", Icon: Building2, cls: "bg-[#e6f3fc] text-[#0b6cb0]" },
  licence: { label: "ใบอนุญาต", Icon: BadgeCheck, cls: "bg-violet-50 text-violet-600" },
  application: { label: "ใบสมัคร", Icon: FileCheck2, cls: "bg-amber-50 text-amber-600" },
  account: { label: "บัญชีผู้ดูแล", Icon: UserCheck, cls: "bg-emerald-50 text-emerald-600" },
} as const satisfies Record<string, { label: string; Icon: LucideIcon; cls: string }>;
export type HistoryType = keyof typeof HISTORY_TYPES;

export function historyType(action: string): HistoryType {
  if (action.startsWith("ACADEMY_LICENCE")) return "licence";
  if (action === "ACADEMY_APPLICATION" || action === "ACADEMY_REVIEW") return "application";
  if (action === "ACADEMY_ACCOUNT") return "account";
  return "info";
}

// ชื่อช่องข้อมูล (ตามชื่อในฐานข้อมูล) → ภาษาไทย
const FIELD: Record<string, string> = {
  nameEn: "ชื่ออคาเดมี (อังกฤษ)",
  nameTh: "ชื่ออคาเดมี (ไทย)",
  aliases: "ชื่อเดิม / ชื่อเรียกอื่น",
  province: "จังหวัด",
  address: "ที่อยู่ / สนามฝึก",
  parentClub: "สโมสรต้นสังกัด",
  contactName: "ผู้ประสานงาน",
  phone: "เบอร์โทรศัพท์",
  email: "อีเมล",
  website: "เว็บไซต์ / เพจ",
  logoUrl: "โลโก้",
  note: "หมายเหตุ",
  active: "แสดงบนหน้าสาธารณะ",
  level: "ระดับ",
  tier: "ลีกของสโมสร",
  licenceNo: "เลขที่ใบอนุญาต",
  approvedAt: "วันที่อนุมัติ",
  expiresAt: "วันหมดอายุ",
  status: "สถานะ",
};

function show(key: string, v: unknown): string | null {
  if (v === null || v === undefined || v === "") return null;
  if (key === "logoUrl") return "มีรูป";
  if (typeof v === "boolean") return v ? "ใช่" : "ไม่ใช่";
  if (key === "level" && typeof v === "string") return isLevel(v) ? LEVEL_META[v].label : v;
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v)) return thaiDate(new Date(v));
  return String(v);
}

const changesOf = (details: unknown) => {
  const c = (details as { changes?: Record<string, [unknown, unknown]> } | null)?.changes;
  return c && typeof c === "object" ? Object.entries(c).filter(([, v]) => Array.isArray(v)) : [];
};

// สรุปเดิมต่อท้ายด้วยชื่อช่องภาษาอังกฤษ เช่น "(nameTh, phone)" — ตัดออกเมื่อมีตาราง เดิม → ใหม่ ให้อ่านแทน
const cleanSummary = (s: string, hasChanges: boolean) => (hasChanges ? s.replace(/\s*\((?:[a-zA-Z]+(?:,\s*)?)+\)\s*$/, "") : s);

const bkk = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
function dayLabel(d: Date, now: Date) {
  const key = bkk(d);
  if (key === bkk(now)) return "วันนี้";
  if (key === bkk(new Date(now.getTime() - 86_400_000))) return "เมื่อวาน";
  return d.toLocaleDateString("th-TH", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Bangkok" });
}
const time = (d: Date) => `${d.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" })} น.`;

// academies = ชื่ออคาเดมีตาม id (หน้าบันทึกรวม: บอกว่ารายการนี้ของอคาเดมีไหน และกดไปที่ประวัติของอคาเดมีนั้นได้)
function Entry({ log, academies }: { log: HistoryLog; academies?: Map<number, string> }) {
  const t = HISTORY_TYPES[historyType(log.action)];
  const removed = log.action.endsWith("_DELETE");
  const Icon = removed ? Trash2 : t.Icon;
  const changes = changesOf(log.details);
  const academyId = (log.details as { academyId?: unknown } | null)?.academyId;
  const summary = cleanSummary(log.summary, changes.length > 0);
  const academyName = typeof academyId === "number" ? academies?.get(academyId) : undefined;
  return (
    <li className="relative">
      <span className={`absolute -left-[3.2rem] top-3 flex h-9 w-9 items-center justify-center rounded-full ring-4 ring-[#f4f8fc] ${removed ? "bg-red-50 text-red-600" : t.cls}`}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs font-bold">
            <span className={removed ? "text-red-600" : "text-slate-500"}>{removed ? `ลบ · ${t.label}` : t.label}</span>
            {academyName && (
              <>
                <span className="text-slate-300">·</span>
                <Link href={`/academies/manage/${academyId}?tab=history`} className="truncate text-[#0b6cb0] hover:underline">
                  {academyName}
                </Link>
              </>
            )}
          </span>
          <span className="text-xs tabular-nums text-slate-400">{time(log.createdAt)}</span>
        </div>
        <p className="mt-1 text-[15px] leading-relaxed text-[#0b1220]">{summary}</p>
        {changes.length > 0 && (
          <dl className="mt-3 divide-y divide-white overflow-hidden rounded-xl bg-[#f4f8fc] text-sm">
            {changes.map(([key, [from, to]]) => {
              const a = show(key, from);
              const b = show(key, to);
              return (
                <div key={key} className="grid gap-1 px-3.5 py-2.5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-3">
                  <dt className="text-xs font-semibold text-slate-500 sm:text-sm">{FIELD[key] ?? key}</dt>
                  <dd className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    <span className={`min-w-0 break-words ${a ? "text-slate-400 line-through decoration-slate-300" : "italic text-slate-400"}`}>{a ?? "ว่าง"}</span>
                    <ArrowRight className="h-3.5 w-3.5 flex-none text-slate-400" />
                    <span className={`min-w-0 break-words ${b ? "font-semibold text-[#0b1220]" : "italic text-slate-400"}`}>{b ?? "ลบออก"}</span>
                  </dd>
                </div>
              );
            })}
          </dl>
        )}
        <p className="mt-2 text-xs text-slate-500">
          โดย <span className="font-medium text-slate-600">{log.actorEmail}</span>
        </p>
      </div>
    </li>
  );
}

// ไทม์ไลน์เต็ม (แยกตามวัน) — แท็บประวัติของอคาเดมี และหน้าบันทึกการแก้ไขรวม (ส่ง academies มาเพื่อแสดงชื่ออคาเดมีของแต่ละรายการ)
export function HistoryTimeline({ logs, academies }: { logs: HistoryLog[]; academies?: Map<number, string> }) {
  const now = new Date();
  const days: { key: string; label: string; logs: HistoryLog[] }[] = [];
  for (const log of logs) {
    const key = bkk(log.createdAt);
    const day = days.find((d) => d.key === key);
    if (day) day.logs.push(log);
    else days.push({ key, label: dayLabel(log.createdAt, now), logs: [log] });
  }
  return (
    <div className="space-y-8">
      {days.map((d) => (
        <section key={d.key} aria-label={d.label}>
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#0b1220]">
            <CalendarDays className="h-4 w-4 text-[#1e96dc]" />
            {d.label}
            <span className="font-normal text-slate-400">· {d.logs.length} รายการ</span>
          </h3>
          <ol className="ml-[1.15rem] space-y-3 border-l-2 border-slate-200 pl-8">
            {d.logs.map((log) => (
              <Entry key={log.id} log={log} academies={academies} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

// รายการย่อ (การ์ด "แก้ไขล่าสุด" ในแท็บภาพรวม)
export function HistoryMini({ logs }: { logs: HistoryLog[] }) {
  return (
    <ul className="divide-y divide-slate-100">
      {logs.map((log) => {
        const t = HISTORY_TYPES[historyType(log.action)];
        const changes = changesOf(log.details);
        return (
          <li key={log.id} className="flex items-start gap-3 px-5 py-3">
            <span className={`mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-full ${t.cls}`}>
              <t.Icon className="h-3.5 w-3.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-[#0b1220]">{cleanSummary(log.summary, changes.length > 0)}</span>
              {changes.length > 0 && <span className="block truncate text-xs text-slate-500">แก้: {changes.map(([k]) => FIELD[k] ?? k).join(", ")}</span>}
              <span className="block text-xs text-slate-400">
                {thaiDate(log.createdAt)} · {time(log.createdAt)} · {log.actorEmail}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
