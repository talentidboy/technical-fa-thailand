import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, Megaphone } from "lucide-react";
import { display } from "@/components/typefaces/display";
import type { NewsItem } from "@/lib/news";

function Meta({ item, dark }: { item: NewsItem; dark?: boolean }) {
  return (
    <p className={`flex flex-wrap items-center gap-2 text-xs ${dark ? "text-white/75" : "text-slate-500"}`}>
      {item.tag && <span className="rounded-full bg-amber-400 px-2.5 py-0.5 font-semibold text-[#073c5e]">{item.tag}</span>}
      <span>{item.date}</span>
    </p>
  );
}

// การ์ดข่าวแบบภาพเต็มใบ ตัวอักษรวางบนเงาไล่สีด้านล่าง — สูงเท่าไรก็สวย (ข่าวเด่น / คอลัมน์ข้างที่ยืดตามข่าวเด่น)
// lead = ข่าวเด่น: หัวข้อใหญ่ + คำโปรย + "อ่านต่อ" · ใบเล็ก: หัวข้อ 2 บรรทัด + ปุ่มลูกศรมุมขวาบน
export function NewsCard({ item, lead = false, sizes, className = "", priority = false }: { item: NewsItem; lead?: boolean; sizes: string; className?: string; priority?: boolean }) {
  return (
    <Link
      href={`/news/${item.id}`}
      className={`group relative isolate flex overflow-hidden rounded-3xl bg-[#073c5e] text-white shadow-[0_24px_48px_-30px_rgb(4_34_58/0.65)] ring-1 ring-black/5 ${className}`}
    >
      {item.imageUrl ? (
        <Image src={item.imageUrl} alt="" fill sizes={sizes} priority={priority} className="-z-20 object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-105" />
      ) : (
        <Megaphone className="absolute right-6 top-6 -z-20 h-24 w-24 text-white/10" />
      )}
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#04223a] via-[#04223a]/55 via-45% to-[#04223a]/0" />
      {!lead && (
        <span className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/30 backdrop-blur-md transition-colors group-hover:bg-amber-400 group-hover:text-[#073c5e]">
          <ArrowUpRight className="h-4 w-4" />
        </span>
      )}
      <div className={`mt-auto w-full ${lead ? "p-6 sm:p-9" : "p-5 sm:p-6"}`}>
        <Meta item={item} dark />
        <h3 className={`${display.className} mt-2.5 font-semibold leading-snug ${lead ? "line-clamp-3 text-2xl sm:text-4xl" : "line-clamp-2 text-lg sm:text-xl"}`}>{item.title}</h3>
        {lead && (
          <>
            <p className="mt-3 line-clamp-2 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">{item.excerpt}</p>
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-amber-300">
              อ่านต่อ
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </>
        )}
      </div>
    </Link>
  );
}

// การ์ดข่าวแบบภาพบน-ข้อความล่าง (หน้ารวมข่าว / ข่าวอื่นๆ ท้ายหน้าอ่านข่าว)
export function StoryCard({ item, sizes }: { item: NewsItem; sizes: string }) {
  return (
    <Link href={`/news/${item.id}`} className="group flex h-full flex-col">
      <div className="relative aspect-16/10 overflow-hidden rounded-2xl bg-[#073c5e] shadow-[0_18px_36px_-26px_rgb(4_34_58/0.6)] ring-1 ring-black/5">
        {item.imageUrl ? (
          <Image src={item.imageUrl} alt="" fill sizes={sizes} className="object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
        ) : (
          <Megaphone className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 text-white/20" />
        )}
      </div>
      <div className="mt-4 flex flex-1 flex-col">
        <Meta item={item} />
        <h3 className={`${display.className} mt-2 line-clamp-2 text-lg font-semibold leading-snug text-slate-900 transition-colors group-hover:text-[#073c5e] sm:text-xl`}>{item.title}</h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500">{item.excerpt}</p>
        <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-[#073c5e]">
          อ่านต่อ
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}
