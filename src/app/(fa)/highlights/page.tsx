import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { display, mono as condensed } from "@/components/typefaces/editorial";
import { PageHead, PageNav } from "@/components/fa-home/FaPage";
import { publicDb } from "@/lib/cached-db";
import { toNewsItem } from "@/lib/news";
import { faMeta, section } from "@/lib/fa-home";

export const metadata = faMeta({ title: section("highlights").th, description: section("highlights").desc, path: "/highlights" });
export const revalidate = 300;

const h = display.className;
const c = condensed.className;

// ไฮไลต์: ข่าวอัปเดตหลัก (ข่าวล่าสุด ภาพใหญ่) + ประเด็นสำคัญ (ข่าวถัดไป 4 ข่าว)
export default async function HighlightsPage() {
  const [lead, ...rest] = (await publicDb.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 5 })).map(toNewsItem);
  return (
    <>
      <PageHead id="highlights" />
      <section className="bg-[#EAE3D7]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          {!lead ? (
            <p className="py-6 text-sm text-slate-500">ยังไม่มีข่าวประกาศ</p>
          ) : (
            <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-7">
                <p className={`${c} text-xs font-bold uppercase tracking-[0.2em] text-slate-500`}>News Update</p>
                <Link href={`/news/${lead.id}`} className="group mt-3 block">
                  <div className="relative aspect-16/10 overflow-hidden bg-[#14213D]">
                    {lead.imageUrl && <Image src={lead.imageUrl} alt="" fill priority sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />}
                  </div>
                  <p className="mt-5 text-sm font-semibold text-[#D9342B]">{lead.date}</p>
                  <h2 className={`${h} mt-2 text-2xl font-semibold leading-snug group-hover:underline group-hover:underline-offset-4 sm:text-3xl`}>{lead.title}</h2>
                  <p className="mt-3 line-clamp-3 text-slate-600">{lead.excerpt}</p>
                </Link>
              </div>
              <div className="lg:col-span-5">
                <p className={`${c} text-xs font-bold uppercase tracking-[0.2em] text-slate-500`}>News Highlight</p>
                <ol className="mt-3 divide-y divide-slate-300 border-y-2 border-[#17130E]">
                  {rest.map((n, i) => (
                    <li key={n.id}>
                      <Link href={`/news/${n.id}`} className="group grid grid-cols-[2.5rem_1fr_auto] items-start gap-4 py-5">
                        <span className={`${c} text-3xl font-extrabold leading-none text-slate-300 group-hover:text-[#D9342B]`}>{String(i + 1).padStart(2, "0")}</span>
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold text-slate-500">{n.date}</span>
                          <span className={`${h} mt-1 line-clamp-2 block text-lg font-semibold leading-snug group-hover:underline group-hover:underline-offset-4`}>{n.title}</span>
                        </span>
                        <ArrowUpRight className="mt-1 h-5 w-5 text-slate-400 group-hover:text-[#17130E]" />
                      </Link>
                    </li>
                  ))}
                  {rest.length === 0 && <li className="py-5 text-sm text-slate-500">ประเด็นสำคัญถัดไปจะแสดงที่นี่</li>}
                </ol>
              </div>
            </div>
          )}
        </div>
      </section>
      <PageNav id="highlights" />
    </>
  );
}
