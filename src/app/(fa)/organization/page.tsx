import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { PageHead, PageNav, PageShell, SectionTitle, WRAP, faCover } from "@/components/fa-home/FaPage";
import { Count, Parallax, Rv, Tilt } from "@/components/fa-home/FaMotion";
import { h } from "@/components/fa-home/ui";
import { DEPARTMENTS, ORG_CHAIN, ORG_SIDE, faMeta, section, type BoardMember } from "@/lib/fa-home";
import { faBoard } from "@/lib/fa-cms/store";

export const revalidate = 300;

export async function generateMetadata() {
  const { term } = await faBoard();
  return faMeta({ title: `สภากรรมการ และผู้บริหาร วาระ ${term}`, description: section("organization").desc, path: "/organization" });
}

// การ์ดบุคคล: ภาพสี · ภาพซูมเมื่อชี้ · เอียงตามเมาส์
function Person({ m }: { m: BoardMember }) {
  return (
    <Tilt className="h-full rounded-[1.5rem]" max={6}>
      <figure className="h-full overflow-hidden rounded-[1.5rem] bg-white ring-1 ring-[#041627]/5">
        <span className="relative block aspect-4/5 overflow-hidden bg-[#0C3A5D]">
          {m.photo && <Image src={m.photo} alt={m.name} fill sizes="(min-width: 1024px) 17rem, (min-width: 768px) 30vw, 50vw" className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]" />}
        </span>
        <figcaption className="p-4 sm:p-5">
          <span className={`${h} block font-semibold leading-snug text-[#041627] sm:text-lg`}>{m.name}</span>
          <span className="mt-0.5 block text-xs leading-snug text-[#9B7F2E] sm:text-sm">{m.role}</span>
        </figcaption>
      </figure>
    </Tilt>
  );
}

