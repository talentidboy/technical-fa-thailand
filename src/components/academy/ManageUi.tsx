import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";

import { btn as baseBtn } from "@/components/admin/ui";
import { LEVEL_META, STATE_META, isLevel, tierLabel, type AcademyState } from "@/lib/academy";
import { Coin, LEVEL_TEXT } from "./PortalUi";
import { AcademyCrest } from "./AcademyCrest";

// ส่วนประกอบมาตรฐานของหน้าจัดการ Academy Licensing — หน้าตาเดียวกับหลังบ้านทุกหมวด (components/admin/ui)
// สีหลักกรมท่าสีเดียว · ขอบบาง ไม่มีเงา · ไม่มีแถบสีบนการ์ด

export const btn = baseBtn;

export const input =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100";

// โทนของการ์ด (เดิมเป็นแถบสีบนการ์ด) — คงไว้ให้หน้าที่ส่ง tone มายังใช้ได้ แต่แสดงเป็นแบบเดียวกันหมด
export const TONES = {
  sky: { bar: "", icon: "text-slate-400" },
  amber: { bar: "", icon: "text-slate-400" },
  red: { bar: "", icon: "text-red-500" },
  violet: { bar: "", icon: "text-slate-400" },
  emerald: { bar: "", icon: "text-slate-400" },
  orange: { bar: "", icon: "text-slate-400" },
  ink: { bar: "", icon: "text-slate-400" },
} as const;
export type Tone = keyof typeof TONES;

