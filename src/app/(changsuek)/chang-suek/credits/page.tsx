import Image from "next/image";
import { Crumbs, CsShell, h } from "@/components/changsuek/CsUi";
import { CS_CREDITS, CS_UPDATED } from "@/lib/changsuek";
import { faMeta } from "@/lib/fa-home";

export const metadata = faMeta({ title: "เครดิตภาพและแหล่งข้อมูล — ช้างศึก", description: "เครดิตภาพบุคคลและแหล่งข้อมูลของหน้าช้างศึก ทีมชาติไทย", path: "/chang-suek/credits" });

// เครดิตภาพ (ภาพสัญญาอนุญาตเสรีจาก Wikimedia Commons ต้องระบุผู้สร้างและสัญญาอนุญาต) + แหล่งข้อมูล
export default function CreditsPage() {
  return (
    <CsShell>
      <div className="mx-auto max-w-5xl space-y-10 px-4 pt-28 sm:px-6">
        <Crumbs items={[{ href: "/", label: "หน้าแรก" }, { href: "/chang-suek", label: "ช้างศึก" }, { label: "เครดิต" }]} />
        <h1 className={`${h} text-4xl font-extrabold uppercase italic sm:text-6xl`}>เครดิตภาพและแหล่งข้อมูล</h1>
        <section className="rounded-[1.5rem] bg-white/[0.04] p-6 text-sm leading-relaxed text-white/75 ring-1 ring-white/[0.08] sm:p-8">
          <p className="font-semibold text-white">แหล่งข้อมูล (ณ {CS_UPDATED})</p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>รายชื่อนักเตะทีมชาติชายทุกรุ่น (ชุดใหญ่ – U15) ประวัติการเรียกตัว และสถิติ ปี 2025–2026: ไฟล์รายชื่อนักกีฬาทีมชาติไทยของสมาคมฯ</li>
            <li>ข่าวทีมชาติ: ข่าวทางการของสมาคมกีฬาฟุตบอลแห่งประเทศไทยฯ</li>
            <li>ทีมหญิง ฟุตซอล ฟุตบอลชายหาด ทีมงาน ตารางและผลการแข่งขัน วันเกิด จำนวนนัด และทำเนียบโค้ช: Wikipedia ภาษาไทยและอังกฤษ (สัญญาอนุญาต CC BY-SA)</li>
          </ul>
        </section>
        <section>
          <p className="text-sm font-semibold">ภาพบุคคล — Wikimedia Commons ({CS_CREDITS.length} ภาพ)</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {CS_CREDITS.map((c) => (
              <li key={c.src} className="flex gap-3 rounded-2xl bg-white/[0.04] p-3 ring-1 ring-white/[0.08]">
                <span className="relative h-16 w-13 flex-none overflow-hidden rounded-xl bg-white/10">
                  <Image src={c.src} alt="" fill sizes="52px" className="object-cover object-top" />
                </span>
                <span className="min-w-0 text-xs leading-relaxed text-white/65">
                  {c.page ? (
                    <a href={c.page} target="_blank" rel="noopener noreferrer" className="block truncate font-semibold text-white hover:underline">
                      {c.file}
                    </a>
                  ) : (
                    <span className="block truncate font-semibold text-white">{c.file}</span>
                  )}
                  {c.artist && <span className="block truncate">ภาพโดย {c.artist}</span>}
                  <span className="block">{c.license}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </CsShell>
  );
}
