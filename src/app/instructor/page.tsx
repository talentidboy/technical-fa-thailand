import { prisma } from "@/lib/prisma";
import { requireInstructor } from "@/lib/auth";
import { ASSIGNMENT_ROLE, instructorStats, pct, sessionEnded, sessionOpenForInstructors } from "@/lib/course/instructors";
import { fmtScore, formScore } from "@/lib/course/evaluation";
import { changeInstructorPassword, registerInterest, withdrawInterest } from "./actions";
import { ResultForm } from "@/components/ui/ResultForm";
import { ChangePasswordForm } from "@/components/ui/ChangePasswordForm";
import { Chip, SectionTitle, Stat, StatGrid, btn, inputCls } from "@/components/admin/ui";
import { CalendarDays, MapPin, Users } from "lucide-react";

const fmt = (d: Date | null) => (d ? d.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric" }) : "ไม่กำหนด");

function When({ s }: { s: { startDate: Date | null; endDate: Date | null; venue: string | null } }) {
  return (
    <p className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500">
      <span className="inline-flex items-center gap-1.5">
        <CalendarDays className="h-4 w-4 text-slate-400" />
        {fmt(s.startDate)} – {fmt(s.endDate)}
      </span>
      {s.venue && (
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-4 w-4 text-slate-400" />
          {s.venue}
        </span>
      )}
    </p>
  );
}

// หน้าแรกของวิทยากร: งานสอนที่ได้รับมอบหมาย → รุ่นที่เปิดรับวิทยากร (ลงชื่อสนใจ) → ประวัติการสอนและคะแนนประเมิน
export default async function InstructorHome() {
  const { instructor } = await requireInstructor();
  const now = new Date();

  const [mine, openSessions, stats, evals] = await Promise.all([
    prisma.courseSessionInstructor.findMany({
      where: { instructorId: instructor.id },
      include: {
        session: {
          include: {
            course: { select: { title: true, licenseType: true } },
            instructors: { where: { status: "ASSIGNED" }, include: { instructor: { select: { id: true, name: true } } } },
            _count: { select: { applications: { where: { status: { in: ["APPROVED", "PASSED", "FAILED"] } } } } },
          },
        },
      },
    }),
    prisma.courseSession.findMany({
      where: { status: { not: "COMPLETED" }, OR: [{ startDate: null }, { startDate: { gt: now } }] },
      include: {
        course: { select: { title: true, licenseType: true } },
        _count: { select: { applications: { where: { status: { in: ["PENDING", "APPROVED"] } } } } },
      },
      orderBy: [{ startDate: "asc" }, { id: "asc" }],
    }),
    instructorStats([instructor.id]),
    prisma.instructorEvaluation.findMany({ where: { instructorId: instructor.id, source: "PARTICIPANT" } }),
  ]);
  const s = stats.get(instructor.id);
  const linkOf = new Map(mine.map((l) => [l.sessionId, l]));
  const assigned = mine.filter((l) => l.status === "ASSIGNED");
  const upcoming = assigned.filter((l) => !sessionEnded(l.session, now)).sort((a, b) => (a.session.startDate?.getTime() ?? 0) - (b.session.startDate?.getTime() ?? 0));
  const past = assigned.filter((l) => sessionEnded(l.session, now)).sort((a, b) => (b.session.startDate?.getTime() ?? 0) - (a.session.startDate?.getTime() ?? 0));
  const open = openSessions.filter((x) => sessionOpenForInstructors(x, now) && linkOf.get(x.id)?.status !== "ASSIGNED");
  const evalAvg = (sessionId: number) => {
    const list = evals.filter((e) => e.sessionId === sessionId);
    return list.length ? { avg: list.reduce((t, e) => t + formScore(e), 0) / list.length, n: list.length } : null;
  };

  return (
    <div className="space-y-12">
      <div>
        <p className="text-sm text-slate-500">สวัสดี</p>
        <h1 className="normal-case text-[1.7rem] font-semibold leading-tight text-[#04223a]">{instructor.name}</h1>
        {instructor.maxLevel && <p className="mt-1 text-sm text-slate-500">สอนได้ถึงระดับ {instructor.maxLevel}</p>}
      </div>

      <StatGrid cols={4}>
        <Stat label="รุ่นที่สอนแล้ว" value={s.taught} hint={s.asLead ? `วิทยากรหลัก ${s.asLead} รุ่น` : undefined} />
        <Stat label="กำลังจะสอน" value={s.upcoming} />
        <Stat label="ผู้เข้าอบรมที่สอน" value={s.participants.toLocaleString()} hint={`อัตราผ่าน ${pct(s.passRate)}`} />
        <Stat label="คะแนนจากผู้เข้าอบรม" value={fmtScore(s.participantEval?.average)} hint={s.participantEval ? `${s.participantEval.count} แบบประเมิน · เต็ม 5` : "ยังไม่มีแบบประเมิน"} />
      </StatGrid>

      <section>
        <SectionTitle aside={upcoming.length ? `${upcoming.length} รุ่น` : undefined}>งานสอนที่ได้รับมอบหมาย</SectionTitle>
        {upcoming.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-8 text-center text-sm text-slate-500">ยังไม่มีงานสอนที่กำลังจะถึง — ลงชื่อรุ่นที่สนใจได้ด้านล่าง</p>
        ) : (
          <ul className="space-y-3">
            {upcoming.map((l) => (
              <li key={l.id} className="rounded-xl border border-slate-200 bg-white px-6 py-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-base font-semibold text-slate-900">
                      {l.session.course.title} · {l.session.name}
                    </p>
                    <When s={l.session} />
                  </div>
                  <Chip tone="navy">{ASSIGNMENT_ROLE[l.role]}</Chip>
                </div>
                <p className="mt-3 text-sm text-slate-600">
                  ทีมวิทยากร:{" "}
                  {l.session.instructors
                    .map((x) => `${x.instructor.name}${x.role === "LEAD" ? " (หลัก)" : ""}`)
                    .join(", ")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <SectionTitle aside={open.length ? `${open.length} รุ่น` : undefined}>รุ่นที่เปิดรับวิทยากร</SectionTitle>
        <p className="-mt-2 mb-4 text-sm text-slate-500">ลงชื่อรุ่นที่สนใจสอน แล้วเจ้าหน้าที่จะจัดสรรวิทยากรของแต่ละรุ่น — ท่านจะได้รับอีเมลเมื่อได้รับมอบหมาย</p>
        {open.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-8 text-center text-sm text-slate-500">ยังไม่มีรุ่นที่เปิดรับวิทยากรตอนนี้</p>
        ) : (
          <ul className="space-y-3">
            {open.map((x) => {
              const link = linkOf.get(x.id);
              return (
                <li key={x.id} className={`rounded-xl border bg-white px-6 py-5 ${link?.status === "INTERESTED" ? "border-amber-300" : "border-slate-200"}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-base font-semibold text-slate-900">
                        {x.course.title} · {x.name}
                      </p>
                      <When s={x} />
                      <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-slate-500">
                        <Users className="h-4 w-4 text-slate-400" />
                        ผู้สมัคร {x._count.applications}
                        {x.capacity ? `/${x.capacity}` : ""} คน
                        {x.instructorsNeeded ? ` · ต้องการวิทยากร ${x.instructorsNeeded} คน` : ""}
                      </p>
                    </div>
                    {link?.status === "INTERESTED" && <Chip tone="warn">ลงชื่อแล้ว รอจัดสรร</Chip>}
                    {link?.status === "NOT_SELECTED" && <Chip>ไม่ได้รับเลือกรุ่นนี้</Chip>}
                  </div>
                  {link?.status !== "NOT_SELECTED" && (
                    <div className="mt-4 flex flex-wrap items-start gap-3 border-t border-slate-100 pt-4">
                      <ResultForm action={registerInterest} successText={link ? "บันทึกแล้ว" : "ลงชื่อแล้ว"} className="flex min-w-0 flex-1 flex-wrap items-start gap-3">
                        <input type="hidden" name="sessionId" value={x.id} />
                        <input name="note" defaultValue={link?.interestNote ?? ""} maxLength={300} placeholder="ข้อความถึงเจ้าหน้าที่ (ไม่บังคับ) เช่น สะดวกเฉพาะวันเสาร์-อาทิตย์" className={`${inputCls} min-w-60 flex-1`} />
                        <button className={link ? btn.secondary : btn.primary}>{link ? "บันทึกข้อความ" : "ลงชื่อสนใจสอน"}</button>
                      </ResultForm>
                      {link?.status === "INTERESTED" && (
                        <ResultForm action={withdrawInterest} quiet>
                          <input type="hidden" name="sessionId" value={x.id} />
                          <button className={btn.ghost}>ถอนชื่อ</button>
                        </ResultForm>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <SectionTitle aside={past.length ? `${past.length} รุ่น` : undefined}>ประวัติการสอน</SectionTitle>
        {past.length === 0 ? (
          <p className="text-sm text-slate-500">ยังไม่มีรุ่นที่สอนจบ</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {past.map((l) => {
              const ev = evalAvg(l.sessionId);
              return (
                <li key={l.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-6 py-4">
                  <div className="min-w-52 flex-1">
                    <p className="text-sm font-semibold text-slate-900">
                      {l.session.course.title} · {l.session.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {fmt(l.session.startDate)} – {fmt(l.session.endDate)} · {ASSIGNMENT_ROLE[l.role]} · ผู้เข้าอบรม {l.session._count.applications} คน
                    </p>
                  </div>
                  <p className="text-sm text-slate-500">
                    คะแนนประเมิน <b className="text-slate-900">{fmtScore(ev?.avg)}</b>
                    {ev && <span className="text-xs text-slate-400"> ({ev.n} คน)</span>}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <details className="rounded-xl border border-slate-200 bg-white px-6 py-4">
        <summary className="cursor-pointer text-sm font-semibold text-slate-800">เปลี่ยนรหัสผ่าน</summary>
        <div className="mt-5 max-w-2xl">
          <ChangePasswordForm action={changeInstructorPassword} />
        </div>
      </details>
    </div>
  );
}
