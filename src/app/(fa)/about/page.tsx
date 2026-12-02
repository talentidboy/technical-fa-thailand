import { display, mono as condensed } from "@/components/typefaces/editorial";
import { PageHead, PageNav } from "@/components/fa-home/FaPage";
import { BoardTabs } from "@/components/fa-home/Sections";
import { ABOUT, faMeta, section } from "@/lib/fa-home";

export const metadata = faMeta({ title: section("about").th, description: ABOUT.lead, path: "/about" });

const h = display.className;
const c = condensed.className;

// เกี่ยวกับสมาคมฯ: ประวัติย่อ + ข้อมูลสำคัญ + สภากรรมการ / ฝ่ายงาน (แท็บ)
export default function AboutPage() {
  return (
    <>
      <PageHead id="about" />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <p className={`${c} text-[clamp(6rem,15vw,11rem)] font-extrabold leading-[0.8] text-[#14213D]`}>2459</p>
            <p className="mt-3 text-sm text-slate-500">ปีที่ก่อตั้ง (ค.ศ. 1916)</p>
          </div>
          <div className="lg:col-span-7">
            <p className={`${h} text-xl font-semibold leading-relaxed sm:text-2xl`}>{ABOUT.lead}</p>
            <dl className="mt-8 grid gap-px bg-slate-200 sm:grid-cols-2">
              {ABOUT.facts.map((f) => (
                <div key={f.k} className="bg-white py-4 pr-4 sm:odd:pr-6 sm:even:pl-6">
                  <dt className="text-xs font-semibold text-slate-500">{f.k}</dt>
                  <dd className="mt-1 font-semibold">{f.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <div className="mt-14">
          <BoardTabs />
        </div>
      </div>
      <PageNav id="about" />
    </>
  );
}
