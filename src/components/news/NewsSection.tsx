import Link from "next/link";
import { ArrowRight, Megaphone } from "lucide-react";
import { display } from "@/components/typefaces/display";
import { NewsCard } from "@/components/news/NewsCards";
import type { NewsItem } from "@/lib/news";

export type { NewsItem };

// ข่าวประกาศหน้าแรก: ข่าวเด่นภาพใหญ่ + ข่าวถัดไปอีกสูงสุด 3 ข่าวในคอลัมน์ขวา (ยืดสูงเท่าข่าวเด่นเสมอ ไม่เหลือที่ว่าง)
// มือถือเรียงลงทีละใบ · ข่าวทั้งหมดอยู่ที่ /news
export function NewsSection({ items }: { items: NewsItem[] }) {
  const [lead, ...rest] = items.slice(0, 4);

  return (
    <section id="news" className="scroll-mt-20 px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className={`${display.className} text-3xl font-semibold text-[#073c5e] sm:text-6xl`}>ข่าวประกาศ</h2>
            <p className="mt-2 text-sm text-slate-500">ข่าวและกิจกรรมล่าสุดของฝ่ายเทคนิค</p>
          </div>
          {lead && (
            <Link
              href="/news"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-[#073c5e] shadow-sm ring-1 ring-slate-200 transition-colors hover:bg-[#073c5e] hover:text-white"
            >
              ดูข่าวทั้งหมด
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        {!lead ? (
          <div className="mt-8 flex flex-col items-center rounded-3xl border-2 border-dashed border-slate-200 px-6 py-14 text-center sm:mt-12">
            <Megaphone className="h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm text-slate-500">ยังไม่มีข่าวประกาศ</p>
          </div>
        ) : (
          <div className={`mt-8 grid gap-4 sm:mt-12 sm:gap-5 ${rest.length ? "lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]" : ""}`}>
            <NewsCard item={lead} lead className="min-h-[24rem] sm:min-h-[32rem]" sizes="(min-width: 1024px) 60vw, 100vw" />
            {rest.length > 0 && (
              <div className="flex flex-col gap-4 sm:grid sm:grid-cols-2 sm:gap-5 lg:flex lg:flex-col">
                {rest.map((item) => (
                  <NewsCard key={item.id} item={item} className="min-h-[14rem] flex-1 lg:min-h-[9.5rem]" sizes="(min-width: 1024px) 35vw, (min-width: 640px) 50vw, 100vw" />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
