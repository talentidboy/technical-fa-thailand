import { display, mono as condensed } from "@/components/typefaces/editorial";
import { PageHead, PageNav } from "@/components/fa-home/FaPage";
import { faMeta, section } from "@/lib/fa-home";

export const metadata = faMeta({ title: "FIFA Congress", description: section("fifa").desc, path: "/fifa-congress" });

const h = display.className;
const c = condensed.className;

const PILLARS = [
  { k: "Governance", th: "ธรรมาภิบาล", text: "แนวทางการบริหารองค์กรตามมาตรฐาน FIFA และ AFC" },
  { k: "Development", th: "โครงการพัฒนา", text: "โครงสร้างพื้นฐาน การพัฒนาผู้ฝึกสอน ผู้ตัดสิน และเยาวชน" },
  { k: "Membership", th: "สิทธิประโยชน์สมาชิก", text: "ความร่วมมือและสิทธิประโยชน์ในฐานะสมาชิก FIFA และ AFC" },
];

// ฟีฟ่าคองเกรสและความร่วมมือระดับนานาชาติ — รายงานยังไม่มี (ขึ้น "เร็วๆ นี้")
export default function FifaCongressPage() {
  return (
    <>
      <PageHead id="fifa" intro="ขับเคลื่อนนโยบายธรรมาภิบาล โครงการพัฒนาโครงสร้างพื้นฐาน สิทธิประโยชน์สมาชิก และโครงการเยาวชนร่วมกับ FIFA และ AFC อย่างต่อเนื่อง" />
      <section className="relative isolate overflow-hidden bg-[#14213D] text-white">
        <span aria-hidden className={`${c} absolute -bottom-10 right-0 -z-10 text-[14rem] font-extrabold uppercase leading-none text-white/5`}>FIFA</span>
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="grid gap-px bg-white/15 md:grid-cols-3">
            {PILLARS.map((x) => (
              <div key={x.k} className="bg-[#14213D] p-6 sm:p-8">
                <p className={`${c} text-xs font-bold uppercase tracking-[0.2em] text-[#FFC9A8]`}>{x.k}</p>
                <p className={`${h} mt-2 text-2xl font-bold`}>{x.th}</p>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{x.text}</p>
              </div>
            ))}
          </div>
          <span className="mt-10 inline-flex h-12 items-center gap-2 bg-white/10 px-5 text-sm font-semibold text-white/60">รายงาน FIFA Congress · เร็วๆ นี้</span>
        </div>
      </section>
      <PageNav id="fifa" />
    </>
  );
}
