import Image from "next/image";
import { CREST, Crumbs, h } from "./CsUi";
import fx from "./cs.module.css";
import { thaiTrack } from "@/lib/thai-tracking";
import { NT_NAME } from "@/lib/nt-labels";

// หัวหน้าย่อยของฟุตบอลทีมชาติไทย (โปรแกรม-ผล · ข่าว · ทำเนียบโค้ช): เส้นทาง · ชื่อหน้า · คำอธิบาย · ตรานิ่ง
// พื้นไล่สีกรมท่าเรียบๆ ไม่มีแสงฟุ้ง/วงเบลอ (ผู้ใช้ไม่เอาแสงตกแต่ง)
export function CsPageHead({ crumb, eyebrow, title, sub, children, crumbs }: { crumb: string; eyebrow: string; title: string; sub?: string; children?: React.ReactNode; crumbs?: { href?: string; label: string }[] }) {
  return (
    <section className="relative isolate overflow-hidden">
      <span aria-hidden className="absolute inset-x-0 top-0 -z-10 h-full bg-[radial-gradient(80%_100%_at_50%_0%,#12305A_0%,#050E1A_70%)]" />
      <div className="mx-auto max-w-7xl px-4 pb-12 pt-28 sm:px-6 sm:pb-16">
        <Crumbs items={crumbs ?? [{ href: "/thailand-national-team", label: NT_NAME }, { label: crumb }]} />
        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div>
            <p className={`${fx.rise} flex items-center gap-3 text-xs font-semibold uppercase ${thaiTrack(eyebrow, "tracking-[0.25em]")} text-[#CDBB7E]`}>
              <span aria-hidden className="h-4 w-1 rounded-full bg-[#D21F3C]" />
              {eyebrow}
            </p>
            <h1 className={`${h} ${fx.rise} mt-4 text-4xl font-semibold uppercase leading-snug sm:text-[3.25rem]`} style={{ animationDelay: "70ms" }}>
              {title}
            </h1>
            {sub && (
              <p className={`${fx.rise} mt-5 max-w-2xl text-white/70`} style={{ animationDelay: "140ms" }}>
                {sub}
              </p>
            )}
          </div>
          <Image src={CREST} alt="" aria-hidden width={487} height={640} className="hidden w-24 lg:block" />
        </div>
        {children && <div className="mt-10">{children}</div>}
      </div>
    </section>
  );
}
