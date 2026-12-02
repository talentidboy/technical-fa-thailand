import { Megaphone } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { toNewsItem } from "@/lib/news";
import { pageMeta } from "@/lib/seo";
import { display } from "@/components/typefaces/display";
import { NewsHeader, NewsFooter } from "@/components/news/NewsChrome";
import { NewsCard, StoryCard } from "@/components/news/NewsCards";

export const metadata = pageMeta({
  title: "ข่าวประกาศ",
  description: "ข่าว กิจกรรม และประกาศล่าสุดจากฝ่ายเทคนิค สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์",
  path: "/news",
});

// หน้ารวมข่าวประกาศ: ข่าวล่าสุดเป็นข่าวเด่นภาพใหญ่ + ข่าวที่เหลือเป็นการ์ด 3 คอลัมน์
export default async function NewsIndexPage() {
  const rows = await prisma.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 60 });
  const [lead, ...rest] = rows.map(toNewsItem);

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f4f0] text-slate-900">
      <NewsHeader />

      <section className="relative isolate overflow-hidden bg-[#04223a] text-white">
        <div className="absolute -left-40 -top-40 -z-10 h-[30rem] w-[30rem] rounded-full bg-amber-400/10 blur-3xl" />
        <div className={`mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-16 ${lead ? "pb-40 sm:pb-48" : "pb-14 sm:pb-16"}`}>
          <p className="flex items-center gap-3 text-sm font-medium text-white/70">
            <span className="h-px w-10 flex-none bg-amber-300" />
            ฝ่ายเทคนิค สมาคมกีฬาฟุตบอลแห่งประเทศไทย
          </p>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <h1 className={`${display.className} text-5xl font-semibold leading-none sm:text-7xl`}>ข่าวประกาศ</h1>
            {lead && <p className="text-sm text-white/60">ทั้งหมด {rows.length.toLocaleString("en-US")} ข่าว</p>}
          </div>
        </div>
      </section>

      <main className="flex-1 px-4 pb-20 sm:px-6 sm:pb-28">
        <div className="mx-auto max-w-7xl">
          {!lead ? (
            <div className="mt-10 flex flex-col items-center rounded-3xl border-2 border-dashed border-slate-200 px-6 py-16 text-center">
              <Megaphone className="h-8 w-8 text-slate-300" />
              <p className="mt-3 text-sm text-slate-500">ยังไม่มีข่าวประกาศ</p>
            </div>
          ) : (
            <>
              {/* ข่าวล่าสุด — วางคร่อมแถบหัวหน้า */}
              <NewsCard item={lead} lead priority className="-mt-28 min-h-[24rem] sm:-mt-36 sm:min-h-[30rem] lg:min-h-[34rem]" sizes="(min-width: 1280px) 80rem, 100vw" />
              {rest.length > 0 && (
                <div className="mt-14 grid grid-cols-1 gap-x-6 gap-y-12 sm:mt-16 sm:grid-cols-2 lg:grid-cols-3">
                  {rest.map((item) => (
                    <StoryCard key={item.id} item={item} sizes="(min-width: 1024px) 26rem, (min-width: 640px) 50vw, 100vw" />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <NewsFooter />
    </div>
  );
}
