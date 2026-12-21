import Link from "next/link";
import { ArrowRight, FileText, Mail } from "lucide-react";
import { PageHead, PageNav, PageShell, SectionTitle, WRAP, faCover } from "@/components/fa-home/FaPage";
import { Rv } from "@/components/fa-home/FaMotion";
import { h } from "@/components/fa-home/ui";
import fx from "@/components/fa-home/fa.module.css";
import { faMeta, section } from "@/lib/fa-home";
import { faContact, faDocuments } from "@/lib/fa-cms/store";

export const metadata = faMeta({ title: section("documents").th, description: section("documents").desc, path: "/documents" });

// เอกสารและระเบียบ — แถวใหญ่ (พื้นทองกวาดขึ้นเมื่อชี้) · ยังไม่มีไฟล์ในเว็บ: กดแล้วเปิดอีเมลขอเอกสารจากสมาคมฯ (ใส่ href ใน src/lib/fa-home.ts เมื่อมีไฟล์ จะเป็นลิงก์ดาวน์โหลดแทน)
export const revalidate = 300;

// รายการเอกสารแก้ได้ที่หลังบ้านเว็บ FA Thailand (/fa-admin/content/documents)
export default async function DocumentsPage() {
  const [CONTACT, DOCUMENTS] = await Promise.all([faContact(), faDocuments()]);
  return (
    <PageShell>
      <PageHead id="documents" title="เอกสารและระเบียบ" image={faCover("b89Yd")} />
      <section className={`${WRAP} pt-16 sm:pt-24`}>
        <SectionTitle kicker="Regulations & Forms" title="เอกสารของสมาคมฯ" className="mb-12" />
        <ul className="border-b border-[#041627]/10">
          {DOCUMENTS.map((d, i) => {
            const href = d.href ?? `mailto:${CONTACT.email}?subject=${encodeURIComponent(`ขอเอกสาร: ${d.title}`)}`;
            return (
              <li key={`${d.code}-${i}`}>
                <Rv v="left" delay={i * 90}>
                  <a
                    href={href}
                    className={`${fx.row} group grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-4 border-t border-[#041627]/10 px-2 py-7 transition-colors duration-300 sm:grid-cols-[4rem_minmax(0,1fr)_auto] sm:gap-6 sm:px-4 sm:py-9`}
                  >
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#041627] text-[#E3C46B] transition-transform duration-500 group-hover:rotate-[-8deg] sm:h-14 sm:w-14">
                      <FileText className="h-5 w-5 sm:h-6 sm:w-6" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-[#9B7F2E] group-hover:text-[#041627]/70">
                        {d.code} · {d.type}
                      </span>
                      <span className={`${h} mt-1 block text-xl font-bold leading-snug text-[#041627] transition-transform duration-500 group-hover:translate-x-2 sm:text-3xl`}>{d.title}</span>
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="hidden text-sm font-semibold text-slate-500 group-hover:text-[#041627] md:block">{d.href ? "ดาวน์โหลด" : "ขอเอกสารทางอีเมล"}</span>
                      <span className="flex h-12 w-12 items-center justify-center rounded-full ring-1 ring-[#041627]/15 transition-[transform,background-color,color] duration-500 group-hover:rotate-[-45deg] group-hover:bg-[#041627] group-hover:text-[#E3C46B] group-hover:ring-0">
                        {d.href ? <ArrowRight className="h-5 w-5" /> : <Mail className="h-5 w-5" />}
                      </span>
                    </span>
                  </a>
                </Rv>
              </li>
            );
          })}
        </ul>
        <Rv className="mt-12">
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-[2rem] bg-white p-7 ring-1 ring-[#041627]/5 sm:p-10">
            <div>
              <p className={`${h} text-2xl font-bold text-[#041627] sm:text-3xl`}>ต้องการเอกสารฉบับอื่น?</p>
              <p className="mt-2 text-slate-600">
                ติดต่อสมาคมฯ ที่ {CONTACT.email} หรือโทร {CONTACT.phone}
              </p>
            </div>
            <Link href="/contact" className="group inline-flex min-h-13 items-center gap-3 rounded-full bg-[#041627] py-2 pl-6 pr-2 text-sm font-bold text-white transition-colors hover:bg-[#0C3A5D] active:scale-[0.97]">
              ติดต่อสมาคมฯ
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E3C46B] text-[#041627] transition-transform duration-300 group-hover:rotate-[-45deg]">
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          </div>
        </Rv>
      </section>
      <PageNav id="documents" />
    </PageShell>
  );
}
