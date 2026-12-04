import Link from "next/link";
import { talentFont } from "@/components/typefaces/talent";
import { ENTRY_STATUS, EVENT_STATUS } from "@/lib/talent-id/constants";

// ชุดดีไซน์ของ Talent ID (ต่อยอดจากต้นแบบ V9): พื้นดำ #08090a · การ์ดไล่เฉด · เส้นบาง · ทอง #f2c62e · ตัวหัวข้อ/ตัวเลข Chakra Petch
export const tf = talentFont.className;

// ตัวหนังสือไล่สีทอง
export const goldText = "bg-linear-to-br from-[#fff3b8] via-[#f2c62e] to-[#c48a06] bg-clip-text text-transparent";
// ตัวหนังสือเส้นขอบ (ลายน้ำตัวใหญ่)
export const outline = "text-transparent [-webkit-text-stroke:1.5px_rgb(242_198_46/0.22)]";

export const T = {
  card: "rounded-2xl border border-white/[0.07] bg-linear-to-b from-[#181c1e] to-[#121516] shadow-[inset_0_1px_0_rgb(255_255_255/0.05),0_20px_40px_-24px_rgb(0_0_0/0.8)]",
  card2: "rounded-xl border border-white/[0.06] bg-[#1d2224]",
  muted: "text-[#9aa2a7]",
  gold: "text-[#f2c62e]",
  btn: "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-linear-to-b from-[#ffd84a] to-[#e9b913] px-4 text-sm font-bold text-[#151515] shadow-[0_10px_30px_-10px_rgb(242_198_46/0.65),inset_0_1px_0_rgb(255_255_255/0.45)] transition-[filter,transform,box-shadow] hover:-translate-y-px hover:brightness-110 hover:shadow-[0_14px_36px_-10px_rgb(242_198_46/0.8),inset_0_1px_0_rgb(255_255_255/0.45)] active:translate-y-0 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40",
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
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="border-l-[3px] border-[#f2c62e] pl-4">
        <p className={`${tf} text-[11px] font-semibold uppercase tracking-[0.24em] text-[#f2c62e]`}>{eyebrow}</p>
        <h1 className={`${tf} mt-1 text-2xl font-bold tracking-tight sm:text-[2rem]`}>{title}</h1>
        {desc && <p className={`mt-1 text-sm ${T.muted}`}>{desc}</p>}
      </div>
      {action}
    </div>
  );
}

// หัวข้อส่วนแบบใหญ่ของหน้าสาธารณะ: เลขลำดับ · คำโปรย · หัวข้อ · ลายน้ำ
export function SectionHead({ index, eyebrow, title, desc, action }: { index: string; eyebrow: string; title: React.ReactNode; desc?: string; action?: React.ReactNode }) {
  return (
    <div className="relative mb-8 flex flex-wrap items-end justify-between gap-5 sm:mb-10">
      <div>
        <p className={`${tf} flex items-center gap-3 text-xs font-bold tracking-[0.28em] text-[#f2c62e]`}>
          <span className="text-white/40">{index}</span>
          <span className="h-px w-10 bg-[#f2c62e]/60" />
          {eyebrow}
        </p>
        <h2 className={`${tf} mt-3 text-3xl font-bold leading-[1.05] tracking-tight sm:text-5xl`}>{title}</h2>
        {desc && <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#a9b1b4] sm:text-base">{desc}</p>}
      </div>
      {action}
    </div>
  );
}

// ตราสัญลักษณ์ Talent ID (หกเหลี่ยมทอง)
export function Emblem({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <defs>
        <linearGradient id="tid-emblem" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff0a6" />
          <stop offset="0.45" stopColor="#f2c62e" />
          <stop offset="1" stopColor="#a56f00" />
        </linearGradient>
      </defs>
      <path d="M24 2 43 13v22L24 46 5 35V13Z" fill="url(#tid-emblem)" />
      <path d="M24 7.5 38.2 15.7v16.6L24 40.5 9.8 32.3V15.7Z" fill="#0b0c0d" />
      <text x="24" y="29.5" textAnchor="middle" className={tf} fontSize="12.5" fontWeight="700" fill="#f2c62e" letterSpacing="0.5">
        TID
      </text>
    </svg>
  );
}

export function Stat({ label, value, note, href, icon: Icon, accent = false }: { label: string; value: React.ReactNode; note?: string; href?: string; icon?: React.ComponentType<{ className?: string }>; accent?: boolean }) {
  const body = (
    <>
      <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-linear-to-r from-[#f2c62e] via-[#f2c62e]/40 to-transparent" />
      <div className="flex items-start justify-between gap-3">
        <p className={`text-xs font-medium ${accent ? "text-[#151515]/70" : T.muted}`}>{label}</p>
        {Icon && (
          <span className={`grid h-9 w-9 flex-none place-items-center rounded-lg ${accent ? "bg-black/10 text-[#151515]" : "bg-[#f2c62e]/10 text-[#f2c62e]"}`}>
            <Icon className="h-[18px] w-[18px]" />
          </span>
        )}
      </div>
      <p className={`${tf} mt-2 text-5xl font-bold leading-none tracking-tight`}>{value}</p>
      {note && <p className={`mt-3 text-[11px] font-medium ${accent ? "text-[#151515]/70" : "text-[#f2c62e]"}`}>{note}</p>}
    </>
  );
  const box = accent
    ? "relative block overflow-hidden rounded-2xl bg-linear-to-br from-[#ffd94d] to-[#e2ad0c] p-5 text-[#151515] shadow-[0_20px_40px_-20px_rgb(242_198_46/0.6)]"
    : `${T.card} relative block overflow-hidden p-5`;
  return href ? (
    <Link href={href} className={`${box} transition-transform duration-300 hover:-translate-y-1`}>
      {body}
    </Link>
  ) : (
    <div className={box}>{body}</div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className={`rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-6 py-12 text-center text-sm ${T.muted}`}>{children}</div>;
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
    <nav aria-label="แท็บ" className="no-scrollbar mb-6 flex gap-1 overflow-x-auto rounded-2xl border border-white/[0.06] bg-[#111415] p-1.5">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={`${base}?tab=${t.key}`}
          aria-current={t.key === active ? "page" : undefined}
          className={`flex flex-none items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${t.key === active ? "bg-[#f2c62e] text-[#151515] shadow-[0_8px_24px_-10px_rgb(242_198_46/0.7)]" : "text-[#9da5a8] hover:bg-white/[0.04] hover:text-white"}`}
        >
          {t.label}
          {t.count != null && <span className="rounded-full bg-black/30 px-1.5 text-[11px]">{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