export function PageHeader({
  title,
  description,
  crumbs,
  actions,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  crumbs?: { href: string; label: string }[];
  actions?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-8">
        {crumbs && (
          <nav aria-label="ตำแหน่งหน้า" className="mb-2 flex flex-wrap items-center gap-1 text-xs text-slate-500">
            {crumbs.map((c) => (
              <span key={c.href} className="inline-flex items-center gap-1">
                <Link href={c.href} className="font-medium text-slate-600 hover:text-slate-900 hover:underline">
                  {c.label}
                </Link>
                <ChevronRight className="h-3 w-3" />
              </span>
            ))}
          </nav>
        )}
        <div className={`flex flex-wrap items-end justify-between gap-3 ${children ? "pb-3" : "pb-5"}`}>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
            {description && <div className="mt-1 text-sm text-slate-500">{description}</div>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        {children}
      </div>
    </div>
  );
}

export function PageBody({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-8">{children}</main>;
}

export function Card({
  title,
  actions,
  children,
  className = "",
  flush = false,
  tone = "sky",
  icon: Icon,
}: {
  title?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  flush?: boolean;
  tone?: Tone;
  icon?: LucideIcon;
}) {
  return (
    <section className={`overflow-hidden rounded-xl border border-slate-200 bg-white ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3">
          {title && (
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              {Icon && <Icon className={`h-4 w-4 flex-none ${TONES[tone].icon}`} />}
              {title}
            </h2>
          )}
          {actions}
        </div>
      )}
      <div className={flush ? "" : "p-5"}>{children}</div>
    </section>
  );
}

// แท็บแบบลิงก์ (เปลี่ยนหน้า) ใต้หัวเรื่อง: เส้นใต้แท็บที่เปิดอยู่ · ตัวเลขงานรอเป็นสีเหลือง
export function TabLinks({ tabs, active }: { tabs: { key: string; href: string; label: string; count?: number; alert?: boolean }[]; active: string }) {
  return (
    <nav aria-label="แท็บ" className="-mb-px flex gap-5 overflow-x-auto [scrollbar-width:none]">
      {tabs.map((t) => {
        const on = active === t.key;
        return (
          <Link
            key={t.key}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`inline-flex flex-none items-center gap-1.5 border-b-2 pb-2.5 pt-1 text-sm font-medium transition-colors ${on ? "border-indigo-600 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-900"}`}
          >
            {t.label}
            {t.count !== undefined && (
              <span className={`rounded-full px-1.5 text-[11px] font-semibold tabular-nums ${t.alert ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`}>{t.count}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

// ช่องว่างเมื่อไม่มีข้อมูล
export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-5 py-10 text-center text-sm text-slate-500">{children}</p>;
}

// ===== เครื่องหมายเฉพาะของ Academy Licensing (ใช้ในหลังบ้าน) =====

// ระดับ: เหรียญเล็ก + ชื่อระดับสีประจำระดับ (แทนป้ายเม็ดยา)
export function LevelMark({ level, tier, className = "" }: { level: string | null; tier?: string | null; className?: string }) {
  if (!isLevel(level)) return <span className={`text-xs text-slate-400 ${className}`}>ยังไม่ระบุระดับ</span>;
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium ${className}`} style={{ color: LEVEL_TEXT[level] }}>
      <Coin level={level} className="h-3.5 w-5 flex-none" />
      {LEVEL_META[level].label}
      {tier && <span className="text-xs font-normal text-slate-400">· {tierLabel(tier)}</span>}
    </span>
  );
}

const STATE_DOT: Record<AcademyState, { dot: string; text: string }> = {
  active: { dot: "bg-emerald-500", text: "text-emerald-700" },
  expiring: { dot: "bg-amber-500", text: "text-amber-700" },
  expired: { dot: "bg-red-500", text: "text-red-700" },
  pending: { dot: "bg-sky-500", text: "text-sky-700" },
  revoked: { dot: "bg-red-500", text: "text-red-700" },
  none: { dot: "bg-slate-300", text: "text-slate-500" },
};

// สถานะใบอนุญาต: จุดสี + ข้อความ (แทนกล่องสี)
export function StateDot({ state, className = "" }: { state: AcademyState; className?: string }) {
  const s = STATE_DOT[state];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium ${s.text} ${className}`}>
      <span className={`h-1.5 w-1.5 flex-none rounded-full ${s.dot}`} />
      {STATE_META[state].label}
    </span>
  );
}

// หัวหน้าแบบ "เรคคอร์ด" ของอคาเดมีหนึ่งแห่ง: ตรา + ชื่อ + ระดับ/สถานะ + แถบข้อมูลสำคัญ + แท็บ
export function RecordHeader({
  crumbs,
  academy,
  title,
  subtitle,
  meta,
  facts,
  actions,
  children,
}: {
  crumbs?: { href: string; label: string }[];
  academy: { name: string; logoUrl: string | null; level: string | null };
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  meta?: React.ReactNode;
  facts?: { label: string; value: React.ReactNode; sub?: React.ReactNode }[];
  actions?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-8">
        {crumbs && (
          <nav aria-label="ตำแหน่งหน้า" className="mb-3 flex flex-wrap items-center gap-1 text-xs text-slate-500">
            {crumbs.map((c) => (
              <span key={c.href} className="inline-flex items-center gap-1">
                <Link href={c.href} className="font-medium text-slate-600 hover:text-slate-900 hover:underline">
                  {c.label}
                </Link>
                <ChevronRight className="h-3 w-3" />
              </span>
            ))}
          </nav>
        )}
        <div className="flex flex-wrap items-start gap-4 pb-5">
          <AcademyCrest name={academy.name} logoUrl={academy.logoUrl} level={academy.level} size="md" />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold leading-tight tracking-tight text-slate-900">{title}</h1>
            {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
            {meta && <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600">{meta}</div>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        {facts && facts.length > 0 && (
          <dl className="mb-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 sm:grid-cols-4">
            {facts.map((f) => (
              <div key={f.label} className="bg-slate-50/60 px-4 py-2.5">
                <dt className="text-xs text-slate-500">{f.label}</dt>
                <dd className="mt-0.5 truncate text-sm font-medium text-slate-900">{f.value}</dd>
                {f.sub && <dd className="text-xs">{f.sub}</dd>}
              </div>
            ))}
          </dl>
        )}
        {children}
      </div>
    </div>
  );
}
