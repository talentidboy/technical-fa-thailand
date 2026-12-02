import { display as condensed } from "@/components/typefaces/federation";
import { PageHead, PageNav } from "@/components/fa-home/FaPage";
import { ContactForm } from "@/components/fa-home/Sections";
import { CONTACT, faMeta, section } from "@/lib/fa-home";

export const metadata = faMeta({ title: section("contact").th, description: `${CONTACT.address} · โทร ${CONTACT.phone} · ${CONTACT.email}`, path: "/contact" });

const c = condensed.className;

// ติดต่อสมาคมฯ: ที่อยู่ เบอร์โทร อีเมล + แบบฟอร์ม (เปิดโปรแกรมอีเมลของผู้ส่ง)
export default function ContactPage() {
  return (
    <>
      <PageHead id="contact" intro="ติดต่อสอบถามข้อมูลด้านการแข่งขัน การอบรมผู้ฝึกสอนและผู้ตัดสิน ใบอนุญาตสโมสร แคมเปญชุดแข่งขัน หรือส่งข้อความถึงเจ้าหน้าที่ได้โดยตรง" />
      <section className="bg-[#F6F4EE]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12">
          <dl className="divide-y divide-slate-300 self-start border-y-2 border-[#0C3A5D] lg:col-span-5">
            <div className="py-5">
              <dt className={`${c} text-xs font-bold uppercase tracking-[0.2em] text-slate-500`}>Address</dt>
              <dd className="mt-1 leading-relaxed">{CONTACT.address}</dd>
            </div>
            <div className="py-5">
              <dt className={`${c} text-xs font-bold uppercase tracking-[0.2em] text-slate-500`}>Phone</dt>
              <dd className="mt-1">
                <a href={CONTACT.phoneHref} className={`${c} text-3xl font-extrabold hover:text-[#7D6B2C]`}>
                  {CONTACT.phone}
                </a>
              </dd>
            </div>
            <div className="py-5">
              <dt className={`${c} text-xs font-bold uppercase tracking-[0.2em] text-slate-500`}>Email</dt>
              <dd className="mt-1">
                <a href={`mailto:${CONTACT.email}`} className="font-semibold hover:text-[#7D6B2C] hover:underline">
                  {CONTACT.email}
                </a>
              </dd>
            </div>
          </dl>
          <div className="lg:col-span-7">
            <ContactForm />
          </div>
        </div>
      </section>
      <PageNav id="contact" />
    </>
  );
}
