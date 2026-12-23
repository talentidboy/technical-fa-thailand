import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireCoachManagerPage } from "@/lib/auth";
import { coachName } from "@/lib/coach/name";
import { waitingForResit } from "@/lib/course/resits";
import { Chip, EmptyBox, PageHeader, Panel, SectionTitle, btn } from "@/components/admin/ui";
import { ResultForm } from "@/components/ui/ResultForm";
import { ResitPicker, RoundFields } from "@/components/course/ResitForms";
import { createResitRound } from "./actions";

export const metadata = { title: "สอบซ่อม | ศูนย์อบรมผู้ฝึกสอน" };

const when = (d: Date) => `${d.toLocaleString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })} น.`;

// สอบซ่อมของทุกรุ่นรวมที่เดียว: คนที่รอนัด → เปิดรอบ → บันทึกผลในหน้ารอบ
export default async function ResitsPage() {
  await requireCoachManagerPage();
  const now = new Date();
  const [waiting, rounds] = await Promise.all([
    waitingForResit(),
    prisma.resitRound.findMany({ orderBy: { examDate: "desc" }, take: 60, include: { entries: { select: { result: true, confirmStatus: true } } } }),
  ]);
  const open = rounds.filter((r) => r.status === "OPEN").reverse();
  const done = rounds.filter((r) => r.status !== "OPEN");

  const list = (items: typeof rounds) => (
    <ul className="divide-y divide-adm-line overflow-hidden rounded-2xl bg-white shadow-adm">
      {items.map((r) => {
        const n = (f: (e: (typeof r.entries)[number]) => boolean) => r.entries.filter(f).length;
        const active = n((e) => e.result === "PENDING" && e.confirmStatus !== "DECLINED");
        return (
          <li key={r.id}>
            <Link href={`/course-sessions/resits/${r.id}`} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-6 py-4 hover:bg-adm-bg">
              <span className="min-w-52 flex-1">
                <span className="block text-base font-medium text-adm-ink">{r.title}</span>
                <span className="block text-sm text-adm-soft">
                  {when(r.examDate)}
                  {r.venue && ` · ${r.venue}`}
                </span>
              </span>
              {r.status !== "OPEN" ? (
                <span className="text-sm text-adm-soft">
                  ผ่าน {n((e) => e.result === "PASSED")} · ไม่ผ่าน {n((e) => e.result === "FAILED")}
                </span>
              ) : active > 0 && r.examDate < now ? (
                <Chip tone="warn">รอบันทึกผล {active} คน</Chip>
              ) : (
                <span className="text-sm text-adm-soft">
                  ยืนยันมาแล้ว {n((e) => e.result === "PENDING" && e.confirmStatus === "CONFIRMED")} จาก {active} คน
                </span>
              )}
              <ChevronRight className="h-5 w-5 flex-none text-adm-faint" />
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="space-y-8">
      <PageHeader title="สอบซ่อม" description="คนที่ไม่ผ่านข้อเขียน (โปร) หรือปฏิบัติ (เฟรม) สอบใหม่เฉพาะส่วนนั้น ไม่ต้องเรียนใหม่" />

      {open.length > 0 && (
        <section>
          <SectionTitle>รอบที่เปิดอยู่</SectionTitle>
          {list(open)}
        </section>
      )}

      {waiting.length === 0 ? (
        <EmptyBox title="ไม่มีคนรอนัดสอบซ่อม">เมื่อบันทึกผลอบรมเป็น “โปร” หรือ “เฟรม” รายชื่อจะมาอยู่ที่นี่</EmptyBox>
      ) : (
        <Panel title={`รอนัดสอบซ่อม ${waiting.length} คน`} description="เลือกคน กำหนดวัน แล้วระบบส่งอีเมลให้ยืนยันว่ามาได้">
          <ResultForm action={createResitRound} className="space-y-6">
            <ResitPicker
              checked
              people={waiting.map((a) => ({ id: a.id, name: coachName(a.coach), course: `${a.courseSession.course.title} ${a.courseSession.name}`, part: a.resitPart, tries: a._count.resits }))}
            />
            <RoundFields defaults={{ title: "สอบซ่อม", date: "", time: "09:00", venue: "", note: "" }} />
            <button className={btn.primary}>เปิดรอบสอบซ่อม</button>
          </ResultForm>
        </Panel>
      )}

      {done.length > 0 && (
        <section>
          <SectionTitle>รอบที่เสร็จแล้ว</SectionTitle>
          {list(done)}
        </section>
      )}
    </div>
  );
}
