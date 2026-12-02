import { display } from "@/components/typefaces/federation";
import { PageHead, PageNav } from "@/components/fa-home/FaPage";
import { SUPPORTERS, faMeta, section } from "@/lib/fa-home";

export const metadata = faMeta({ title: section("jersey").th, description: section("jersey").desc, path: "/jersey" });

const h = display.className;
const c = display.className;

// แคมเปญชุดแข่งขันทีมชาติไทย: แบนเนอร์ (รอภาพจริง) + รายชื่อผู้สนับสนุนแคมเปญ
export default function JerseyPage() {
  return (
    <>
      <PageHead id="jersey" />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12">
        <div className="relative flex min-h-96 flex-col justify-end overflow-hidden rounded-lg border-t-4 border-[#9B8740] bg-[#0C3A5D] p-7 text-white sm:p-10 lg:col-span-6">
          <span aria-hidden className={`${c} absolute -right-4 -top-6 text-[11rem] font-extrabold uppercase leading-none text-white/10`}>Kit</span>
          <p className={`${c} relative text-sm font-bold uppercase tracking-[0.2em] text-white/70`}>Banner · Home</p>
          <p className={`${h} relative mt-2 text-3xl font-bold leading-tight sm:text-4xl`}>แคมเปญชุดแข่งขันทีมชาติไทย</p>
          <p className="relative mt-3 max-w-md text-sm leading-relaxed text-white/75">ภาพแบนเนอร์แคมเปญชุดแข่งขันจะแสดงที่นี่</p>
        </div>
        <div className="lg:col-span-6">
          <p className={`${c} text-xs font-bold uppercase tracking-[0.2em] text-slate-500`}>List of supporters</p>
          <ul className="mt-3 divide-y divide-slate-200 border-y-2 border-[#0C3A5D]">
            {SUPPORTERS.map((s) => (
              <li key={s.name} className="flex items-center justify-between gap-4 py-4">
                <span className="min-w-0">
                  <span className="block font-semibold leading-snug">{s.name}</span>
                  <span className="block text-sm text-slate-500">{s.role}</span>
                </span>
                <span className={`${c} flex-none text-xs font-bold uppercase tracking-[0.15em] text-[#0C3A5D]`}>{s.tag}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <PageNav id="jersey" />
    </>
  );
}
