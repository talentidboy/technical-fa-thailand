import Image from "next/image";
import { CsHero } from "@/components/changsuek/CsHero";
import { CS_CREDITS, CS_UPDATED } from "@/lib/changsuek";
import { faMeta } from "@/lib/fa-home";

export const metadata = faMeta({
  title: "เครดิตภาพและแหล่งข้อมูล — ช้างศึก",
  description: "เครดิตภาพบุคคลและแหล่งข้อมูลของหน้าช้างศึก ทีมชาติไทย",
  path: "/chang-suek/credits",
});

// เครดิตภาพ (ภาพสัญญาอนุญาตเสรีจาก Wikimedia Commons ต้องระบุผู้สร้างและสัญญาอนุญาต) + แหล่งข้อมูล
export default function CreditsPage() {
  return (
    <div className="pb-6">
      <CsHero
        eyebrow="ช้างศึก · Credits"
        title="เครดิตภาพและแหล่งข้อมูล"
        crumbs={[{ href: "/chang-suek", label: "ช้างศึก" }]}
      />
      <div className="mx-auto max-w-5xl space-y-8 px-4 pt-10 sm:px-6">
        <section className="rounded-3xl bg-white p-6 text-sm leading-relaxed text-slate-600 ring-1 ring-black/5 sm:p-8">
          <p className="font-semibold text-[#0C3A5D]">
            แหล่งข้อมูล (ณ {CS_UPDATED})
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>
              รายชื่อนักเตะทีมชาติชายทุกรุ่น (ชุดใหญ่ – U15) ประวัติการเรียกตัว และสถิติ ปี
              2025–2026: ไฟล์รายชื่อนักกีฬาทีมชาติไทยของสมาคมฯ
            </li>
            <li>ข่าวทีมชาติ: ข่าวทางการของสมาคมกีฬาฟุตบอลแห่งประเทศไทยฯ</li>
            <li>
              ทีมหญิง ฟุตซอล ฟุตบอลชายหาด ทีมงาน ตารางและผลการแข่งขัน วันเกิด จำนวนนัด
              และทำเนียบโค้ช: Wikipedia ภาษาไทยและอังกฤษ (สัญญาอนุญาต CC BY-SA)
            </li>
          </ul>
        </section>
        <section>
          <p className="text-sm font-semibold text-[#0C3A5D]">
            ภาพบุคคล — Wikimedia Commons ({CS_CREDITS.length} ภาพ)
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {CS_CREDITS.map((c) => (
              <li
                key={c.src}
                className="flex gap-3 rounded-2xl bg-white p-3 ring-1 ring-black/5"
              >
                <span className="relative h-16 w-13 flex-none overflow-hidden rounded-xl bg-[#0C3A5D]">
                  <Image
                    src={c.src}
                    alt=""
                    fill
                    sizes="52px"
                    className="object-cover object-top"
                  />
                </span>
                <span className="min-w-0 text-xs leading-relaxed text-slate-600">
                  {c.page ? (
                    <a
                      href={c.page}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block truncate font-semibold text-[#0C3A5D] hover:underline"
                    >
                      {c.file}
                    </a>
                  ) : (
                    <span className="block truncate font-semibold text-[#0C3A5D]">
                      {c.file}
                    </span>
                  )}
                  {c.artist && (
                    <span className="block truncate">ภาพโดย {c.artist}</span>
                  )}
                  <span className="block">{c.license}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
