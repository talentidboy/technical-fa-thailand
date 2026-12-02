import Image from "next/image";
import { PageHead, PageNav } from "@/components/fa-home/FaPage";
import { SPONSORS, faMeta, section } from "@/lib/fa-home";

export const metadata = faMeta({ title: section("sponsors").th, description: section("sponsors").desc, path: "/sponsors" });

// ผู้สนับสนุนอย่างเป็นทางการ — โลโก้จาก public/sponsor-logos (รายการอยู่ที่ SPONSORS ใน src/lib/fa-home.ts)
export default function SponsorsPage() {
  return (
    <>
      <PageHead id="sponsors" />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        <ul className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-5">
          {SPONSORS.map((s) => (
            <li key={s.name} className="relative aspect-16/7 overflow-hidden rounded-lg ring-1 ring-[#E6E1D3]">
              <Image src={s.logo} alt={s.name} fill sizes="(min-width: 768px) 16rem, 50vw" className="object-cover" />
            </li>
          ))}
        </ul>
      </div>
      <PageNav id="sponsors" />
    </>
  );
}
