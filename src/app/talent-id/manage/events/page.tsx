import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { adminGender } from "@/lib/talent-id/data";
import { EVENT_STATUS, GENDERS, REG_MODES, kindLabel, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { Empty, EventStatusPill, PageHead, T } from "@/components/talent-id/TidUi";

// อีเวนต์ทั้งหมดของฐานข้อมูลที่เลือก (ชาย/หญิง) — กรองตามสถานะ
export default async function EventsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const gender = await adminGender();
  const { status } = await searchParams;
  const events = await prisma.talentEvent.findMany({
    where: { gender, ...(status && status in EVENT_STATUS ? { status } : {}) },
    orderBy: [{ eventDate: "desc" }, { id: "desc" }],
    include: { _count: { select: { entries: true } }, entries: { where: { status: { in: ["SELECTED", "CONFIRMED"] } }, select: { id: true } } },
  });
  return (
    <>
      <PageHead
        eyebrow="Event Management"
        title={`อีเวนต์ · ${GENDERS[gender]}`}
        desc="Talent ID · เรียกเข้าแคมป์ · คัดเลือกพิเศษ · อีเวนต์ภายนอก — รับสมัครเองหรือเรียกตัว"
        action={
          <Link href="/talent-id/manage/events/new" className={T.btn}>
            <Plus className="h-4 w-4" /> เพิ่มอีเวนต์
          </Link>
        }
      />
      <nav className="mb-4 flex flex-wrap gap-1.5 text-sm">
        {[["", "ทั้งหมด"], ...Object.entries(EVENT_STATUS).map(([k, v]) => [k, v.label])].map(([k, label]) => (
          <Link key={k} href={k ? `?status=${k}` : "?"} className={`rounded-lg border px-3 py-1.5 ${(status ?? "") === k ? "border-[#23272b] bg-[#23272b] text-[#f2c62e]" : "border-[#e3e6ea] text-[#4b535c] hover:text-[#1f2328]"}`}>
            {label}
          </Link>
        ))}
      </nav>
      <div className={`${T.card} overflow-x-auto`}>
        {events.length ? (
          <table className="w-full min-w-[760px]">
            <thead>
              <tr>
                <th className={T.th}>อีเวนต์</th>
                <th className={T.th}>รุ่น</th>
                <th className={T.th}>วันงาน</th>
                <th className={T.th}>วิธีรับ</th>
                <th className={`${T.th} text-right`}>รายชื่อ</th>
                <th className={T.th}>สถานะ</th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id} className="transition-colors hover:bg-[#fffbea]">
                  <td className={T.td}>
                    <Link href={`/talent-id/manage/events/${e.id}`} className="font-semibold hover:text-[#8a6200]">
                      {e.name}
                    </Link>
                    <span className={`block text-xs ${T.muted}`}>
                      {e.code} · {kindLabel(e.kind)}
                    </span>
                  </td>
                  <td className={T.td}>{e.ageGroup}</td>
                  <td className={T.td}>
                    {thDate(e.eventDate)}
                    <span className={`block text-xs ${T.muted}`}>{sessionLabel(e.session)}</span>
                  </td>
                  <td className={`${T.td} text-xs`}>{REG_MODES[e.regMode as keyof typeof REG_MODES]}</td>
                  <td className={`${T.td} text-right`}>
                    {e._count.entries}
                    <span className={`block text-xs ${T.muted}`}>มีสิทธิ์ {e.entries.length}</span>
                  </td>
                  <td className={T.td}>
                    <EventStatusPill status={e.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="p-5">
            <Empty>ยังไม่มีอีเวนต์</Empty>
          </div>
        )}
      </div>
    </>
  );
}
