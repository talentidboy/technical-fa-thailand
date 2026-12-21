import Image from "next/image";
import { faSponsors } from "@/lib/fa-cms/store";

// แถบผู้สนับสนุนอย่างเป็นทางการ — แถวบน: ผู้สนับสนุนหลัก โลโก้ใหญ่ · แถวล่าง: พาร์ตเนอร์ เรียงแถวเดียว (มือถือ 3×3) · ไม่พิมพ์ออกกระดาษ
// วางไว้เหนือท้ายเว็บ (footer) = รองท้าย เฉพาะ 3 เว็บ: FA Thailand (FaFooter) · ช้างศึก (CsFooter) · หน้าแรกฝ่ายเทคนิค (/technical)
// หมวดงานของฝ่ายเทคนิค (ศูนย์ผู้ฝึกสอน อคาเดมี G15 Talent ID ฯลฯ) ไม่แสดงแถบนี้
// รายการโลโก้แก้ได้ที่หลังบ้านเว็บ FA Thailand (/fa-admin/content/sponsors) · ค่าเริ่มต้นอยู่ที่ src/lib/sponsors.ts
export async function OfficialPartners() {
  const sponsors = await faSponsors();
  const main = sponsors.filter((s) => s.tier === "main");
  const partners = sponsors.filter((s) => s.tier === "partner");
  return (
    <section aria-label="Official Partners" className="relative bg-[#dfe0e2] px-4 py-10 print:hidden sm:py-12">
      <h2 className="text-center text-[11px] font-semibold uppercase tracking-[0.28em] text-[#5f656b]">Official Partners</h2>
      <ul className="mt-5 flex justify-center gap-2.5 sm:gap-3">
        {main.map((s) => (
          <li key={s.name} className="w-36 overflow-hidden rounded-[4px] shadow-sm ring-1 ring-black/5 sm:w-52 lg:w-60">
            <Image src={s.logo} alt={s.name} width={800} height={350} sizes="(min-width: 1024px) 240px, (min-width: 640px) 208px, 144px" className="block h-auto w-full" />
          </li>
        ))}
      </ul>
      <ul className="mx-auto mt-2.5 grid max-w-[22rem] grid-cols-3 gap-2 sm:mt-3 sm:flex sm:max-w-none sm:flex-wrap sm:justify-center">
        {partners.map((s) => (
          <li key={s.name} className="overflow-hidden rounded-[3px] shadow-sm ring-1 ring-black/5 sm:w-[7.25rem] lg:w-32">
            <Image src={s.logo} alt={s.name} width={800} height={350} sizes="(min-width: 1024px) 128px, (min-width: 640px) 116px, 33vw" className="block h-auto w-full" />
          </li>
        ))}
      </ul>
    </section>
  );
}
