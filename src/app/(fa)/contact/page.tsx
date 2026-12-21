import Image from "next/image";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { PageHead, PageNav, PageShell, SectionTitle, WRAP } from "@/components/fa-home/FaPage";
import { Parallax, Rv, Tilt } from "@/components/fa-home/FaMotion";
import { ContactForm } from "@/components/fa-home/Sections";
import { h } from "@/components/fa-home/ui";
import { COVER_URL } from "@/lib/brand";
import { faMeta, section } from "@/lib/fa-home";
import { faContact } from "@/lib/fa-cms/store";
import { MAP_URL_DEFAULT } from "@/lib/fa-cms/defaults";

export const revalidate = 300;

export async function generateMetadata() {
  const c = await faContact();
  return faMeta({ title: section("contact").th, description: `${c.address} · โทร ${c.phone} · ${c.email}`, path: "/contact" });
}

// ติดต่อสมาคมฯ: การ์ดใหญ่ ที่อยู่ (เปิดแผนที่) · โทร · อีเมล (เอียงตามเมาส์) + ภาพอาคาร (parallax) + แบบฟอร์ม (เปิดโปรแกรมอีเมลของผู้ส่ง)
// ที่อยู่ เบอร์โทร อีเมล แก้ได้ที่หลังบ้านเว็บ FA Thailand (/fa-admin/content/contact)
export default async function ContactPage() {
  const CONTACT = await faContact();
  const cards = [
    { icon: MapPin, k: "ที่อยู่", v: CONTACT.address, href: CONTACT.mapUrl ?? MAP_URL_DEFAULT, cta: "เปิดแผนที่", external: true, big: false },
    { icon: Phone, k: "โทรศัพท์", v: CONTACT.phone, href: CONTACT.phoneHref, cta: "โทรหาสมาคมฯ", external: false, big: true },
    { icon: Mail, k: "อีเมล", v: CONTACT.email, href: `mailto:${CONTACT.email}`, cta: "ส่งอีเมล", external: false, big: true },
  ];
  return (
    <PageShell>
      <PageHead id="contact" title="ติดต่อสมาคมฯ" intro="ติดต่อสอบถามข้อมูลด้านการอบรมผู้ฝึกสอนและผู้ตัดสิน ใบอนุญาตสโมสร แคมเปญชุดแข่งขัน หรือส่งข้อความถึงเจ้าหน้าที่ได้โดยตรง" image={COVER_URL} />
      <section className={`${WRAP} pt-16 sm:pt-24`}>
        <SectionTitle kicker="Get In Touch" title="ช่องทางติดต่อ" className="mb-12" />
        <ul className="grid gap-5 md:grid-cols-3">
          {cards.map((c, i) => (
            <li key={c.k}>
              <Rv v="up" delay={i * 110} className="h-full">
                <Tilt className="h-full rounded-[1.75rem]">
                  <a
                    href={c.href}
                    {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className={`flex h-full min-h-64 flex-col justify-between gap-8 rounded-[1.75rem] p-7 sm:p-8 ${i === 0 ? "bg-[#041627] text-white" : "bg-white text-[#041627] ring-1 ring-[#041627]/5"}`}
                  >
                    <span className="flex items-start justify-between gap-4">
                      <span className={`flex h-14 w-14 items-center justify-center rounded-2xl ${i === 0 ? "bg-[#E3C46B] text-[#041627]" : "bg-[#041627] text-[#E3C46B]"}`}>
                        <c.icon className="h-6 w-6" />
                      </span>
                      <span className={`flex h-10 w-10 items-center justify-center rounded-full transition-[transform,background-color] duration-300 group-hover:rotate-[-45deg] ${i === 0 ? "bg-white/10 group-hover:bg-[#E3C46B] group-hover:text-[#041627]" : "bg-[#F2F5F9] group-hover:bg-[#041627] group-hover:text-[#E3C46B]"}`}>
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </span>
                    <span>
                      <span className={`block text-sm ${i === 0 ? "text-white/60" : "text-slate-500"}`}>{c.k}</span>
                      <span className={`${h} mt-1 block font-bold leading-snug ${c.big ? "break-all text-3xl sm:text-[2rem]" : "text-lg"}`}>{c.v}</span>
                      <span className={`mt-4 inline-flex text-sm font-bold ${i === 0 ? "text-[#E3C46B]" : "text-[#9B7F2E]"}`}>{c.cta}</span>
                    </span>
                  </a>
                </Tilt>
              </Rv>
            </li>
          ))}
        </ul>
      </section>
      <section className={`${WRAP} grid gap-5 pt-16 sm:pt-24 lg:grid-cols-12`}>
        <Rv v="clip" className="lg:col-span-5">
          <div className="relative h-full min-h-80 overflow-hidden rounded-[2rem] bg-[#0C3A5D]">
            <Parallax speed={-0.1} className="absolute inset-x-0 -inset-y-16">
              <Image src={COVER_URL} alt="อาคาร House of Thai Football ที่ทำการสมาคมฯ" fill sizes="(min-width: 1024px) 34rem, 100vw" className="object-cover object-[68%_40%]" />
            </Parallax>
            <span className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-[#041627]/90 to-transparent" />
            <p className={`${h} absolute inset-x-6 bottom-6 text-2xl font-bold leading-tight text-white sm:text-3xl`}>House of Thai Football</p>
          </div>
        </Rv>
        <Rv delay={120} className="lg:col-span-7">
          <ContactForm email={CONTACT.email} />
        </Rv>
      </section>
      <PageNav id="contact" />
    </PageShell>
  );
}
