import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Tilt } from "@/components/fa-home/FaMotion";
import { display } from "@/components/typefaces/federation";
import { section, type BoardMember, type SectionId } from "@/lib/fa-home";
import { NT_MEN, NT_WOMEN } from "@/lib/nt-labels";

// ชิ้นส่วนดีไซน์ของเว็บสมาคมฯ — โทนมน นุ่ม แบบหน้าแรกฝ่ายเทคนิค (การ์ดมุมโค้งใหญ่ · ปุ่มทรงแคปซูล · เงานุ่ม · หัวข้อ Kanit ตัวตรงไม่เอียง)
// สี: กรมท่า #0C3A5D · ขาว · ทอง #9B8740 (ตัวทองบนพื้นขาว #7D6B2C · บนพื้นกรมท่า #CDBB7E)

export const h = display.className;

export const BTN_GOLD =
  "inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#9B8740] px-6 text-sm font-semibold text-[#051A2B] shadow-[0_12px_30px_-12px_rgb(155_135_64/0.75)] transition-colors hover:bg-[#B19C55]";
export const BTN_GLASS =
  "inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white/10 px-6 text-sm font-semibold text-white ring-1 ring-white/30 backdrop-blur-md transition-colors hover:bg-white/20";
export const BTN_NAVY = "inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#0C3A5D] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#082941]";
export const BTN_SOFT =
  "inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white px-5 text-sm font-semibold text-[#0C3A5D] ring-1 ring-[#0C3A5D]/15 transition-colors hover:bg-[#0C3A5D] hover:text-white";
export const CARD = "rounded-3xl bg-white ring-1 ring-black/5 shadow-[0_24px_48px_-34px_rgb(8_41_65/0.45)]";
export const CARD_HOVER = "transition-[transform,box-shadow] duration-500 hover:-translate-y-1 hover:shadow-[0_32px_60px_-34px_rgb(8_41_65/0.55)]";

// ข้อความนำหัวข้อ: เส้นทองสั้น + ข้อความ
export function Eyebrow({ children, dark = false, className = "" }: { children: React.ReactNode; dark?: boolean; className?: string }) {
  return (
    <p className={`flex items-center gap-3 text-sm font-medium ${dark ? "text-[#CDBB7E]" : "text-[#7D6B2C]"} ${className}`}>
      <span aria-hidden className="h-px w-8 flex-none bg-[#9B8740]" />
      {children}
    </p>
  );
}

