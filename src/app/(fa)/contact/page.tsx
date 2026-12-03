import { Mail, MapPin, Phone } from "lucide-react";
import { PageHead, PageNav } from "@/components/fa-home/FaPage";
import { ContactForm } from "@/components/fa-home/Sections";
import { h } from "@/components/fa-home/ui";
import { CONTACT, faMeta, section } from "@/lib/fa-home";

export const metadata = faMeta({ title: section("contact").th, description: `${CONTACT.address} · โทร ${CONTACT.phone} · ${CONTACT.email}`, path: "/contact" });

// ติดต่อสมาคมฯ: ที่อยู่ เบอร์โทร อีเมล (การ์ดมน) + แบบฟอร์ม (เปิดโปรแกรมอีเมลของผู้ส่ง)
export default function ContactPage() {
  const rows = [
    { icon: MapPin, k: "ที่อยู่", v: <span className="leading-relaxed">{CONTACT.address}</span> },
    {
      icon: Phone,
      k: "โทรศัพท์",
      v: (
        <a href={CONTACT.phoneHref} className={`${h} text-2xl font-semibold text-[#0C3A5D] hover:text-[#7D6B2C]`}>
          {CONTACT.phone}
        </a>
      ),
    },
    {
      icon: Mail,
      k: "อีเมล",
      v: (
        <a href={`mailto:${CONTACT.email}`} className="font-semibold text-[#0C3A5D] hover:text-[#7D6B2C] hover:underline">
          {CONTACT.email}
        </a>
      ),
    },
  ];
  return (
    <>
      <PageHead id="contact" intro="ติดต่อสอบถามข้อมูลด้านการอบรมผู้ฝึกสอนและผู้ตัดสิน ใบอนุญาตสโมสร แคมเปญชุดแข่งขัน หรือส่งข้อความถึงเจ้าหน้าที่ได้โดยตรง" />
      <div className="mx-auto grid max-w-7xl gap-4 px-4 pt-12 sm:gap-5 sm:px-6 sm:pt-16 lg:grid-cols-12">
        <dl className="grid content-start gap-3 lg:col-span-5">
          {rows.map((r) => (
            <div key={r.k} className="flex gap-4 rounded-3xl bg-white p-5 ring-1 ring-black/5 sm:p-6">
              <span className="flex h-12 w-12 flex-none items-center justify-center rounded-2xl bg-[#0C3A5D] text-[#CDBB7E]">
                <r.icon className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <dt className="text-xs text-slate-500">{r.k}</dt>
                <dd className="mt-1">{r.v}</dd>
              </span>
            </div>
          ))}
        </dl>
        <div className="lg:col-span-7">
          <ContactForm />
        </div>
      </div>
      <PageNav id="contact" />
    </>
  );
}
