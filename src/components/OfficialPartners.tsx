import Image from "next/image";
import { SPONSORS } from "@/lib/sponsors";

// แถบผู้สนับสนุนอย่างเป็นทางการ ท้ายทุกหน้าของเว็บ (วางใน root layout) — แถวบน: ผู้สนับสนุนหลัก โลโก้ใหญ่ · แถวล่าง: พาร์ตเนอร์ เรียงแถวเดียว (มือถือ 3×3)
// ไม่พิมพ์ออกกระดาษ · รายการโลโก้อยู่ที่ src/lib/sponsors.ts
export function OfficialPartners() {
  const main = SPONSORS.filter((s) => s.tier === "main");
  const partners = SPONSORS.filter((s) => s.tier === "partner");
  return (
    <section aria-labelledby="official-partners" className="relative bg-[#dfe0e2] px-4 py-8 print:hidden sm:py-10">
      <h2 id="official-partners" className="text-center text-[10px] font-semibold uppercase tracking-[0.28em] text-[#5f656b]">
        Official Partners
      </h2>
      <ul className="mt-4 flex justify-center gap-2 sm:gap-2.5">
        {main.map((s) => (
          <li key={s.name} className="w-32 overflow-hidden rounded-[4px] shadow-sm ring-1 ring-black/5 sm:w-44">
            <Image src={s.logo} alt={s.name} width={800} height={350} sizes="(min-width: 640px) 176px, 128px" className="block h-auto w-full" />
          </li>
        ))}
      </ul>
      <ul className="mx-auto mt-2 grid max-w-[20rem] grid-cols-3 gap-1.5 sm:mt-2.5 sm:flex sm:max-w-none sm:flex-wrap sm:justify-center">
        {partners.map((s) => (
          <li key={s.name} className="overflow-hidden rounded-[3px] shadow-sm ring-1 ring-black/5 sm:w-[6.75rem]">
            <Image src={s.logo} alt={s.name} width={800} height={350} sizes="(min-width: 640px) 108px, 33vw" className="block h-auto w-full" />
          </li>
        ))}
      </ul>
    </section>
  );
}
