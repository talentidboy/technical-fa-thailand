import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, CalendarDays, Clock3 } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { display } from "@/components/typefaces/federation";
import { PrivacyButton } from "@/components/fa-home/FaChrome";
import { Kicker, Magnetic, Parallax, ScrollProgress, Split } from "@/components/fa-home/FaMotion";
import fx from "@/components/fa-home/fa.module.css";
import { SECTIONS, THAI_LEAGUE_URL, section, type SectionId } from "@/lib/fa-home";
import { faContact } from "@/lib/fa-cms/store";
import { FA_ARTICLES } from "@/lib/fa-articles";
import { OfficialPartners } from "@/components/OfficialPartners";

const h = display.className;
export const WRAP = "mx-auto max-w-7xl px-4 sm:px-6";
// ภาพปกของข่าวทางการ (ใช้เป็นภาพหัวหน้าย่อย/แกลเลอรี)
export const faCover = (id: string) => FA_ARTICLES.find((a) => a.id === id)?.cover?.src ?? null;

// โครงของหน้าย่อยเว็บสมาคมฯ: พื้นสว่าง · แถบความคืบหน้าการอ่าน · ท้ายเว็บโค้งทับขอบล่าง (ส่วนสุดท้ายของหน้าคือแถบ "หน้าถัดไป")
export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="-mb-16 overflow-x-clip bg-[#F2F5F9]">
      <ScrollProgress />
      {children}
    </div>
  );
}

