import Link from "next/link";
import { talentFont } from "@/components/typefaces/talent";
import { ENTRY_STATUS, EVENT_STATUS } from "@/lib/talent-id/constants";
import { thaiTrack } from "@/lib/thai-tracking";

// ชุดดีไซน์ของ Talent ID (ตามต้นแบบ v9): พื้นดำ #0d0f10 · การ์ด #171a1c · เส้น #343a3e · ตัวอักษร #f5f5f1 · ทอง #f2c62e
export const tf = talentFont.className;

export const T = {
  page: "bg-[#0d0f10] text-[#f5f5f1]",
  card: "rounded-xl border border-[#2a2f33] bg-[#151819]",
  card2: "rounded-[10px] border border-[#30363a] bg-[#202427]",
  muted: "text-[#9aa2a7]",
  gold: "text-[#f2c62e]",
  btn: "inline-flex min-h-11 sm:min-h-10 items-center justify-center gap-2 rounded-[9px] bg-[#f2c62e] px-[15px] text-sm font-extrabold text-[#171717] transition-[background-color,transform] hover:bg-[#ffda4e] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40",
  btn2: "inline-flex min-h-11 sm:min-h-10 items-center justify-center gap-2 rounded-[9px] border border-[#42494e] bg-[#292f33] px-[15px] text-sm font-semibold text-[#edf0ef] transition-colors hover:bg-[#323a3f] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40",
  btnGhost:
    "inline-flex min-h-11 sm:min-h-10 items-center justify-center gap-2 rounded-[9px] border border-[#6b5a1e] bg-transparent px-[15px] text-sm font-semibold text-[#f2c62e] transition-colors hover:bg-[#2b281d]",
  btnDanger: "inline-flex min-h-11 sm:min-h-10 items-center justify-center gap-2 rounded-[9px] bg-[#47282b] px-[15px] text-sm font-semibold text-[#ffc0c0] transition-colors hover:bg-[#5a3034]",
  input: "w-full rounded-lg border border-[#3c4449] bg-[#101314] px-[11px] py-2.5 text-sm text-[#f5f5f1] outline-none transition-colors placeholder:text-[#6b7479] focus:border-[#f2c62e]",
  label: "mb-1.5 block text-xs text-[#9aa2a7]",
  th: "border-b border-[#2a2f33] px-3 py-2.5 text-left text-xs font-medium text-[#8b9499]",
  td: "border-b border-[#23282b] px-3 py-3 align-middle text-sm",
  tr: "transition-colors hover:bg-[#1a1d1f]",
  // คอลัมน์รองของตาราง: ซ่อนบนโทรศัพท์ (ข้อมูลเดียวกันโชว์ใต้ชื่อแทน ด้วย T.onPhone)
  wide: "hidden md:table-cell",
  onPhone: "mt-0.5 block text-xs text-[#9aa2a7] md:hidden",
  link: "font-bold text-[#f5f5f1] transition-colors hover:text-[#f2c62e]",
  check: "h-4 w-4 accent-[#f2c62e]",
};

const TONES: Record<string, string> = {
  gold: "bg-[#39331f] text-[#f2c62e]",
  green: "bg-[#1c382b] text-[#67d39b]",
  red: "bg-[#422629] text-[#ffaaaa]",
  blue: "bg-[#1d3048] text-[#8ebcff]",
  slate: "bg-[#292e32] text-[#b9c0c3]",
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
        {eyebrow && <p className={`mb-1 text-[10px] font-semibold ${thaiTrack(eyebrow, "tracking-[0.16em]")} text-[#f2c62e]`}>{eyebrow}</p>}
        <h2 className="text-2xl font-bold leading-tight">{title}</h2>
        {desc && <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#9aa2a7]">{desc}</p>}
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
      <p className="text-[11px] text-[#9aa2a7]">{label}</p>
      <p className={`${tf} my-[5px] text-[29px] font-bold leading-tight`}>{value}</p>
      {note && <p className="text-[10px] text-[#f2c62e]">{note}</p>}
    </>
  );
  return href ? (
    <Link href={href} className={`${T.card} block p-[17px] transition-colors hover:border-[#6b5a1e]`}>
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
    <dl className={`grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[#2a2f33] bg-[#2a2f33] ${cols} ${className}`}>
      {items.map((f) => {
        const body = (
          <>
            <dt className="text-[13px] text-[#9aa2a7]">{f.label}</dt>
            <dd className={`${tf} mt-1 text-[28px] font-bold leading-tight`}>{f.value}</dd>
            {f.sub && <dd className="mt-0.5 text-xs text-[#8b9499]">{f.sub}</dd>}
          </>
        );
        return f.href ? (
          <Link key={f.label} href={f.href} className="block bg-[#151819] px-5 py-4 transition-colors hover:bg-[#1b1f21]">
            {body}
          </Link>
        ) : (
          <div key={f.label} className="bg-[#151819] px-5 py-4">
            {body}
          </div>
        );
      })}
    </dl>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="px-4 py-8 text-center text-sm text-[#9aa2a7]">{children}</div>;
}

// กล่องหมายเหตุสีทอง
export function Callout({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-lg border border-[#4a3f1f] bg-[#1f1d16] px-4 py-3 text-sm leading-relaxed text-[#e8dcae] ${className}`}>{children}</div>;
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
    <nav aria-label="ตัวกรอง" className="mb-5 flex flex-wrap gap-x-6 border-b border-[#2a2f33]">
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.active ? "page" : undefined}
          className={`-mb-px inline-flex min-h-11 items-center gap-1.5 border-b-2 text-sm transition-colors ${t.active ? "border-[#f2c62e] font-semibold text-[#f5f5f1]" : "border-transparent text-[#9aa2a7] hover:text-[#f5f5f1]"}`}
        >
          {t.label}
          {t.count != null && <span className="text-xs text-[#8b9499]">{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

// แถวข้อมูล ชื่อ — ค่า (ต้นแบบ .attribute-line)
export function InfoLine({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2 border-b border-[#2b3033] py-1.5 text-[11px] last:border-0">
      <span className="text-[#c2c7c8]">{label}</span>
      <b className="truncate text-right text-[#d9dfdd]">{children}</b>
    </div>
  );
}
