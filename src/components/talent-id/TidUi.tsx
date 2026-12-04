import Link from "next/link";
import { talentFont } from "@/components/typefaces/talent";
import { ENTRY_STATUS, EVENT_STATUS } from "@/lib/talent-id/constants";

// ชุดดีไซน์ของ Talent ID: พื้นขาวสบายตา · เทาเข้ม #23272b · เหลือง #f2c62e (พื้นปุ่ม/ป้าย) · ตัวอักษรเหลืองบนพื้นขาวใช้ #8a6200 ให้อ่านชัด
export const tf = talentFont.className;

// ตัวเน้นสีทองเข้ม (อ่านชัดบนพื้นขาว)
export const goldText = "text-[#8a6200]";
// ลายน้ำตัวใหญ่จางๆ บนพื้นขาว
export const outline = "text-transparent [-webkit-text-stroke:1.5px_rgb(35_39_43/0.07)]";

export const T = {
  page: "bg-[#f6f7f8] text-[#1f2328]",
  card: "rounded-2xl border border-[#e3e6ea] bg-white shadow-[0_1px_2px_rgb(16_24_40/0.04)]",
  card2: "rounded-xl border border-[#e3e6ea] bg-[#f6f7f8]",
  muted: "text-[#5b6470]",
  gold: "text-[#8a6200]",
  btn: "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#f2c62e] px-4 text-sm font-bold text-[#1f2328] transition-[background-color,transform] hover:bg-[#e6b800] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40",
  btn2: "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#d3d8de] bg-white px-4 text-sm font-semibold text-[#1f2328] transition-colors hover:bg-[#f3f4f6] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40",
  btnDark: "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#23272b] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#34393e] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40",
  btnGhost: "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#f0d77a] px-4 text-sm font-semibold text-[#8a6200] transition-colors hover:bg-[#fff6d6]",
  btnDanger: "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#fdecec] px-4 text-sm font-semibold text-[#b42318] transition-colors hover:bg-[#fbd5d5]",
  input:
    "w-full rounded-lg border border-[#d3d8de] bg-white px-3 py-2.5 text-sm text-[#1f2328] outline-none transition-colors placeholder:text-[#9aa1a9] focus:border-[#e6b800] focus:ring-2 focus:ring-[#f2c62e]/30",
  label: "mb-1.5 block text-xs font-medium text-[#4b535c]",
  th: "border-b border-[#e3e6ea] bg-[#f6f7f8] px-3 py-2.5 text-left text-[11px] font-bold uppercase tracking-wide text-[#5b6470]",
  td: "border-b border-[#eef0f2] px-3 py-3 align-middle text-sm",
};

const TONES: Record<string, string> = {
  gold: "bg-[#fff4cc] text-[#7a5600]",
  green: "bg-[#e6f6ec] text-[#1e7a46]",
  red: "bg-[#fdecec] text-[#b42318]",
  blue: "bg-[#e8f0fe] text-[#1d4ed8]",
  slate: "bg-[#f1f3f5] text-[#4b535c]",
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
      <div className="border-l-[3px] border-[#f2c62e] pl-4">
        <p className="text-xs font-semibold text-[#8a6200]">{eyebrow}</p>
        <h1 className={`${tf} mt-1 text-2xl font-bold tracking-tight sm:text-[1.75rem]`}>{title}</h1>
        {desc && <p className={`mt-1 text-sm ${T.muted}`}>{desc}</p>}
      </div>
      {action}
    </div>
  );
}

// หัวข้อส่วนของหน้าสาธารณะ / หน้าของนักกีฬา
export function SectionHead({ title, desc, action }: { title: React.ReactNode; desc?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className={`${tf} flex items-center gap-2.5 text-xl font-bold`}>
          <span aria-hidden className="h-5 w-1.5 rounded-full bg-[#f2c62e]" />
          {title}
        </h2>
        {desc && <p className={`mt-1 text-sm ${T.muted}`}>{desc}</p>}
      </div>
      {action}
    </div>
  );
}

// ตราสัญลักษณ์ Talent ID (หกเหลี่ยมเหลือง กลางเทาเข้ม)
export function Emblem({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <path d="M24 2 43 13v22L24 46 5 35V13Z" fill="#f2c62e" />
      <path d="M24 7.5 38.2 15.7v16.6L24 40.5 9.8 32.3V15.7Z" fill="#23272b" />
      <text x="24" y="29.5" textAnchor="middle" className={tf} fontSize="12.5" fontWeight="700" fill="#f2c62e" letterSpacing="0.5">
        TID
      </text>
    </svg>
  );
}

export function Stat({ label, value, note, href, icon: Icon, accent = false }: { label: string; value: React.ReactNode; note?: string; href?: string; icon?: React.ComponentType<{ className?: string }>; accent?: boolean }) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className={`text-xs font-medium ${accent ? "text-white/70" : T.muted}`}>{label}</p>
        {Icon && (
          <span className={`grid h-9 w-9 flex-none place-items-center rounded-lg ${accent ? "bg-[#f2c62e] text-[#23272b]" : "bg-[#fff4cc] text-[#8a6200]"}`}>
            <Icon className="h-[18px] w-[18px]" />
          </span>
        )}
      </div>
      <p className={`${tf} mt-2 text-4xl font-bold leading-none tracking-tight ${accent ? "text-[#f2c62e]" : ""}`}>{value}</p>
      {note && <p className={`mt-2 text-[11px] ${accent ? "text-white/60" : T.muted}`}>{note}</p>}
    </>
  );
  const box = accent ? "block rounded-2xl bg-[#23272b] p-5 text-white" : `${T.card} block p-5`;
  return href ? (
    <Link href={href} className={`${box} transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-md`}>
      {body}
    </Link>
  ) : (
    <div className={box}>{body}</div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className={`rounded-2xl border border-dashed border-[#d3d8de] bg-white px-6 py-10 text-center text-sm ${T.muted}`}>{children}</div>;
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
    <nav aria-label="แท็บ" className="no-scrollbar mb-5 flex gap-1 overflow-x-auto border-b border-[#e3e6ea]">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={`${base}?tab=${t.key}`}
          aria-current={t.key === active ? "page" : undefined}
          className={`-mb-px flex flex-none items-center gap-1.5 border-b-[3px] px-4 py-2.5 text-sm font-semibold transition-colors ${t.key === active ? "border-[#f2c62e] text-[#1f2328]" : "border-transparent text-[#5b6470] hover:text-[#1f2328]"}`}
        >
          {t.label}
          {t.count != null && <span className={`rounded-full px-1.5 text-[11px] ${t.key === active ? "bg-[#23272b] text-[#f2c62e]" : "bg-[#eef0f2] text-[#5b6470]"}`}>{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
