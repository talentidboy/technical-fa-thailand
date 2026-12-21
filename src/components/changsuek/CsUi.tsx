import Link from "next/link";
import Image from "next/image";
import { UserRound } from "lucide-react";
import { display } from "@/components/typefaces/federation";
import type { CsFixture, CsPerson, CsPlayer, CsTeam } from "@/lib/changsuek";
import fx from "./cs.module.css";
import { PlayerPop } from "./PlayerPop";
import { thaiTrack } from "@/lib/thai-tracking";

// ชิ้นส่วนหน้า "ฟุตบอลทีมชาติไทย" (เดิมชื่อช้างศึก) — โทนมืดแบบเว็บสโมสร: พื้นกรมท่าเกือบดำ · แดงจากตราช้างศึก · ทอง · ตัวหนาเอียงตัวพิมพ์ใหญ่ · เลขเสื้อตัวโต
export const h = display.className;
export const CREST = "/changsuek/crest.webp";
export const BG = "#050E1A";
export const POS_LABEL: Record<string, string> = { GK: "ผู้รักษาประตู", DF: "กองหลัง", MF: "กองกลาง", FW: "กองหน้า" };
export const POS_SHORT: Record<string, string> = { GK: "GK", DF: "DF", MF: "MF", FW: "FW" };
export const POS_ORDER = ["GK", "DF", "MF", "FW", null] as const;

const TZ = { timeZone: "Asia/Bangkok" } as const;
export const thDate = (iso: string | null, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  iso ? new Date(`${iso}T12:00:00+07:00`).toLocaleDateString("th-TH", { ...TZ, ...opts }) : "รอกำหนดวัน";
export const age = (dob: string | null) => {
  if (!dob) return null;
  const d = new Date(`${dob}T00:00:00+07:00`);
  const now = new Date();
  let a = now.getFullYear() - d.getFullYear();
  if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) a--;
  return a;
};
export const headCoach = (t: CsTeam) => t.staff.find((r) => /หัวหน้าผู้ฝึกสอน/.test(r.role))?.people[0] ?? null;
export const isThai = (s: string) => s === "ไทย";

// เนื้อหาหน้า (พื้นมืดมาจาก layout ของฟุตบอลทีมชาติไทย)
export function CsShell({ children }: { children: React.ReactNode }) {
  return <div className="relative overflow-x-clip text-white">{children}</div>;
}
// ข่าวทีมชาติเปิดอ่านในเว็บฟุตบอลทีมชาติไทยเอง (หัวเว็บ/ท้ายเว็บของทีมชาติ)
export const csNewsHref = (id: string) => `/thailand-national-team/news/${id}`;

// หัวข้อส่วน: แถบแดง + ข้อความนำ + ชื่อหัวข้อ (ตัวตั้ง เว้นบรรทัดโปร่ง ไม่มีอะไรซ้อนด้านหลัง)
export function CsTitle({ eyebrow, title, action }: { eyebrow: string; title: string; action?: React.ReactNode }) {
  return (
    <div className="relative flex flex-wrap items-end justify-between gap-4">
      <div className="relative">
        <p className={`flex items-center gap-3 text-xs font-semibold uppercase ${thaiTrack(eyebrow, "tracking-[0.2em]")} text-[#CDBB7E]`}>
          <span aria-hidden className="h-4 w-1 rounded-full bg-[#D21F3C]" />
          {eyebrow}
        </p>
        <h2 className={`${h} mt-3 text-[1.75rem] font-semibold uppercase leading-snug sm:text-[2.5rem]`}>{title}</h2>
      </div>
      {action && <div className="relative">{action}</div>}
    </div>
  );
}

// ตราทีม: ไทย = ตราทีมชาติไทย · ทีมอื่น = วงกลมอักษรย่อ
export function TeamBadge({ name, size = 48 }: { name: string; size?: number }) {
  if (isThai(name)) return <Image src={CREST} alt="ไทย" width={Math.round(size * 0.76)} height={size} className="drop-shadow-lg" style={{ width: size * 0.76, height: size }} />;
  return (
    <span className={`${h} flex flex-none items-center justify-center rounded-full bg-white/10 font-semibold text-white/80 ring-1 ring-white/15`} style={{ width: size, height: size, fontSize: size * 0.34 }}>
      {name.replace(/[^ก-๙A-Za-z]/g, "").slice(0, 2)}
    </span>
  );
}

const RESULT = { W: "bg-emerald-500 text-white", D: "bg-slate-500 text-white", L: "bg-[#D21F3C] text-white" } as const;
const RESULT_TH = { W: "ชนะ", D: "เสมอ", L: "แพ้" } as const;

