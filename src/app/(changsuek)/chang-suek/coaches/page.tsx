import Link from "next/link";
import Image from "next/image";
import { UserRound } from "lucide-react";
import { Reveal } from "@/components/g15/Reveal";
import { CountUp } from "@/components/changsuek/CsMotion";
import { CREST, Crumbs, CsShell, TeamTabs, h } from "@/components/changsuek/CsUi";
import fx from "@/components/changsuek/cs.module.css";
import { CS_COACHES, CS_TEAMS, CS_UPDATED, type CsCoach } from "@/lib/changsuek";
import { faMeta } from "@/lib/fa-home";

export const metadata = faMeta({
  title: "ทำเนียบหัวหน้าผู้ฝึกสอนทีมชาติไทย — ช้างศึก",
  description: `หัวหน้าผู้ฝึกสอนทีมชาติไทยชุดใหญ่ทุกยุค ตั้งแต่ พ.ศ. 2499 จนถึงปัจจุบัน ${CS_COACHES.length} ยุค พร้อมสถิติและผลงาน`,
  path: "/chang-suek/coaches",
  image: "/changsuek/crest.webp",
});

function Face({ c, sizes }: { c: CsCoach; sizes: string }) {
  return c.photo ? (
    <Image src={c.photo.src} alt={c.name} fill sizes={sizes} className={`object-cover object-top transition-transform duration-700 ${fx.ease} group-hover:scale-105`} />
  ) : (
    <>
      <Image src={CREST} alt="" aria-hidden width={60} height={80} className="absolute right-2 top-2 w-7 opacity-20" />
      <UserRound aria-hidden className="absolute bottom-0 left-1/2 h-[80%] w-[80%] -translate-x-1/2 translate-y-[14%] text-white/[0.1]" strokeWidth={1.1} />
    </>
  );
}

