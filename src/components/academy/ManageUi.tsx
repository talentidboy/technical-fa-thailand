import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";

import { LEVEL_META, STATE_META, isLevel, tierLabel, type AcademyState } from "@/lib/academy";
import { Coin, LEVEL_TEXT } from "./PortalUi";
import { AcademyCrest } from "./AcademyCrest";

// ส่วนประกอบมาตรฐานของ Academy Licensing — ใช้ทั้งพอร์ทัลอคาเดมีและหน้าจัดการของสมาคมฯ (หน้าตาเดียวกัน)
// สีประจำระบบ: ฟ้า #1e96dc · กรมท่าเข้ม #0b1220 · เหลือง #ffd426 · พื้นหลัง #f4f8fc · การ์ดมุมโค้งใหญ่ ขอบบาง

const base =
  "inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-sm font-bold transition-colors disabled:pointer-events-none disabled:opacity-50";
export const btn = {
  primary: `${base} bg-[var(--ac-blue,#1e96dc)] text-white hover:bg-[var(--ac-blue-dark,#0b6cb0)]`,
  secondary: `${base} bg-white font-semibold text-[color:var(--ac-ink,#0b1220)] ring-1 ring-slate-300 hover:bg-[var(--ac-bg,#f4f8fc)]`,
  dark: `${base} bg-[var(--ac-ink,#0b1220)] text-white hover:bg-[var(--ac-ink-2,#1b2230)]`,
  accent: `${base} bg-[#ffd426] text-[color:var(--ac-ink,#0b1220)] shadow-[0_3px_0_#0b1220] hover:bg-[#ffe066]`,
  danger: `${base} bg-white text-red-600 ring-1 ring-red-200 hover:bg-red-50`,
  dangerSolid: `${base} bg-red-600 text-white hover:bg-red-700`,
  ghost: `${base} font-semibold text-slate-600 hover:bg-[var(--ac-tint,#e6f3fc)] hover:text-[color:var(--ac-ink,#0b1220)]`,
  link: "font-semibold text-[color:var(--ac-blue-dark,#0b6cb0)] hover:underline",
};

