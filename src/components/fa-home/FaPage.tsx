import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { display } from "@/components/typefaces/federation";
import { PrivacyButton } from "@/components/fa-home/FaChrome";
import { CONTACT, FA_SITE, SECTIONS, THAI_LEAGUE_URL, section, type SectionId } from "@/lib/fa-home";

const h = display.className;

// หัวของแต่ละหน้าในเว็บสมาคมฯ: พื้นกรมท่า ขอบล่างโค้ง (แบบฝ่ายเทคนิค) · เส้นทาง · ชื่อหน้า · คำอธิบาย
export function PageHead({ id, intro }: { id: SectionId; intro?: string }) {
  const s = section(id);
  return (
    <section className="relative isolate overflow-hidden rounded-b-[2.5rem] bg-[#0C3A5D] text-white sm:rounded-b-[3.5rem]">
      <span aria-hidden className="absolute -right-24 -top-32 -z-10 h-96 w-96 rounded-full bg-[#9B8740]/25 blur-3xl" />
      <span aria-hidden className="absolute -bottom-40 left-1/4 -z-10 h-80 w-80 rounded-full bg-white/5 blur-3xl" />
      <div className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 sm:pb-16 sm:pt-8">
        <nav aria-label="เส้นทาง" className="flex items-center gap-2 text-xs text-white/60">
          <Link href="/" className="rounded-full bg-white/10 px-3 py-1 hover:bg-white/20 hover:text-white">
            หน้าแรก
          </Link>
          <span aria-hidden>/</span>
          <span className="font-medium text-white">{s.th}</span>
        </nav>
        <p className="mt-10 flex items-center gap-3 text-sm font-medium text-[#CDBB7E]">
          <span aria-hidden className="h-px w-8 bg-[#9B8740]" />
          {s.en}
        </p>
        <h1 className={`${h} mt-3 text-4xl font-semibold leading-tight sm:text-6xl`}>{s.th}</h1>
        <p className="mt-4 max-w-2xl leading-relaxed text-white/75 sm:text-lg">{intro ?? s.desc}</p>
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
    <nav aria-label="หมวดก่อนหน้าและถัดไป" className="mx-auto mt-16 grid max-w-7xl gap-3 px-4 sm:grid-cols-2 sm:gap-4 sm:px-6">
      <Link href={prev ? prev.href : "/"} className="group flex items-center gap-4 rounded-3xl bg-white p-5 text-[#0C3A5D] ring-1 ring-black/5 transition-colors hover:bg-[#0C3A5D] hover:text-white sm:p-6">
        <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[#F6F4EE] text-[#0C3A5D] transition-transform group-hover:-translate-x-1">
          <ArrowLeft className="h-5 w-5" />
        </span>
        <span>
          <span className="block text-xs opacity-60">{prev ? "หน้าก่อนหน้า" : "กลับ"}</span>
          <span className={`${h} text-xl font-medium`}>{prev ? prev.th : "หน้าแรก"}</span>
        </span>
      </Link>
      {next && (
        <Link href={next.href} className="group flex items-center justify-end gap-4 rounded-3xl bg-white p-5 text-right text-[#0C3A5D] ring-1 ring-black/5 transition-colors hover:bg-[#0C3A5D] hover:text-white sm:p-6">
          <span>
            <span className="block text-xs opacity-60">หน้าถัดไป</span>
            <span className={`${h} text-xl font-medium`}>{next.th}</span>
          </span>
          <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[#9B8740] text-[#051A2B] transition-transform group-hover:translate-x-1">
            <ArrowRight className="h-5 w-5" />
          </span>
        </Link>
      )}
    </nav>
  );
}

// ท้ายเว็บ: คอลัมน์ลิงก์บนพื้นน้ำเงินเข้ม · บรรทัดลิขสิทธิ์ + นโยบายคุ้มครองข้อมูล
export function FaFooter() {
  return (
    <footer className="mt-16">
      <div className="relative isolate overflow-hidden rounded-t-[2.5rem] bg-[#082941] text-white/65 sm:rounded-t-[3.5rem]">
        <span aria-hidden className="absolute -right-32 -top-40 -z-10 h-96 w-96 rounded-full bg-[#9B8740]/15 blur-3xl" />
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 text-sm sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link href="/" className="flex items-center gap-3">
              <BrandLogo tone="white" className="h-12" />
              <span className={`${h} text-base font-semibold leading-tight text-white`}>
                FA Thailand
                <span className="block text-xs font-normal text-white/70">สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์</span>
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
                <p className={`${h} text-sm font-medium text-[#CDBB7E]`}>{col.t}</p>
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
              <p className={`${h} text-sm font-medium text-[#CDBB7E]`}>เว็บไซต์ในเครือ</p>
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
                <li>
                  <a href={FA_SITE} target="_blank" rel="noopener noreferrer" className="hover:text-white hover:underline">
                    fathailand.org ↗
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