// ทำเนียบหัวหน้าผู้ฝึกสอนทีมชาติไทยชุดใหญ่ — ส่วนบนเป็นโค้ชคนปัจจุบัน (สถิตินับขึ้น) · ด้านล่างเป็นเส้นเวลาตั้งแต่ยุคแรก การ์ดสลับซ้าย-ขวา ค่อยๆ ปรากฏตอนเลื่อน
export default function CoachesPage() {
  const now = CS_COACHES[CS_COACHES.length - 1];
  const history = CS_COACHES.slice(0, -1);
  return (
    <CsShell>
      <section className="relative isolate overflow-hidden">
        <span aria-hidden className="absolute -left-40 top-0 -z-10 h-[34rem] w-[34rem] rounded-full bg-[#D21F3C]/25 blur-3xl" />
        <span aria-hidden className={`${h} ${fx.slideInRight} pointer-events-none absolute -right-6 top-20 -z-10 select-none whitespace-nowrap text-[8rem] font-extrabold uppercase italic leading-none text-transparent [-webkit-text-stroke:2px_rgb(255_255_255/0.08)] sm:text-[13rem]`}>
          Coaches
        </span>
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-28 sm:px-6">
          <Crumbs items={[{ href: "/", label: "หน้าแรก" }, { href: "/chang-suek", label: "ช้างศึก" }, { label: "ทำเนียบโค้ช" }]} />
          <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-end">
            <div className={`${fx.rise} group relative mx-auto aspect-4/5 w-64 overflow-hidden rounded-[2rem] bg-linear-to-b from-[#12294A] to-[#0A1829] ring-1 ring-white/10 sm:w-80 lg:w-full`}>
              <Face c={now} sizes="22rem" />
              <div className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-[#050E1A] to-transparent" />
              <span className="absolute left-4 top-4 rounded-full bg-[#D21F3C] px-3 py-1 text-xs font-semibold">คนปัจจุบัน</span>
            </div>
            <div>
              <p className={`${fx.rise} flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.25em] text-[#CDBB7E]`}>
                <span aria-hidden className="h-4 w-1 rounded-full bg-[#D21F3C]" />
                Head Coaches since 1956 · {CS_COACHES.length} ยุค
              </p>
              <h1 className={`${h} ${fx.rise} mt-4 text-4xl font-extrabold uppercase italic leading-[1] tracking-tight sm:text-6xl`} style={{ animationDelay: "80ms" }}>
                ทำเนียบหัวหน้าผู้ฝึกสอน
                <span className="mt-2 block text-[#D21F3C]">{now.name}</span>
              </h1>
              <p className={`${fx.rise} mt-3 text-white/65`} style={{ animationDelay: "140ms" }}>
                {[now.nameEn, now.country, now.period].filter(Boolean).join(" · ")}
              </p>
              {now.p != null && (
                <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {[
                    ["แข่ง", now.p, ""],
                    ["ชนะ", now.w, "text-emerald-400"],
                    ["เสมอ", now.d, ""],
                    ["แพ้", now.l, "text-[#FF5A6E]"],
                    ["อัตราชนะ", now.pct, "text-[#CDBB7E]"],
                  ].map(([k, v, c], i) => (
                    <Reveal key={k as string} delay={i * 60}>
                      <div className="flex flex-col-reverse rounded-2xl bg-white/[0.05] p-4 ring-1 ring-white/10">
                        <dt className="mt-1 text-xs text-white/55">{k}</dt>
                        <dd className={`${h} text-4xl font-extrabold italic leading-none ${c}`}>{v != null ? <CountUp to={v as number} decimals={k === "อัตราชนะ" ? 1 : 0} suffix={k === "อัตราชนะ" ? "%" : ""} /> : "–"}</dd>
                      </div>
                    </Reveal>
                  ))}
                </dl>
              )}
              {now.honours.length > 0 && (
                <ul className="mt-6 space-y-1.5 text-sm text-white/75">
                  {now.honours.map((x) => (
                    <li key={x} className="flex gap-2">
                      <span aria-hidden className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-[#CDBB7E]" />
                      {x}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6">
        <TeamTabs teams={CS_TEAMS} active="coaches" />

        {/* เส้นเวลา: ยุคล่าสุดอยู่บน */}
        <ol className="relative space-y-6 before:absolute before:bottom-0 before:left-5 before:top-0 before:w-px before:bg-linear-to-b before:from-[#D21F3C] before:via-white/15 before:to-transparent lg:before:left-1/2">
          {[...history].reverse().map((c, i) => {
            const era = history.length - i;
            const right = i % 2 === 1;
            return (
              <li key={c.name + c.period} className="relative pl-14 lg:grid lg:grid-cols-2 lg:gap-16 lg:pl-0">
                <span aria-hidden className={`absolute left-5 top-8 z-10 h-3 w-3 -translate-x-1/2 rounded-full bg-[#050E1A] ring-2 ${c.photo ? "ring-[#D21F3C]" : "ring-white/40"} lg:left-1/2`} />
                <Reveal delay={60} className={right ? "lg:col-start-2" : "lg:col-start-1 lg:text-right"}>
                  <article className={`group flex gap-4 rounded-[1.5rem] bg-white/[0.04] p-4 ring-1 ring-white/[0.08] transition-colors duration-300 hover:bg-white/[0.08] sm:p-5 ${right ? "" : "lg:flex-row-reverse"}`}>
                    <div className="relative aspect-4/5 w-24 flex-none overflow-hidden rounded-xl bg-linear-to-b from-[#12294A] to-[#0A1829] sm:w-28">
                      <Face c={c} sizes="7rem" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`flex items-center gap-2 text-xs font-semibold text-[#CDBB7E] ${right ? "" : "lg:justify-end"}`}>
                        <span className={`${h} text-white/40`}>#{String(era).padStart(2, "0")}</span>
                        {c.period}
                      </p>
                      <p className={`${h} mt-1 text-xl font-bold uppercase italic leading-snug`}>{c.name}</p>
                      <p className="mt-0.5 text-xs text-white/50">{[c.nameEn, c.country].filter(Boolean).join(" · ")}</p>
                      {(c.p != null || c.w != null) && (
                        <p className={`mt-2 flex flex-wrap gap-1.5 text-[11px] ${right ? "" : "lg:justify-end"}`}>
                          {[
                            ["แข่ง", c.p],
                            ["ชนะ", c.w],
                            ["เสมอ", c.d],
                            ["แพ้", c.l],
                            ["ชนะ%", c.pct],
                          ]
                            .filter(([, v]) => v != null)
                            .map(([k, v]) => (
                              <span key={k as string} className="rounded-full bg-white/[0.07] px-2 py-0.5">
                                {k} <b>{v}</b>
                              </span>
                            ))}
                        </p>
                      )}
                      {c.honours.length > 0 && (
                        <ul className="mt-2 space-y-0.5 text-xs leading-relaxed text-white/60">
                          {c.honours.slice(0, 3).map((x) => (
                            <li key={x}>{x}</li>
                          ))}
                          {c.honours.length > 3 && <li className="text-white/35">และอีก {c.honours.length - 3} รายการ</li>}
                        </ul>
                      )}
                    </div>
                  </article>
                </Reveal>
              </li>
            );
          })}
        </ol>

        <p className="text-xs leading-relaxed text-white/45">
          ข้อมูล ณ {CS_UPDATED} · ช่วงเวลา สถิติ และผลงานอ้างอิง Wikipedia ภาษาไทย (ยุคแรกๆ ไม่มีบันทึกสถิติในต้นฉบับ) · ภาพจาก Wikimedia Commons —{" "}
          <Link href="/chang-suek/credits" className="font-semibold text-white/80 hover:text-white hover:underline">
            เครดิตภาพ
          </Link>
        </p>
      </div>
    </CsShell>
  );
}
