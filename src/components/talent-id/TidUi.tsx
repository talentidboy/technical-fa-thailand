import Link from "next/link";
import { talentFont } from "@/components/typefaces/talent";
import { ENTRY_STATUS, EVENT_STATUS } from "@/lib/talent-id/constants";
import { thaiTrack } from "@/lib/thai-tracking";

// ชุดดีไซน์ของ Talent ID (ตามต้นแบบ v9): พื้นดำ #0d0f10 · การ์ด #171a1c · เส้น #343a3e · ตัวอักษร #f5f5f1 · ทอง #f2c62e
export const tf = talentFont.className;

export const T = {
  page: "bg-tid-bg text-tid-text",
  card: "rounded-xl border border-tid-line bg-tid-card",
  card2: "rounded-[10px] border border-tid-line-mid bg-tid-raised",
  muted: "text-tid-muted",
  gold: "text-tid-gold-ink",
  btn: "inline-flex min-h-11 sm:min-h-10 items-center justify-center gap-2 rounded-[9px] bg-tid-gold px-[15px] text-sm font-extrabold text-tid-on-gold transition-[background-color,transform] hover:bg-tid-gold-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40",
  btn2: "inline-flex min-h-11 sm:min-h-10 items-center justify-center gap-2 rounded-[9px] border border-tid-line-strong bg-tid-raised px-[15px] text-sm font-semibold text-tid-text transition-colors hover:bg-tid-raised-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40",
  btnGhost:
    "inline-flex min-h-11 sm:min-h-10 items-center justify-center gap-2 rounded-[9px] border border-tid-gold-line bg-transparent px-[15px] text-sm font-semibold text-tid-gold-ink transition-colors hover:bg-tid-gold-wash",
  btnDanger: "inline-flex min-h-11 sm:min-h-10 items-center justify-center gap-2 rounded-[9px] bg-tid-danger px-[15px] text-sm font-semibold text-tid-red transition-colors hover:bg-tid-danger-hover",
  input: "w-full rounded-lg border border-tid-line-strong bg-tid-field px-[11px] py-2.5 text-sm text-tid-text outline-none transition-colors placeholder:text-tid-faint focus:border-tid-gold-ink",
  label: "mb-1.5 block text-xs text-tid-muted",
  th: "border-b border-tid-line px-3 py-2.5 text-left text-xs font-medium text-tid-dim",
  td: "border-b border-tid-line-soft px-3 py-3 align-middle text-sm",
  tr: "transition-colors hover:bg-tid-hover",
  // คอลัมน์รองของตาราง: ซ่อนบนโทรศัพท์ (ข้อมูลเดียวกันโชว์ใต้ชื่อแทน ด้วย T.onPhone)
  wide: "hidden md:table-cell",
  onPhone: "mt-0.5 block text-xs text-tid-muted md:hidden",
  link: "font-bold text-tid-text transition-colors hover:text-tid-gold-ink",
  check: "h-4 w-4 accent-tid-gold-ink",
};

