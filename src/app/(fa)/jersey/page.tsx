import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { PageHead, PageNav, PageShell, SectionTitle, WRAP, faCover } from "@/components/fa-home/FaPage";
import { Magnetic, Rv, Tilt } from "@/components/fa-home/FaMotion";
import { h } from "@/components/fa-home/ui";
import { faArticleHref } from "@/lib/fa-articles";
import { faMeta, section } from "@/lib/fa-home";

export const metadata = faMeta({ title: section("jersey").th, description: "ชุดแข่งขันทีมชาติไทยในสนามจริง ทั้งชุดใหญ่ชาย ชุดใหญ่หญิง และทีมเยาวชน", path: "/jersey" });

// ชุดแข่งขันทีมชาติไทยในสนาม — ภาพจากข่าวทางการของสมาคมฯ (ป้ายบนภาพบอกทีมและรายการ · กดแล้วอ่านข่าวนั้น)
const GALLERY = [
  { id: "2EqgF", label: "ชุดใหญ่ชาย · คิงส์คัพ ครั้งที่ 52", tall: true },
  { id: "UKC-W", label: "หญิง U17 · ชิงแชมป์เอเชีย รอบคัดเลือก" },
  { id: "G-9bm", label: "U17 ชาย · ชิงแชมป์เอเชีย รอบคัดเลือก" },
  { id: "uTzAo", label: "ชุดใหญ่หญิง", tall: true },
  { id: "Sw-ZQ", label: "ชุดใหญ่หญิง · นัดอุ่นเครื่อง" },
  { id: "7K_V7", label: "หญิง U17 · ชิงแชมป์เอเชีย รอบคัดเลือก" },
  { id: "BGkt3", label: "U17 ชาย · ชิงแชมป์เอเชีย รอบคัดเลือก" },
];

export default function JerseyPage() {
  const photos = GALLERY.map((g) => ({ ...g, src: faCover(g.id) })).filter((g) => g.src);
  return (
    <PageShell>
      <PageHead id="jersey" title="ชุดแข่งขันทีมชาติไทย" intro="ฟุตบอลทีมชาติไทยทุกชุดในสนามจริง ทั้งชุดใหญ่ชาย ชุดใหญ่หญิง และทีมเยาวชน จากการแข่งขันล่าสุดของทีมชาติไทย" image={faCover("dimKH")} />
      <section className={`${WRAP} pt-16 sm:pt-24`}>
        <SectionTitle kicker="On The Pitch" title="ฟุตบอลทีมชาติไทยในชุดแข่งขัน" className="mb-12" />
        <ul className="columns-1 gap-5 sm:columns-2 lg:columns-3 [&>li]:mb-5 [&>li]:break-inside-avoid">
          {photos.map((g, i) => (
            <li key={g.id}>
              <Rv v="clip" delay={(i % 3) * 110}>
                <Tilt className="rounded-[1.75rem]" max={5}>
                  <Link href={faArticleHref(g.id)} className={`relative isolate block overflow-hidden rounded-[1.75rem] bg-[#0C3A5D] ${g.tall ? "aspect-4/5" : "aspect-4/3"}`}>
                    <Image src={g.src!} alt={g.label} fill sizes="(min-width: 1024px) 26rem, (min-width: 640px) 50vw, 100vw" className="-z-20 object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]" />
                    <span className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-linear-to-t from-[#041627]/85 to-transparent" />
                    <span className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 text-white">
                      <span className={`${h} text-base font-bold leading-snug sm:text-lg`}>{g.label}</span>
                      <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-white/15 backdrop-blur transition-[transform,background-color] duration-300 group-hover:rotate-[-45deg] group-hover:bg-[#E3C46B] group-hover:text-[#041627]">
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </span>
                  </Link>
                </Tilt>
              </Rv>
            </li>
          ))}
        </ul>
      </section>
      <section className={`${WRAP} pt-16 sm:pt-24`}>
        <Rv>
          <div className="relative isolate overflow-hidden rounded-[2rem] bg-[#0C3A5D] p-8 text-white sm:p-14">
            <span aria-hidden className={`${h} pointer-events-none absolute -right-4 -top-6 -z-10 select-none text-[9rem] font-bold leading-none text-transparent [-webkit-text-stroke:2px_rgb(255_255_255/0.08)] sm:text-[13rem]`}>KIT</span>
            <p className={`${h} max-w-2xl text-3xl font-bold leading-tight sm:text-5xl`}>แคมเปญชุดแข่งขันทีมชาติไทย</p>
            <p className="mt-4 max-w-xl leading-relaxed text-white/75">รายละเอียดแคมเปญและการจำหน่ายชุดแข่งขันประกาศผ่านข่าวของสมาคมฯ</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Magnetic>
                <Link href="/news" className="group inline-flex min-h-13 items-center gap-3 rounded-full bg-[#E3C46B] py-2 pl-6 pr-2 text-sm font-bold text-[#041627] transition-colors hover:bg-white active:scale-[0.97]">
                  ติดตามข่าวสมาคมฯ
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#041627] text-[#E3C46B] transition-transform duration-300 group-hover:rotate-[-45deg]">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </Link>
              </Magnetic>
              <Link href="/thailand-national-football-team" className="inline-flex min-h-13 items-center rounded-full px-6 text-sm font-semibold ring-1 ring-white/35 transition-colors hover:bg-white hover:text-[#041627]">
                ฟุตบอลทีมชาติไทย
              </Link>
            </div>
          </div>
        </Rv>
      </section>
      <PageNav id="jersey" />
    </PageShell>
  );
}
