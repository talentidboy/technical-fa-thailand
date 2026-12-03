import { PageHead, PageNav } from "@/components/fa-home/FaPage";
import { Eyebrow, h } from "@/components/fa-home/ui";
import { faMeta, section } from "@/lib/fa-home";

export const metadata = faMeta({ title: section("jersey").th, description: section("jersey").desc, path: "/jersey" });

// แคมเปญชุดแข่งขันทีมชาติไทย (ช้างศึก ในเมนูหลักมาที่หน้านี้): แบนเนอร์เต็มความกว้าง (รอภาพจริง)
export default function JerseyPage() {
  return (
    <>
      <PageHead id="jersey" />
      <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-16">
        <div className="relative isolate flex min-h-96 flex-col justify-end overflow-hidden rounded-[2rem] bg-[#0C3A5D] p-7 text-white shadow-[0_30px_60px_-36px_rgb(8_41_65/0.8)] sm:min-h-[28rem] sm:rounded-[2.5rem] sm:p-12">
          <span aria-hidden className="absolute -right-24 -top-24 -z-10 h-96 w-96 rounded-full bg-[#9B8740]/30 blur-3xl" />
          <span aria-hidden className="absolute -bottom-32 left-1/4 -z-10 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
          <span aria-hidden className={`${h} absolute -right-4 -top-4 -z-10 text-[9rem] font-semibold leading-none text-white/10 sm:text-[12rem]`}>Kit</span>
          <Eyebrow dark>Banner · Home</Eyebrow>
          <p className={`${h} mt-3 text-3xl font-semibold leading-tight sm:text-5xl`}>แคมเปญชุดแข่งขันทีมชาติไทย</p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/75">ภาพแบนเนอร์แคมเปญชุดแข่งขันจะแสดงที่นี่</p>
        </div>
      </div>
      <PageNav id="jersey" />
    </>
  );
}