export const input =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[var(--ac-blue,#1e96dc)] focus:outline-none focus:ring-3 focus:ring-[var(--ac-blue,#1e96dc)]/15";

// โทนของการ์ด: สีไอคอนหัวการ์ด (chip) · bar/icon คงไว้ให้หน้าภาพรวมพอร์ทัลที่ใช้อยู่
export const TONES = {
  sky: { bar: "", icon: "text-slate-400", chip: "bg-[var(--ac-tint,#e6f3fc)] text-[color:var(--ac-blue-dark,#0b6cb0)]" },
  amber: { bar: "", icon: "text-slate-400", chip: "bg-amber-50 text-amber-600" },
  red: { bar: "", icon: "text-red-500", chip: "bg-red-50 text-red-600" },
  violet: { bar: "", icon: "text-slate-400", chip: "bg-violet-50 text-violet-600" },
  emerald: { bar: "", icon: "text-slate-400", chip: "bg-emerald-50 text-emerald-600" },
  orange: { bar: "", icon: "text-slate-400", chip: "bg-orange-50 text-orange-600" },
  ink: { bar: "", icon: "text-slate-400", chip: "bg-[var(--ac-ink,#0b1220)] text-[#ffd426]" },
} as const;
export type Tone = keyof typeof TONES;

function Crumbs({ crumbs }: { crumbs: { href: string; label: string }[] }) {
  return (
    <nav aria-label="ตำแหน่งหน้า" className="mb-3 flex flex-wrap items-center gap-1 text-sm">
      {crumbs.map((c) => (
        <span key={c.href} className="inline-flex items-center gap-1">
          <Link href={c.href} className="font-semibold text-[color:var(--ac-blue-dark,#0b6cb0)] hover:underline">
            {c.label}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        </span>
      ))}
    </nav>
  );
}

// หัวเรื่องของหน้า (แบบเดียวกับระบบจัดการทุกหมวด) · แท็บต่อท้าย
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
    <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-8 lg:pt-10">
      {crumbs && <Crumbs crumbs={crumbs} />}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="normal-case text-[1.75rem] font-semibold leading-tight text-adm-ink">{title}</h1>
          {description && <div className="mt-1.5 max-w-3xl text-[15px] leading-relaxed text-adm-soft">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}

export function PageBody({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto max-w-6xl space-y-6 px-4 pb-24 pt-6 sm:px-8">{children}</main>;
}

export function Card({
  title,
  actions,
  children,
  className = "",
  flush = false,
  tone = "sky",
  icon: Icon,
  id,
}: {
  id?: string;
  title?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  flush?: boolean;
  tone?: Tone;
  icon?: LucideIcon;
}) {
  return (
    <section id={id} className={`scroll-mt-6 overflow-hidden rounded-2xl bg-white shadow-adm ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5 sm:px-6">
          {title && (
            <h2 className="flex items-center gap-2.5 font-bold text-[color:var(--ac-ink,#0b1220)]">
              {Icon && (
                <span className={`flex h-8 w-8 flex-none items-center justify-center rounded-xl ${TONES[tone].chip}`}>
                  <Icon className="h-4 w-4" />
                </span>
              )}
              {title}
            </h2>
          )}
          {actions}
        </div>
      )}
      <div className={flush ? "" : "p-5 sm:p-6"}>{children}</div>
    </section>
  );
}

// แท็บแบบลิงก์ (เปลี่ยนหน้า): ปุ่มเม็ดยา · แท็บที่เปิดอยู่เป็นสีกรมท่า · ตัวเลขงานรอเป็นสีเหลือง
export function TabLinks({ tabs, active }: { tabs: { key: string; href: string; label: string; count?: number; alert?: boolean }[]; active: string }) {
  return (
    <nav aria-label="แท็บ" className="flex gap-1.5 overflow-x-auto scrollbar-none">
      {tabs.map((t) => {
        const on = active === t.key;
        return (
          <Link
            key={t.key}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`inline-flex flex-none items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
              on ? "bg-[var(--ac-ink,#0b1220)] text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-[var(--ac-tint,#e6f3fc)] hover:text-[color:var(--ac-ink,#0b1220)]"
            }`}
          >
            {t.label}
            {t.count !== undefined && (
              <span
                className={`rounded-full px-1.5 text-[11px] font-bold tabular-nums ${
                  t.alert && t.count > 0 ? "bg-[#ffd426] text-[color:var(--ac-ink,#0b1220)]" : on ? "bg-white/15 text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                {t.count}
              </span>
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

// ===== เครื่องหมายเฉพาะของ Academy Licensing =====

// ระดับ: เหรียญเล็ก + ชื่อระดับสีประจำระดับ
export function LevelMark({ level, tier, className = "" }: { level: string | null; tier?: string | null; className?: string }) {
  if (!isLevel(level)) return <span className={`text-xs text-slate-400 ${className}`}>ยังไม่ระบุระดับ</span>;
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold ${className}`} style={{ color: LEVEL_TEXT[level] }}>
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

// สถานะใบอนุญาต: จุดสี + ข้อความ
export function StateDot({ state, className = "" }: { state: AcademyState; className?: string }) {
  const s = STATE_DOT[state];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold ${s.text} ${className}`}>
      <span className={`h-1.5 w-1.5 flex-none rounded-full ${s.dot}`} />
      {STATE_META[state].label}
    </span>
  );
}

// หัวเรคคอร์ดของอคาเดมีหนึ่งแห่ง (การ์ดใหญ่แบบหัวใบสมัครในพอร์ทัล): ตรา + ชื่อ + ระดับ/สถานะ + ตัวเลขสำคัญ + แท็บ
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
    <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-8 lg:pt-10">
      {crumbs && <Crumbs crumbs={crumbs} />}
      <section className="overflow-hidden rounded-2xl bg-white shadow-adm">
        <div className="flex flex-wrap items-center gap-4 p-5 sm:p-6">
          <AcademyCrest name={academy.name} logoUrl={academy.logoUrl} level={academy.level} size="md" />
          <div className="min-w-0 flex-1">
            <h1 className="normal-case text-[1.75rem] font-semibold leading-tight text-adm-ink">{title}</h1>
            {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
            {meta && <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600">{meta}</div>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        {facts && facts.length > 0 && (
          <dl className="grid grid-cols-2 gap-3 border-t border-slate-100 p-5 sm:grid-cols-4 sm:px-6">
            {facts.map((f) => (
              <div key={f.label} className="rounded-2xl bg-[var(--ac-bg,#f4f8fc)] px-4 py-3">
                <dt className="text-xs font-semibold text-slate-500">{f.label}</dt>
                <dd className="mt-0.5 truncate text-lg font-bold text-[color:var(--ac-ink,#0b1220)]">{f.value}</dd>
                {f.sub && <dd className="text-xs">{f.sub}</dd>}
              </div>
            ))}
          </dl>
        )}
        {children && <div className="border-t border-slate-100 px-5 py-3 sm:px-6">{children}</div>}
      </section>
    </div>
  );
}
