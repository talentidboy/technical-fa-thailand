import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  CalendarRange,
  ChevronDown,
  Circle,
  CircleCheck,
  CircleDashed,
  CircleX,
  Clock,
  ClipboardCheck,
  ClipboardList,
  Dumbbell,
  Flag,
  GraduationCap,
  Handshake,
  HeartPulse,
  Landmark,
  Brain,
  Medal,
  Network,
  Scale,
  Search,
  Shirt,
  ShieldCheck,
  SquarePen,
  TrendingUp,
  TriangleAlert,
  Trophy,
  Users,
  Wallet,
} from "lucide-react";
import type { CriterionItem } from "@/lib/academy/criteria";

// ไอคอนประจำหัวข้อเกณฑ์ (แบบไทล์ของระบบเดิม)
export const TOPIC_ICON: Record<string, LucideIcon> = {
  "1.1": Flag,
  "1.2": Network,
  "1.3": Users,
  "1.4": Wallet,
  "1.5": Landmark,
  "1.6": Shirt,
  "2.1": CalendarRange,
  "2.2": Search,
  "2.3": ClipboardList,
  "2.4": Trophy,
  "2.5": TrendingUp,
  "2.6": Dumbbell,
  "2.7": ClipboardCheck,
  "2.8": Medal,
  "3.1": HeartPulse,
  "3.2": Brain,
  "3.3": ShieldCheck,
  "3.4": GraduationCap,
  "3.5": Handshake,
  "3.6": Scale,
};

type Ev = { status: string };

// สถานะรวมของหัวข้อ: ตอนกรอก = กรอกครบ / กรอกบางส่วน / ยังไม่กรอก · หลังส่ง = ผลตรวจของสมาคมฯ
export type TopicTone = "done" | "partial" | "empty" | "review" | "pass" | "fix" | "fail";
export const TOPIC_TONE: Record<TopicTone, { label: string; Icon: LucideIcon; chip: string; icon: string; bar: string }> = {
  done: { label: "กรอกครบแล้ว", Icon: CircleCheck, chip: "bg-emerald-100 text-emerald-800", icon: "bg-emerald-50 text-emerald-600", bar: "bg-emerald-500" },
  partial: { label: "กรอกบางส่วน", Icon: CircleDashed, chip: "bg-[#e6f3fc] text-[#0b5a94]", icon: "bg-[#e6f3fc] text-[#0b6cb0]", bar: "bg-[#1e96dc]" },
  empty: { label: "ยังไม่ได้กรอก", Icon: Circle, chip: "bg-slate-100 text-slate-600", icon: "bg-slate-100 text-slate-500", bar: "bg-slate-300" },
  review: { label: "รอตรวจ", Icon: Clock, chip: "bg-[#e6f3fc] text-[#0b5a94]", icon: "bg-[#e6f3fc] text-[#0b6cb0]", bar: "bg-[#1e96dc]" },
  pass: { label: "ผ่าน", Icon: CircleCheck, chip: "bg-emerald-100 text-emerald-800", icon: "bg-emerald-50 text-emerald-600", bar: "bg-emerald-500" },
  fix: { label: "ต้องแก้ไข", Icon: TriangleAlert, chip: "bg-amber-100 text-amber-900", icon: "bg-amber-50 text-amber-600", bar: "bg-amber-400" },
  fail: { label: "ไม่ผ่าน", Icon: CircleX, chip: "bg-red-100 text-red-800", icon: "bg-red-50 text-red-600", bar: "bg-red-500" },
};

