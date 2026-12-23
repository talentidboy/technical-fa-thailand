import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireCoachManagerPage } from "@/lib/auth";
import { parseId } from "@/lib/route-id";
import { coachName } from "@/lib/coach/name";
import { confirmPath } from "@/lib/course/confirm";
import { nextCertificateNo } from "@/lib/course/issue";
import { waitingForResit } from "@/lib/course/resits";
import { CONFIRM_STATUS, resitLabel } from "@/lib/course/workflow";
import { Callout, Chip, PageHeader, Panel, btn } from "@/components/admin/ui";
import { ResultForm } from "@/components/ui/ResultForm";
import { CopyLinkButton } from "@/components/course/CopyLinkButton";
import { ResitGrading, ResitPicker, RoundFields } from "@/components/course/ResitForms";
import { addToResitRound, deleteResitRound, updateResitEntry, updateResitRound } from "../actions";

export const metadata = { title: "รอบสอบซ่อม | ศูนย์อบรมผู้ฝึกสอน" };

// วัน/เวลาไทยสำหรับช่องกรอก
const inBangkok = (d: Date) => new Date(d.getTime() + 7 * 3_600_000).toISOString();
const when = (d: Date) => `${d.toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "full", timeStyle: "short" })} น.`;

export default async function ResitRoundPage({ params }: { params: Promise<{ roundId: string }> }) {
  await requireCoachManagerPage();
  const id = parseId((await params).roundId);
  const round = id
    ? await prisma.resitRound.findUnique({
        where: { id },
        include: { entries: { orderBy: { id: "asc" }, include: { application: { include: { coach: { include: { systemUser: { select: { email: true } } } }, licenseRecord: { select: { certificateNo: true } }, courseSession: { include: { course: true } } } } } } },
      })
    : null;
  if (!round) notFound();

  const now = new Date();
  const active = round.entries.filter((e) => e.result === "PENDING" && e.confirmStatus !== "DECLINED");
  const graded = round.entries.filter((e) => e.result !== "PENDING");
  const declined = round.entries.filter((e) => e.result === "PENDING" && e.confirmStatus === "DECLINED");
  const waiting = await waitingForResit();
  const examDay = inBangkok(round.examDate).slice(0, 10);
  const levels = [...new Set(active.map((e) => e.application.courseSession.course.licenseType).filter((l): l is string => Boolean(l)))];
  const startNos = Object.fromEntries(await Promise.all(levels.map(async (l) => [l, await nextCertificateNo(l, new Date(examDay))] as const)));
  const courseOf = (e: (typeof round.entries)[number]) => `${e.application.courseSession.course.title} ${e.application.courseSession.name}`;
  const past = round.examDate < now;

  return (
    <div className="space-y-6">
      <PageHeader back={{ href: "/course-sessions/resits", label: "สอบซ่อมทั้งหมด" }} title={round.title} description={[when(round.examDate), round.venue].filter(Boolean).join(" · ")} />

      {active.length > 0 && !past && (
        <Panel title={`ผู้เข้าสอบ ${active.length} คน`} description="ส่งอีเมลขอยืนยันให้แล้ว คนที่ตอบว่ามาไม่ได้จะกลับไปรอนัดใหม่" flush>
          <ul className="divide-y divide-adm-line">
            {active.map((e) => {
              const c = CONFIRM_STATUS[e.confirmStatus];
              const hasEmail = Boolean(e.application.coach.email || e.application.coach.systemUser?.email);
              return (
                <li key={e.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 px-6 py-4">
                  <div className="min-w-52 flex-1">
                    <Link href={`/coaches/${e.application.coachId}`} className="text-[15px] font-medium text-adm-ink hover:underline">
                      {coachName(e.application.coach)}
                    </Link>
                    <p className="text-sm text-adm-soft">
                      {courseOf(e)} · {resitLabel(e.part)}
                    </p>
                    {!hasEmail && <p className="text-sm text-amber-700">ไม่มีอีเมล — คัดลอกลิงก์ส่งให้ทาง LINE</p>}
                  </div>
                  {c && <Chip tone={c.tone}>{c.label}</Chip>}
                  <ResultForm action={updateResitEntry} quiet className="flex flex-wrap gap-2">
                    <input type="hidden" name="entryId" value={e.id} />
                    {e.confirmStatus !== "CONFIRMED" && (
                      <>
                        <button name="op" value="resend" className={btn.small}>
                          ส่งอีเมลอีกครั้ง
                        </button>
                        <CopyLinkButton path={confirmPath(e.confirmToken)} label="คัดลอกลิงก์ยืนยัน" className={btn.small} />
                        <button name="op" value="confirm" className={btn.small}>
                          ยืนยันแทน
                        </button>
                      </>
                    )}
                    <button name="op" value="decline" className={btn.smallDanger}>
                      มาไม่ได้
                    </button>
                  </ResultForm>
                </li>
              );
            })}
          </ul>
        </Panel>
      )}

      {active.length > 0 && (
        <Panel title="ผลสอบซ่อม" description="ผ่าน = ออกใบอนุญาตทันที · ซ่อมอีก = กลับไปรอนัดรอบใหม่ · ตก = เรียนใหม่" flush>
          {!past && (
            <div className="px-6 pb-4">
              <Callout title="ยังไม่ถึงเวลาสอบ">บันทึกผลหลังสอบเสร็จ</Callout>
            </div>
          )}
          <ResitGrading
            key={active.map((e) => e.id).join()}
            roundId={round.id}
            startNos={startNos}
            defaultIssueDate={examDay}
            rows={active.map((e) => ({ id: e.id, name: coachName(e.application.coach), course: courseOf(e), level: e.application.courseSession.course.licenseType, part: e.part }))}
          />
        </Panel>
      )}

      {graded.length > 0 && (
        <Panel title="บันทึกผลแล้ว" flush>
          <ul className="divide-y divide-adm-line">
            {graded.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-6 py-4">
                <div className="min-w-52 flex-1">
                  <p className="text-[15px] font-medium text-adm-ink">{coachName(e.application.coach)}</p>
                  <p className="text-sm text-adm-soft">
                    {courseOf(e)}
                    {e.result === "PASSED" && e.application.licenseRecord?.certificateNo && ` · ${e.application.licenseRecord.certificateNo}`}
                    {e.note && ` · ${e.note}`}
                  </p>
                </div>
                <Chip tone={e.result === "PASSED" ? "good" : "bad"}>{e.result === "PASSED" ? "ผ่าน" : "ไม่ผ่าน"}</Chip>
                <Link href={`/course-sessions/${e.application.courseSessionId}?tab=results`} className={btn.small}>
                  ไปที่รุ่น
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {declined.length > 0 && <Callout title={`มาไม่ได้ ${declined.length} คน`}>{declined.map((e) => coachName(e.application.coach)).join(", ")} — กลับไปรอนัดรอบใหม่แล้ว</Callout>}

      {waiting.length > 0 && !past && (
        <Panel title="เพิ่มคนเข้ารอบนี้">
          <ResultForm action={addToResitRound} className="space-y-4">
            <input type="hidden" name="roundId" value={round.id} />
            <ResitPicker people={waiting.map((a) => ({ id: a.id, name: coachName(a.coach), course: `${a.courseSession.course.title} ${a.courseSession.name}`, part: a.resitPart, tries: a._count.resits }))} />
            <button className={btn.secondary}>เพิ่มเข้ารอบ</button>
          </ResultForm>
        </Panel>
      )}

      {round.status === "OPEN" && (
        <Panel title="แก้ไขรอบสอบ" description="เปลี่ยนวันหรือสถานที่แล้ว ระบบแจ้งทุกคนให้ยืนยันใหม่">
          <ResultForm action={updateResitRound} className="space-y-5">
            <input type="hidden" name="roundId" value={round.id} />
            <RoundFields defaults={{ title: round.title, date: examDay, time: inBangkok(round.examDate).slice(11, 16), venue: round.venue ?? "", note: round.note ?? "" }} />
            <button className={btn.secondary}>บันทึก</button>
          </ResultForm>
          {graded.length === 0 && (
            <ResultForm action={deleteResitRound} quiet className="mt-6 border-t border-adm-line pt-4">
              <input type="hidden" name="roundId" value={round.id} />
              <button className={btn.ghostDanger}>ยกเลิกรอบนี้</button>
            </ResultForm>
          )}
        </Panel>
      )}
    </div>
  );
}
