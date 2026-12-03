import Image from "next/image";
import { PageHead, PageNav } from "@/components/fa-home/FaPage";
import { SPONSORS, faMeta, section } from "@/lib/fa-home";

export const metadata = faMeta({ title: section("sponsors").th, description: section("sponsors").desc, path: "/sponsors" });

// ผู้สนับสนุนอย่างเป็นทางการ — โลโก้จาก public/sponsor-logos (รายการอยู่ที่ SPONSORS ใน src/lib/fa-home.ts)
export default function SponsorsPage() {
  return (
    <>
      <PageHead id="sponsors" />
      <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-16">
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-5">
          {SPONSORS.map((s) => (
            <li key={s.name} className="relative aspect-16/7 overflow-hidden rounded-2xl ring-1 ring-black/5 shadow-[0_20px_40px_-32px_rgb(8_41_65/0.5)] transition-transform duration-300 hover:-translate-y-1">
              <Image src={s.logo} alt={s.name} fill sizes="(min-width: 768px) 16rem, 50vw" className="object-cover" />
            </li>
          ))}
        </ul>
      </div>
      <PageNav id="sponsors" />
    </>
  );
}
