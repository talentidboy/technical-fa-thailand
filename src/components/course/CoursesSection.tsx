import { ArrowDown, ExternalLink } from "lucide-react";
import { CoreProgramExplorer } from "./CoreProgramExplorer";
import { coreProgramSteps } from "@/lib/coach/program";
import { display, levelTone, SectionHead } from "@/components/coach/CoachUi";

// คงชื่อเดิมไว้ให้ไฟล์อื่นที่ import จากที่นี่ใช้ต่อได้
export { coreProgramSteps };

const h = display.className;

const simpleGroups = [
  {
    code: "GK",
    title: "AFC Goalkeeper Coaching",
    description:
      "หลักสูตรผู้ฝึกสอนผู้รักษาประตู ของสมาพันธ์ฟุตบอลเอเชีย (เอเอฟซี) แบ่งเป็น 3 ระดับ โดยสมาคมฯ ได้วางแผนการศึกษาเพื่อประกาศนียบัตรและใบอนุญาตสำหรับผู้ฝึกสอนเฉพาะด้าน ตามความตั้งใจที่จะยกระดับมาตรฐานฟุตบอลไทยให้สูงขึ้น",
    href: "https://fathailand.org/coaching-detail/AFC-Goalkeeper-Coaching",
    levels: [
      { level: "C", title: 'FA Thailand Goalkeeper "C" Diploma' },
      { level: "B", title: 'AFC Goalkeeper "B" Diploma' },
      { level: "A", title: 'AFC Goalkeeper "A" Diploma' },
    ],
    hex: "#047857",
  },
  {
    code: "FIT",
    title: "AFC Fitness Coaching",
    description:
      "หลักสูตรผู้ฝึกสอนฟิตเนส ของสมาพันธ์ฟุตบอลเอเชีย (เอเอฟซี) แบ่งเป็น 3 ระดับ โดยสมาคมฯ ได้วางแผนการศึกษาเพื่อประกาศนียบัตรและใบอนุญาตสำหรับผู้ฝึกสอนเฉพาะด้าน ตามความตั้งใจที่จะยกระดับมาตรฐานฟุตบอลไทยให้สูงขึ้น",
    href: "https://fathailand.org/coaching-detail/AFC-Fitness-Coaching",
    levels: [
      { level: "C", title: 'FA Thailand Fitness "C" Diploma' },
      { level: "B", title: 'AFC Fitness "B" Diploma' },
      { level: "A", title: 'AFC Fitness "A" Diploma' },
    ],
    hex: "#be123c",
  },
];