// หัวของแต่ละหน้า: ภาพจริงเต็มกว้าง (เลื่อนช้ากว่าหน้า + ซูมช้า) · เส้นทาง · ป้ายภาษาอังกฤษ · ชื่อหน้าตัวใหญ่ (คำเลื่อนขึ้น) · คำอธิบาย · เนื้อหาเสริม (children)
// compact = หัวเตี้ยและชื่อหน้าเล็กลง (หน้าข่าวสาร: ให้เนื้อหาขึ้นในจอแรก)
export function PageHead({ id, intro, title, image, compact = false, children }: { id: SectionId; intro?: string; title?: string; image?: string | null; compact?: boolean; children?: React.ReactNode }) {
  const s = section(id);
  return (
    <section className="relative isolate overflow-hidden bg-[#041627] text-white">
      {image && (
        <Parallax speed={0.16} className="absolute inset-x-0 -inset-y-24 -z-20">
          <Image src={image} alt="" fill priority sizes="100vw" className={`object-cover ${fx.heroZoom}`} />
        </Parallax>
      )}
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#041627] via-[#041627]/70 to-[#041627]/30" />
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-[#041627]/90 via-[#041627]/45 to-transparent" />
      <div className={`${WRAP} flex flex-col ${compact ? "min-h-[22rem] pb-10 pt-28 sm:min-h-[25rem] sm:pb-12 sm:pt-32" : "min-h-[32rem] pb-14 pt-28 sm:min-h-[38rem] sm:pb-20 sm:pt-32 lg:min-h-[70svh]"}`}>
        <nav aria-label="เส้นทาง" className={`${fx.riseIn} flex items-center gap-2 text-xs text-white/65`}>
          <Link href="/" className="rounded-full bg-white/10 px-3 py-1 backdrop-blur hover:bg-white/20 hover:text-white">
            หน้าแรก
          </Link>
          <span aria-hidden>/</span>
          <span className="font-medium text-white">{title ?? s.th}</span>
        </nav>
        <div className={`mt-auto ${compact ? "pt-10" : "pt-16"}`}>
          <Kicker light>{s.en}</Kicker>
          <Split as="h1" text={title ?? s.th} className={`${h} mt-4 max-w-5xl font-bold leading-[1.02] tracking-tight ${compact ? "text-[2.6rem] sm:text-6xl" : "text-[2.8rem] sm:text-7xl lg:text-8xl"}`} />
          <p className={`${fx.riseIn} ${compact ? "mt-4" : "mt-6"} max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg`} style={{ animationDelay: "350ms" }}>
            {intro ?? s.desc}
          </p>
          {children && (
            <div className={`${fx.riseIn} mt-8`} style={{ animationDelay: "480ms" }}>
              {children}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// หัวหน้าอ่านข่าว: พื้นกรมท่า (ให้อ่านเมนูได้) · เส้นทาง · ป้ายหมวด + วันที่ + เวลาอ่าน · หัวข่าว
// ภาพปกอยู่ใต้หัวข่าว สีเต็ม ไม่ครอบตัด ไม่มีตัวหนังสือหรือเงาทับ · พื้นกรมท่าจบกลางภาพ ภาพจึงคร่อมลงมาบนพื้นสว่าง
export function ArticleHero({ title, date, tag, cover, minutes }: { title: string; date: string; tag: string; cover?: { src: string; w: number; h: number } | null; minutes?: number }) {
  return (
    <header className="relative isolate">
      <div aria-hidden className={`absolute inset-x-0 top-0 -z-10 bg-[#041627] ${cover ? "bottom-[min(13rem,26vw)]" : "bottom-0"}`} />
      <div className={`mx-auto w-full max-w-4xl px-4 pt-28 text-white sm:px-6 sm:pt-32 ${cover ? "" : "pb-14 sm:pb-16"}`}>
        <nav aria-label="เส้นทาง" className={`${fx.riseIn} flex flex-wrap items-center gap-2 text-xs text-white/65`}>
          <Link href="/" className="rounded-full bg-white/10 px-3 py-1 hover:bg-white/20 hover:text-white">
            หน้าแรก
          </Link>
          <span aria-hidden>/</span>
          <Link href="/news" className="rounded-full bg-white/10 px-3 py-1 hover:bg-white/20 hover:text-white">
            ข่าวสาร
          </Link>
        </nav>
        <p className={`${fx.riseIn} mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/75`} style={{ animationDelay: "80ms" }}>
          <span className="rounded-full bg-[#E3C46B] px-3 py-1 text-xs font-bold text-[#041627]">{tag}</span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-4 w-4 text-[#E3C46B]" />
            {date}
          </span>
          {minutes != null && (
            <span className="inline-flex items-center gap-1.5">
              <Clock3 className="h-4 w-4 text-[#E3C46B]" />
              อ่าน {minutes} นาที
            </span>
          )}
        </p>
        <h1 className={`${h} ${fx.titleIn} mt-5 text-[1.85rem] font-bold leading-[1.28] sm:text-[2.5rem] lg:text-[2.9rem]`} style={{ "--d": "140ms" } as React.CSSProperties}>
          {title}
        </h1>
      </div>
      {cover && (
        <figure className="mx-auto mt-10 w-full max-w-6xl px-4 sm:mt-12 sm:px-6">
          <Image
            src={cover.src}
            alt=""
            width={cover.w}
            height={cover.h}
            priority
            sizes="(min-width: 1152px) 70rem, 100vw"
            className="mx-auto h-auto max-h-[80svh] w-auto max-w-full rounded-[1.25rem] shadow-[0_40px_80px_-50px_rgb(4_22_39/0.75)] sm:rounded-[1.75rem]"
          />
        </figure>
      )}
    </header>
  );
}
// เวลาอ่านโดยประมาณ (ภาษาไทยราว 600 ตัวอักษรต่อนาที)
export const readMinutes = (text: string) => Math.max(1, Math.round(text.length / 600));

// หัวข้อแต่ละส่วน: ป้ายเล็ก + หัวข้อใหญ่ (คำเลื่อนขึ้น) + ปุ่มแม่เหล็ก (ถ้ามีลิงก์)
export function SectionTitle({ kicker, title, href, more, light = false, className = "" }: { kicker: string; title: string; href?: string; more?: string; light?: boolean; className?: string }) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-x-8 gap-y-6 ${className}`}>
      <div>
        <Kicker light={light}>{kicker}</Kicker>
        <Split text={title} className={`${h} mt-4 text-[2.4rem] font-bold leading-[1.04] tracking-tight sm:text-6xl lg:text-7xl ${light ? "text-white" : "text-[#041627]"}`} />
      </div>
      {href && more && (
        <Magnetic>
          <Link
            href={href}
            className={`group inline-flex min-h-13 items-center gap-3 rounded-full py-2 pl-6 pr-2 text-sm font-bold transition-colors active:scale-[0.97] ${light ? "bg-white text-[#041627] hover:bg-[#E3C46B]" : "bg-[#041627] text-white hover:bg-[#0C3A5D]"}`}
          >
            {more}
            <span className={`flex h-9 w-9 items-center justify-center rounded-full transition-transform duration-300 group-hover:rotate-[-45deg] ${light ? "bg-[#041627] text-white" : "bg-[#E3C46B] text-[#041627]"}`}>
              <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </Magnetic>
      )}
    </div>
  );
}

// ท้ายแต่ละหน้า: แถบ "หน้าถัดไป" ตัวใหญ่ (พื้นทองกวาดขึ้นเมื่อชี้) + ลิงก์หน้าก่อนหน้า
export function PageNav({ id }: { id: SectionId }) {
  const i = SECTIONS.findIndex((s) => s.id === id);
  const prev = SECTIONS[i - 1];
  const next = SECTIONS[i + 1];
  const to = next ? { href: next.href, th: next.th, label: "หน้าถัดไป" } : { href: "/", th: "หน้าแรก", label: "กลับไปที่" };
  return (
    <nav aria-label="หมวดก่อนหน้าและถัดไป" className="mt-24 bg-[#041627] pb-36 pt-16 text-white sm:mt-32 sm:pt-20">
      <div className={WRAP}>
        <Link href={to.href} className={`${fx.row} group flex items-end justify-between gap-6 border-y border-white/15 px-2 py-10 transition-colors duration-300 hover:text-[#041627] sm:px-4 sm:py-14`}>
          <span>
            <span className="block text-sm text-white/55 group-hover:text-[#041627]/70">{to.label}</span>
            <span className={`${h} mt-2 block text-5xl font-bold leading-none transition-transform duration-500 group-hover:translate-x-3 sm:text-7xl lg:text-8xl`}>{to.th}</span>
          </span>
          <span className="flex h-16 w-16 flex-none items-center justify-center rounded-full ring-1 ring-white/25 transition-[transform,background-color] duration-500 group-hover:rotate-[-45deg] group-hover:bg-[#041627] group-hover:text-[#E3C46B] group-hover:ring-0 sm:h-20 sm:w-20">
            <ArrowRight className="h-7 w-7" />
          </span>
        </Link>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-sm">
          {prev ? (
            <Link href={prev.href} className={`${fx.uline} inline-flex min-h-11 items-center gap-2 font-semibold text-white/75 hover:text-white`}>
              <ArrowLeft className="h-4 w-4" /> {prev.th}
            </Link>
          ) : (
            <span />
          )}
          <Link href="/" className={`${fx.uline} inline-flex min-h-11 items-center font-semibold text-white/75 hover:text-white`}>
            หน้าแรก FA Thailand
          </Link>
        </div>
      </div>
    </nav>
  );
}

// ท้ายเว็บ: แถบผู้สนับสนุน (พื้นเทาต่อลงไปใต้มุมโค้ง) · คอลัมน์ลิงก์บนพื้นน้ำเงินเข้ม · บรรทัดลิขสิทธิ์ + นโยบายคุ้มครองข้อมูล
export async function FaFooter() {
  const CONTACT = await faContact();
  return (
    <footer className="mt-16 bg-[#dfe0e2]">
      <OfficialPartners />
      <div className="relative isolate overflow-hidden rounded-t-[2.5rem] bg-[#082941] text-white/65 sm:rounded-t-[3.5rem]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 text-sm sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link href="/" className="flex items-center gap-3">
              <BrandLogo tone="white" className="h-12" />
              <span className={`${h} text-base font-semibold leading-tight text-white`}>
                FA Thailand
                <span className="block text-xs font-normal text-white/70">สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์</span>
              </span>
            </Link>
            <p className="mt-5 max-w-sm leading-relaxed">{CONTACT.address}</p>
            <p className="mt-2">
              <a href={CONTACT.phoneHref} className="hover:text-white">
                {CONTACT.phone}
              </a>
              {" · "}
              <a href={`mailto:${CONTACT.email}`} className="hover:text-white">
                {CONTACT.email}
              </a>
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8">
            {[
              { t: "สมาคมฯ", links: SECTIONS.slice(0, 3) },
              { t: "ข้อมูล", links: SECTIONS.slice(3, 6) },
              { t: "บริการ", links: SECTIONS.slice(6) },
            ].map((col) => (
              <div key={col.t}>
                <p className={`${h} text-sm font-medium text-[#CDBB7E]`}>{col.t}</p>
                <ul className="mt-3 space-y-2">
                  {col.links.map((s) => (
                    <li key={s.id}>
                      <Link href={s.href} className="hover:text-white hover:underline">
                        {s.th}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div>
              <p className={`${h} text-sm font-medium text-[#CDBB7E]`}>เว็บไซต์ในเครือ</p>
              <ul className="mt-3 space-y-2">
                <li>
                  <Link href="/technical" className="hover:text-white hover:underline">
                    ฝ่ายเทคนิค
                  </Link>
                </li>
                <li>
                  <a href={THAI_LEAGUE_URL} target="_blank" rel="noopener noreferrer" className="hover:text-white hover:underline">
                    ไทยลีก ↗
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs sm:px-6">
            <p>© {new Date().getFullYear()} สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์</p>
            <PrivacyButton className="font-semibold text-white/80 hover:text-white hover:underline" />
          </div>
        </div>
      </div>
    </footer>
  );
}
