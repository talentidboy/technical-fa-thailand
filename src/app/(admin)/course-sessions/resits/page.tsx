import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireCoachManagerPage } from "@/lib/auth";
import { coachName } from "@/lib/coach/name";
import { ACTIVE_ENTRY, REQUESTED_ENTRY, entryInclude, hostsFor, resitHosts, sessionDates, waitingForResit } from "@/lib/course/resits";
import { Callout, Chip, EmptyBox, FieldLabel, PageHeader, Panel, SectionTitle, btn, inputCls } from "@/components/admin/ui";
import { ResultForm } from "@/components/ui/ResultForm";
import { ResitPicker } from "@/components/course/ResitForms";
import { ResitRequests } from "@/components/course/ResitPanels";
import { sendToSession } from "./actions";

export const metadata = { title: "สอบซ่อม | ศูนย์อบรมผู้ฝึกสอน" };

type Host = { name: string; startDate: Date | null; endDate: Date | null; venue: string | null };
const describe = (s: Host) => [s.name, sessionDates(s) ?? "ยังไม่กำหนดวัน", s.venue].filter(Boolean).join(" · ");

// สอบซ่อมของทุกหลักสูตร: คำขอรออนุมัติ → คนที่ยังไม่มีรุ่น (ส่งไปสอบร่วมรุ่นถัดไป) → รุ่นที่มีคนมาสอบซ่อม
export default async function ResitsPage() {
  await requireCoachManagerPage();
  const now = new Date();
  const [requests, waiting, active] = await Promise.all([
    prisma.resitEntry.findMany({ where: REQUESTED_ENTRY, orderBy: { id: "asc" }, include: { ...entryInclude, courseSession: { include: { course: true } } } }),
    waitingForResit(),
    prisma.courseSession.findMany({
      where: { resitGuests: { some: ACTIVE_ENTRY } },
      orderBy: { startDate: "asc" },
      include: { course: { select: { title: true } }, resitGuests: { where: ACTIVE_ENTRY, select: { confirmStatus: true } } },
    }),
  ]);
  const targets = new Map(requests.map((e) => [e.id, `${e.courseSession.course.title} ${describe(e.courseSession)}`]));
  const courseIds = [...new Set(waiting.map((a) => a.courseSession.courseId))];
  const hosts = await resitHosts(courseIds, { now });
  const groups = courseIds.map((courseId) => {
    const all = waiting.filter((a) => a.courseSession.courseId === courseId);
    const people = all.filter((a) => hostsFor(a, hosts).length > 0);
    return { courseId, title: all[0].courseSession.course.title, people, stuck: all.filter((a) => !people.includes(a)), hosts: hosts.filter((h) => people.some((a) => hostsFor(a, [h]).length > 0)) };
  });
  const placeable = groups.filter((g) => g.people.length > 0);
  const stuck = groups.filter((g) => g.stuck.length > 0);

  return (
    <div className="space-y-8">
      <PageHeader title="สอบซ่อม" description="คนที่ไม่ผ่านข้อเขียน (โปร) หรือปฏิบัติ (เฟรม) ไปสอบเฉพาะส่วนนั้นร่วมกับรุ่นถัดไปของหลักสูตรเดียวกัน ไม่ต้องเปิดรอบแยก" />

      {requests.length > 0 && (
        <Panel title={`ขอสอบซ่อมร่วมรุ่น รออนุมัติ ${requests.length} คน`} description="อนุมัติแล้วระบบแจ้งวันและสถานที่ให้ผู้สอบทันที" flush>
          <ResitRequests entries={requests} targetOf={(e) => targets.get(e.id) ?? ""} />
        </Panel>
      )}

      {placeable.map((g) => (
        <Panel key={g.courseId} title={`${g.title}: ยังไม่ได้เลือกรุ่น ${g.people.length} คน`} description="ผู้ฝึกสอนกดขอเองได้ หรือเลือกรุ่นให้ที่นี่ แล้วระบบส่งอีเมลให้ยืนยันว่ามาได้">
          <ResultForm key={g.people.map((a) => a.id).join()} action={sendToSession} className="space-y-6">
            <ResitPicker checked people={g.people.map((a) => ({ id: a.id, name: coachName(a.coach), course: `จาก ${a.courseSession.name}`, part: a.resitPart, tries: a.resits.filter((e) => e.result === "FAILED").length }))} />
            <div className="grid gap-5 sm:grid-cols-2">
              <FieldLabel label="ไปสอบร่วมกับรุ่น">
                <select name="sessionId" required className={inputCls}>
                  {g.hosts.map((h) => (
                    <option key={h.id} value={h.id}>
                      {describe(h)}
                    </option>
                  ))}
                </select>
              </FieldLabel>
              <FieldLabel label="ข้อความถึงผู้สอบ">
                <input name="message" maxLength={1000} placeholder="เช่น สอบวันที่ 3 เวลา 09.00 น. นำชุดฝึกมาด้วย" className={inputCls} />
              </FieldLabel>
            </div>
            <button className={btn.primary}>ให้ไปสอบร่วมรุ่นนี้</button>
          </ResultForm>
        </Panel>
      ))}

      {stuck.map((g) => (
        <Callout
          key={g.courseId}
          title={`${g.title}: รอรุ่นถัดไป ${g.stuck.length} คน`}
          action={
            <Link href="/course-sessions/new" className={btn.secondary}>
              เปิดรุ่นใหม่
            </Link>
          }
        >
          {g.stuck.map((a) => coachName(a.coach)).join(", ")} — เมื่อเปิดรุ่นใหม่ ระบบแจ้งทุกคนให้กดขอสอบซ่อมได้เลย
        </Callout>
      ))}

      {active.length > 0 && (
        <section>
          <SectionTitle>รุ่นที่มีคนมาสอบซ่อม</SectionTitle>
          <ul className="divide-y divide-adm-line overflow-hidden rounded-2xl bg-white shadow-adm">
            {active.map((s) => {
              const ended = s.endDate != null && s.endDate < now;
              const n = s.resitGuests.length;
              return (
                <li key={s.id}>
                  <Link href={`/course-sessions/${s.id}?tab=${ended ? "results" : "applicants"}`} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-6 py-4 hover:bg-adm-bg">
                    <span className="min-w-52 flex-1">
                      <span className="block text-base font-medium text-adm-ink">{s.course.title}</span>
                      <span className="block text-sm text-adm-soft">{describe(s)}</span>
                    </span>
                    {ended ? <Chip tone="warn">รอบันทึกผลสอบซ่อม {n} คน</Chip> : <span className="text-sm text-adm-soft">ยืนยันมาแล้ว {s.resitGuests.filter((e) => e.confirmStatus === "CONFIRMED").length} จาก {n} คน</span>}
                    <ChevronRight className="h-5 w-5 flex-none text-adm-faint" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {requests.length + waiting.length + active.length === 0 && <EmptyBox title="ไม่มีคนรอสอบซ่อม">เมื่อบันทึกผลอบรมเป็น “โปร” หรือ “เฟรม” รายชื่อจะมาอยู่ที่นี่</EmptyBox>}
    </div>
  );
}