function ReadMore({ href }: { href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[#073c5e] hover:underline">
      อ่านต่อที่ fathailand.org
      <ExternalLink className="h-3.5 w-3.5" />
    </a>
  );
}

// หลักสูตรอบรมผู้ฝึกสอนทั้งหมด — อยู่ในหน้าศูนย์อบรม /coach-center (เดิมแยกเป็นหน้า /courses แล้วข้อมูลซ้ำกันไปมา)
// ภาพรวม 3 สายหลักสูตร → สายที่ 1 หลักสูตรหลัก 5 ระดับ (บันได + รายวิชา) → สายที่ 2–3 หลักสูตรเฉพาะทาง
export function CoursesSection() {
  const totalHours = coreProgramSteps.reduce((s, c) => s + c.totalHours, 0);
  const tracks = [
    {
      href: "#level-G",
      title: "AFC Core Program",
      text: "หลักสูตรหลักผู้ฝึกสอน ไต่ขั้นจากพื้นฐานถึงระดับอาชีพ",
      meta: `${totalHours.toLocaleString("en-US")} ชม. G → PRO`,
      hex: "#073c5e",
      chips: coreProgramSteps.map((s) => ({ label: s.level, hex: levelTone(s.level).hex })),
    },
    ...simpleGroups.map((g) => ({
      href: "#specialist",
      title: g.title,
      text: g.code === "GK" ? "หลักสูตรผู้ฝึกสอนผู้รักษาประตู" : "หลักสูตรผู้ฝึกสอนฟิตเนส",
      meta: "3 ระดับ",
      hex: g.hex,
      chips: g.levels.map((l) => ({ label: l.level, hex: g.hex })),
    })),
  ];

  return (
    <section id="courses" className="scroll-mt-16 bg-white px-4 py-20 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-7xl">
        {/* หัวข้อ + คำนำ */}
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:items-end lg:gap-12">
          <div>
            <p className="text-sm font-semibold text-[#a16207]">มาตรฐานสมาพันธ์ฟุตบอลเอเชีย (AFC) · 3 สายหลักสูตร</p>
            <h2 className={`${h} mt-2 text-4xl font-semibold leading-tight text-[#031a2c] sm:text-5xl`}>หลักสูตรอบรมผู้ฝึกสอน</h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-500">
            สมาคมกีฬาฟุตบอลแห่งประเทศไทยฯ ให้ความสำคัญกับการพัฒนาบุคลากรด้านการฝึกสอน เพราะผู้ฝึกสอนคือผู้วางรากฐานให้กับฟุตบอลไทย ตั้งแต่ระดับพื้นฐานจนถึงระดับอาชีพ — อ้างอิงจาก{" "}
            <a href="https://fathailand.org/coaching-education?language=th" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#073c5e] underline-offset-2 hover:underline">
              fathailand.org
            </a>
          </p>
        </div>

        {/* ภาพรวม 3 สาย — กดแล้วเลื่อนลงไปที่รายละเอียดของสายนั้น */}
        <ol className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          {tracks.map((t, i) => (
            <li key={t.title}>
              <a
                href={t.href}
                className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-[#f6f4ef] p-6 ring-1 ring-slate-200/70 transition-[transform,background-color,box-shadow] duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-[0_24px_48px_-28px_rgb(3_26_44/0.45)]"
              >
                <span className="absolute inset-x-0 top-0 h-1" style={{ background: t.hex }} />
                <span className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-500">สายหลักสูตรที่ {i + 1}</span>
                  <ArrowDown className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-y-0.5 group-hover:text-[#031a2c]" />
                </span>
                <span className={`${h} mt-3 text-xl font-semibold text-slate-900 sm:text-2xl`}>{t.title}</span>
                <span className="mt-1 text-sm text-slate-500">{t.text}</span>
                <span className="mt-auto flex items-center justify-between gap-3 pt-6">
                  <span className="flex gap-1">
                    {t.chips.map((c) => (
                      <span key={c.label} className={`${h} flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 text-xs font-semibold text-white`} style={{ background: c.hex }}>
                        {c.label}
                      </span>
                    ))}
                  </span>
                  <span className="flex-none text-xs font-semibold text-slate-600">{t.meta}</span>
                </span>
              </a>
            </li>
          ))}
        </ol>

        {/* สายที่ 1: AFC Core Program */}
        <div className="mt-20 sm:mt-24">
          <SectionHead
            title={"หลักสูตรหลักผู้ฝึกสอน 5 ระดับ"}
            sub="สายหลักสูตรที่ 1 — ผ่านระดับก่อนหน้าแล้วจึงสมัครระดับถัดไป · กดที่ขั้นบันไดเพื่อดูชั่วโมงเรียนและรายวิชา"
            action={<ReadMore href="https://fathailand.org/coaching-detail/AFC-Core-Program" />}
          />
          <CoreProgramExplorer steps={coreProgramSteps} />
        </div>

        {/* สายที่ 2–3: ผู้รักษาประตู + ฟิตเนส */}
        <div id="specialist" className="mt-20 scroll-mt-24 sm:mt-24">
          <SectionHead title="หลักสูตรเฉพาะทาง" sub="สายหลักสูตรที่ 2 – 3 — ผู้ฝึกสอนผู้รักษาประตู และผู้ฝึกสอนฟิตเนส" />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {simpleGroups.map(({ code, title, description, href, levels, hex }) => (
              <div key={title} className="relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 sm:p-7">
                <span className="absolute inset-x-0 top-0 h-1" style={{ background: hex }} />
                <div className="flex items-center gap-4">
                  <span className={`${h} flex h-12 w-14 flex-none items-center justify-center rounded-lg text-sm font-semibold text-white`} style={{ background: hex }}>
                    {code}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-500">3 ระดับ · C · B · A</p>
                    <h3 className={`${h} text-xl font-semibold text-slate-900`}>{title}</h3>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-slate-600">{description}</p>
                <ul className="mt-5 flex-1 divide-y divide-slate-100 border-y border-slate-100">
                  {levels.map((lvl) => (
                    <li key={lvl.level} className="flex items-center gap-4 py-3">
                      <span className={`${h} w-6 text-lg font-semibold`} style={{ color: hex }}>
                        {lvl.level}
                      </span>
                      <span className="text-sm font-semibold text-slate-800">{lvl.title}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3">
                  <ReadMore href={href} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
