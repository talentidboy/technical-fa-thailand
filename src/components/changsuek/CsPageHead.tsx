import Image from "next/image";
import { CREST, Crumbs, h } from "./CsUi";
import fx from "./cs.module.css";
import { thaiTrack } from "@/lib/thai-tracking";

// หัวหน้าย่อยของช้างศึก (โปรแกรม-ผล · ข่าว · สถิติ): คำอังกฤษโปร่งตัวโตเลื่อนเข้า · ชื่อหน้าตัวหนาเอียง · ตราลอย
export function CsPageHead({ crumb, eyebrow, title, ghost, sub, children }: { crumb: string; eyebrow: string; title: string; ghost: string; sub?: string; children?: React.ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden">
      <span aria-hidden className="absolute -left-40 top-0 -z-10 h-[30rem] w-[30rem] rounded-full bg-[#D21F3C]/25 blur-3xl" />
      <span aria-hidden className="absolute -right-32 bottom-0 -z-10 h-[24rem] w-[24rem] rounded-full bg-[#2B5BA8]/20 blur-3xl" />
      <span aria-hidden className={`${h} ${fx.slideInRight} pointer-events-none absolute -right-4 top-24 -z-10 select-none whitespace-nowrap text-[8rem] font-extrabold uppercase italic leading-none text-transparent [-webkit-text-stroke:2px_rgb(255_255_255/0.08)] sm:text-[13rem]`}>
        {ghost}
      </span>
      <div className="mx-auto max-w-7xl px-4 pb-12 pt-28 sm:px-6 sm:pb-16">
        <Crumbs items={[{ href: "/chang-suek", label: "ช้างศึก" }, { label: crumb }]} />
        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div>
            <p className={`${fx.rise} flex items-center gap-3 text-xs font-semibold uppercase ${thaiTrack(eyebrow, "tracking-[0.25em]")} text-[#CDBB7E]`}>
              <span aria-hidden className="h-4 w-1 rounded-full bg-[#D21F3C]" />
              {eyebrow}
            </p>
            <h1 className={`${h} ${fx.rise} mt-4 text-5xl font-extrabold uppercase italic leading-[0.95] tracking-tight sm:text-7xl`} style={{ animationDelay: "70ms" }}>
              {title}
            </h1>
            {sub && (
              <p className={`${fx.rise} mt-5 max-w-2xl text-white/70`} style={{ animationDelay: "140ms" }}>
                {sub}
              </p>
            )}
          </div>
          <Image src={CREST} alt="" aria-hidden width={487} height={640} className={`${fx.float} hidden w-28 drop-shadow-[0_24px_50px_rgb(0_0_0/0.6)] lg:block`} />
        </div>
        {children && <div className="mt-10">{children}</div>}
      </div>
    </section>
  );
}
