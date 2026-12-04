import Image from "next/image";
import { SPONSORS } from "@/lib/sponsors";

// แถบผู้สนับสนุนอย่างเป็นทางการ — แถวบน: ผู้สนับสนุนหลัก โลโก้ใหญ่ · แถวล่าง: พาร์ตเนอร์ เรียงแถวเดียว (มือถือ 3×3) · ไม่พิมพ์ออกกระดาษ
// วางไว้เหนือท้ายเว็บ (footer) ของแต่ละเว็บ = รองท้าย · root layout วางอีกชุดแบบ global ไว้ท้ายสุด สำหรับหน้าที่ไม่มีท้ายเว็บ
// ถ้าหน้าไหนมีชุดเหนือท้ายเว็บแล้ว ชุด global จะถูกซ่อนด้วย CSS (body:has(.partners-inline) ใน globals.css) จึงไม่ซ้ำ
// รายการโลโก้อยู่ที่ src/lib/sponsors.ts
export function OfficialPartners({ global = false }: { global?: boolean }) {
  const main = SPONSORS.filter((s) => s.tier === "main");
  const partners = SPONSORS.filter((s) => s.tier === "partner");
  return (
    <section aria-label="Official Partners" className={`${global ? "partners-global" : "partners-inline"} relative bg-[#dfe0e2] px-4 py-10 print:hidden sm:py-12`}>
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
