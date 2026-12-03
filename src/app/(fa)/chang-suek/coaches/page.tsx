import Link from "next/link";
import { Reveal } from "@/components/g15/Reveal";
import { CsHero } from "@/components/changsuek/CsHero";
import { PersonPhoto, TeamTabs } from "@/components/changsuek/CsUi";
import { h } from "@/components/fa-home/ui";
import { CS_COACHES, CS_TEAMS, CS_UPDATED } from "@/lib/changsuek";
import { faMeta } from "@/lib/fa-home";

export const metadata = faMeta({
  title: "ทำเนียบหัวหน้าผู้ฝึกสอนทีมชาติไทย — ช้างศึก",
  description: `หัวหน้าผู้ฝึกสอนทีมชาติไทยชุดใหญ่ทุกยุค ตั้งแต่ พ.ศ. 2499 จนถึงปัจจุบัน ${CS_COACHES.length} ยุค พร้อมสถิติและผลงาน`,
  path: "/chang-suek/coaches",
  image: "/changsuek/crest.webp",
});

// ทำเนียบหัวหน้าผู้ฝึกสอนทีมชาติไทยชุดใหญ่ ตั้งแต่คนแรก (พ.ศ. 2499) ถึงปัจจุบัน — เรียงตามเวลา คนปัจจุบันเด่นที่สุด
export default function CoachesPage() {
  const last = CS_COACHES.length - 1;
  return (
    <div className="pb-6">
      <CsHero
        eyebrow="ช้างศึก · Head Coaches since 1956"
        title="ทำเนียบหัวหน้าผู้ฝึกสอนทีมชาติไทย"
        crumbs={[{ href: "/chang-suek", label: "ช้างศึก" }]}
        sub={`ทีมชาติไทยชุดใหญ่ ตั้งแต่ ${CS_COACHES[0].name} (${CS_COACHES[0].period}) จนถึง ${CS_COACHES[last].name} — รวม ${CS_COACHES.length} ยุค (คนที่คุมทีมหลายสมัยนับแยกตามสมัย)`}
      />
      <div className="mx-auto max-w-7xl space-y-10 px-4 pt-8 sm:px-6">
        <TeamTabs teams={CS_TEAMS} active="coaches" />
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CS_COACHES.map((c, i) => {
            const now = i === last;
            const hasRecord = c.p != null || c.w != null;
            return (
              <li
                key={c.name + c.period}
                className={now ? "sm:col-span-2 lg:col-span-3" : ""}
              >
                <Reveal delay={(i % 3) * 60} className="h-full">
                  <div
                    className={`group flex h-full gap-4 overflow-hidden rounded-3xl p-4 sm:p-5 ${now ? "bg-[#0C3A5D] text-white sm:gap-8 sm:p-8" : "bg-white ring-1 ring-black/5"}`}
                  >
                    <div
                      className={`flex-none overflow-hidden rounded-2xl ${now ? "w-32 sm:w-52" : "w-24"}`}
                    >
                      <PersonPhoto p={c} sizes={now ? "13rem" : "6rem"} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs font-semibold ${now ? "text-[#CDBB7E]" : "text-[#7D6B2C]"}`}
                      >
                        {now ? "หัวหน้าผู้ฝึกสอนคนปัจจุบัน" : `ยุคที่ ${i + 1}`}
                      </p>
                      <p
                        className={`${h} mt-1 font-semibold leading-snug ${now ? "text-3xl sm:text-4xl" : "text-lg text-[#0C3A5D]"}`}
                      >
                        {c.name}
                      </p>
                      <p
                        className={`mt-0.5 text-xs ${now ? "text-white/70" : "text-slate-500"}`}
                      >
                        {[c.nameEn, c.country].filter(Boolean).join(" · ")}
                      </p>
                      <p
                        className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-medium ${now ? "bg-white/10" : "bg-[#F6F4EE] text-[#0C3A5D]"}`}
                      >
                        {c.period}
                      </p>
                      {hasRecord && (
                        <dl className="mt-3 flex flex-wrap gap-1.5 text-xs">
                          {[
                            ["แข่ง", c.p],
                            ["ชนะ", c.w],
                            ["เสมอ", c.d],
                            ["แพ้", c.l],
                            ["ชนะ %", c.pct],
                          ].map(([k, v]) =>
                            v == null ? null : (
                              <div
                                key={k as string}
                                className={`rounded-full px-2.5 py-0.5 ${now ? "bg-white/10" : "bg-[#F6F4EE]"}`}
                              >
                                <dt className="inline">{k} </dt>
                                <dd className="inline font-semibold">{v}</dd>
                              </div>
                            ),
                          )}
                        </dl>
                      )}
                      {c.honours.length > 0 && (
                        <ul
                          className={`mt-3 space-y-1 text-xs leading-relaxed ${now ? "text-white/80" : "text-slate-600"}`}
                        >
                          {c.honours.slice(0, now ? 8 : 3).map((x) => (
                            <li key={x} className="flex gap-2">
                              <span
                                aria-hidden
                                className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-[#9B8740]"
                              />
                              {x}
                            </li>
                          ))}
                          {!now && c.honours.length > 3 && (
                            <li className="text-slate-400">
                              และอีก {c.honours.length - 3} รายการ
                            </li>
                          )}
                        </ul>
                      )}
                    </div>
                  </div>
                </Reveal>
              </li>
            );
          })}
        </ol>
        <p className="text-xs leading-relaxed text-slate-500">
          ข้อมูล ณ {CS_UPDATED} · ช่วงเวลา สถิติ และผลงานอ้างอิง Wikipedia ภาษาไทย
          (เครื่องหมาย ? ในต้นฉบับ = ไม่มีบันทึก จึงไม่แสดง) · ภาพจาก Wikimedia Commons —{" "}
          <Link
            href="/chang-suek/credits"
            className="font-semibold text-[#0C3A5D] hover:underline"
          >
            เครดิตภาพ
          </Link>
        </p>
      </div>
    </div>
  );
}
