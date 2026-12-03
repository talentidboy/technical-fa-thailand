import Link from "next/link";
import Image from "next/image";
import { Trophy } from "lucide-react";
import { CountUp } from "@/components/changsuek/CsMotion";
import { CREST, Crumbs, CsShell, TeamTabs, h } from "@/components/changsuek/CsUi";
import fx from "@/components/changsuek/cs.module.css";
import { Marquee, Rv, Split, Tilt } from "@/components/fa-home/FaMotion";
import { CS_COACHES, CS_TEAMS, CS_UPDATED, type CsCoach } from "@/lib/changsuek";
import { faMeta } from "@/lib/fa-home";

export const metadata = faMeta({
  title: "ทำเนียบหัวหน้าผู้ฝึกสอนทีมชาติไทย — ช้างศึก",
  description: `หัวหน้าผู้ฝึกสอนทีมชาติไทยชุดใหญ่ทุกยุค ตั้งแต่ พ.ศ. 2499 จนถึงปัจจุบัน ${CS_COACHES.length} ยุค พร้อมภาพ สถิติ และผลงาน`,
  path: "/chang-suek/coaches",
  image: "/changsuek/crest.webp",
});

// ปี พ.ศ. ที่เริ่มคุมทีม (ตัวเลข 25xx ตัวแรกในช่วงเวลา) → จัดกลุ่มตามทศวรรษ
const startYear = (c: CsCoach) => Number(c.period.match(/25\d\d/)?.[0] ?? 0);
// ตัวอักษรแรกของชื่อ (ข้ามสระหน้า เ แ โ ใ ไ) ใช้แทนภาพของโค้ชที่ยังไม่มีภาพ
const initial = (name: string) => name.match(/[ก-ฮA-Za-z]/)?.[0] ?? "?";

// สถิติชนะ-เสมอ-แพ้เป็นแถบสี
function Record({ c }: { c: CsCoach }) {
  if (c.p == null || !c.p) return null;
  const w = c.w ?? 0;
  const d = c.d ?? 0;
  const l = c.l ?? 0;
  return (
    <div className="mt-3">
      <div className="flex h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden>
        <span className="bg-emerald-400" style={{ width: `${(w / c.p) * 100}%` }} />
        <span className="bg-slate-400" style={{ width: `${(d / c.p) * 100}%` }} />
        <span className="bg-[#FF4D63]" style={{ width: `${(l / c.p) * 100}%` }} />
      </div>
      <p className="mt-1.5 text-[11px] text-white/70">
        แข่ง {c.p} · ชนะ {w} เสมอ {d} แพ้ {l}
        {c.pct != null && <span className="font-semibold text-[#CDBB7E]"> · ชนะ {c.pct}%</span>}
      </p>
    </div>
  );
}

// การ์ดโค้ช: ภาพแนวตั้ง ขาวดำ → สีเมื่อชี้ · ยุคที่ · ช่วงเวลา · ชื่อ · สถิติ · ผลงาน (เลื่อนขึ้นเมื่อชี้)
function CoachCard({ c, era }: { c: CsCoach; era: number }) {
  return (
    <Tilt className="rounded-[1.5rem]">
      <article className="relative isolate flex aspect-4/5 flex-col justify-end overflow-hidden rounded-[1.5rem] bg-linear-to-b from-[#12294A] to-[#0A1829] p-4 ring-1 ring-white/10 transition-shadow duration-500 group-hover:ring-[#D21F3C]/60 sm:p-5">
        {c.photo ? (
          <Image src={c.photo.src} alt={c.name} fill sizes="(min-width: 1280px) 17rem, (min-width: 640px) 30vw, 50vw" className={`-z-20 object-cover object-top grayscale-[0.85] transition-[filter,transform] duration-700 ${fx.ease} group-hover:scale-105 group-hover:grayscale-0`} />
        ) : (
          <>
            <span aria-hidden className={`${h} absolute -right-2 top-6 -z-20 select-none text-[11rem] font-extrabold italic leading-none text-transparent [-webkit-text-stroke:2px_rgb(255_255_255/0.12)] transition-transform duration-700 ${fx.ease} group-hover:-translate-x-2`}>
              {initial(c.name)}
            </span>
            <Image src={CREST} alt="" aria-hidden width={487} height={640} className="absolute left-4 top-14 -z-20 w-12 opacity-20" />
          </>
        )}
        <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-[#050E1A] via-[#050E1A]/55 to-transparent" />
        <span className="absolute left-3 top-3 flex items-center gap-1.5">
          <span className={`${h} rounded-full bg-[#050E1A]/70 px-2.5 py-0.5 text-xs font-bold italic text-white backdrop-blur`}>#{String(era).padStart(2, "0")}</span>
          {c.honours.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#CDBB7E] px-2 py-0.5 text-[11px] font-bold text-[#050E1A]" title={`ผลงาน ${c.honours.length} รายการ`}>
              <Trophy className="h-3 w-3" aria-hidden />
              {c.honours.length}
            </span>
          )}
        </span>
        {c.country && <span className="absolute right-3 top-3 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white/85 backdrop-blur">{c.country}</span>}
        <p className="text-[11px] font-semibold text-[#CDBB7E]">{c.period}</p>
        <h3 className={`${h} mt-1 text-lg font-bold uppercase italic leading-tight sm:text-xl`}>{c.name}</h3>
        {c.nameEn && <p className="truncate text-[11px] text-white/55">{c.nameEn}</p>}
        <Record c={c} />
        {c.honours.length > 0 && (
          <ul className={`max-h-0 overflow-hidden text-[11px] leading-relaxed text-white/80 opacity-0 transition-[max-height,opacity,margin] duration-500 ${fx.ease} group-hover:mt-2 group-hover:max-h-28 group-hover:opacity-100`}>
            {c.honours.slice(0, 3).map((x) => (
              <li key={x} className="truncate">
                · {x}
              </li>
            ))}
          </ul>
        )}
      </article>
    </Tilt>
  );
}

