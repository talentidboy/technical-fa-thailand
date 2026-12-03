import { PageHead, PageNav } from "@/components/fa-home/FaPage";
import { h } from "@/components/fa-home/ui";
import { faMeta, section } from "@/lib/fa-home";

export const metadata = faMeta({ title: "FIFA Congress", description: section("fifa").desc, path: "/fifa-congress" });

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
      <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-16">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-[#082941] p-6 text-white sm:rounded-[2.5rem] sm:p-12">
          <span aria-hidden className="absolute -right-24 -top-24 -z-10 h-80 w-80 rounded-full bg-[#9B8740]/25 blur-3xl" />
          <span aria-hidden className={`${h} absolute -bottom-8 right-4 -z-10 text-[10rem] font-semibold leading-none text-white/5 sm:text-[13rem]`}>FIFA</span>
          <div className="grid gap-3 md:grid-cols-3">
            {PILLARS.map((x, i) => (
              <div key={x.k} className="rounded-3xl bg-white/5 p-6 ring-1 ring-white/10 sm:p-8">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#9B8740]/20 text-sm font-semibold text-[#CDBB7E]">{i + 1}</span>
                <p className="mt-5 text-sm text-[#CDBB7E]">{x.k}</p>
                <p className={`${h} mt-1 text-2xl font-semibold`}>{x.th}</p>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{x.text}</p>
              </div>
            ))}
          </div>
          <span className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-full bg-white/10 px-6 text-sm font-medium text-white/70">รายงาน FIFA Congress · เร็วๆ นี้</span>
        </div>
      </div>
      <PageNav id="fifa" />
    </>
  );
}
