import Link from "next/link";
import { ArrowLeft, UserRound } from "lucide-react";
import { Thumb } from "@/components/ui/Thumb";

// หน้าตามาตรฐานของหลังบ้านเว็บ FA Thailand (/fa-admin) — แยกจากของฝ่ายเทคนิค (components/admin/ui)
// หลักการ: พื้นเทาอ่อน กล่องขาวมุมมน (ไม่ตีเส้นกรอบ) · ปุ่มหลักสีน้ำเงินหนึ่งปุ่มต่อหน้า · ปุ่มและช่องกรอกสูง 44px กดง่าย · ตัวอักษรไม่เล็กกว่า 13px
// สีอื่นใช้เฉพาะเมื่อมีความหมาย (แดง = ลบ · เหลือง = เรื่องเด่น/ยังไม่บันทึก · เขียว = แสดงอยู่บนเว็บ)

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-adm-blue";
const base = `inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 text-[15px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 ${focus}`;
const sm = `inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 ${focus}`;

export const btn = {
  primary: `${base} bg-adm-blue text-white hover:bg-adm-blue-dark`,
  secondary: `${base} bg-white text-adm-ink ring-1 ring-inset ring-adm-line hover:bg-adm-bg`,
  ghost: `${base} text-adm-soft hover:bg-adm-ink/5 hover:text-adm-ink`,
  ghostDanger: `${base} text-red-600 hover:bg-red-50 hover:text-red-700`,
  dangerSolid: `${base} bg-red-600 text-white hover:bg-red-700`,
  small: `${sm} bg-white text-adm-ink ring-1 ring-inset ring-adm-line hover:bg-adm-bg`,
  smallPrimary: `${sm} bg-adm-blue text-white hover:bg-adm-blue-dark`,
  smallTint: `${sm} bg-adm-tint text-adm-blue hover:bg-[#dbe6f8]`,
  smallDanger: `${sm} text-red-600 hover:bg-red-50 hover:text-red-700`,
  // ปุ่มไอคอนอย่างเดียว (ต้องใส่ aria-label)
  icon: `inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg text-adm-faint transition-colors hover:bg-adm-ink/5 hover:text-adm-ink disabled:pointer-events-none disabled:opacity-25 ${focus}`,
  iconDanger: `inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg text-adm-faint transition-colors hover:bg-red-50 hover:text-red-600 disabled:pointer-events-none disabled:opacity-25 ${focus}`,
};

const field = "w-full border border-[#d3dae4] bg-white text-adm-ink placeholder:text-[#8f9aab] transition-colors hover:border-[#b4bfce] focus:border-adm-blue focus:outline-none focus:ring-3 focus:ring-adm-blue/15";
export const inputCls = `h-11 rounded-xl px-3.5 text-[15px] ${field}`;
export const inputSmCls = `h-10 rounded-lg px-3 text-[15px] ${field}`;
export const textareaCls = `rounded-xl px-3.5 py-2.5 text-[15px] leading-relaxed ${field}`;
export const labelCls = "text-sm font-medium text-adm-ink";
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
      {back && <BackLink {...back} className="mb-3" />}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="normal-case text-[1.75rem] font-semibold leading-tight text-adm-ink">{title}</h1>
          {description && <div className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-adm-soft">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

export function BackLink({ href, label, className = "" }: { href: string; label: string; className?: string }) {
  return (
    <Link href={href} className={`-ml-1 inline-flex min-h-9 items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-adm-soft transition-colors hover:text-adm-ink ${className}`}>
      <ArrowLeft className="h-4 w-4" />
      {label}
    </Link>
  );
}

export function Panel({ title, description, actions, children, flush = false, className = "" }: { title?: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; flush?: boolean; className?: string }) {
  return (
    <section className={`overflow-hidden ${cardCls} ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-6 pb-3 pt-5">
          <div className="min-w-0">
            {title && <h2 className="normal-case text-[17px] font-semibold text-adm-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-adm-soft">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className={flush ? "pb-2" : title ? "px-6 pb-6 pt-1" : "p-6"}>{children}</div>
    </section>
  );
}

// ลิงก์ "ดูทั้งหมด" มุมขวาของกล่อง
export function MoreLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-9 items-center rounded-lg text-sm font-medium text-adm-blue hover:underline">
      {children}
    </Link>
  );
}

// แท็บแบบปุ่มเรียงในรางเดียว — แท็บที่เปิดอยู่เป็นปุ่มขาว
export function Tabs({ tabs, active, label = "แท็บ" }: { tabs: { key: string; href: string; label: React.ReactNode; count?: number }[]; active: string; label?: string }) {
  return (
    <nav aria-label={label} className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl bg-[#e6eaf0] p-1 scrollbar-none">
      {tabs.map((t) => {
        const on = active === t.key;
        return (
          <Link
            key={t.key}
            href={t.href}
            scroll={false}
            aria-current={on ? "page" : undefined}
            className={`inline-flex h-9 flex-none items-center gap-2 rounded-lg px-4 text-[15px] font-medium transition-colors ${on ? "bg-white text-adm-ink shadow-adm" : "text-adm-soft hover:text-adm-ink"}`}
          >
            {t.label}
            {t.count !== undefined && <span className={`text-sm tabular-nums ${on ? "text-adm-blue" : "text-adm-faint"}`}>{t.count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

const CHIP = {
  neutral: "bg-adm-bg text-adm-soft",
  blue: "bg-adm-tint text-adm-blue",
  warn: "bg-amber-100 text-amber-900",
  good: "bg-emerald-50 text-emerald-800",
  bad: "bg-red-50 text-red-700",
} as const;

export function Chip({ tone = "neutral", children }: { tone?: keyof typeof CHIP; children: React.ReactNode }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-[13px] font-medium ${CHIP[tone]}`}>{children}</span>;
}

export function EmptyBox({ title, children, action }: { title: React.ReactNode; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className={`px-6 py-14 text-center ${cardCls}`}>
      <p className="text-base font-medium text-adm-ink">{title}</p>
      {children && <div className="mt-1 text-[15px] text-adm-soft">{children}</div>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

// รูปหน้านักฟุตบอล/ทีมงานในรายการ
export function Face({ src, size = 44, className = "" }: { src: string | null; size?: number; className?: string }) {
  return (
    <span className={`flex flex-none items-center justify-center overflow-hidden rounded-full bg-[#e6eaf0] ${className}`} style={{ width: size, height: size }}>
      {src ? <Thumb src={src} alt="" width={size} height={size} loading="lazy" className="h-full w-full object-cover object-top" /> : <UserRound className="h-1/2 w-1/2 text-[#9aa6b8]" />}
    </span>
  );
}
