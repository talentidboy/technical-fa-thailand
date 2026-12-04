import Link from "next/link";
import Image from "next/image";
import { ChevronDown, Trophy } from "lucide-react";
import { CountUp } from "@/components/changsuek/CsMotion";
import { Embers, Floodlights, Marquee, PitchLines } from "@/components/changsuek/CsArt";
import { Crumbs, CsShell, h } from "@/components/changsuek/CsUi";
import fx from "@/components/changsuek/cs.module.css";
import { Rv, Split } from "@/components/fa-home/FaMotion";
import { CS_COACHES, CS_UPDATED, type CsCoach } from "@/lib/changsuek";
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

// สถิติชนะ-เสมอ-แพ้เป็นแถบสี + อัตราชนะ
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
      <p className="mt-2 text-sm text-white/65">
        {c.pct != null && <span className="font-semibold text-white">ชนะ {c.pct}% · </span>}
        {c.p} นัด
      </p>
    </div>
  );
}

// การ์ดโค้ช: ภาพสีเต็มใบ ไม่มีอะไรทับ · ข้อความอยู่ใต้ภาพ · ผลงานกดเปิดดู (ใช้ได้ทั้งนิ้วและเมาส์)
function CoachCard({ c, era }: { c: CsCoach; era: number }) {
  const record = c.p ? `ชนะ ${c.w ?? 0} · เสมอ ${c.d ?? 0} · แพ้ ${c.l ?? 0}` : null;
  return (
    <article className="group">
      <div className="relative aspect-4/5 overflow-hidden rounded-2xl bg-linear-to-b from-[#12294A] to-[#0A1829] sm:rounded-3xl">
        {c.photo ? (
          <Image src={c.photo.src} alt={c.name} fill sizes="(min-width: 1280px) 17rem, (min-width: 640px) 30vw, 50vw" className={`object-cover object-top transition-transform duration-700 ${fx.ease} group-hover:scale-105`} />
        ) : (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-3">
            <span aria-hidden className={`${h} flex h-20 w-20 items-center justify-center rounded-full bg-white/[0.07] text-4xl font-semibold text-white/65`}>
              {initial(c.name)}
            </span>
            <span className="text-xs text-white/40">ยังไม่มีภาพ</span>
          </span>
        )}
      </div>
      <p className="mt-3 text-xs font-medium text-[#CDBB7E] sm:mt-4">
        ยุคที่ {era}
        {c.country && ` · ${c.country}`}
      </p>
      <h3 className={`${h} mt-1 text-base font-semibold leading-snug sm:text-lg`}>{c.name}</h3>
      {c.nameEn && <p className="mt-0.5 hidden truncate text-xs text-white/40 sm:block">{c.nameEn}</p>}
      <p className="mt-1.5 text-sm leading-snug text-white/55">{c.period}</p>
      <Record c={c} />
      {(c.honours.length > 0 || record) && (
        <details className="mt-1 [&[open]_svg.chev]:rotate-180">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-white/80 hover:text-white [&::-webkit-details-marker]:hidden">
            {c.honours.length > 0 ? (
              <>
                <Trophy className="h-4 w-4 flex-none text-[#CDBB7E]" aria-hidden />
                ผลงาน {c.honours.length}
              </>
            ) : (
              "ดูสถิติ"
            )}
            <ChevronDown className={`chev h-4 w-4 flex-none text-white/50 transition-transform duration-300 ${fx.ease}`} aria-hidden />
          </summary>
          <div className="space-y-2 border-t border-white/10 pt-3 text-sm leading-relaxed text-white/70">
            {record && <p>{record}</p>}
            {c.honours.length > 0 && (
              <ul className="space-y-1.5">
                {c.honours.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            )}
          </div>
        </details>
      )}
    </article>
  );
}

// ทำเนียบหัวหน้าผู้ฝึกสอนทีมชาติไทยชุดใหญ่
// ส่วนบน: โค้ชคนปัจจุบัน ภาพใหญ่ + สถิตินับขึ้น · ตัวเลขรวม · แยกตามทศวรรษ (ป้ายทศวรรษตรึงซ้าย การ์ดภาพสีข้อความใต้ภาพ)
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
        <div aria-hidden className="absolute inset-0 -z-20 bg-[radial-gradient(110%_80%_at_20%_0%,#1b4178_0%,#050E1A_70%)] [mask-image:linear-gradient(to_bottom,black_70%,transparent)]">
          <PitchLines className="absolute inset-x-0 bottom-0 h-[80%] w-full text-white/[0.1] [transform:perspective(900px)_rotateX(50deg)_scale(1.3)]" />
          <Floodlights />
          <Embers count={14} />
        </div>
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Crumbs items={[{ href: "/", label: "หน้าแรก" }, { href: "/chang-suek", label: "ช้างศึก" }, { label: "ทำเนียบโค้ช" }]} />
          <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-14">
            <div className="relative mx-auto w-full max-w-sm lg:col-span-5 lg:max-w-none">
              <span aria-hidden className="absolute -inset-8 -z-10 rounded-[3rem] bg-[radial-gradient(closest-side,rgb(210_31_60/0.45),transparent)]" />
              <span aria-hidden className="absolute inset-0 -z-10 translate-x-3 translate-y-3 -rotate-3 rounded-[2.25rem] bg-[#D21F3C] sm:translate-x-5 sm:translate-y-5" />
              <span aria-hidden className="absolute inset-0 -z-10 -translate-x-3 -translate-y-3 rotate-2 rounded-[2.25rem] border border-[#CDBB7E]/60 sm:-translate-x-5 sm:-translate-y-5" />
              <div className={`${fx.rise} group relative aspect-4/5 overflow-hidden rounded-[2.25rem] bg-linear-to-b from-[#12294A] to-[#0A1829] ring-1 ring-white/15`}>
                {now.photo && <Image src={now.photo.src} alt={now.name} fill priority sizes="(min-width: 1024px) 30rem, 24rem" className={`object-cover object-top ${fx.kenburns}`} />}
              </div>
            </div>
            <div className="lg:col-span-7">
              <p className={`${fx.rise} flex items-center gap-3 text-sm font-semibold text-[#CDBB7E]`}>
                <span aria-hidden className="h-4 w-1 rounded-full bg-[#D21F3C]" />
                ทำเนียบหัวหน้าผู้ฝึกสอนทีมชาติไทย
              </p>
              <p className={`${fx.rise} mt-6 inline-flex items-center gap-2 rounded-full bg-[#D21F3C] px-3.5 py-1.5 text-xs font-bold`}>
                <span className="relative flex h-2 w-2">
                  <span className={`${fx.ping} absolute inset-0 rounded-full bg-white`} />
                  <span className="relative h-2 w-2 rounded-full bg-white" />
                </span>
                คนปัจจุบัน · ยุคที่ {CS_COACHES.length}
              </p>
              <h1 className={`${h} mt-4 text-5xl font-semibold uppercase leading-snug sm:text-7xl`}>
                <span className={`${fx.unmask} block`} style={{ animationDelay: "80ms" }}>
                  {now.name.split(" ")[0]}
                </span>
                <span className={`${fx.unmask} block`} style={{ animationDelay: "180ms" }}>
                  <span className={fx.gold}>{now.name.split(" ").slice(1).join(" ")}</span>
                </span>
              </h1>
              <p className={`${fx.rise} mt-4 text-white/65`} style={{ animationDelay: "220ms" }}>
                {[now.nameEn, now.country, now.period].filter(Boolean).join(" · ")}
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
                        <dd className={`${h} text-4xl font-semibold leading-none ${c}`}>{v != null ? <CountUp to={v as number} decimals={k === "อัตราชนะ" ? 1 : 0} suffix={k === "อัตราชนะ" ? "%" : ""} /> : "–"}</dd>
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

      <Marquee className="mb-20 -rotate-1" words={["HEAD COACHES", "SINCE 1956", "CHANGSUEK", "WAR ELEPHANTS"]} />

      <div className="mx-auto max-w-7xl space-y-20 px-4 sm:px-6">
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
                <dd className={`${h} text-6xl font-semibold leading-none text-white sm:text-7xl`}>
                  <CountUp to={s.v} />
                </dd>
              </div>
            </Rv>
          ))}
        </dl>

        {/* ===== ทุกยุค แยกตามทศวรรษ (ล่าสุดก่อน) ===== */}
        <div>
          <Split text="ทุกยุคของช้างศึก" className={`${h} text-4xl font-semibold uppercase leading-none sm:text-6xl`} />
          <p className="mt-4 text-white/60">ตั้งแต่ยุคแรก พ.ศ. 2499 · กด “ผลงาน” ใต้การ์ดเพื่อดูรายละเอียด</p>
        </div>
        {decades.map((d) => {
          const list = eras.filter(({ c }) => Math.floor(startYear(c) / 10) * 10 === d).reverse();
          return (
            <section key={d} className="relative grid gap-8 border-t border-white/10 pt-10 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10 lg:pl-8">
              {/* เส้นเวลา: ยืดตามการเลื่อน */}
              <span aria-hidden className={`${fx.growY} absolute bottom-0 left-0 top-10 hidden w-1 rounded-full bg-linear-to-b from-[#D21F3C] via-[#CDBB7E] to-transparent lg:block`} />
              <div className="lg:sticky lg:top-28 lg:self-start">
                <p className="text-sm font-semibold text-[#CDBB7E]">ทศวรรษ</p>
                <p className={`${h} mt-1 text-5xl font-semibold leading-none lg:text-6xl`}>
                  <span className={fx.gold}>{d}</span>
                </p>
                <p className="mt-2 text-sm text-white/55">{list.length} ยุค</p>
                              </div>
              <ul className="grid grid-cols-2 items-start gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-12 xl:grid-cols-4">
                {list.map(({ c, era }, k) => (
                  <li key={c.name + c.period}>
                    <Rv v={k % 2 ? "scale" : "up"} delay={(k % 4) * 90}>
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