// ป้ายสถานะของหัวข้อ: ไอคอนนำหน้า + ตัวอักษรขนาดอ่านง่าย
export function TopicStatus({ tone, className = "", children }: { tone: TopicTone; className?: string; children?: React.ReactNode }) {
  const t = TOPIC_TONE[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-sm font-bold ${t.chip} ${className}`}>
      <t.Icon aria-hidden className="h-4 w-4 flex-none" />
      <span>{children ?? t.label}</span>
    </span>
  );
}

export type Topic = {
  code: string;
  th: string;
  en: string;
  catNo: number;
  catTh: string;
  items: CriterionItem[];
  filled: number;
  total: number;
  tone: TopicTone;
};

// จัดเกณฑ์ของใบสมัครเป็น หมวด → หัวข้อ พร้อมความคืบหน้าและสถานะของแต่ละหัวข้อ
// filledOf = ข้อนั้นกรอกครบตามรูปแบบของข้อแล้วหรือยัง (evidenceStates ใน academy-inputs)
export function buildTopics(items: CriterionItem[], byCode: Map<string, Ev>, filledOf: (code: string) => boolean, status: string) {
  const isFilled = (c: CriterionItem) => filledOf(c.code);
  const topics: Topic[] = [];
  for (const c of items) {
    let t = topics.find((x) => x.code === c.subCode);
    if (!t) {
      t = { code: c.subCode, th: c.subTh, en: c.subEn, catNo: c.catNo, catTh: c.catTh, items: [], filled: 0, total: 0, tone: "empty" };
      topics.push(t);
    }
    t.items.push(c);
    t.total++;
    if (isFilled(c)) t.filled++;
  }
  const reviewed = status !== "DRAFT";
  for (const t of topics) {
    const st = t.items.map((c) => byCode.get(c.code)!.status);
    if (reviewed && st.includes("FAIL")) t.tone = "fail";
    else if (reviewed && st.includes("FIX")) t.tone = "fix";
    else if (reviewed && st.every((s) => s === "PASS")) t.tone = "pass";
    else if (status === "SUBMITTED") t.tone = "review";
    else t.tone = t.filled === t.total ? "done" : t.filled > 0 ? "partial" : "empty";
  }
  const categories = [...new Set(topics.map((t) => t.catNo))].map((no) => {
    const list = topics.filter((t) => t.catNo === no);
    return { no, th: list[0].catTh, topics: list, filled: list.reduce((n, t) => n + t.filled, 0), total: list.reduce((n, t) => n + t.total, 0) };
  });
  return { topics, categories, filled: topics.reduce((n, t) => n + t.filled, 0), total: topics.reduce((n, t) => n + t.total, 0), isFilled };
}

export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

// ===== ชิ้นส่วนหน้าตาเดียวกันทั้งฝั่งอคาเดมีและหลังบ้าน =====

// หัวหมวดใหญ่ (แถบกรมท่า เลขหมวดพื้นเหลือง กดเพื่อย่อ/ขยาย) + เปอร์เซ็นต์ของหมวด + ไทล์หัวข้อด้านใน
export function CategorySection({
  no,
  th,
  done,
  total,
  unit = "",
  cols = 3,
  children,
}: {
  no: number;
  th: string;
  done: number;
  total: number;
  unit?: string;
  // จำนวนคอลัมน์ไทล์บนจอใหญ่ (หน้าที่มีแถบข้างใช้ 2)
  cols?: 2 | 3;
  children: React.ReactNode;
}) {
  const p = pct(done, total);
  return (
    <details open aria-labelledby={`cat-${no}`} className="group/cat overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 bg-[#0b3a5e] px-5 py-3.5 text-white sm:px-6 [&::-webkit-details-marker]:hidden">
        <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-[#ffd426] text-base font-bold text-[#0b1220]">{no}</span>
        <h2 id={`cat-${no}`} className="min-w-0 flex-1 font-bold">
          หมวดที่ {no} · {th}
        </h2>
        <span className="flex items-center gap-2 text-sm">
          <span className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-white/15 sm:block">
            <span className="block h-full rounded-full bg-[#ffd426]" style={{ width: `${p}%` }} />
          </span>
          <span className="font-semibold tabular-nums">{p}%</span>
          <span className="hidden text-white/60 sm:inline">
            ({done}/{total}
            {unit && ` ${unit}`})
          </span>
          <ChevronDown className="h-5 w-5 transition-transform group-open/cat:rotate-180" />
        </span>
      </summary>
      <ul className={`grid gap-3 p-4 sm:grid-cols-2 sm:p-5 ${cols === 3 ? "lg:grid-cols-3" : ""}`}>{children}</ul>
    </details>
  );
}

// ไทล์หัวข้อ: ไอคอน + ชื่อไทย/อังกฤษ + แถบความคืบหน้า + ป้ายสถานะ
export function TopicTile({ href, code, th, en, done, total, tone, label, color }: { href: string; code: string; th: string; en: string; done: number; total: number; tone: TopicTone; label?: string; color?: string }) {
  const Icon = TOPIC_ICON[code] ?? ClipboardList;
  const t = TOPIC_TONE[tone];
  return (
    <li>
      <Link href={href} className="group flex h-full items-center gap-3 rounded-2xl p-3.5 ring-1 ring-slate-200 transition hover:bg-[#f4f8fc] hover:ring-[#1e96dc]">
        <span className={`flex h-14 w-14 flex-none items-center justify-center rounded-full ${color ? "text-white" : t.icon}`} style={color ? { background: color } : undefined}>
          <Icon className="h-7 w-7" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-bold leading-snug text-[#0b1220]">{th}</span>
          <span className="block truncate text-xs text-slate-400">{en}</span>
          <span className="mt-1.5 flex items-center gap-2">
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-emerald-100">
              <span className={`block h-full rounded-full ${color ? "bg-emerald-500" : t.bar}`} style={{ width: `${pct(done, total)}%` }} />
            </span>
            <span className="text-sm font-bold tabular-nums text-[#0b1220]">
              {done}/{total}
            </span>
          </span>
          <TopicStatus tone={tone} className="mt-2">
            {label}
          </TopicStatus>
        </span>
        <SquarePen className="h-5 w-5 flex-none text-[#0b3a5e] group-hover:text-[#1e96dc]" />
      </Link>
    </li>
  );
}
