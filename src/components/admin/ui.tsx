import Link from "next/link";
import { ArrowLeft } from "lucide-react";

// หน้าตามาตรฐานของหลังบ้านทุกหมวด: หัวหน้า / กล่องเนื้อหา / ตัวเลขสรุป / ปุ่ม
// หลักการ: สีหลักกรมท่าสีเดียว · ขอบบาง ไม่มีเงา · ไม่มีไอคอนในกล่องสี · คำอธิบายสั้นไม่เกินบรรทัดเดียว
// สีอื่นใช้เฉพาะเมื่อมีความหมาย (แดง = ผิดพลาด/ลบ · เหลือง = ต้องดู · เขียว = สำเร็จ)

const base =
  "inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50";

export const btn = {
  primary: `${base} bg-indigo-600 text-white hover:bg-indigo-700`,
  secondary: `${base} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900`,
  danger: `${base} border border-red-200 bg-white text-red-600 hover:bg-red-50`,
  dangerSolid: `${base} bg-red-600 text-white hover:bg-red-700`,
  ghost: `${base} text-slate-600 hover:bg-slate-100 hover:text-slate-900`,
  link: "font-medium text-indigo-600 hover:text-indigo-700 hover:underline",
};

export const inputCls =
  "h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100";

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="mb-6">
      {back && (
        <Link href={back.href} className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 transition-colors hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
          {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  flush = false,
  className = "",
  id,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  flush?: boolean;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`overflow-hidden rounded-xl border border-slate-200 bg-white ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-slate-200 px-5 py-3">
          <div className="min-w-0">
            {title && <h2 className="text-sm font-semibold text-slate-900">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={flush ? "" : "p-5"}>{children}</div>
    </section>
  );
}

const COLS = {
  2: "grid-cols-2",
  3: "grid-cols-2 sm:grid-cols-3",
  4: "grid-cols-2 sm:grid-cols-4",
  5: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5",
} as const;

// ตัวเลขสรุปเรียงเป็นแถบเดียว คั่นด้วยเส้นบาง (แทนการ์ดแยกที่มีไอคอนสี)
export function StatGrid({ cols = 4, children, className = "" }: { cols?: keyof typeof COLS; children: React.ReactNode; className?: string }) {
  return <div className={`grid gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 ${COLS[cols]} ${className}`}>{children}</div>;
}

const TONE = { default: "text-slate-900", warn: "text-amber-700", danger: "text-red-600", good: "text-emerald-700" } as const;

export function Stat({
  label,
  value,
  hint,
  href,
  tone = "default",
  active = false,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  hint?: React.ReactNode;
  href?: string;
  tone?: keyof typeof TONE;
  active?: boolean;
}) {
  const body = (
    <>
      <span className="block text-xs text-slate-500">{label}</span>
      <span className={`mt-1 block text-2xl font-semibold leading-tight tabular-nums ${TONE[tone]}`}>{value}</span>
      {hint && <span className="mt-0.5 block text-xs text-slate-400">{hint}</span>}
      {active && <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-indigo-600" />}
    </>
  );
  const cls = `relative block px-4 py-3.5 ${active ? "bg-slate-50" : "bg-white"}`;
  // data-stat: ให้ชุดทดสอบอ่านตัวเลขของแต่ละช่องได้ตรงตัว
  const tag = typeof label === "string" ? label : undefined;
  return href ? (
    <Link href={href} data-stat={tag} aria-current={active ? "true" : undefined} className={`${cls} transition-colors hover:bg-slate-50`}>
      {body}
    </Link>
  ) : (
    <div data-stat={tag} className={cls}>
      {body}
    </div>
  );
}

// แท็บแบบลิงก์ใต้หัวหน้า: เส้นใต้แท็บที่เปิดอยู่ (แบบเดียวกันทุกหมวด)
export function Tabs({ tabs, active }: { tabs: { key: string; href: string; label: React.ReactNode; count?: number; alert?: boolean }[]; active: string }) {
  return (
    <nav aria-label="แท็บ" className="-mb-px flex gap-5 overflow-x-auto border-b border-slate-200 [scrollbar-width:none]">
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

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-5 py-10 text-center text-sm text-slate-500">{children}</p>;
}
