import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { display } from "@/components/typefaces/federation";
import { PrivacyButton } from "@/components/fa-home/FaChrome";
import { CONTACT, SECTIONS, SPONSORS, THAI_LEAGUE_URL, section, type SectionId } from "@/lib/fa-home";

const h = display.className;

// หัวของแต่ละหน้าในเว็บสมาคมฯ: แถบน้ำเงิน · เส้นทาง · ชื่อหน้าตัวหนาเอียง · คำอธิบาย
export function PageHead({ id, intro }: { id: SectionId; intro?: string; dark?: boolean }) {
  const s = section(id);
  return (
    <section className="bg-[#073C5E] text-white">
      <div className="mx-auto max-w-7xl px-4 pb-10 pt-6 sm:px-6 sm:pb-14 sm:pt-8">
        <nav aria-label="เส้นทาง" className="flex items-center gap-2 text-xs text-white/60">
          <Link href="/" className="hover:text-white hover:underline">
            หน้าแรก
          </Link>
          <span aria-hidden>/</span>
          <span className="font-semibold text-white">{s.th}</span>
        </nav>
        <h1 className={`${h} mt-8 text-4xl font-bold italic leading-tight sm:text-6xl`}>{s.th}</h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-white/75 sm:text-lg">{intro ?? s.desc}</p>
      </div>
    </section>
  );
}

// ท้ายแต่ละหน้า: ไปหมวดก่อนหน้า / ถัดไป
export function PageNav({ id }: { id: SectionId }) {
  const i = SECTIONS.findIndex((s) => s.id === id);
  const prev = SECTIONS[i - 1];
  const next = SECTIONS[i + 1];
  return (
    <nav aria-label="หมวดก่อนหน้าและถัดไป" className="mt-16 border-t border-[#E3E6EB] bg-[#F2F4F7]">
      <div className="mx-auto grid max-w-7xl sm:grid-cols-2">
        <Link href={prev ? prev.href : "/"} className="group flex items-center gap-4 px-4 py-6 text-[#073C5E] hover:bg-white sm:px-6">
          <ArrowLeft className="h-5 w-5 flex-none transition-transform group-hover:-translate-x-1" />
          <span>
            <span className="block text-xs text-slate-500">{prev ? "หน้าก่อนหน้า" : "กลับ"}</span>
            <span className={`${h} text-xl font-bold italic`}>{prev ? prev.th : "หน้าแรก"}</span>
          </span>
        </Link>
        {next && (
          <Link href={next.href} className="group flex items-center justify-end gap-4 border-t border-[#E3E6EB] px-4 py-6 text-right text-[#073C5E] hover:bg-white sm:border-l sm:border-t-0 sm:px-6">
            <span>
              <span className="block text-xs text-slate-500">หน้าถัดไป</span>
              <span className={`${h} text-xl font-bold italic`}>{next.th}</span>
            </span>
            <ArrowRight className="h-5 w-5 flex-none transition-transform group-hover:translate-x-1" />
          </Link>
        )}
      </div>
    </nav>
  );
}

// ท้ายเว็บ: แถบผู้สนับสนุน · คอลัมน์ลิงก์บนพื้นน้ำเงินเข้ม · บรรทัดลิขสิทธิ์
export function FaFooter() {
  return (
    <footer>
      <div className="border-t border-[#E3E6EB] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <p className={`${h} text-center text-xs font-semibold uppercase text-slate-400`}>ผู้สนับสนุนอย่างเป็นทางการ</p>
          <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
            {SPONSORS.map((s) => (
              <li key={s.name} className={`${h} text-xl font-bold uppercase italic text-[#073C5E]/45`}>
                {s.name}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="bg-[#04223A] text-white/65">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 text-sm sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link href="/" className="flex items-center gap-3">
              <BrandLogo tone="white" className="h-12" />
              <span className={`${h} text-sm font-bold uppercase italic leading-tight text-white`}>
                FA Thailand
                <span className="block text-xs font-medium not-italic normal-case text-white/70">สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์</span>
              </span>
            </Link>
            <p className="mt-5 max-w-sm leading-relaxed">{CONTACT.address}</p>
            <p className="mt-2">
              <a href={CONTACT.phoneHref} className="hover:text-white">
                {CONTACT.phone}
              </a>
              {" · "}
              <a href={`mailto:${CONTACT.email}`} className="hover:text-white">
                {CONTACT.email}
              </a>
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8">
            {[
              { t: "สมาคมฯ", links: SECTIONS.slice(0, 3) },
              { t: "ข้อมูล", links: SECTIONS.slice(3, 6) },
              { t: "บริการ", links: SECTIONS.slice(6) },
            ].map((col) => (
              <div key={col.t}>
                <p className={`${h} text-xs font-semibold uppercase text-white`}>{col.t}</p>
                <ul className="mt-3 space-y-2">
                  {col.links.map((s) => (
                    <li key={s.id}>
                      <Link href={s.href} className="hover:text-white hover:underline">
                        {s.th}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div>
              <p className={`${h} text-xs font-semibold uppercase text-white`}>เว็บไซต์ในเครือ</p>
              <ul className="mt-3 space-y-2">
                <li>
                  <Link href="/technical" className="hover:text-white hover:underline">
                    ฝ่ายเทคนิค
                  </Link>
                </li>
                <li>
                  <a href={THAI_LEAGUE_URL} target="_blank" rel="noopener noreferrer" className="hover:text-white hover:underline">
                    ไทยลีก ↗
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs sm:px-6">
            <p>© {new Date().getFullYear()} สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์</p>
            <PrivacyButton className="font-semibold text-white/80 hover:text-white hover:underline" />
          </div>
        </div>
      </div>
    </footer>
  );
}
