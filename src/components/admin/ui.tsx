import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";

// หน้าตามาตรฐานของหลังบ้านศูนย์อบรมผู้ฝึกสอน: หัวหน้า / กล่องเนื้อหา / ตัวเลขสรุป / ปุ่ม / แถบขั้นตอน
// หลักการ: สีหลักกรมท่าสีเดียว · พื้นที่ว่างเยอะ · ขอบบาง ไม่มีเงา · หัวข้อเดียวต่อหน้า · คำอธิบายสั้นบรรทัดเดียว
// สีอื่นใช้เฉพาะเมื่อมีความหมาย (แดง = ไม่ผ่าน/ลบ · เหลือง = รอดำเนินการ · เขียว = เสร็จ/ผ่าน)

const base =
  "inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-4 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50";

const sm =
  "inline-flex h-8 items-center justify-center gap-1 whitespace-nowrap rounded-md border px-2.5 text-xs font-medium transition-colors disabled:pointer-events-none disabled:opacity-50";

export const btn = {
  primary: `${base} bg-[#04223a] text-white hover:bg-[#0a3350]`,
  secondary: `${base} border border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:text-slate-900`,
  danger: `${base} border border-red-200 bg-white text-red-600 hover:bg-red-50`,
  dangerSolid: `${base} bg-red-600 text-white hover:bg-red-700`,
  good: `${base} bg-emerald-600 text-white hover:bg-emerald-700`,
  ghost: `${base} text-slate-600 hover:bg-slate-100 hover:text-slate-900`,
  ghostDanger: `${base} text-red-600 hover:bg-red-50 hover:text-red-700`,
  small: `${sm} border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:text-slate-900`,
  // ปุ่มเล็กสีอื่น — แยกคลาสไว้เลย (ต่อคลาสสีทับ btn.small แล้วสีชนกัน ปุ่มจะกลายเป็นตัวหนังสือขาวบนพื้นขาว)
  smallPrimary: `${sm} border-[#04223a] bg-[#04223a] text-white hover:bg-[#0a3350]`,
  smallGood: `${sm} border-emerald-600 bg-emerald-600 text-white hover:border-emerald-700 hover:bg-emerald-700`,
  smallDanger: `${sm} border-slate-300 bg-white text-red-600 hover:border-red-300 hover:text-red-700`,
  link: "font-medium text-[#0a4a75] hover:text-[#04223a] hover:underline",
};

export const inputCls =
  "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0a4a75] focus:outline-none focus:ring-2 focus:ring-[#0a4a75]/15";

// ช่องกรอกขนาดเล็ก (อยู่ในแถวเดียวกับปุ่มเล็ก) — แยกคลาส ไม่ต่อทับ inputCls เพราะความสูง/ความกว้างจะชนกัน
export const inputSmCls =
  "h-8 rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-900 focus:border-[#0a4a75] focus:outline-none focus:ring-2 focus:ring-[#0a4a75]/15";

