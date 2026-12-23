import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";

// หน้าตามาตรฐานของระบบจัดการทุกหมวด — แบบเดียวกับหลังบ้านเว็บ FA Thailand (components/fa-admin/ui)
// หลักการ: พื้นเทาอ่อน กล่องขาวมุมมนไม่ตีเส้นกรอบ · ปุ่มหลักสีน้ำเงินสีเดียว · ปุ่มและช่องกรอกสูง 44px · ตัวอักษรไม่เล็กกว่า 13px
// สีอื่นใช้เฉพาะเมื่อมีความหมาย (แดง = ไม่ผ่าน/ลบ · เหลือง = รอดำเนินการ · เขียว = เสร็จ/ผ่าน)

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-adm-blue";
const base = `inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 text-[15px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 ${focus}`;
const sm = `inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 ${focus}`;

export const btn = {
  primary: `${base} bg-adm-blue text-white hover:bg-adm-blue-dark`,
  secondary: `${base} bg-white text-adm-ink ring-1 ring-inset ring-adm-line hover:bg-adm-bg`,
  danger: `${base} bg-white text-red-600 ring-1 ring-inset ring-red-200 hover:bg-red-50`,
  dangerSolid: `${base} bg-red-600 text-white hover:bg-red-700`,
  good: `${base} bg-emerald-600 text-white hover:bg-emerald-700`,
  ghost: `${base} text-adm-soft hover:bg-adm-ink/5 hover:text-adm-ink`,
  ghostDanger: `${base} text-red-600 hover:bg-red-50 hover:text-red-700`,
  small: `${sm} bg-white text-adm-ink ring-1 ring-inset ring-adm-line hover:bg-adm-bg`,
  // ปุ่มเล็กสีอื่น — แยกคลาสไว้เลย (ต่อคลาสสีทับ btn.small แล้วสีชนกัน ปุ่มจะกลายเป็นตัวหนังสือขาวบนพื้นขาว)
  smallPrimary: `${sm} bg-adm-blue text-white hover:bg-adm-blue-dark`,
  smallGood: `${sm} bg-emerald-600 text-white hover:bg-emerald-700`,
  smallDanger: `${sm} text-red-600 hover:bg-red-50 hover:text-red-700`,
  link: "font-medium text-adm-blue hover:underline",
};

const field = "border border-[#d3dae4] bg-white text-adm-ink placeholder:text-[#8f9aab] transition-colors hover:border-[#b4bfce] focus:border-adm-blue focus:outline-none focus:ring-3 focus:ring-adm-blue/15";
export const inputCls = `h-11 w-full rounded-xl px-3.5 text-[15px] ${field}`;