const TONES: Record<string, string> = {
  gold: "bg-tid-gold-soft text-tid-gold-ink",
  green: "bg-tid-green-soft text-tid-green",
  red: "bg-tid-red-soft text-tid-red",
  blue: "bg-tid-blue-soft text-tid-blue",
  slate: "bg-tid-raised text-tid-text-3",
};
export function Pill({ tone = "gold", children, className = "" }: { tone?: string; children: React.ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${TONES[tone] ?? TONES.gold} ${className}`}>{children}</span>;
}
export const EventStatusPill = ({ status }: { status: string }) => {
  const s = EVENT_STATUS[status as keyof typeof EVENT_STATUS];
  return <Pill tone={s?.tone ?? "slate"}>{s?.label ?? status}</Pill>;
};
export const EntryStatusPill = ({ status }: { status: string }) => {
  const s = ENTRY_STATUS[status as keyof typeof ENTRY_STATUS];
  return <Pill tone={s?.tone ?? "slate"}>{s?.label ?? status}</Pill>;
};

// หัวหน้า: (ป้ายเล็ก ถ้ามี) · หัวข้อ · คำอธิบายบรรทัดเดียว · ปุ่มด้านขวา — ฝั่งจัดการไม่ใช้ป้ายอังกฤษ
export function PageHead({ eyebrow, title, desc, action }: { eyebrow?: string; title: React.ReactNode; desc?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className={`mb-1 text-[10px] font-semibold ${thaiTrack(eyebrow, "tracking-[0.16em]")} text-tid-gold-ink`}>{eyebrow}</p>}
        <h2 className="text-2xl font-bold leading-tight">{title}</h2>
        {desc && <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-tid-muted">{desc}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

// การ์ดเนื้อหา (หัวข้อ + ปุ่มด้านขวา)
export function Card({ title, action, children, className = "", id }: { title?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`${T.card} p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
          {title && <h3 className="text-base font-semibold">{title}</h3>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, note, href }: { label: string; value: React.ReactNode; note?: string; href?: string }) {
  const body = (
    <>
      <p className="text-[11px] text-tid-muted">{label}</p>
      <p className={`${tf} my-[5px] text-[29px] font-bold leading-tight`}>{value}</p>
      {note && <p className="text-[10px] text-tid-gold-ink">{note}</p>}
    </>
  );
  return href ? (
    <Link href={href} className={`${T.card} block p-[17px] transition-colors hover:border-tid-gold-line`}>
      {body}
    </Link>
  ) : (
    <div className={`${T.card} p-[17px]`}>{body}</div>
  );
}

// ตัวเลขสรุปเรียงในกรอบเดียว แบ่งช่องด้วยเส้นบาง (แทนการ์ดตัวเลขแยกกันหลายใบ) · ช่องที่มีลิงก์กดไปหน้านั้นได้
export function Figures({ items, className = "" }: { items: { label: string; value: React.ReactNode; sub?: string; href?: string }[]; className?: string }) {
  const cols = items.length >= 5 ? "lg:grid-cols-5" : items.length === 3 ? "sm:grid-cols-3" : "lg:grid-cols-4";
  return (
    <dl className={`grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-tid-line bg-tid-line ${cols} ${className}`}>
      {items.map((f) => {
        const body = (
          <>
            <dt className="text-[13px] text-tid-muted">{f.label}</dt>
            <dd className={`${tf} mt-1 text-[28px] font-bold leading-tight`}>{f.value}</dd>
            {f.sub && <dd className="mt-0.5 text-xs text-tid-dim">{f.sub}</dd>}
          </>
        );
        return f.href ? (
          <Link key={f.label} href={f.href} className="block bg-tid-card px-5 py-4 transition-colors hover:bg-tid-hover">
            {body}
          </Link>
        ) : (
          <div key={f.label} className="bg-tid-card px-5 py-4">
            {body}
          </div>
        );
      })}
    </dl>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="px-4 py-8 text-center text-sm text-tid-muted">{children}</div>;
}

// กล่องหมายเหตุสีทอง
export function Callout({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-lg border border-tid-callout-line bg-tid-callout px-4 py-3 text-sm leading-relaxed text-tid-callout-text ${className}`}>{children}</div>;
}

export function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className={T.label}>{label}</span>
      {children}
    </label>
  );
}

// ปุ่มกรอง/แท็บแบบลิงก์ (ต้นแบบ .tabs)
export function FilterTabs({ items }: { items: { href: string; label: string; active: boolean; count?: number }[] }) {
  return (
    <nav aria-label="ตัวกรอง" className="mb-5 flex flex-wrap gap-x-6 border-b border-tid-line">
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.active ? "page" : undefined}
          className={`-mb-px inline-flex min-h-11 items-center gap-1.5 border-b-2 text-sm transition-colors ${t.active ? "border-tid-gold-ink font-semibold text-tid-text" : "border-transparent text-tid-muted hover:text-tid-text"}`}
        >
          {t.label}
          {t.count != null && <span className="text-xs text-tid-dim">{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

// แถวข้อมูล ชื่อ — ค่า (ต้นแบบ .attribute-line)
export function InfoLine({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2 border-b border-tid-line py-1.5 text-[11px] last:border-0">
      <span className="text-tid-text-2">{label}</span>
      <b className="truncate text-right text-tid-text-2">{children}</b>
    </div>
  );
}
