import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { PageHead, PageNav, PageShell, SectionTitle, WRAP, faCover } from "@/components/fa-home/FaPage";
import { Rv, Tilt } from "@/components/fa-home/FaMotion";
import { h } from "@/components/fa-home/ui";
import { faMeta, section } from "@/lib/fa-home";
import { faSponsors } from "@/lib/fa-cms/store";

export const metadata = faMeta({ title: section("sponsors").th, description: section("sponsors").desc, path: "/sponsors" });

// ผู้สนับสนุนอย่างเป็นทางการ — โลโก้ใหญ่ เปิดม่านขึ้นทีละใบ เอียงตามเมาส์ (รายการแก้ได้ที่หลังบ้านเว็บ FA Thailand /fa-admin/content/sponsors)
export const revalidate = 300;

export default async function SponsorsPage() {
  const SPONSORS = await faSponsors();
  return (
    <PageShell>
      <PageHead id="sponsors" title="ผู้สนับสนุนอย่างเป็นทางการ" image={faCover("Sw-ZQ")}>
        <p className="flex flex-wrap gap-2 text-sm">
          <span className="rounded-full bg-white/10 px-4 py-1.5 backdrop-blur">{SPONSORS.length} แบรนด์</span>
        </p>
      </PageHead>
      <section className={`${WRAP} pt-16 sm:pt-24`}>
        <SectionTitle kicker="Official Partners" title="ร่วมสนับสนุนฟุตบอลไทย" className="mb-12" />
        <ul className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-3">
          {SPONSORS.map((s, i) => (
            <li key={s.name}>
              <Rv v="scale" delay={(i % 3) * 110}>
                <Tilt className="rounded-[1.75rem]">
                  <figure className="overflow-hidden rounded-[1.75rem] bg-white ring-1 ring-[#041627]/5">
                    <span className="relative block aspect-16/7 overflow-hidden">
                      <Image src={s.logo} alt={s.name} fill sizes="(min-width: 1024px) 26rem, 50vw" className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]" />
                    </span>
                    <figcaption className={`${h} px-5 py-4 text-base font-semibold text-[#041627] sm:text-lg`}>{s.name}</figcaption>
                  </figure>
                </Tilt>
              </Rv>
            </li>
          ))}
        </ul>
        <Rv className="mt-14">
          <div className="relative isolate overflow-hidden rounded-[2rem] bg-[#041627] p-8 text-white sm:p-14">
            <span aria-hidden className={`${h} pointer-events-none absolute -bottom-10 -right-4 -z-10 select-none text-[8rem] font-bold leading-none text-transparent [-webkit-text-stroke:2px_rgb(227_196_107/0.18)] sm:text-[12rem]`}>Partner</span>
            <p className={`${h} max-w-2xl text-3xl font-bold leading-tight sm:text-5xl`}>สนใจร่วมเป็นผู้สนับสนุน</p>
            <p className="mt-4 max-w-xl leading-relaxed text-white/75">ส่งข้อความถึงสมาคมฯ ได้ที่หน้าติดต่อ หรืออีเมลถึงสมาคมฯ โดยตรง</p>
            <Link href="/contact" className="group mt-8 inline-flex min-h-13 items-center gap-3 rounded-full bg-[#E3C46B] py-2 pl-6 pr-2 text-sm font-bold text-[#041627] transition-colors hover:bg-white active:scale-[0.97]">
              ติดต่อสมาคมฯ
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#041627] text-[#E3C46B] transition-transform duration-300 group-hover:rotate-[-45deg]">
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          </div>
        </Rv>
      </section>
      <PageNav id="sponsors" />
    </PageShell>
  );
}