// การ์ดนัดใหญ่ (นัดถัดไป / ผลล่าสุด) แบบเว็บสโมสร
export function MatchCard({ f, kind, team }: { f: CsFixture; kind: "next" | "last"; team?: string }) {
  const main = f.score ? f.score.split(" (")[0] : null;
  const extra = f.score && f.score.includes("(") ? f.score.slice(f.score.indexOf("(")) : null;
  return (
    <div className={`${fx.shine} group relative overflow-hidden rounded-[1.75rem] bg-linear-to-br from-[#0F2440] to-[#0A1829] p-7 ring-1 ring-white/10 sm:p-9`}>
      <div className="flex items-center justify-between gap-3">
        <p className={`${h} text-sm font-semibold uppercase tracking-wide`}>
          <span className={kind === "next" ? "text-[#CDBB7E]" : "text-white"}>{kind === "next" ? "นัดถัดไป" : "ผลล่าสุด"}</span>
          {team && <span className="text-white/50"> · {team}</span>}
        </p>
        <p className="truncate text-right text-xs text-white/55">{f.comp}</p>
      </div>
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        <div className="flex flex-col items-center gap-2 text-center">
          <TeamBadge name={f.home} size={56} />
          <span className={`${h} truncate text-sm font-semibold uppercase ${isThai(f.home) ? "text-white" : "text-white/75"}`}>{f.home}</span>
        </div>
        <div className="text-center">
          {main ? (
            <span title={f.result ? RESULT_TH[f.result] : undefined} className={`${h} block text-5xl font-semibold tabular-nums sm:text-6xl`}>
              {main.replace("–", " – ")}
            </span>
          ) : (
            <span className={`${h} block text-4xl font-semibold text-white/25 sm:text-5xl`}>VS</span>
          )}
          {f.result && <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${RESULT[f.result]}`}>{RESULT_TH[f.result]}</span>}
        </div>
        <div className="flex flex-col items-center gap-2 text-center">
          <TeamBadge name={f.away} size={56} />
          <span className={`${h} truncate text-sm font-semibold uppercase ${isThai(f.away) ? "text-white" : "text-white/75"}`}>{f.away}</span>
        </div>
      </div>
      <p className="mt-8 text-center text-xs leading-relaxed text-white/55">
        {thDate(f.date, { weekday: "short", day: "numeric", month: "long", year: "numeric" })}
        {extra && ` · ${extra}`}
        {(f.venue || f.city) && ` · ${[f.venue, f.city].filter(Boolean).join(", ")}`}
      </p>
    </div>
  );
}

// แถวโปรแกรม/ผล (รายการยาว) — มือถือ: วันที่ย้ายขึ้นบรรทัดบนคู่กับรายการ ให้ชื่อทีมได้ความกว้างเต็มแถว
export function FixtureRow({ f, team }: { f: CsFixture; team?: string }) {
  const main = f.score ? f.score.split(" (")[0] : null;
  return (
    <li className="group grid grid-cols-1 items-center gap-4 rounded-2xl bg-white/[0.04] px-5 py-6 ring-1 ring-white/[0.07] transition-colors duration-200 hover:bg-white/[0.08] sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:px-7">
      <div className="hidden sm:block">
        <p className={`${h} text-2xl font-semibold leading-none`}>{f.date ? thDate(f.date, { day: "numeric" }) : "—"}</p>
        <p className="mt-1 text-xs uppercase text-white/55">{f.date ? thDate(f.date, { month: "short", year: "2-digit" }) : "รอกำหนด"}</p>
      </div>
      <div className="min-w-0">
        <p className="flex min-w-0 items-center gap-2 text-sm text-[#CDBB7E] sm:text-xs">
          <span className={`${h} flex-none font-semibold text-white sm:hidden`}>{f.date ? thDate(f.date, { day: "numeric", month: "short", year: "2-digit" }) : "รอกำหนด"}</span>
          {team && <span className="flex-none rounded-full bg-white/10 px-2 py-0.5 text-white/80">{team}</span>}
          <span className="truncate">{f.comp}</span>
        </p>
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5 sm:mt-3 sm:gap-3">
          <span className={`flex min-w-0 items-center justify-end gap-2 text-right font-semibold leading-snug ${isThai(f.home) ? "text-white" : "text-white/75"}`}>
            <span className="line-clamp-2 sm:truncate">{f.home}</span>
            <TeamBadge name={f.home} size={26} />
          </span>
          {main ? (
            <span title={f.result ? RESULT_TH[f.result] : undefined} className={`${h} whitespace-nowrap rounded-lg px-3 py-1 text-base font-semibold tabular-nums ${f.result ? RESULT[f.result] : "bg-white text-[#050E1A]"}`}>
              {main}
            </span>
          ) : (
            <span className={`${h} rounded-lg bg-white/10 px-3 py-1 text-sm font-semibold text-white/60`}>VS</span>
          )}
          <span className={`flex min-w-0 items-center gap-2 font-semibold leading-snug ${isThai(f.away) ? "text-white" : "text-white/75"}`}>
            <TeamBadge name={f.away} size={26} />
            <span className="line-clamp-2 sm:truncate">{f.away}</span>
          </span>
        </div>
        <p className="mt-3 text-center text-xs leading-snug text-white/50 sm:hidden">
          {f.score && f.score.includes("(") && <span className="block text-white/70">{f.score.slice(f.score.indexOf("("))}</span>}
          {[f.venue, f.city].filter(Boolean).join(" · ")}
        </p>
      </div>
      <p className="hidden max-w-48 text-right text-xs leading-snug text-white/45 sm:block">
        {f.score && f.score.includes("(") && <span className="block text-white/70">{f.score.slice(f.score.indexOf("("))}</span>}
        {[f.venue, f.city].filter(Boolean).join(" · ")}
      </p>
    </li>
  );
}

// การ์ดนักเตะ: แบบเดียวกันทุกทีม (กรอบแดง · ภาพไดคัดโผล่ออกนอกกรอบ · ไม่มีภาพ = เงาคน) — ดู PlayerPop
export function PlayerCard({ p, sizes = "(min-width: 1024px) 16rem, 45vw" }: { p: CsPlayer; sizes?: string }) {
  return <PlayerPop p={p} sizes={sizes} age={age(p.dob)} posLabel={p.pos ? POS_LABEL[p.pos] : "ไม่ระบุตำแหน่ง"} font={h} />;
}

// การ์ดทีมงาน: รูปทรงเดียวกับกรอบการ์ดนักเตะ แต่เป็นสีกรมท่า · ตำแหน่ง/ชื่ออยู่ใต้กรอบ · ไม่มีภาพ = เงาคน + ตรา
export function StaffCard({ p, role }: { p: CsPerson; role: string }) {
  return (
    <article className="group h-full">
      <div className="relative aspect-[40/41] overflow-hidden rounded-[1.75rem] bg-[radial-gradient(ellipse_at_50%_8%,#2c5694_0%,#173867_40%,#0c2244_78%,#081830_100%)] shadow-[0_24px_50px_-26px_rgb(0_0_0/0.85)] ring-1 ring-white/15">
        <span aria-hidden className="absolute inset-0 bg-[repeating-linear-gradient(120deg,transparent_0_18px,rgb(255_255_255/0.04)_18px_19px)]" />
        {p.photo ? (
          <Image src={p.photo.src} alt={p.name} fill sizes="(min-width: 1024px) 13rem, 40vw" className={`object-cover object-top transition-transform duration-700 ${fx.ease} group-hover:scale-[1.04] motion-reduce:transition-none`} />
        ) : (
          <>
            <Image src={CREST} alt="" aria-hidden width={110} height={145} className="absolute left-4 top-4 w-8 opacity-80" />
            <UserRound aria-hidden className="absolute -bottom-[8%] left-1/2 h-[78%] w-[78%] -translate-x-1/2 text-white/25" strokeWidth={1.1} />
          </>
        )}
      </div>
      <div className="mt-4 px-1">
        <p className="text-[11px] font-semibold text-[#CDBB7E]">{role}</p>
        <p className={`${h} mt-0.5 text-base font-semibold uppercase leading-snug`}>{p.name}</p>
      </div>
    </article>
  );
}

// แถบเลือกทีม
export function TeamTabs({ teams, active }: { teams: CsTeam[]; active?: string }) {
  const cls = "min-h-10 flex-none whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-150 ring-1 ring-white/10 text-white/60 hover:text-white hover:bg-white/10 aria-[current=page]:bg-[#D21F3C] aria-[current=page]:text-white aria-[current=page]:ring-[#D21F3C]";
  return (
    <nav aria-label="เลือกทีม" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:-mx-6 sm:px-6">
      <Link href="/thailand-national-team" aria-current={!active ? "page" : undefined} className={cls}>
        ภาพรวม
      </Link>
      {teams.map((t) => (
        <Link key={t.slug} href={`/thailand-national-team/${t.slug}`} aria-current={active === t.slug ? "page" : undefined} className={cls}>
          {t.short}
        </Link>
      ))}
      <Link href="/thailand-national-team/coaches" aria-current={active === "coaches" ? "page" : undefined} className={cls}>
        ทำเนียบโค้ช
      </Link>
    </nav>
  );
}

// เส้นทาง (breadcrumb) บนพื้นมืด
export function Crumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="เส้นทาง" className="flex flex-wrap items-center gap-2 text-xs text-white/55">
      {items.map((c, i) => (
        <span key={c.label} className="flex items-center gap-2">
          {i > 0 && <span aria-hidden>/</span>}
          {c.href ? (
            <Link href={c.href} className="rounded-full bg-white/10 px-3 py-1 transition-colors hover:bg-white/20 hover:text-white">
              {c.label}
            </Link>
          ) : (
            <span className="font-medium text-white">{c.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

// ผลงานล่าสุด (W/D/L) จากตารางแข่ง — ใหม่สุดอยู่ขวา
export const formOf = (t: CsTeam, n = 5) =>
  t.fixtures
    .filter((f) => f.result)
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""))
    .slice(-n)
    .map((f) => f.result!) as ("W" | "D" | "L")[];
export const nextOf = (t: CsTeam, today: string) => t.fixtures.filter((f) => !f.score && (!f.date || f.date >= today)).sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"));
export const resultsOf = (t: CsTeam) => t.fixtures.filter((f) => f.score).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