// สภากรรมการ และผู้บริหาร วาระ 2567–2571 — นายกสมาคมฯ ภาพใหญ่ (parallax) · ตัวเลขนับขึ้น · แต่ละกลุ่มเปิดม่านขึ้นทีละใบ (ภาพสี) · โครงสร้างองค์กรบนพื้นเข้ม
// รายชื่อแก้ได้ที่หลังบ้านเว็บ FA Thailand (/fa-admin/content/board)
export default async function OrganizationPage() {
  const { term: BOARD_TERM, groups: BOARD } = await faBoard();
  const [president, council, secretariat, others] = BOARD;
  const pres = president.members[0];
  const vps = council.members.filter((m) => m.role === "อุปนายก").length;
  const total = BOARD.reduce((n, g) => n + g.members.length, 0);
  return (
    <PageShell>
      <PageHead id="organization" title="สภากรรมการ และผู้บริหาร" intro={`สภากรรมการ และผู้บริหาร สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์ วาระ ${BOARD_TERM}`} image={faCover("8Mx8u")} />

      {/* นายกสมาคมฯ */}
      <section className={`${WRAP} grid gap-8 pt-16 sm:pt-24 lg:grid-cols-12 lg:items-center lg:gap-14`}>
        <Rv v="clip" className="lg:col-span-7">
          <div className="relative aspect-4/3 overflow-hidden rounded-[2rem] bg-[#0C3A5D]">
            <Parallax speed={-0.08} className="absolute inset-x-0 -inset-y-12">
              {pres?.photo && <Image src={pres.photo} alt={pres.name} fill priority sizes="(min-width: 1024px) 44rem, 100vw" className="object-cover" />}
            </Parallax>
            <span className="absolute left-5 top-5 rounded-full bg-[#E3C46B] px-3.5 py-1.5 text-xs font-bold text-[#041627]">นายกสมาคมฯ</span>
          </div>
        </Rv>
        <div className="lg:col-span-5">
          <SectionTitle kicker="President" title={pres.name} />
          <p className="mt-5 leading-relaxed text-slate-600">{pres.role}</p>
          <dl className="mt-8 grid grid-cols-3 gap-px overflow-hidden rounded-[1.5rem] bg-[#041627]/10">
            {[
              { k: "อุปนายก", v: vps },
              { k: "กรรมการกลาง", v: council.members.length - vps },
              { k: "รายชื่อทั้งหมด", v: total },
            ].map((s, i) => (
              <Rv key={s.k} delay={i * 100} className="bg-white">
                <div className="flex h-full flex-col-reverse p-5">
                  <dt className="mt-1 text-xs text-slate-500">{s.k}</dt>
                  <dd>
                    <Count to={s.v} className={`${h} text-5xl font-bold leading-none text-[#041627]`} />
                  </dd>
                </div>
              </Rv>
            ))}
          </dl>
        </div>
      </section>

      {/* สภากรรมการ · สำนักเลขาธิการ · ผู้บริหารฝ่ายอื่นๆ */}
      {[council, secretariat, others].map((g, gi) => (
        <section key={g.key} className={`${WRAP} pt-24 sm:pt-32`}>
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <SectionTitle kicker={["Executive Council", "Secretariat", "Executives"][gi]} title={g.title} />
            <span className="rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-[#9B7F2E] ring-1 ring-[#041627]/5">{g.members.length} ท่าน</span>
          </div>
          <ul className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {g.members.map((m, i) => (
              <li key={m.name}>
                <Rv v="clip" delay={(i % 4) * 90} className="h-full">
                  <Person m={m} />
                </Rv>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {/* โครงสร้างองค์กร */}
      <section className="mt-24 bg-[#041627] py-24 text-white sm:mt-32 sm:py-32">
        <div className={WRAP}>
          <SectionTitle kicker="Organization Chart" title="โครงสร้างองค์กร" light />
          <div className="mt-14">
            <ol className="mx-auto flex max-w-md flex-col items-center">
              {ORG_CHAIN.map((t, i) => (
                <li key={t} className="flex w-full flex-col items-center">
                  <Rv v="scale" delay={i * 120} className="w-full">
                    <span className={`block w-full rounded-full px-6 py-3.5 text-center font-semibold ${i === 0 ? "bg-[#E3C46B] text-[#041627]" : "bg-white/10 ring-1 ring-white/15"}`}>{t}</span>
                  </Rv>
                  <span aria-hidden className="h-8 w-0.5 bg-linear-to-b from-[#E3C46B] to-white/20" />
                </li>
              ))}
            </ol>
            <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3">
              {ORG_SIDE.map((t, i) => (
                <Rv key={t} v="scale" delay={400 + i * 100}>
                  <span className="block rounded-full bg-[#E3C46B]/15 px-4 py-3 text-center text-sm font-semibold text-[#E3C46B] ring-1 ring-[#E3C46B]/30">{t}</span>
                </Rv>
              ))}
            </div>
            <div className="mx-auto flex max-w-md flex-col items-center">
              <span aria-hidden className="h-8 w-0.5 bg-linear-to-b from-[#E3C46B] to-white/20" />
              <span className="w-full rounded-full bg-white px-6 py-3.5 text-center font-semibold text-[#041627]">เลขาธิการสมาคมฯ</span>
              <span aria-hidden className="h-8 w-0.5 bg-linear-to-b from-[#E3C46B] to-white/20" />
              <span className="rounded-full bg-white/10 px-5 py-2 text-sm font-medium ring-1 ring-white/15">สำนักงานเลขาธิการ</span>
              <span aria-hidden className="h-8 w-0.5 bg-linear-to-b from-[#E3C46B] to-white/20" />
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {DEPARTMENTS.map((d, i) => {
                const inner = (
                  <>
                    <span className="min-w-0">
                      <span className={`${h} block text-lg font-semibold`}>{d.name}</span>
                      {d.units && <span className="mt-1 block text-xs leading-relaxed text-white/55">{d.units.join(" · ")}</span>}
                    </span>
                    {d.href && <ArrowRight className="h-5 w-5 flex-none text-[#E3C46B] transition-transform duration-300 group-hover:translate-x-1" />}
                  </>
                );
                return (
                  <li key={d.name}>
                    <Rv v="up" delay={(i % 3) * 90} className="h-full">
                      {d.href ? (
                        <Link href={d.href} className="group flex h-full items-center justify-between gap-3 rounded-[1.25rem] bg-white/[0.06] px-5 py-4 ring-1 ring-[#E3C46B]/40 transition-colors hover:bg-white/[0.12]">
                          {inner}
                        </Link>
                      ) : (
                        <div className="flex h-full items-center justify-between gap-3 rounded-[1.25rem] bg-white/[0.06] px-5 py-4 ring-1 ring-white/10">{inner}</div>
                      )}
                    </Rv>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>
      <div className="-mt-24 sm:-mt-32">
        <PageNav id="organization" />
      </div>
    </PageShell>
  );
}
