import { requireArea } from "@/lib/auth";
import Link from "next/link";
import { Printer } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ResultForm } from "@/components/ui/ResultForm";
import { markArrived, undoCheckIn } from "@/app/talent-id/manage/actions";
import { ON_LIST, bibText, fullName, teamName } from "@/lib/talent-id/constants";
import { QrScanner } from "@/components/talent-id/QrScanner";
import { eventPath, hubEvent } from "@/lib/talent-id/event-hub";
import { Card, Empty, Pill, T, tf } from "@/components/talent-id/TidUi";

// ลงทะเบียนหน้างาน: สแกน QR หรือพิมพ์ Player ID / เลข 3 หลัก → ตรวจตัวจริง → ยืนยันการมาถึง
// ยังไม่มา (เรียงตามทีม พร้อมเบอร์โทรไว้ตามตัว · กด "มาถึงแล้ว" ได้เลยถ้าสแกนไม่ได้) · มาถึงแล้ว (ยกเลิกได้)
const clock = (d: Date) => d.toLocaleTimeString("th-TH", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit" });

export default async function CheckInPage({ params }: { params: Promise<{ id: string }> }) {
  await requireArea("talent");
  const ev = await hubEvent((await params).id);
  const [arrived, missing] = await Promise.all([
    prisma.talentEntry.findMany({ where: { eventId: ev.id, checkedInAt: { not: null } }, include: { player: { omit: { extra: true } } }, orderBy: { checkedInAt: "desc" } }),
    prisma.talentEntry.findMany({ where: { eventId: ev.id, checkedInAt: null, status: { in: ON_LIST } }, include: { player: { omit: { extra: true } } }, orderBy: [{ team: "asc" }, { shirtNo: "asc" }, { id: "asc" }] }),
  ]);
  const expected = arrived.length + missing.length;

  const who = (e: (typeof arrived)[number]) => (
    <span className="flex min-w-0 items-center gap-3">
      <span className={`${tf} w-12 flex-none text-center text-lg font-bold text-tid-gold-ink`}>{bibText(e.bib)}</span>
      <span className="min-w-0">
        <b className="block truncate">{fullName(e.player)}</b>
        <span className="block text-xs text-tid-muted">
          {e.player.code}
          {e.team ? ` · ทีม ${teamName(e.team)} เบอร์ ${e.shirtNo ?? "—"}` : ""}
        </span>
      </span>
    </span>
  );

  return (
    <>
      <QrScanner eventId={ev.id} />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-tid-muted">
          มาถึงแล้ว <b className={`${tf} text-lg text-tid-text`}>{arrived.length}</b> จาก {expected} คน · ยังไม่มา {missing.length} คน
        </p>
        <Link href={`${eventPath(ev.id)}/print?doc=signin`} target="_blank" className={T.btn2}>
          <Printer className="h-4 w-4" /> พิมพ์ใบลงชื่อมาถึง
        </Link>
      </div>

      <div className="mt-4 grid gap-6 xl:grid-cols-2">
        <Card title={`ยังไม่มา (${missing.length})`}>
          {missing.length ? (
            <ul>
              {missing.map((e) => {
                const tel = e.player.guardianPhone || e.player.phone;
                return (
                  <li key={e.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-tid-line-soft py-2.5 last:border-0">
                    {who(e)}
                    <span className="flex items-center gap-2">
                      {tel && (
                        <a
                          href={`tel:${tel.replace(/[^\d+]/g, "")}`}
                          className="inline-flex min-h-10 items-center px-2 text-sm text-tid-muted underline decoration-tid-underline underline-offset-4 hover:text-tid-text"
                        >
                          {tel}
                        </a>
                      )}
                      <ResultForm action={markArrived} quiet>
                        <input type="hidden" name="entryId" value={e.id} />
                        <input type="hidden" name="eventId" value={ev.id} />
                        <button className={`${T.btn2} min-h-9 px-3 text-xs`}>มาถึงแล้ว</button>
                      </ResultForm>
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty>{expected ? "มาครบทุกคนแล้ว" : "ยังไม่มีรายชื่อในอีเวนต์นี้"}</Empty>
          )}
        </Card>

        <Card title={`มาถึงแล้ว (${arrived.length})`}>
          {arrived.length ? (
            <ul>
              {arrived.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 border-b border-tid-line-soft py-2.5 last:border-0">
                  {who(e)}
                  <span className="flex items-center gap-2">
                    <Pill tone="green">{clock(e.checkedInAt!)}</Pill>
                    {e.source === "WALKIN" && <Pill tone="slate">หน้างาน</Pill>}
                    <ResultForm action={undoCheckIn} quiet>
                      <input type="hidden" name="entryId" value={e.id} />
                      <input type="hidden" name="eventId" value={ev.id} />
                      <button className="inline-flex min-h-9 items-center px-1 text-xs text-tid-muted hover:text-tid-red">ยกเลิก</button>
                    </ResultForm>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>ยังไม่มีการเช็กอิน</Empty>
          )}
        </Card>
      </div>
    </>
  );
}