// ทำเนียบหัวหน้าผู้ฝึกสอนทีมชาติไทยชุดใหญ่
// ส่วนบน: โค้ชคนปัจจุบัน ภาพใหญ่ + สถิตินับขึ้น · ตัวเลขรวม · แยกตามทศวรรษ (ป้ายทศวรรษตรึงซ้าย การ์ดภาพเปิดม่านขึ้นทีละใบ เอียงตามเมาส์)
export default function CoachesPage() {
  const now = CS_COACHES[CS_COACHES.length - 1];
  const eras = CS_COACHES.map((c, i) => ({ c, era: i + 1 })).slice(0, -1);
  const decades = [...new Set(eras.map(({ c }) => Math.floor(startYear(c) / 10) * 10))].sort((a, b) => b - a);
  const people = new Map<string, string | null>();
  for (const c of CS_COACHES) if (!people.get(c.name)) people.set(c.name, c.country);
  const thai = [...people.values()].filter((x) => x === "ไทย").length;
  const countries = new Set([...people.values()].filter(Boolean)).size;

  return (
    <CsShell>
      {/* ===== โค้ชคนปัจจุบัน ===== */}
      <section className="relative isolate overflow-hidden pb-16 pt-24 sm:pb-24">
        <div aria-hidden className="absolute inset-x-0 top-28 -z-10 opacity-[0.07]">
          <Marquee duration={60}>
            {["Head Coaches", "ทำเนียบโค้ช", "Since 1956", "ช้างศึก"].map((w) => (
              <span key={w} className={`${h} px-8 text-[9rem] font-extrabold uppercase italic leading-none text-transparent [-webkit-text-stroke:2px_#fff]`}>
                {w}
              </span>
            ))}
          </Marquee>
        </div>
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Crumbs items={[{ href: "/", label: "หน้าแรก" }, { href: "/chang-suek", label: "ช้างศึก" }, { label: "ทำเนียบโค้ช" }]} />
          <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-14">
            <div className="relative mx-auto w-full max-w-sm lg:col-span-5 lg:max-w-none">
              <span aria-hidden className="absolute -inset-6 -z-10 rounded-[3rem] bg-[radial-gradient(closest-side,rgb(210_31_60/0.45),transparent)]" />
              <div className={`${fx.rise} group relative aspect-4/5 overflow-hidden rounded-[2.25rem] bg-linear-to-b from-[#12294A] to-[#0A1829] ring-1 ring-white/15`}>
                {now.photo && <Image src={now.photo.src} alt={now.name} fill priority sizes="(min-width: 1024px) 30rem, 24rem" className={`object-cover object-top ${fx.kenburns}`} />}
                <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-[#050E1A] to-transparent" />
                <span className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full bg-[#D21F3C] px-3.5 py-1.5 text-xs font-bold">
                  <span className="relative flex h-2 w-2">
                    <span className={`${fx.ping} absolute inset-0 rounded-full bg-white`} />
                    <span className="relative h-2 w-2 rounded-full bg-white" />
                  </span>
                  คนปัจจุบัน
                </span>
                <p className="absolute inset-x-5 bottom-5 text-sm font-semibold text-[#CDBB7E]">{now.period}</p>
              </div>
              <Image src={CREST} alt="" aria-hidden width={487} height={640} className={`${fx.float} absolute -bottom-8 -right-4 w-24 drop-shadow-2xl sm:w-28`} />
            </div>
            <div className="lg:col-span-7">
              <p className={`${fx.rise} flex items-center gap-3 text-sm font-semibold text-[#CDBB7E]`}>
                <span aria-hidden className="h-4 w-1 rounded-full bg-[#D21F3C]" />
                ทำเนียบหัวหน้าผู้ฝึกสอนทีมชาติไทย · ยุคที่ {CS_COACHES.length}
              </p>
              <h1 className={`${h} mt-4 text-5xl font-extrabold uppercase italic leading-[0.95] tracking-tight sm:text-7xl`}>
                <span className={`${fx.rise} block`} style={{ animationDelay: "80ms" }}>
                  {now.name.split(" ")[0]}
                </span>
                <span className={`${fx.rise} block text-[#D21F3C]`} style={{ animationDelay: "160ms" }}>
                  {now.name.split(" ").slice(1).join(" ")}
                </span>
              </h1>
              <p className={`${fx.rise} mt-4 text-white/65`} style={{ animationDelay: "220ms" }}>
                {[now.nameEn, now.country].filter(Boolean).join(" · ")}
              </p>
              {now.p != null && (
                <dl className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-5">
                  {[
                    ["แข่ง", now.p, ""],
                    ["ชนะ", now.w, "text-emerald-400"],
                    ["เสมอ", now.d, ""],
                    ["แพ้", now.l, "text-[#FF5A6E]"],
                    ["อัตราชนะ", now.pct, "text-[#CDBB7E]"],
                  ].map(([k, v, c], i) => (
                    <Rv key={k as string} delay={i * 80}>
                      <div className="flex h-full flex-col-reverse rounded-2xl bg-white/[0.05] p-4 ring-1 ring-white/10">
                        <dt className="mt-1 text-xs text-white/55">{k}</dt>
                        <dd className={`${h} text-4xl font-extrabold italic leading-none ${c}`}>{v != null ? <CountUp to={v as number} decimals={k === "อัตราชนะ" ? 1 : 0} suffix={k === "อัตราชนะ" ? "%" : ""} /> : "–"}</dd>
                      </div>
                    </Rv>
                  ))}
                </dl>
              )}
              {now.honours.length > 0 && (
                <ul className="mt-6 grid gap-2 sm:grid-cols-2">
                  {now.honours.map((x, i) => (
                    <li key={x}>
                      <Rv v="left" delay={300 + i * 80} className="h-full">
                        <span className="flex h-full items-start gap-2.5 rounded-xl bg-[#CDBB7E]/10 px-3.5 py-2.5 text-sm text-white/85 ring-1 ring-[#CDBB7E]/25">
                          <Trophy className="mt-0.5 h-4 w-4 flex-none text-[#CDBB7E]" aria-hidden />
                          {x}
                        </span>
                      </Rv>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-16 px-4 sm:px-6">
        {/* ===== ตัวเลขรวม ===== */}
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[1.75rem] bg-white/10 ring-1 ring-white/10 lg:grid-cols-4">
          {[
            { k: "ยุคของหัวหน้าผู้ฝึกสอน", v: CS_COACHES.length },
            { k: "โค้ชชาวไทย (คน)", v: thai },
            { k: "โค้ชต่างชาติ (คน)", v: people.size - thai },
            { k: "สัญชาติ", v: countries },
          ].map((s, i) => (
            <Rv key={s.k} delay={i * 90} className="bg-[#050E1A]">
              <div className="flex h-full flex-col-reverse p-6 sm:p-8">
                <dt className="mt-2 text-sm text-white/60">{s.k}</dt>
                <dd className={`${h} text-6xl font-extrabold italic leading-none text-white sm:text-7xl`}>
                  <CountUp to={s.v} />
                </dd>
              </div>
            </Rv>
          ))}
        </dl>

        <TeamTabs teams={CS_TEAMS} active="coaches" />

        {/* ===== ทุกยุค แยกตามทศวรรษ (ล่าสุดก่อน) ===== */}
        <div>
          <Split text="ทุกยุคของช้างศึก" className={`${h} text-4xl font-extrabold uppercase italic leading-none sm:text-6xl`} />
          <p className="mt-3 text-white/60">ตั้งแต่ยุคแรก พ.ศ. 2499 · ชี้ที่การ์ดเพื่อดูผลงาน</p>
        </div>
        {decades.map((d) => {
          const list = eras.filter(({ c }) => Math.floor(startYear(c) / 10) * 10 === d).reverse();
          return (
            <section key={d} className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
              <div className="lg:sticky lg:top-28 lg:self-start">
                <p className="text-sm font-semibold text-[#CDBB7E]">ทศวรรษ</p>
                <p className={`${h} text-6xl font-extrabold italic leading-none text-transparent [-webkit-text-stroke:2px_rgb(255_255_255/0.85)] lg:text-7xl`}>{d}</p>
                <p className="mt-2 text-sm text-white/55">{list.length} ยุค</p>
                <span aria-hidden className="mt-4 hidden h-1 w-16 rounded-full bg-linear-to-r from-[#D21F3C] to-[#CDBB7E] lg:block" />
              </div>
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                {list.map(({ c, era }, k) => (
                  <li key={c.name + c.period}>
                    <Rv v="clip" delay={(k % 4) * 90}>
                      <CoachCard c={c} era={era} />
                    </Rv>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        <p className="text-xs leading-relaxed text-white/45">
          ข้อมูล ณ {CS_UPDATED} · ช่วงเวลา สถิติ และผลงานอ้างอิง Wikipedia ภาษาไทย (ยุคแรกๆ ไม่มีบันทึกสถิติในต้นฉบับ) · ภาพบางส่วนจาก Wikimedia Commons:{" "}
          <Link href="/chang-suek/credits" className="font-semibold text-white/80 hover:text-white hover:underline">
            เครดิตภาพ
          </Link>
        </p>
      </div>
    </CsShell>
  );
}
