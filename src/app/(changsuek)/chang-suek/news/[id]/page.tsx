import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react";
import { Reveal } from "@/components/g15/Reveal";
import { CopyLinkButton } from "@/components/course/CopyLinkButton";
import { Dashes, Embers, Floodlights, Marquee, PitchLines } from "@/components/changsuek/CsArt";
import { Crumbs, CsShell, h } from "@/components/changsuek/CsUi";
import fx from "@/components/changsuek/cs.module.css";
import { FA_ARTICLES, type FaBlock, type FaImage } from "@/lib/fa-articles";
import { faMeta, faNewsDate } from "@/lib/fa-home";

const NEWS = FA_ARTICLES.filter((a) => a.tag);
export const dynamicParams = false;
export function generateStaticParams() {
  return NEWS.map((a) => ({ id: a.id }));
}
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = NEWS.find((x) => x.id === id);
  if (!a) return { title: "ไม่พบข่าว" };
  const lead = a.blocks.find((b): b is Extract<FaBlock, { p: string }> => "p" in b)?.p ?? a.title;
  return faMeta({ title: `${a.title} — ช้างศึก`, description: lead.slice(0, 160), path: `/chang-suek/news/${a.id}`, image: a.cover?.src });
}

type Part = { kind: "text"; b: Exclude<FaBlock, { img: FaImage }> } | { kind: "gallery"; imgs: FaImage[] };

// อ่านข่าวช้างศึก — ภาพปกเต็มจอ หัวข่าวตัวหนาเอียง · เนื้อข่าวบนพื้นมืด · ภาพหลายภาพจัดเป็นตาราง · ข่าวอื่นๆ
export default async function ChangsuekArticle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = NEWS.find((x) => x.id === id);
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
  const tagTh = a.tag === "National Team Women" ? "ทีมชาติหญิง" : "ทีมชาติชาย";
  let firstP = true;

  return (
    <CsShell>
      <section className="relative isolate overflow-hidden">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(110%_80%_at_75%_0%,#1b4178_0%,#050E1A_70%)] [mask-image:linear-gradient(to_bottom,black_65%,transparent)]">
          <PitchLines className="absolute inset-x-0 top-0 h-[34rem] w-full text-white/[0.1] [transform:perspective(900px)_rotateX(50deg)_scale(1.3)]" />
          <Floodlights />
          <Embers count={12} />
        </div>
        <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-28 sm:px-6 sm:pb-16">
          <Crumbs items={[{ href: "/chang-suek", label: "ช้างศึก" }, { href: "/chang-suek/news", label: "ข่าว" }, { label: tagTh }]} />
          <p className={`${fx.rise} mt-10 flex flex-wrap items-center gap-3 text-sm`}>
            <span className="rounded-full bg-[#D21F3C] px-3 py-1 text-xs font-semibold">{tagTh}</span>
            <span className="inline-flex items-center gap-1.5 text-white/75">
              <CalendarDays className="h-4 w-4 text-[#CDBB7E]" />
              {faNewsDate(a.date)}
            </span>
          </p>
          <h1 className={`${h} ${fx.unmask} mt-5 text-2xl font-semibold normal-case leading-relaxed sm:text-4xl sm:leading-relaxed`} style={{ animationDelay: "80ms" }}>
            {a.title}
          </h1>
          <Dashes className="mt-6" />
          {a.cover && (
            <div className={`${fx.rise} relative mx-auto mt-10 w-fit max-w-full`} style={{ animationDelay: "200ms" }}>
              <span aria-hidden className="absolute inset-0 translate-x-3 translate-y-3 -rotate-1 rounded-[2rem] bg-[#D21F3C]" />
              <Image src={a.cover.src} alt={a.title} width={a.cover.w} height={a.cover.h} priority sizes="(min-width: 1024px) 62rem, 100vw" className="relative block h-auto max-h-[75svh] w-auto max-w-full rounded-[2rem] ring-1 ring-white/15" />
            </div>
          )}
        </div>
      </section>

      <Marquee className="-rotate-1" words={["CHANGSUEK", "WAR ELEPHANTS", "THAILAND NATIONAL TEAMS"]} />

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
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-8">
          <Link href="/chang-suek/news" className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold ring-1 ring-white/20 transition-colors hover:bg-white hover:text-[#050E1A]">
            <ArrowLeft className="h-4 w-4" /> ข่าวช้างศึกทั้งหมด
          </Link>
          <CopyLinkButton path={`/chang-suek/news/${a.id}`} label="คัดลอกลิงก์ข่าว" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-white/10 px-5 text-sm font-semibold text-white ring-1 ring-white/15 transition-colors hover:bg-white/20" />
        </div>
      </article>

      {others.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className={`${h} text-3xl font-semibold uppercase`}>ข่าว{tagTh}อื่นๆ</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((o, i) => (
              <Reveal key={o.id} delay={i * 70}>
                <Link href={`/chang-suek/news/${o.id}`} className="group block overflow-hidden rounded-[1.5rem] bg-white/[0.04] ring-1 ring-white/[0.08] transition-colors hover:bg-white/[0.08]">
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
