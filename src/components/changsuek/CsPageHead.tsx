import { CrestRings, Dashes, Embers, Floodlights, Marquee, PitchLines } from "./CsArt";
import { Crumbs, h } from "./CsUi";
import fx from "./cs.module.css";
import { thaiTrack } from "@/lib/thai-tracking";

// หัวหน้าย่อยของช้างศึก (โปรแกรม-ผล · ข่าว · สถิติ · เครดิต): ฉากสนามกลางคืน (เส้นสนามวาดเอง · ไฟสนาม · ละอองแสง) · ชื่อหน้า · ตรากลางวงแหวน · แถบตัวอักษรวิ่ง
export function CsPageHead({ crumb, eyebrow, title, sub, band = ["CHANGSUEK", "WAR ELEPHANTS", "THAILAND"], children }: { crumb: string; eyebrow: string; title: string; sub?: string; band?: string[]; children?: React.ReactNode }) {
  return (
    <>
      <section className="relative isolate overflow-hidden">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(110%_80%_at_75%_0%,#1b4178_0%,#050E1A_70%)] [mask-image:linear-gradient(to_bottom,black_70%,transparent)]">
          <PitchLines className="absolute inset-x-0 bottom-0 h-[80%] w-full text-white/[0.12] [transform:perspective(900px)_rotateX(50deg)_scale(1.3)]" />
          <Floodlights />
          <Embers count={14} />
        </div>
        <div className="mx-auto max-w-7xl px-4 pb-14 pt-28 sm:px-6 sm:pb-20">
          <Crumbs items={[{ href: "/chang-suek", label: "ช้างศึก" }, { label: crumb }]} />
          <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div>
              <p className={`${fx.rise} flex items-center gap-3 text-xs font-semibold uppercase ${thaiTrack(eyebrow, "tracking-[0.25em]")} text-[#CDBB7E]`}>
                <span aria-hidden className="h-1.5 w-10 -skew-x-[24deg] bg-[#D21F3C]" />
                {eyebrow}
              </p>
              <h1 className={`${h} ${fx.unmask} mt-6 text-4xl font-semibold uppercase leading-snug sm:text-7xl`} style={{ animationDelay: "80ms" }}>
                {title}
              </h1>
              <Dashes className="mt-5" />
              {sub && (
                <p className={`${fx.rise} mt-6 max-w-2xl leading-relaxed text-white/70`} style={{ animationDelay: "200ms" }}>
                  {sub}
                </p>
              )}
            </div>
            <CrestRings className="hidden w-72 lg:block" />
          </div>
          {children && <div className="mt-14">{children}</div>}
        </div>
      </section>
      <Marquee tone="line" className="mb-16 sm:mb-20" words={band} />
    </>
  );
}
