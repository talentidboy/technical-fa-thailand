import { display as condensed } from "@/components/typefaces/federation";
import { PageHead, PageNav } from "@/components/fa-home/FaPage";
import { SPONSORS, faMeta, section } from "@/lib/fa-home";

export const metadata = faMeta({ title: section("sponsors").th, description: section("sponsors").desc, path: "/sponsors" });

const c = condensed.className;

// ผู้สนับสนุนอย่างเป็นทางการ — ยังเป็นตัวอักษร (มีไฟล์โลโก้จริงแล้วเปลี่ยนเป็นภาพได้)
export default function SponsorsPage() {
  return (
    <>
      <PageHead id="sponsors" />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        <ul className="grid grid-cols-2 gap-px bg-slate-200 ring-1 ring-slate-200 sm:grid-cols-3">
          {SPONSORS.map((s) => (
            <li key={s.name} className="flex min-h-44 flex-col justify-between bg-white p-6">
              <span className={`${c} text-xs font-bold uppercase tracking-[0.18em] text-slate-400`}>{s.role}</span>
              <span className={`${c} text-4xl font-extrabold uppercase leading-none`}>{s.name}</span>
            </li>
          ))}
        </ul>
      </div>
      <PageNav id="sponsors" />
    </>
  );
}
