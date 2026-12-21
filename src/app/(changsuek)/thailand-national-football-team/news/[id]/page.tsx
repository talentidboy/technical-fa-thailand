import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays } from "lucide-react";
import { Reveal } from "@/components/g15/Reveal";
import { CopyLinkButton } from "@/components/course/CopyLinkButton";
import { Crumbs, CsShell, h } from "@/components/changsuek/CsUi";
import fx from "@/components/changsuek/cs.module.css";
import type { FaBlock, FaImage } from "@/lib/fa-articles";
import { faNewsArticle, faNtNews } from "@/lib/fa-cms/store";
import { faMeta, faNewsDate } from "@/lib/fa-home";
import { NT_NAME, NT_NEWS, ntTag } from "@/lib/nt-labels";

// ข่าวหมวดฟุตบอลชาย/หญิง ทีมชาติไทย (ข่าวใหม่จากหลังบ้านเปิดได้ทันที — ไม่จำกัดเฉพาะข่าวตอน build)
export const revalidate = 300;

// เฉพาะข่าวหมวดทีมชาติ — ข่าวสมาคมฯ ทั่วไปอ่านที่ /news/fa-<slug>
async function ntArticle(id: string) {
  const a = await faNewsArticle(id);
  return a?.tag ? a : null;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await ntArticle(id);
  if (!a) return { title: "ไม่พบข่าว" };
  const lead = a.blocks.find((b): b is Extract<FaBlock, { p: string }> => "p" in b)?.p ?? a.title;
  return faMeta({ title: `${a.title} — ${NT_NAME}`, description: lead.slice(0, 160), path: `/thailand-national-football-team/news/${a.id}`, image: a.cover?.src });
}

type Part = { kind: "text"; b: Exclude<FaBlock, { img: FaImage }> } | { kind: "gallery"; imgs: FaImage[] };

