import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { adminGender } from "@/lib/talent-id/data";
import { setEventStatus } from "@/app/talent-id/manage/actions";
import { ResultForm } from "@/components/ui/ResultForm";
import { EVENT_STATUS, GENDERS, REG_MODES, kindLabel, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { Card, Empty, EventStatusPill, FilterTabs, PageHead, T } from "@/components/talent-id/TidUi";

// จัดการอีเวนต์ (EVENT MANAGEMENT): ตารางอีเวนต์ของฐานข้อมูลที่เลือก · กรองตามสถานะ · เปิด/ปิดรับสมัครจากแถวได้ทันที
export default async function EventsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const gender = await adminGender();
  const { status } = await searchParams;
  const [events, counts] = await Promise.all([
    prisma.talentEvent.findMany({
      where: { gender, ...(status && status in EVENT_STATUS ? { status } : {}) },
      orderBy: [{ eventDate: "desc" }, { id: "desc" }],
      include: { _count: { select: { entries: true } }, entries: { where: { status: { in: ["SELECTED", "CONFIRMED"] } }, select: { id: true } } },
    }),
    prisma.talentEvent.groupBy({ by: ["status"], where: { gender }, _count: true }),
  ]);
  const count = Object.fromEntries(counts.map((c) => [c.status, c._count]));
  const total = counts.reduce((a, c) => a + c._count, 0);

  return (
    <>
      <PageHead
        eyebrow="EVENT MANAGEMENT"
        title="จัดการอีเวนต์"
        desc={`สร้างได้ทั้ง Talent ID, คัดเลือกพิเศษ และกิจกรรมเข้าแคมป์ · ฐานข้อมูล${GENDERS[gender]}`}
        action={
          <Link href="/talent-id/manage/events/new" className={T.btn}>
            <Plus className="h-4 w-4" /> เพิ่มอีเวนต์
          </Link>
        }
      />
      <FilterTabs
        items={[
          { href: "?", label: "ทั้งหมด", active: !status, count: total },
          ...Object.entries(EVENT_STATUS).map(([k, v]) => ({ href: `?status=${k}`, label: v.label, active: status === k, count: count[k] ?? 0 })),
        ]}
      />
      <Card>
        {events.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse">
              <thead>
                <tr>
                  <th className={T.th}>อีเวนต์</th>
                  <th className={T.th}>ประเภท</th>
                  <th className={T.th}>รุ่น</th>
                  <th className={T.th}>วันคัดเลือก</th>
                  <th className={T.th}>รอบ</th>
                  <th className={`${T.th} text-right`}>รายชื่อ</th>
                  <th className={T.th}>สถานะ</th>
                  <th className={T.th}>การจัดการ</th>
                </tr>
              </thead>
              <tbody>
                {events.map((e) => {
                  const next = e.status === "OPEN" ? ["CLOSED", "ปิดรับสมัคร"] : e.status === "DRAFT" || e.status === "CLOSED" ? ["OPEN", "เปิดรับสมัคร"] : null;
                  return (
                    <tr key={e.id} className={T.tr}>
                      <td className={T.td}>
                        <Link href={`/talent-id/manage/events/${e.id}`} className={`${T.link} text-[13px]`}>
                          {e.name}
                        </Link>
                        <small className="block text-[#9aa2a7]">
                          {e.code} · {REG_MODES[e.regMode as keyof typeof REG_MODES]}
                        </small>
                      </td>
                      <td className={T.td}>{kindLabel(e.kind)}</td>
                      <td className={T.td}>{e.ageGroup}</td>
                      <td className={T.td}>{thDate(e.eventDate)}</td>
                      <td className={T.td}>{sessionLabel(e.session)}</td>
                      <td className={`${T.td} text-right`}>
                        {e._count.entries}
                        <small className="block text-[#9aa2a7]">มีสิทธิ์ {e.entries.length}</small>
                      </td>
                      <td className={T.td}>
                        <EventStatusPill status={e.status} />
                      </td>
                      <td className={T.td}>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {next && (
                            <ResultForm action={setEventStatus} quiet>
                              <input type="hidden" name="id" value={e.id} />
                              <input type="hidden" name="status" value={next[0]} />
                              <button className={`${T.btn2} min-h-8 px-3 text-xs`}>{next[1]}</button>
                            </ResultForm>
                          )}
                          <Link href={`/talent-id/manage/events/${e.id}`} className={`${T.btnGhost} min-h-8 px-3 text-xs`}>
                            จัดการ
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>ไม่มีอีเวนต์</Empty>
        )}
      </Card>
    </>
  );
}
