import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Reveal } from "@/components/g15/Reveal";
import { PageHead, PageNav } from "@/components/fa-home/FaPage";
import { BTN_SOFT, CARD, Eyebrow, MemberCard, h } from "@/components/fa-home/ui";
import { BOARD, BOARD_TERM, DEPARTMENTS, FA_SITE, ORG_CHAIN, ORG_SIDE, faMeta, section } from "@/lib/fa-home";

export const metadata = faMeta({ title: `สภากรรมการ และผู้บริหาร วาระ ${BOARD_TERM}`, description: section("organization").desc, path: "/organization" });

// สภากรรมการ และผู้บริหาร — รายชื่อ ตำแหน่ง ลำดับ และภาพตามหน้า "องค์กร" ของ fathailand.org (วาระ 2567–2571)
// + โครงสร้างองค์กรตามแผนผังในหน้าเกี่ยวกับสมาคมฯ ของ fathailand.org (ทำเป็นกล่องข้อความ อ่านบนมือถือได้)
export default function OrganizationPage() {
  const [president, council, secretariat, others] = BOARD;
  const grid = "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4";
  return (
    <>
      <PageHead id="organization" intro={`สภากรรมการ และผู้บริหาร สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์ วาระ ${BOARD_TERM}`} />
      <div className="mx-auto max-w-7xl space-y-16 px-4 pt-12 sm:space-y-20 sm:px-6 sm:pt-16">
        {/* นายกสมาคม */}
        <section className="grid gap-5 lg:grid-cols-12 lg:items-center lg:gap-10">
          <Reveal className="lg:col-span-7">
            <MemberCard m={president.members[0]} big />
          </Reveal>
          <Reveal delay={80} className="lg:col-span-5">
            <Eyebrow>President</Eyebrow>
            <h2 className={`${h} mt-3 text-3xl font-semibold leading-tight text-[#0C3A5D] sm:text-4xl`}>{president.title}</h2>
            <p className="mt-4 leading-relaxed text-slate-600">
              สภากรรมการ วาระ {BOARD_TERM} ประกอบด้วยนายกสมาคมฯ อุปนายก {council.members.filter((m) => m.role === "อุปนายก").length} ท่าน และกรรมการกลาง{" "}
              {council.members.filter((m) => m.role !== "อุปนายก").length} ท่าน โดยมีสำนักเลขาธิการดูแลงานบริหารของสมาคมฯ
            </p>
          </Reveal>
        </section>

        {/* สภากรรมการ · สำนักเลขาธิการ · ผู้บริหารฝ่ายอื่นๆ */}
        {[council, secretariat, others].map((g) => (
          <section key={g.key}>
            <Reveal className="flex flex-wrap items-end justify-between gap-3">
              <h2 className={`${h} text-2xl font-semibold text-[#0C3A5D] sm:text-4xl`}>{g.title}</h2>
              <span className="rounded-full bg-white px-3 py-1 text-sm font-medium text-[#7D6B2C] ring-1 ring-black/5">{g.members.length} ท่าน</span>
            </Reveal>
            <Reveal className="mt-6">
              <ul className={grid}>
                {g.members.map((m) => (
                  <li key={m.name}>
                    <MemberCard m={m} />
                  </li>
                ))}
              </ul>
            </Reveal>
          </section>
        ))}

        {/* โครงสร้างองค์กร */}
        <section>
          <Reveal>
            <Eyebrow>Organization Chart</Eyebrow>
            <h2 className={`${h} mt-3 text-3xl font-semibold text-[#0C3A5D] sm:text-4xl`}>โครงสร้างองค์กร</h2>
          </Reveal>
          <Reveal className={`mt-8 p-6 sm:p-10 ${CARD}`}>
            <ol className="mx-auto flex max-w-md flex-col items-center">
              {ORG_CHAIN.map((t, i) => (
                <li key={t} className="flex w-full flex-col items-center">
                  <span className={`w-full rounded-full px-6 py-3 text-center font-semibold ${i === 0 ? "bg-[#0C3A5D] text-white" : "bg-[#F6F4EE] text-[#0C3A5D]"}`}>{t}</span>
                  <span aria-hidden className="h-6 w-px bg-[#0C3A5D]/25" />
                </li>
              ))}
            </ol>
            <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3">
              {ORG_SIDE.map((t) => (
                <span key={t} className="rounded-full bg-[#9B8740]/15 px-4 py-2.5 text-center text-sm font-semibold text-[#7D6B2C]">
                  {t}
                </span>
              ))}
            </div>
            <div className="mx-auto flex max-w-md flex-col items-center">
              <span aria-hidden className="h-6 w-px bg-[#0C3A5D]/25" />
              <span className="w-full rounded-full bg-[#0C3A5D] px-6 py-3 text-center font-semibold text-white">เลขาธิการสมาคมฯ</span>
              <span aria-hidden className="h-6 w-px bg-[#0C3A5D]/25" />
              <span className="rounded-full bg-[#F6F4EE] px-5 py-2 text-sm font-medium text-[#0C3A5D]">สำนักงานเลขาธิการ</span>
              <span aria-hidden className="h-6 w-px bg-[#0C3A5D]/25" />
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {DEPARTMENTS.map((d) => {
                const inner = (
                  <>
                    <span className="min-w-0">
                      <span className="block font-semibold text-[#0C3A5D]">{d.name}</span>
                      {d.units && <span className="mt-1 block text-xs leading-relaxed text-slate-500">{d.units.join(" · ")}</span>}
                    </span>
                    {d.href && <ArrowRight className="h-4 w-4 flex-none text-[#7D6B2C] transition-transform group-hover:translate-x-1" />}
                  </>
                );
                return (
                  <li key={d.name}>
                    {d.href ? (
                      <Link href={d.href} className="group flex h-full items-center justify-between gap-3 rounded-2xl bg-[#F6F4EE] px-5 py-4 ring-1 ring-[#9B8740]/40 transition-colors hover:bg-white">
                        {inner}
                      </Link>
                    ) : (
                      <div className="flex h-full items-center justify-between gap-3 rounded-2xl bg-[#F6F4EE] px-5 py-4">{inner}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Reveal>
          <Reveal className="mt-8">
            <a href={`${FA_SITE}/organization/executive?language=th`} target="_blank" rel="noopener noreferrer" className={BTN_SOFT}>
              ต้นฉบับที่ fathailand.org <ArrowUpRight className="h-4 w-4" />
            </a>
          </Reveal>
        </section>
      </div>
      <PageNav id="organization" />
    </>
  );
}
