import { prisma } from "@/lib/prisma";
import { ResultForm } from "@/components/ui/ResultForm";
import { undoCheckIn } from "@/app/talent-id/manage/actions";
import { ON_LIST, bibText, fullName } from "@/lib/talent-id/constants";
import { QrScanner } from "@/components/talent-id/QrScanner";
import { EventBar, NoEvent, workspaceEvent } from "@/components/talent-id/Workspace";
import { Card, Empty, PageHead, Pill, tf } from "@/components/talent-id/TidUi";

// ลงทะเบียนหน้างาน (EVENT DAY / CHECK-IN): สแกน QR หรือพิมพ์ Player ID / เลข 3 หลัก → ตรวจตัวจริง → ยืนยันการมาถึง · สรุปการมาถึง
export default async function CheckInPage({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  const { ev, options } = await workspaceEvent((await searchParams).event);
  const head = <PageHead eyebrow="EVENT DAY / CHECK-IN" title="ลงทะเบียนหน้างาน" desc="สแกน QR ตรวจสอบตัวบุคคลและสิทธิ์ก่อนบันทึกการมาถึง" action={<Pill tone="green">CHECK-IN</Pill>} />;
  if (!ev)
    return (
      <>
        {head}
        <NoEvent />
      </>
    );

  const [arrived, expected] = await Promise.all([
    prisma.talentEntry.findMany({ where: { eventId: ev.id, checkedInAt: { not: null } }, include: { player: true }, orderBy: { checkedInAt: "desc" } }),
    prisma.talentEntry.count({ where: { eventId: ev.id, status: { in: ON_LIST } } }),
  ]);

  return (
    <>
      {head}
      <EventBar ev={ev} options={options} />
      <QrScanner eventId={ev.id} />
      <Card title="สรุปการมาถึง" action={<Pill tone="green">{`${arrived.length} / ${expected} คนมาถึง`}</Pill>} className="mt-[15px]">
        {arrived.length ? (
          <ul>
            {arrived.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 border-b border-[#343a3e] p-2.5 last:border-0">
                <span className="flex min-w-0 items-center gap-3">
                  <span className={`${tf} w-12 flex-none text-center text-lg font-bold text-[#f2c62e]`}>{bibText(e.bib)}</span>
                  <span className="min-w-0">
                    <b className="block truncate">{fullName(e.player)}</b>
                    <span className="block text-xs text-[#9aa2a7]">
                      {e.player.code} {e.team ? `· ทีม ${e.team} เบอร์ ${e.shirtNo ?? "—"}` : ""}
                    </span>
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <Pill tone="green">{e.checkedInAt!.toLocaleTimeString("th-TH", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit" })}</Pill>
                  <ResultForm action={undoCheckIn} quiet>
                    <input type="hidden" name="entryId" value={e.id} />
                    <input type="hidden" name="eventId" value={ev.id} />
                    <button className="text-xs text-[#9aa2a7] hover:text-[#ffaaaa]">ยกเลิก</button>
                  </ResultForm>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>ยังไม่มีการเช็กอิน</Empty>
        )}
      </Card>
    </>
  );
}
