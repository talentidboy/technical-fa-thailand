import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { CopyLinkButton } from "@/components/course/CopyLinkButton";
import { ArticleHero, PageShell, WRAP, readMinutes } from "@/components/fa-home/FaPage";
import { NewsTile } from "@/components/fa-home/NewsIndex";
import { h } from "@/components/fa-home/ui";
import fx from "@/components/fa-home/fa.module.css";
import { faArticleHref, type FaArticle, type FaBlock, type FaImage } from "@/lib/fa-articles";
import type { FaNewsMeta } from "@/lib/fa-cms/store";
import { NEWS_CAT_LABEL, faNewsDate, newsCatOf } from "@/lib/fa-home";
import { SITE_URL } from "@/lib/seo";

// หน้าอ่านข่าวของสมาคมฯ (/news/fa-<id>): หัวข่าวบนพื้นกรมท่า แล้วภาพปกสีเต็มคร่อมลงมา (ไม่มีอะไรทับภาพ — ArticleHero)
// เนื้อข่าวคอลัมน์อ่านง่าย · ย่อหน้าแรกมีเส้นทอง · ภาพในข่าวกว้างกว่าคอลัมน์ข้อความ (ภาพติดกันจัดเป็นตาราง 2 ช่อง)
// ท้ายข่าว: กลับไปหน้าข่าวสาร + แชร์ (Facebook · LINE · คัดลอกลิงก์) · ข่าวอื่นๆ หมวดเดียวกันก่อน (การ์ดแบบหน้าข่าวสาร)
// ไม่มีโมชันตกแต่ง (เดิมภาพเปิดม่านขึ้น/การ์ดเอียง — เอาออก)
type Part = { kind: "text"; b: Exclude<FaBlock, { img: FaImage }> } | { kind: "gallery"; imgs: FaImage[] };
const SHARE = "inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-[#041627] ring-1 ring-[#041627]/12 transition-colors hover:bg-[#041627] hover:text-white";

// all = ข่าวที่เผยแพร่ทั้งหมด (ใช้เลือกข่าวอื่นๆ ท้ายหน้า) · link = ลิงก์ที่เกี่ยวข้องที่ใส่ไว้ในหลังบ้าน
export function FaArticleView({ a, all, link }: { a: FaArticle; all: FaNewsMeta[]; link?: string | null }) {
  const parts: Part[] = [];
  for (const b of a.blocks) {
    if ("img" in b) {
      const last = parts[parts.length - 1];
      if (last?.kind === "gallery") last.imgs.push(b.img);
      else parts.push({ kind: "gallery", imgs: [b.img] });
    } else parts.push({ kind: "text", b });
  }
  const tag = NEWS_CAT_LABEL[newsCatOf(a.tag)];
  const url = encodeURIComponent(new URL(faArticleHref(a.id), SITE_URL).toString());
  const same = all.filter((x) => x.id !== a.id && (x.tag ?? null) === (a.tag ?? null));
  const others = (same.length >= 3 ? same : all.filter((x) => x.id !== a.id)).slice(0, 3);
  const text = a.blocks.map((b) => ("p" in b ? b.p : "h" in b ? b.h : "")).join("");
  let firstP = true;

  return (
    <PageShell>
      <ArticleHero title={a.title} date={faNewsDate(a.date)} tag={tag} cover={a.cover} minutes={readMinutes(text)} />

      <article className="mx-auto w-full max-w-3xl px-4 pb-16 pt-12 sm:px-6 sm:pb-20 sm:pt-16">
        <div className="space-y-7 text-[1.0625rem] leading-[1.95] text-slate-700">
          {parts.map((part, i) => {
            if (part.kind === "gallery")
              return (
                <div key={i} className={`grid gap-3 py-3 lg:-mx-20 ${part.imgs.length > 1 ? "sm:grid-cols-2" : ""}`}>
                  {part.imgs.map((img) => (
                    <Image key={img.src} src={img.src} alt="" width={img.w} height={img.h} sizes={part.imgs.length > 1 ? "(min-width: 1024px) 27rem, (min-width: 640px) 50vw, 100vw" : "(min-width: 1024px) 55rem, 100vw"} className="h-auto w-full rounded-[1.25rem]" />
                  ))}
                </div>
              );
            const b = part.b;
            if ("tags" in b)
              return (
                <ul key={i} className="flex flex-wrap gap-2">
                  {b.tags.map((t) => (
                    <li key={t} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#9B7F2E] ring-1 ring-[#041627]/10">
                      {t}
                    </li>
                  ))}
                </ul>
              );
            const body = "h" in b ? b.h : b.p;
            const lead = "p" in b && firstP;
            if ("p" in b) firstP = false;
            return (
              <p key={i} className={"h" in b ? `${h} pt-2 text-2xl font-bold leading-snug text-[#041627]` : lead ? "border-l-4 border-[#E3C46B] pl-5 text-lg font-medium leading-[1.85] text-[#041627] sm:text-xl" : undefined}>
                {body.split("\n").map((line, j) => (
                  <span key={j}>
                    {j > 0 && <br />}
                    {line}
                  </span>
                ))}
              </p>
            );
          })}
        </div>

        {link && (
          <a href={link} target="_blank" rel="noopener noreferrer" className="mt-10 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-[#041627] ring-1 ring-[#041627]/15 transition-colors hover:bg-[#F2F5F9]">
            ลิงก์ที่เกี่ยวข้อง <ArrowUpRight className="h-4 w-4" />
          </a>
        )}

        <div className="mt-14 flex flex-wrap items-center justify-between gap-x-6 gap-y-5 border-t border-[#041627]/10 pt-8">
          <Link href="/news" className={`${fx.uline} inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#041627]`}>
            <ArrowLeft className="h-4 w-4" /> ข่าวสารทั้งหมด
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm text-slate-500">แชร์ข่าวนี้</span>
            <a href={`https://www.facebook.com/sharer/sharer.php?u=${url}`} target="_blank" rel="noopener noreferrer" className={SHARE}>
              Facebook
            </a>
            <a href={`https://social-plugins.line.me/lineit/share?url=${url}`} target="_blank" rel="noopener noreferrer" className={SHARE}>
              LINE
            </a>
            <CopyLinkButton path={faArticleHref(a.id)} label="คัดลอกลิงก์" className={SHARE} />
          </div>
        </div>
      </article>

      {/* ข่าวอื่นๆ (หมวดเดียวกันก่อน) */}
      {others.length > 0 && (
        <section className="border-t border-[#041627]/10 bg-white pb-36 pt-16 sm:pt-20">
          <div className={WRAP}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className={`${h} text-3xl font-bold text-[#041627] sm:text-4xl`}>{a.tag ? `ข่าว${tag}อื่นๆ` : "ข่าวอื่นๆ"}</h2>
              <Link href="/news" className="group inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#041627] hover:text-[#0C3A5D]">
                ข่าวทั้งหมด <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>
            <ul className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((o) => (
                <li key={o.id}>
                  <NewsTile n={{ key: o.id, title: o.title, date: faNewsDate(o.date), image: o.thumb, href: faArticleHref(o.id), cat: newsCatOf(o.tag) }} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </PageShell>
  );
}
