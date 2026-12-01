import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";

import { btn as baseBtn } from "@/components/admin/ui";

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