export const textareaCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0a4a75] focus:outline-none focus:ring-2 focus:ring-[#0a4a75]/15";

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
    <header className="mb-8">
      {back && (
        <Link href={back.href} className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 transition-colors hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-[1.7rem] font-semibold leading-tight text-[#04223a]">{title}</h1>
          {description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">{description}</p>}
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
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-slate-100 px-6 py-4">
          <div className="min-w-0">
            {title && <h2 className="normal-case text-[15px] font-semibold text-slate-900">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={flush ? "" : "p-6"}>{children}</div>
    </section>
  );
}

// หัวข้อย่อยในหน้า (ไม่มีกล่อง) — ใช้แบ่งช่วงเนื้อหาให้หน้าโล่ง
export function SectionTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <h2 className="normal-case text-base font-semibold text-slate-900">{children}</h2>
      {aside && <div className="text-sm text-slate-500">{aside}</div>}
    </div>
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

const TONE = { default: "text-[#04223a]", warn: "text-amber-700", danger: "text-red-600", good: "text-emerald-700" } as const;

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
      <span className={`mt-1.5 block text-[1.6rem] font-semibold leading-none tabular-nums ${TONE[tone]}`}>{value}</span>
      {hint && <span className="mt-1.5 block text-xs text-slate-400">{hint}</span>}
      {active && <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-[#04223a]" />}
    </>
  );
  const cls = `relative block px-5 py-4 ${active ? "bg-slate-50" : "bg-white"}`;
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
    <nav aria-label="แท็บ" className="-mb-px flex gap-6 overflow-x-auto border-b border-slate-200 scrollbar-none">
      {tabs.map((t) => {
        const on = active === t.key;
        return (
          <Link
            key={t.key}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`inline-flex flex-none items-center gap-1.5 border-b-2 pb-3 pt-1 text-sm font-medium transition-colors ${on ? "border-[#04223a] text-[#04223a]" : "border-transparent text-slate-500 hover:text-slate-900"}`}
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

export type Step = { key: string; href: string; title: string; detail?: React.ReactNode; state: "done" | "todo" | "attention" };

// แถบขั้นตอนของงาน (เช่น รุ่นอบรม 5 ขั้น) — กดแต่ละขั้นเพื่อเปิด · ขั้นที่เสร็จแล้วมีเครื่องหมายถูก · ขั้นที่มีงานรอเป็นสีเหลือง
export function StepBar({ steps, active }: { steps: Step[]; active: string }) {
  return (
    <nav aria-label="ขั้นตอน" className="overflow-x-auto scrollbar-none">
      <ol className="flex min-w-max border-b border-slate-200">
        {steps.map((s, i) => {
          const on = s.key === active;
          return (
            <li key={s.key} className="flex-1">
              <Link
                href={s.href}
                aria-current={on ? "step" : undefined}
                className={`group relative flex h-full min-w-40 items-start gap-3 px-4 pb-4 pt-1 transition-colors ${on ? "" : "hover:bg-slate-100/60"}`}
              >
                <span
                  className={`mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                    s.state === "done"
                      ? "bg-emerald-600 text-white"
                      : s.state === "attention"
                        ? "bg-amber-400 text-[#04223a]"
                        : on
                          ? "bg-[#04223a] text-white"
                          : "bg-white text-slate-500 ring-1 ring-slate-300"
                  }`}
                >
                  {s.state === "done" ? <Check className="h-4 w-4" strokeWidth={3} /> : i + 1}
                </span>
                <span className="min-w-0">
                  <span className={`block text-sm font-semibold ${on ? "text-[#04223a]" : "text-slate-700"}`}>{s.title}</span>
                  {s.detail && <span className={`mt-0.5 block text-xs ${s.state === "attention" ? "font-medium text-amber-700" : "text-slate-500"}`}>{s.detail}</span>}
                </span>
                {on && <span aria-hidden className="absolute inset-x-0 -bottom-px h-0.5 bg-[#04223a]" />}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

const CHIP = {
  neutral: "bg-slate-100 text-slate-600 ring-slate-200",
  navy: "bg-[#04223a]/5 text-[#04223a] ring-[#04223a]/15",
  warn: "bg-amber-50 text-amber-800 ring-amber-200",
  good: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  bad: "bg-red-50 text-red-700 ring-red-200",
} as const;

export function Chip({ tone = "neutral", className = "", children }: { tone?: keyof typeof CHIP; className?: string; children: React.ReactNode }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ring-1 ${CHIP[tone]} ${className}`}>{children}</span>;
}

// แถบบอก "ขั้นต่อไป" หรือข้อความสำคัญของหน้า — มีปุ่มทำต่อได้ทันที
export function Callout({ tone = "info", title, children, action }: { tone?: "info" | "warn" | "good"; title: React.ReactNode; children?: React.ReactNode; action?: React.ReactNode }) {
  const cls = tone === "warn" ? "border-amber-300 bg-amber-50/70" : tone === "good" ? "border-emerald-300 bg-emerald-50/70" : "border-[#04223a]/15 bg-white";
  const bar = tone === "warn" ? "bg-amber-400" : tone === "good" ? "bg-emerald-500" : "bg-[#04223a]";
  return (
    <div className={`relative flex flex-wrap items-center gap-x-6 gap-y-3 overflow-hidden rounded-xl border py-4 pl-6 pr-4 ${cls}`}>
      <span aria-hidden className={`absolute inset-y-0 left-0 w-1 ${bar}`} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900">{title}</p>
        {children && <div className="mt-0.5 text-sm text-slate-600">{children}</div>}
      </div>
      {action && <div className="flex flex-none flex-wrap gap-2">{action}</div>}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-6 py-12 text-center text-sm text-slate-500">{children}</p>;
}

export function EmptyBox({ title, children }: { title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <p className="text-sm font-medium text-slate-700">{title}</p>
      {children && <div className="mt-1 text-sm text-slate-500">{children}</div>}
    </div>
  );
}

// ป้ายช่องกรอก + คำอธิบายใต้ช่อง (ใช้กับ input/select/textarea ตัวไหนก็ได้)
export function FieldLabel({ label, hint, required, className = "", children }: { label: string; hint?: React.ReactNode; required?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-sm font-medium text-slate-700">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {children}
      {hint && <span className="text-xs text-slate-400">{hint}</span>}
    </label>
  );
}

// ตัวเลขคะแนน 1-5 แบบแถบ (ใช้ในผลประเมินวิทยากร)
export function ScoreBar({ value, max = 5 }: { value: number | null; max?: number }) {
  const w = value == null ? 0 : Math.max(0, Math.min(1, value / max)) * 100;
  return (
    <span className="inline-flex items-center gap-2">
      <span className="relative h-1.5 w-20 overflow-hidden rounded-full bg-slate-200">
        <span className="absolute inset-y-0 left-0 rounded-full bg-[#04223a]" style={{ width: `${w}%` }} />
      </span>
      <span className="w-8 text-right text-sm font-semibold tabular-nums text-slate-900">{value == null ? "–" : value.toFixed(2)}</span>
    </span>
  );
}

// ความคืบหน้าแบบย่อ (แถวในรายการ): ขีดสั้นๆ ตามจำนวนขั้น — เขียว = เสร็จ · เหลือง = มีงานรอ · เทา = ยังไม่ถึง
export function StepDots({ steps }: { steps: { key: string; title: string; state: "done" | "todo" | "attention"; detail?: string }[] }) {
  const word = { done: "เสร็จแล้ว", attention: "มีงานรอ", todo: "ยังไม่ถึง" };
  return (
    <ol className="flex items-center gap-1" aria-label="ความคืบหน้า">
      {steps.map((s) => (
        <li
          key={s.key}
          title={`${s.title}: ${s.detail ?? word[s.state]}`}
          className={`h-1.5 w-6 rounded-full ${s.state === "done" ? "bg-emerald-500" : s.state === "attention" ? "bg-amber-400" : "bg-slate-200"}`}
        >
          <span className="sr-only">
            {s.title} {word[s.state]}
          </span>
        </li>
      ))}
    </ol>
  );
}
