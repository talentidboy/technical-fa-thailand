"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { display } from "@/components/typefaces/federation";
import { NEWS_CAT_LABEL, type NewsCat } from "@/lib/fa-home";

const h = display.className;

// หน้าข่าวสาร (/news): ข่าวทั้งหมดเรียงใหม่สุดก่อน (ตาราง 3 คอลัมน์) · กรองตามหมวดของหลังบ้าน (ข่าวสมาคมฯ · ฟุตบอลชาย · ฟุตบอลหญิง) พร้อมจำนวน
// การ์ดไม่มีกล่อง: ภาพโค้ง สีเต็ม ไม่มีอะไรทับ · หมวด/วันที่/หัวข่าวอยู่ใต้ภาพ · ไม่มีโมชันตกแต่ง (ชี้แล้วภาพขยายนิดเดียว)
export type NewsListItem = { key: string; title: string; date: string; image: string | null; href: string; cat: NewsCat };
const CATS: NewsCat[] = ["fa", "men", "women"];

export function NewsArchive({ items }: { items: NewsListItem[] }) {
  const [cat, setCat] = useState<NewsCat | null>(null);
  const shown = cat ? items.filter((n) => n.cat === cat) : items;
  const tabs = [{ k: null, label: "ทั้งหมด", n: items.length }, ...CATS.map((k) => ({ k, label: NEWS_CAT_LABEL[k], n: items.filter((x) => x.cat === k).length }))].filter((t) => t.n > 0);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 border-b border-[#041627]/10 pb-6">
        <h2 className={`${h} text-3xl font-bold text-[#041627] sm:text-4xl`}>ข่าวทั้งหมด</h2>
        <div role="tablist" aria-label="หมวดข่าว" className="-mx-1 flex max-w-full gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {tabs.map((t) => (
            <button
              key={t.k ?? "all"}
              type="button"
              role="tab"
              aria-selected={cat === t.k}
              onClick={() => setCat(t.k)}
              className={`inline-flex min-h-11 flex-none items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${cat === t.k ? "bg-[#041627] text-white" : "bg-white text-slate-600 ring-1 ring-[#041627]/10 hover:text-[#041627] hover:ring-[#041627]/30"}`}
            >
              {t.label}
              <span className={`text-xs tabular-nums ${cat === t.k ? "text-[#E3C46B]" : "text-slate-400"}`}>{t.n}</span>
            </button>
          ))}
        </div>
      </div>

      <ul key={cat ?? "all"} className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((n) => (
          <li key={n.key}>
            <NewsTile n={n} />
          </li>
        ))}
      </ul>
    </>
  );
}

// การ์ดข่าวไม่มีกล่อง (ใช้ซ้ำท้ายหน้าอ่านข่าว)
export function NewsTile({ n }: { n: NewsListItem }) {
  return (
    <Link href={n.href} className="group block">
      <span className="relative block aspect-16/10 overflow-hidden rounded-[1.25rem] bg-[#0C3A5D]">
        {n.image ? (
          <Image src={n.image} alt="" fill sizes="(min-width: 1024px) 26rem, (min-width: 640px) 45vw, 100vw" className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]" />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-[#0C3A5D] to-[#041627]">
            <BrandLogo tone="white" className="h-1/3 opacity-50" />
          </span>
        )}
      </span>
      <span className="mt-4 flex flex-wrap items-center gap-x-2 text-xs">
        <span className="font-bold text-[#9B7F2E]">{NEWS_CAT_LABEL[n.cat]}</span>
        <span aria-hidden className="text-slate-300">·</span>
        <span className="text-slate-500">{n.date}</span>
      </span>
      <span className={`${h} mt-2 line-clamp-3 text-lg font-semibold leading-snug text-[#041627] transition-colors group-hover:text-[#0C3A5D] group-hover:underline group-hover:decoration-[#E3C46B] group-hover:decoration-2 group-hover:underline-offset-4`}>{n.title}</span>
    </Link>
  );
}
