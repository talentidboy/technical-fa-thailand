import Link from "next/link";
import { talentFont } from "@/components/typefaces/talent";
import { ENTRY_STATUS, EVENT_STATUS } from "@/lib/talent-id/constants";

// ชุดดีไซน์ของ Talent ID (ตามต้นแบบ V9): พื้นดำ #0d0f10 · การ์ด #171a1c · เส้น #343a3e · ทอง #f2c62e · ตัวหัวข้อ/ตัวเลข Chakra Petch
export const tf = talentFont.className;

export const T = {
  card: "rounded-2xl border border-[#343a3e] bg-[#171a1c]",
  card2: "rounded-xl border border-[#30363a] bg-[#202427]",
  muted: "text-[#9aa2a7]",
  gold: "text-[#f2c62e]",
  btn: "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#f2c62e] px-4 text-sm font-bold text-[#171717] transition-[background-color,transform] hover:bg-[#ffda4e] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40",
  btn2: "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#42494e] bg-[#292f33] px-4 text-sm font-semibold text-[#edf0ef] transition-colors hover:bg-[#343b40] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40",
  btnGhost: "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#6b5a1e] px-4 text-sm font-semibold text-[#f2c62e] transition-colors hover:bg-[#2c2716]",
  btnDanger: "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#47282b] px-4 text-sm font-semibold text-[#ffc0c0] transition-colors hover:bg-[#5a2f33]",
  input:
    "w-full rounded-lg border border-[#3c4449] bg-[#101314] px-3 py-2.5 text-sm text-[#f5f5f1] outline-none transition-colors placeholder:text-[#5f686d] focus:border-[#f2c62e] [color-scheme:dark]",
  label: "mb-1.5 block text-xs font-medium text-[#9aa2a7]",
  th: "border-b border-[#343a3e] px-3 py-3 text-left text-[11px] font-bold uppercase tracking-wide text-[#9aa2a7]",
  td: "border-b border-[#2b3033] px-3 py-3 align-middle text-sm",
};

const TONES: Record<string, string> = {
  gold: "bg-[#39331f] text-[#f2c62e]",
  green: "bg-[#1c382b] text-[#67d39b]",
  red: "bg-[#422629] text-[#ffaaaa]",
  blue: "bg-[#1d3048] text-[#8ebcff]",
  slate: "bg-[#2a3034] text-[#b7bec1]",
};
export function Pill({ tone = "gold", children, className = "" }: { tone?: string; children: React.ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${TONES[tone] ?? TONES.gold} ${className}`}>{children}</span>;
}
export const EventStatusPill = ({ status }: { status: string }) => {
  const s = EVENT_STATUS[status as keyof typeof EVENT_STATUS];
  return <Pill tone={s?.tone ?? "slate"}>{s?.label ?? status}</Pill>;
};
export const EntryStatusPill = ({ status }: { status: string }) => {
  const s = ENTRY_STATUS[status as keyof typeof ENTRY_STATUS];
  return <Pill tone={s?.tone ?? "slate"}>{s?.label ?? status}</Pill>;
};

export function PageHead({ eyebrow, title, desc, action }: { eyebrow: string; title: string; desc?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className={`${tf} text-[11px] font-semibold uppercase tracking-[0.2em] text-[#f2c62e]`}>{eyebrow}</p>
        <h1 className={`${tf} mt-1 text-2xl font-bold sm:text-3xl`}>{title}</h1>
        {desc && <p className={`mt-1 text-sm ${T.muted}`}>{desc}</p>}
      </div>
      {action}
    </div>
  );
}

export function Stat({ label, value, note, href }: { label: string; value: React.ReactNode; note?: string; href?: string }) {
  const body = (
    <>
      <p className={`text-xs ${T.muted}`}>{label}</p>
      <p className={`${tf} mt-1 text-4xl font-bold leading-none`}>{value}</p>
      {note && <p className="mt-2 text-[11px] text-[#f2c62e]">{note}</p>}
    </>
  );
  return href ? (
    <Link href={href} className={`${T.card} block p-5 transition-colors hover:border-[#6b5a1e]`}>
      {body}
    </Link>
  ) : (
    <div className={`${T.card} p-5`}>{body}</div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className={`rounded-xl border border-dashed border-[#343a3e] px-6 py-10 text-center text-sm ${T.muted}`}>{children}</div>;
}

export function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className={T.label}>{label}</span>
      {children}
    </label>
  );
}

// แท็บของหน้า (ลิงก์ ?tab=)
export function Tabs({ tabs, active, base }: { tabs: { key: string; label: string; count?: number }[]; active: string; base: string }) {
  return (
    <nav aria-label="แท็บ" className="mb-5 flex gap-1.5 overflow-x-auto border-b border-[#343a3e] pb-2">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={`${base}?tab=${t.key}`}
          aria-current={t.key === active ? "page" : undefined}
          className={`flex flex-none items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${t.key === active ? "bg-[#3a321b] text-[#f2c62e]" : "text-[#9da5a8] hover:bg-[#1f2427] hover:text-white"}`}
        >
          {t.label}
          {t.count != null && <span className="rounded-full bg-black/30 px-1.5 text-[11px]">{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