// ช่องกรอกขนาดเล็ก (อยู่ในแถวเดียวกับปุ่มเล็ก) — แยกคลาส ไม่ต่อทับ inputCls เพราะความสูง/ความกว้างจะชนกัน
export const inputSmCls = `h-9 rounded-lg px-2.5 text-sm ${field}`;
export const textareaCls = `w-full rounded-xl px-3.5 py-2.5 text-[15px] leading-relaxed ${field}`;
// กล่องขาวมาตรฐาน
export const cardCls = "rounded-2xl bg-white shadow-adm";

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
        <Link href={back.href} className="-ml-1 mb-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-adm-soft transition-colors hover:text-adm-ink">
          <ArrowLeft className="h-4 w-4" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="normal-case text-[1.75rem] font-semibold leading-tight text-adm-ink">{title}</h1>
          {description && <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-adm-soft">{description}</p>}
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
    <section id={id} className={`overflow-hidden ${cardCls} ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-6 pb-3 pt-5">
          <div className="min-w-0">
            {title && <h2 className="normal-case text-[17px] font-semibold text-adm-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-adm-soft">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={flush ? "" : title || actions ? "px-6 pb-6 pt-1" : "p-6"}>{children}</div>
    </section>
  );
}

// หัวข้อย่อยในหน้า (ไม่มีกล่อง) — ใช้แบ่งช่วงเนื้อหาให้หน้าโล่ง
export function SectionTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <h2 className="normal-case text-[17px] font-semibold text-adm-ink">{children}</h2>
      {aside && <div className="text-sm text-adm-soft">{aside}</div>}
    </div>
  );
}

const COLS = {
  2: "grid-cols-2",
  3: "grid-cols-2 sm:grid-cols-3",
  4: "grid-cols-2 sm:grid-cols-4",
  5: "grid-cols-2 lg:grid-cols-5 max-lg:[&>*:last-child:nth-child(odd)]:col-span-2",
} as const;

// ตัวเลขสรุปเรียงเป็นแถบเดียว คั่นด้วยเส้นบาง (แทนการ์ดแยกที่มีไอคอนสี)
export function StatGrid({ cols = 4, children, className = "" }: { cols?: keyof typeof COLS; children: React.ReactNode; className?: string }) {
  return <div className={`grid gap-px overflow-hidden rounded-2xl bg-adm-line shadow-adm ${COLS[cols]} ${className}`}>{children}</div>;
}

const TONE = { default: "text-adm-ink", warn: "text-amber-700", danger: "text-red-600", good: "text-emerald-700" } as const;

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
      <span className="block text-sm text-adm-soft">{label}</span>
      <span className={`mt-1.5 block text-[1.6rem] font-semibold leading-none tabular-nums ${TONE[tone]}`}>{value}</span>
      {hint && <span className="mt-1.5 block text-[13px] text-adm-faint">{hint}</span>}
      {active && <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-adm-blue" />}
    </>
  );
  const cls = `relative block px-5 py-4 ${active ? "bg-adm-tint" : "bg-white"}`;
  // data-stat: ให้ชุดทดสอบอ่านตัวเลขของแต่ละช่องได้ตรงตัว
  const tag = typeof label === "string" ? label : undefined;
  return href ? (
    <Link href={href} data-stat={tag} aria-current={active ? "true" : undefined} className={`${cls} transition-colors hover:bg-adm-bg`}>
      {body}
    </Link>
  ) : (
    <div data-stat={tag} className={cls}>
      {body}
    </div>
  );
}

// แท็บแบบปุ่มเรียงในรางเดียว — แท็บที่เปิดอยู่เป็นปุ่มขาว · alert = ตัวเลขเป็นงานที่รอ (สีเหลือง)
export function Tabs({ tabs, active }: { tabs: { key: string; href: string; label: React.ReactNode; count?: number; alert?: boolean }[]; active: string }) {
  return (
    <nav aria-label="แท็บ" className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl bg-[#e6eaf0] p-1 scrollbar-none">
      {tabs.map((t) => {
        const on = active === t.key;
        return (
          <Link
            key={t.key}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`inline-flex h-9 flex-none items-center gap-2 rounded-lg px-4 text-[15px] font-medium transition-colors ${on ? "bg-white text-adm-ink shadow-adm" : "text-adm-soft hover:text-adm-ink"}`}
          >
            {t.label}
            {t.count !== undefined &&
              (t.alert && t.count > 0 ? (
                <span className="rounded-full bg-amber-100 px-2 text-[13px] font-semibold tabular-nums text-amber-900">{t.count}</span>
              ) : (
                <span className={`text-sm tabular-nums ${on ? "text-adm-blue" : "text-adm-faint"}`}>{t.count}</span>
              ))}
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
    <nav aria-label="ขั้นตอน" className={`overflow-x-auto p-2 scrollbar-none ${cardCls}`}>
      <ol className="flex gap-1 sm:min-w-max">
        {steps.map((s, i) => {
          const on = s.key === active;
          return (
            <li key={s.key} className="min-w-0 flex-1">
              <Link
                href={s.href}
                aria-current={on ? "step" : undefined}
                className={`flex h-full flex-col items-center gap-1.5 rounded-xl px-1 py-2.5 text-center sm:min-w-40 sm:flex-row sm:gap-3 sm:px-3.5 sm:py-3 sm:text-left transition-colors ${on ? "bg-adm-tint" : "hover:bg-adm-bg"}`}
              >
                <span
                  className={`flex h-8 w-8 flex-none items-center justify-center rounded-full text-sm font-semibold tabular-nums ${
                    s.state === "done" ? "bg-emerald-600 text-white" : s.state === "attention" ? "bg-amber-400 text-adm-ink" : on ? "bg-adm-blue text-white" : "bg-[#e6eaf0] text-adm-soft"
                  }`}
                >
                  {s.state === "done" ? <Check className="h-4 w-4" strokeWidth={3} /> : i + 1}
                </span>
                <span className="min-w-0">
                  <span className={`block text-[13px] font-semibold leading-snug sm:text-[15px] ${on ? "text-adm-blue" : "text-adm-ink"}`}>{s.title}</span>
                  {s.detail && <span className={`hidden text-[13px] sm:block ${s.state === "attention" ? "font-medium text-amber-800" : "text-adm-soft"}`}>{s.detail}</span>}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

const CHIP = {
  neutral: "bg-adm-bg text-adm-soft",
  navy: "bg-adm-tint text-adm-blue",
  warn: "bg-amber-100 text-amber-900",
  good: "bg-emerald-50 text-emerald-800",
  bad: "bg-red-50 text-red-700",
} as const;
export type ChipTone = keyof typeof CHIP;

export function Chip({ tone = "neutral", className = "", children }: { tone?: ChipTone; className?: string; children: React.ReactNode }) {
  return <span className={`inline-flex items-center gap-1 w-fit whitespace-nowrap rounded-md px-2 py-0.5 text-[13px] font-medium ${CHIP[tone]} ${className}`}>{children}</span>;
}

// แถบบอก "ขั้นต่อไป" หรือข้อความสำคัญของหน้า — มีปุ่มทำต่อได้ทันที
export function Callout({ tone = "info", title, children, action }: { tone?: "info" | "warn" | "good"; title: React.ReactNode; children?: React.ReactNode; action?: React.ReactNode }) {
  const cls = tone === "warn" ? "bg-amber-50 ring-amber-200" : tone === "good" ? "bg-emerald-50 ring-emerald-200" : "bg-adm-tint ring-adm-blue/10";
  return (
    <div className={`flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl px-6 py-4 ring-1 ${cls}`}>
      <div className="min-w-0 flex-1 basis-64">
        <p className="text-[15px] font-semibold text-adm-ink">{title}</p>
        {children && <div className="mt-0.5 text-[15px] text-adm-soft">{children}</div>}
      </div>
      {action && <div className="flex flex-none flex-wrap gap-2">{action}</div>}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-6 py-12 text-center text-[15px] text-adm-soft">{children}</p>;
}

export function EmptyBox({ title, children }: { title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className={`px-6 py-14 text-center ${cardCls}`}>
      <p className="text-base font-medium text-adm-ink">{title}</p>
      {children && <div className="mt-1 text-[15px] text-adm-soft">{children}</div>}
    </div>
  );
}

// ป้ายช่องกรอก + คำอธิบายใต้ช่อง (ใช้กับ input/select/textarea ตัวไหนก็ได้)
export function FieldLabel({ label, hint, required, className = "", children }: { label: string; hint?: React.ReactNode; required?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-sm font-medium text-adm-ink">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {children}
      {hint && <span className="text-[13px] text-adm-faint">{hint}</span>}
    </label>
  );
}

// ตัวเลขคะแนน 1-5 แบบแถบ (ใช้ในผลประเมินวิทยากร)
export function ScoreBar({ value, max = 5 }: { value: number | null; max?: number }) {
  const w = value == null ? 0 : Math.max(0, Math.min(1, value / max)) * 100;
  return (
    <span className="inline-flex items-center gap-2">
      <span className="relative h-1.5 w-20 overflow-hidden rounded-full bg-slate-200">
        <span className="absolute inset-y-0 left-0 rounded-full bg-adm-blue" style={{ width: `${w}%` }} />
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
