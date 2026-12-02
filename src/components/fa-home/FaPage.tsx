import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { accent, display, mono } from "@/components/typefaces/editorial";
import { PrivacyButton } from "@/components/fa-home/FaChrome";
import { CONTACT, SECTIONS, THAI_LEAGUE_URL, section, type SectionId } from "@/lib/fa-home";

const h = display.className;
const m = mono.className;
const a = accent.className;

// หัวของแต่ละหน้าในเว็บสมาคมฯ: เส้นทาง · ป้ายเลขหมวด · ชื่อหมวดตัวมีเชิงขนาดใหญ่ · บรรทัดภาษาอังกฤษตัวเอียง · คำอธิบาย
export function PageHead({ id, intro, dark = false }: { id: SectionId; intro?: string; dark?: boolean }) {
  const s = section(id);
  return (
    <section className={dark ? "bg-[#17130E] text-[#F2EDE4]" : ""}>
      <div className="mx-auto max-w-7xl px-5 pb-12 pt-14 sm:px-8 sm:pb-16 sm:pt-20">
        <nav aria-label="เส้นทาง" className={`flex items-center gap-2 text-xs ${dark ? "text-[#F2EDE4]/50" : "text-[#17130E]/50"}`}>
          <Link href="/" className="hover:underline">
            หน้าแรก
          </Link>
          <span aria-hidden>/</span>
          <span className={`font-semibold ${dark ? "text-[#F2EDE4]" : "text-[#17130E]"}`}>{s.th}</span>
        </nav>
        <p className={`${m} mt-10 text-[11px] font-bold uppercase tracking-[0.22em] ${dark ? "text-[#FF9A7A]" : "text-[#D9342B]"}`}>{s.no} — {s.en}</p>
        <h1 className={`${h} mt-3 text-[clamp(2.6rem,6vw,5.25rem)] font-medium leading-[1.05] tracking-tight`}>{s.th}</h1>
        <p className={`mt-5 max-w-2xl text-[15px] leading-relaxed sm:text-base ${dark ? "text-[#F2EDE4]/65" : "text-[#17130E]/65"}`}>{intro ?? s.desc}</p>
      </div>
    </section>
  );
}

// ท้ายแต่ละหน้า: ไปหมวดก่อนหน้า / ถัดไป — อ่านต่อได้ทีละหน้าโดยไม่ต้องกลับเมนู
export function PageNav({ id }: { id: SectionId }) {
  const i = SECTIONS.findIndex((s) => s.id === id);
  const prev = SECTIONS[i - 1];
  const next = SECTIONS[i + 1];
  return (
    <nav aria-label="หมวดก่อนหน้าและถัดไป" className="px-3 pb-3 pt-16 sm:px-5 sm:pt-24">
      <div className="mx-auto grid max-w-7xl gap-3 sm:grid-cols-2">
        <Link href={prev ? prev.href : "/"} className="group flex items-center gap-4 rounded-[24px] bg-white px-6 py-7 ring-1 ring-[#17130E]/10 transition-colors hover:bg-[#17130E] hover:text-[#F2EDE4] sm:px-8">
          <ArrowLeft className="h-5 w-5 flex-none transition-transform group-hover:-translate-x-1" />
          <span>
            <span className="block text-xs text-[#17130E]/50 group-hover:text-[#F2EDE4]/55">{prev ? `ก่อนหน้า · ${prev.no}` : "กลับ"}</span>
            <span className={`${h} text-2xl font-medium`}>{prev ? prev.th : "หน้าแรก"}</span>
          </span>
        </Link>
        {next && (
          <Link href={next.href} className="group flex items-center justify-end gap-4 rounded-[24px] bg-white px-6 py-7 text-right ring-1 ring-[#17130E]/10 transition-colors hover:bg-[#17130E] hover:text-[#F2EDE4] sm:px-8">
            <span>
              <span className="block text-xs text-[#17130E]/50 group-hover:text-[#F2EDE4]/55">ถัดไป · {next.no}</span>
              <span className={`${h} text-2xl font-medium`}>{next.th}</span>
            </span>
            <ArrowRight className="h-5 w-5 flex-none transition-transform group-hover:translate-x-1" />
          </Link>
        )}
      </div>
    </nav>
  );
}

// ท้ายเว็บ: ลิงก์ในวงเล็บเหลี่ยม · ตัวอักษร FA THAILAND ขนาดยักษ์สีจางเป็นลายพื้น · คอลัมน์ลิงก์ · บรรทัดลิขสิทธิ์
export function FaFooter() {
  return (
    <footer className="mt-3 bg-[#17130E] text-[#F2EDE4]/60 sm:mt-5">
      <div className="mx-auto max-w-7xl px-5 pt-16 sm:px-8 sm:pt-20">
        <nav aria-label="ลิงก์ด่วน" className={`${m} flex flex-wrap justify-center gap-x-5 gap-y-3 text-[11px] font-bold uppercase tracking-[0.18em] text-[#F2EDE4]/80`}>
          {[
            { href: "/news", label: "News" },
            { href: "/competitions", label: "Competitions" },
            { href: "/about", label: "About" },
            { href: "/documents", label: "Documents" },
            { href: "/contact", label: "Contact" },
            { href: "/technical", label: "Technical" },
          ].map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-white">
              [ {l.label} ]
            </Link>
          ))}
        </nav>

        <p aria-hidden className={`${a} mt-14 select-none text-center text-[clamp(4rem,15vw,13rem)] leading-[0.85] text-[#F2EDE4]/[0.07]`}>FA Thailand</p>

        <div className="mt-10 grid gap-10 border-t border-[#F2EDE4]/10 pt-12 text-sm lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Link href="/" className="flex items-center gap-4">
              <BrandLogo tone="white" className="h-14" />
              <span className={`${h} text-lg font-medium leading-snug text-[#F2EDE4]`}>
                สมาคมกีฬาฟุตบอลแห่งประเทศไทย
                <br />
                ในพระบรมราชูปถัมภ์
              </span>
            </Link>
            <p className="mt-6 max-w-sm leading-relaxed">{CONTACT.address}</p>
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
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:col-span-7">
            {[
              { t: "Association", links: SECTIONS.slice(0, 3) },
              { t: "Federation", links: SECTIONS.slice(3, 6) },
              { t: "Resources", links: SECTIONS.slice(6) },
            ].map((col) => (
              <div key={col.t}>
                <p className={`${m} text-[10px] font-bold uppercase tracking-[0.22em] text-[#F2EDE4]/40`}>{col.t}</p>
                <ul className="mt-3 space-y-2">
                  {col.links.map((s) => (
                    <li key={s.id}>
                      <Link href={s.href} className="hover:text-white">
                        {s.th}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div>
              <p className={`${m} text-[10px] font-bold uppercase tracking-[0.22em] text-[#F2EDE4]/40`}>Gateways</p>
              <ul className="mt-3 space-y-2">
                <li>
                  <Link href="/technical" className="font-semibold text-[#F2EDE4] hover:underline">
                    ฝ่ายเทคนิค →
                  </Link>
                </li>
                <li>
                  <a href={THAI_LEAGUE_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#F2EDE4] hover:underline">
                    ไทยลีก ↗
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-[#F2EDE4]/10 py-6 text-xs">
          <p className={`${m} text-[10px] font-bold uppercase tracking-[0.18em] text-[#F2EDE4]/40`}>© {new Date().getFullYear()} The Football Association of Thailand · Est. 1916</p>
          <PrivacyButton className="font-semibold text-[#F2EDE4]/70 hover:text-white hover:underline" />
        </div>
      </div>
    </footer>
  );
}
