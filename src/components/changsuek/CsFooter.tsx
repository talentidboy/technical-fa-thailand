import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { display } from "@/components/typefaces/federation";
import { CS_TEAMS, CS_UPDATED } from "@/lib/changsuek";
import { SPONSORS, THAI_LEAGUE_URL } from "@/lib/fa-home";
import fx from "./cs.module.css";

const h = display.className;
const GROUPS = ["ฟุตบอลชาย", "ฟุตบอลหญิง", "ฟุตซอล", "ฟุตบอลชายหาด"];

// ท้ายเว็บของ "ช้างศึก": ผู้สนับสนุนวิ่ง · คำว่า CHANGSUEK ตัวโตโปร่ง · ตรา + ลิงก์ทีมทุกชุด + เมนู + เว็บในเครือ (กลับเว็บสมาคมฯ)
export function CsFooter() {
  return (
    <footer className="relative isolate mt-24 overflow-hidden bg-[#030912] text-white/65">
      <div className={`${fx.marqueeWrap} overflow-hidden border-y border-white/[0.06] bg-white py-6`} aria-label="ผู้สนับสนุนอย่างเป็นทางการ">
        <ul className={`${fx.marquee} flex w-max gap-4`}>
          {[...SPONSORS, ...SPONSORS].map((s, i) => (
            <li key={s.name + i} aria-hidden={i >= SPONSORS.length} className="relative aspect-16/7 w-44 flex-none overflow-hidden rounded-xl">
              <Image src={s.logo} alt={i < SPONSORS.length ? s.name : ""} fill sizes="11rem" className="object-cover" />
            </li>
          ))}
        </ul>
      </div>

      <span aria-hidden className={`${h} pointer-events-none absolute -bottom-8 left-1/2 -z-10 -translate-x-1/2 select-none whitespace-nowrap text-[9rem] font-extrabold uppercase italic leading-none text-transparent [-webkit-text-stroke:2px_rgb(255_255_255/0.05)] sm:text-[16rem]`}>
        Changsuek
      </span>
      <span aria-hidden className="absolute -right-40 top-20 -z-10 h-96 w-96 rounded-full bg-[#D21F3C]/15 blur-3xl" />

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 text-sm sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Link href="/chang-suek" className="flex items-center gap-3">
            <Image src="/changsuek/crest.webp" alt="" width={48} height={63} className="h-16 w-auto" />
            <span>
              <span className={`${h} block text-3xl font-extrabold uppercase italic leading-none text-white`}>ช้างศึก</span>
              <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.22em] text-[#CDBB7E]">Thailand National Teams</span>
            </span>
          </Link>
          <p className="mt-5 max-w-sm leading-relaxed">ทีมชาติไทยทุกชุด ภายใต้สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์</p>
          <Link href="/" className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-[#050E1A] transition-colors hover:bg-[#CDBB7E]">
            <ArrowLeft className="h-4 w-4" /> กลับเว็บสมาคมฯ
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
          {GROUPS.slice(0, 2).map((g) => (
            <div key={g}>
              <p className={`${h} text-sm font-bold uppercase italic text-[#CDBB7E]`}>{g}</p>
              <ul className="mt-3 space-y-2">
                {CS_TEAMS.filter((t) => t.group === g).map((t) => (
                  <li key={t.slug}>
                    <Link href={`/chang-suek/${t.slug}`} className="transition-colors hover:text-white">
                      {t.short}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <p className={`${h} text-sm font-bold uppercase italic text-[#CDBB7E]`}>ฟุตซอล · ชายหาด</p>
            <ul className="mt-3 space-y-2">
              {CS_TEAMS.filter((t) => GROUPS.slice(2).includes(t.group)).map((t) => (
                <li key={t.slug}>
                  <Link href={`/chang-suek/${t.slug}`} className="transition-colors hover:text-white">
                    {t.short}
                  </Link>
                </li>
              ))}
            </ul>
            <p className={`${h} mt-6 text-sm font-bold uppercase italic text-[#CDBB7E]`}>ช้างศึก</p>
            <ul className="mt-3 space-y-2">
              {[
                ["/chang-suek/matches", "โปรแกรม-ผล"],
                ["/chang-suek/news", "ข่าว"],
                ["/chang-suek/stats", "สถิติ"],
                ["/chang-suek/coaches", "ทำเนียบโค้ช"],
              ].map(([href, l]) => (
                <li key={href}>
                  <Link href={href} className="transition-colors hover:text-white">
                    {l}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className={`${h} text-sm font-bold uppercase italic text-[#CDBB7E]`}>เว็บไซต์ในเครือ</p>
            <ul className="mt-3 space-y-2">
              <li>
                <Link href="/" className="transition-colors hover:text-white">
                  FA Thailand
                </Link>
              </li>
              <li>
                <Link href="/technical" className="transition-colors hover:text-white">
                  ฝ่ายเทคนิค
                </Link>
              </li>
              <li>
                <a href={THAI_LEAGUE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 transition-colors hover:text-white">
                  ไทยลีก <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <Link href="/chang-suek/credits" className="transition-colors hover:text-white">
                  เครดิตภาพและข้อมูล
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs sm:px-6">
          <p>© {new Date().getFullYear()} สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์</p>
          <p>ข้อมูลทีมชาติ ณ {CS_UPDATED}</p>
        </div>
      </div>
    </footer>
  );
}