// หัวข้อแต่ละส่วนบนหน้าแรก: ข้อความนำ (ชื่ออังกฤษ) + ชื่อหมวด + ปุ่ม "ดูทั้งหมด" ไปหน้าของหมวดนั้น
export function SectionHead({ id, dark = false, title, more = true }: { id: SectionId; dark?: boolean; title?: string; more?: boolean }) {
  const s = section(id);
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div>
        <Eyebrow dark={dark}>{s.en}</Eyebrow>
        <h2 className={`${h} mt-3 text-3xl font-semibold leading-tight sm:text-5xl ${dark ? "text-white" : "text-[#0C3A5D]"}`}>{title ?? s.th}</h2>
      </div>
      {more && (
        <Link href={s.href} className={dark ? `${BTN_GLASS} min-h-11 px-5` : BTN_SOFT}>
          ดูทั้งหมด <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

// การ์ดข่าว (แบบเดียวกับหน้าแรกใหม่): เอียงตามเมาส์ + แสงสะท้อน · ภาพซูมเมื่อชี้ · ป้ายหมวดบนภาพ · external = ลิงก์ภายนอก (เปิดแท็บใหม่)
export type NewsCardItem = { key: string; title: string; date: string; image: string | null; href: string; external: boolean; tag?: string | null };
const TAG_TH: Record<string, string> = { "National Team Men": NT_MEN, "National Team Women": NT_WOMEN };
export function NewsCard({ n, priority = false }: { n: NewsCardItem; priority?: boolean }) {
  const body = (
    <>
      <span className="relative block aspect-16/10 overflow-hidden bg-[#0C3A5D]">
        {n.image ? (
          <Image src={n.image} alt="" fill priority={priority} sizes="(min-width: 1024px) 26rem, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]" />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-[#0C3A5D] to-[#041627]">
            <BrandLogo tone="white" className="h-1/3 opacity-50" />
          </span>
        )}
        {n.tag && <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-[#0C3A5D] backdrop-blur">{TAG_TH[n.tag] ?? n.tag}</span>}
      </span>
      <span className="flex flex-1 flex-col p-5 sm:p-6">
        <span className="text-xs text-slate-500">{n.date}</span>
        <span className={`${h} mt-1.5 line-clamp-3 text-lg font-semibold leading-snug text-[#041627]`}>{n.title}</span>
        <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-bold text-[#9B7F2E]">
          {n.external ? "อ่านต่อ" : "อ่านข่าว"}
          {n.external ? <ArrowUpRight className="h-4 w-4" /> : <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1.5" />}
        </span>
      </span>
    </>
  );
  const cls = "flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-white ring-1 ring-[#041627]/5";
  return (
    <Tilt className="h-full rounded-[1.75rem]">
      {n.external ? (
        <a href={n.href} target="_blank" rel="noopener noreferrer" className={cls}>
          {body}
        </a>
      ) : (
        <Link href={n.href} className={cls}>
          {body}
        </Link>
      )}
    </Tilt>
  );
}

// ข่าวนำภาพใหญ่ (หัวข่าวบนภาพ) — ใช้ในหน้าข่าวสาร/ไฮไลต์
export function NewsLead({ n, label = "ข่าวล่าสุด" }: { n: NewsCardItem; label?: string }) {
  return (
    <Tilt className="h-full rounded-[2rem]" max={4}>
      <Link href={n.href} className="relative isolate flex h-full min-h-[26rem] flex-col justify-end overflow-hidden rounded-[2rem] bg-[#041627] p-6 text-white sm:min-h-[34rem] sm:p-10">
        {n.image && <Image src={n.image} alt="" fill priority sizes="(min-width: 1024px) 56rem, 100vw" className="-z-20 object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]" />}
        <span className="absolute inset-0 -z-10 bg-linear-to-t from-[#041627] via-[#041627]/50 to-transparent" />
        <span className="flex flex-wrap items-center gap-3 text-xs">
          <span className="rounded-full bg-[#E3C46B] px-3 py-1 font-bold text-[#041627]">{n.tag ? (TAG_TH[n.tag] ?? n.tag) : label}</span>
          <span className="text-white/75">{n.date}</span>
        </span>
        <span className={`${h} mt-4 block max-w-3xl text-[1.75rem] font-bold leading-snug sm:text-[2.6rem]`}>{n.title}</span>
        <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#E3C46B]">
          อ่านข่าว <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1.5" />
        </span>
      </Link>
    </Tilt>
  );
}

// การ์ดบุคคลในสภากรรมการ — ภาพแนวนอน 3:2 ตามต้นฉบับ
export function MemberCard({ m, big = false }: { m: BoardMember; big?: boolean }) {
  return (
    <figure className={`group flex h-full flex-col overflow-hidden ${CARD} ${CARD_HOVER}`}>
      <div className="relative aspect-3/2 overflow-hidden bg-[#0C3A5D]">
        <Image src={m.photo} alt={m.name} fill sizes={big ? "(min-width: 1024px) 40rem, 100vw" : "(min-width: 1024px) 18rem, (min-width: 640px) 33vw, 50vw"} className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
      </div>
      <figcaption className={big ? "p-6 sm:p-8" : "p-4 sm:p-5"}>
        <p className={`${h} font-medium leading-snug text-[#0C3A5D] ${big ? "text-2xl sm:text-3xl" : "text-base sm:text-lg"}`}>{m.name}</p>
        <p className={`mt-1 leading-snug text-[#7D6B2C] ${big ? "text-base" : "text-xs sm:text-sm"}`}>{m.role}</p>
      </figcaption>
    </figure>
  );
}