// อ่านข่าวฟุตบอลทีมชาติไทย — ภาพปกเต็มจอ หัวข่าวตัวหนาเอียง · เนื้อข่าวบนพื้นมืด · ภาพหลายภาพจัดเป็นตาราง · ข่าวอื่นๆ
export default async function ChangsuekArticle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [a, NEWS] = await Promise.all([ntArticle(id), faNtNews()]);
  if (!a) notFound();
  const parts: Part[] = [];
  for (const b of a.blocks) {
    if ("img" in b) {
      const last = parts[parts.length - 1];
      if (last?.kind === "gallery") last.imgs.push(b.img);
      else parts.push({ kind: "gallery", imgs: [b.img] });
    } else parts.push({ kind: "text", b });
  }
  const others = NEWS.filter((x) => x.id !== a.id && x.tag === a.tag).slice(0, 3);
  const tagTh = ntTag(a.tag === "National Team Women");
  let firstP = true;

  return (
    <CsShell>
      <section className="relative isolate flex min-h-[78svh] flex-col justify-end overflow-hidden">
        {a.cover && <Image src={a.cover.src} alt={a.title} fill priority sizes="100vw" className={`-z-20 object-cover object-[50%_30%] ${fx.kenburns}`} />}
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#050E1A] via-[#050E1A]/70 to-[#050E1A]/30" />
        <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-28 sm:px-6 sm:pb-16">
          <Crumbs items={[{ href: "/thailand-national-football-team", label: NT_NAME }, { href: "/thailand-national-football-team/news", label: "ข่าว" }, { label: tagTh }]} />
          <p className={`${fx.rise} mt-8 flex flex-wrap items-center gap-3 text-sm`}>
            <span className="rounded-full bg-[#D21F3C] px-3 py-1 text-xs font-semibold">{tagTh}</span>
            <span className="inline-flex items-center gap-1.5 text-white/75">
              <CalendarDays className="h-4 w-4 text-[#CDBB7E]" />
              {faNewsDate(a.date)}
            </span>
          </p>
          <h1 className={`${h} ${fx.rise} mt-4 text-3xl font-semibold leading-tight sm:text-5xl`} style={{ animationDelay: "80ms" }}>
            {a.title}
          </h1>
        </div>
      </section>

      <article className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="space-y-6 text-[1.0625rem] leading-[1.9] text-white/80">
          {parts.map((part, i) => {
            if (part.kind === "gallery")
              return (
                <div key={i} className={`grid gap-3 ${part.imgs.length > 1 ? "sm:grid-cols-2" : ""}`}>
                  {part.imgs.map((img) => (
                    <Reveal key={img.src}>
                      <Image src={img.src} alt="" width={img.w} height={img.h} sizes="(min-width: 640px) 46rem, 100vw" className="h-auto w-full rounded-2xl ring-1 ring-white/10" />
                    </Reveal>
                  ))}
                </div>
              );
            const b = part.b;
            if ("tags" in b)
              return (
                <ul key={i} className="flex flex-wrap gap-2">
                  {b.tags.map((t) => (
                    <li key={t} className="rounded-full bg-white/[0.07] px-3 py-1 text-xs font-semibold text-[#CDBB7E] ring-1 ring-white/10">
                      {t}
                    </li>
                  ))}
                </ul>
              );
            const text = "h" in b ? b.h : b.p;
            const lead = "p" in b && firstP;
            if ("p" in b) firstP = false;
            return (
              <p key={i} className={"h" in b ? `${h} text-xl font-semibold leading-snug text-white` : lead ? "border-l-4 border-[#D21F3C] pl-5 text-lg font-medium leading-[1.85] text-white sm:text-xl" : undefined}>
                {text.split("\n").map((line, j) => (
                  <span key={j}>
                    {j > 0 && <br />}
                    {line}
                  </span>
                ))}
              </p>
            );
          })}
        </div>
        {a.link && (
          <a href={a.link} target="_blank" rel="noopener noreferrer" className="mt-10 inline-flex min-h-11 items-center gap-2 rounded-full bg-white/10 px-5 text-sm font-semibold text-white ring-1 ring-white/15 transition-colors hover:bg-white/20">
            ลิงก์ที่เกี่ยวข้อง <ArrowUpRight className="h-4 w-4" />
          </a>
        )}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-8">
          <Link href="/thailand-national-football-team/news" className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold ring-1 ring-white/20 transition-colors hover:bg-white hover:text-[#050E1A]">
            <ArrowLeft className="h-4 w-4" /> {NT_NEWS}ทั้งหมด
          </Link>
          <CopyLinkButton path={`/thailand-national-football-team/news/${a.id}`} label="คัดลอกลิงก์ข่าว" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-white/10 px-5 text-sm font-semibold text-white ring-1 ring-white/15 transition-colors hover:bg-white/20" />
        </div>
      </article>

      {others.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className={`${h} text-3xl font-semibold uppercase`}>ข่าว{tagTh}อื่นๆ</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((o, i) => (
              <Reveal key={o.id} delay={i * 70}>
                <Link href={`/thailand-national-football-team/news/${o.id}`} className="group block overflow-hidden rounded-[1.5rem] bg-white/[0.04] ring-1 ring-white/[0.08] transition-colors hover:bg-white/[0.08]">
                  <span className="relative block aspect-16/10 overflow-hidden bg-white/10">
                    {o.thumb && <Image src={o.thumb} alt="" fill sizes="(min-width: 1024px) 26rem, 50vw" className={`object-cover transition-transform duration-700 ${fx.ease} group-hover:scale-105`} />}
                  </span>
                  <span className="block p-5">
                    <span className="text-xs text-[#CDBB7E]">{faNewsDate(o.date)}</span>
                    <span className="mt-1 line-clamp-3 block font-semibold leading-snug">{o.title}</span>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-white/80">
                      อ่านต่อ <ArrowRight className={`h-4 w-4 transition-transform duration-300 ${fx.ease} group-hover:translate-x-1`} />
                    </span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </CsShell>
  );
}
