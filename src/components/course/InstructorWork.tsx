import { prisma } from "@/lib/prisma";
import { ATTENDED_STATUSES } from "@/lib/course/workflow";
import { ASSIGNMENT_ROLE, instructorStats, pct, sessionEnded, sessionOpenForInstructors } from "@/lib/course/instructors";
import { fmtScore, formScore } from "@/lib/course/evaluation";
import { changeInstructorPassword, registerInterest, withdrawInterest } from "@/app/instructor/actions";
import { ResultForm } from "@/components/ui/ResultForm";
import { ChangePasswordForm } from "@/components/ui/ChangePasswordForm";
import { Chip, EmptyBox, PageHeader, SectionTitle, Stat, StatGrid, btn, cardCls, inputCls } from "@/components/admin/ui";
import { LevelTile } from "@/components/coach/CoachUi";

const fmt = (d: Date | null) => (d ? d.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric" }) : "ไม่กำหนด");

const when = (s: { startDate: Date | null; endDate: Date | null; venue: string | null }) => [`${fmt(s.startDate)} – ${fmt(s.endDate)}`, s.venue].filter(Boolean).join(" · ");

// งานของวิทยากร (พอร์ทัล /instructor และเมนู "งานวิทยากร" ของผู้ฝึกสอนที่เป็นวิทยากร): งานสอนที่ได้รับมอบหมาย → รุ่นที่เปิดรับวิทยากร (ลงชื่อสนใจ) → ประวัติการสอนและคะแนนประเมิน
export async function InstructorWork({ instructor, password = false }: { instructor: { id: number; name: string; maxLevel: string | null }; password?: boolean }) {
  const now = new Date();

  const [mine, openSessions, stats, evals] = await Promise.all([
    prisma.courseSessionInstructor.findMany({
      where: { instructorId: instructor.id },
      include: {
        session: {
          include: {
            course: { select: { title: true, licenseType: true } },
            instructors: { where: { status: "ASSIGNED" }, include: { instructor: { select: { id: true, name: true } } } },
            _count: { select: { applications: { where: { status: { in: ATTENDED_STATUSES } } } } },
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
      <PageHeader title={password ? instructor.name : "งานวิทยากร"} description={instructor.maxLevel ? `สอนได้ถึงระดับ ${instructor.maxLevel}` : undefined} />



      <section>
        <SectionTitle aside={upcoming.length ? `${upcoming.length} รุ่น` : undefined}>งานสอนที่ได้รับมอบหมาย</SectionTitle>
        {upcoming.length === 0 ? (
          <EmptyBox title="ยังไม่มีงานสอนที่กำลังจะถึง">ลงชื่อรุ่นที่สนใจได้ด้านล่าง</EmptyBox>
        ) : (
          <ul className="space-y-3">
            {upcoming.map((l) => (
              <li key={l.id} className={`flex gap-4 p-5 sm:p-6 ${cardCls}`}>
                <LevelTile level={l.session.course.licenseType} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-semibold leading-snug">
                    {l.session.course.title} {l.session.name}
                    <Chip tone="navy">{ASSIGNMENT_ROLE[l.role]}</Chip>
                  </p>
                  <p className="mt-1 text-[15px] text-adm-soft">{when(l.session)}</p>
                  <p className="mt-2 text-[15px]">
                    <span className="text-adm-soft">ทีมวิทยากร </span>
                    {l.session.instructors.map((x) => `${x.instructor.name}${x.role === "LEAD" ? " (หลัก)" : ""}`).join(", ")}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <SectionTitle aside={open.length ? `${open.length} รุ่น` : undefined}>รุ่นที่เปิดรับวิทยากร</SectionTitle>
        <p className="-mt-1 mb-4 text-[15px] text-adm-soft">ลงชื่อรุ่นที่สนใจสอน แล้วเจ้าหน้าที่จะจัดสรรวิทยากรของแต่ละรุ่น — ท่านจะได้รับอีเมลเมื่อได้รับมอบหมาย</p>
        {open.length === 0 ? (
          <EmptyBox title="ยังไม่มีรุ่นที่เปิดรับวิทยากรตอนนี้" />
        ) : (
          <ul className="space-y-3">
            {open.map((x) => {
              const link = linkOf.get(x.id);
              return (
                <li key={x.id} className={`p-5 sm:p-6 ${cardCls}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 gap-4">
                      <LevelTile level={x.course.licenseType} />
                      <div className="min-w-0">
                        <p className="font-semibold leading-snug">
                          {x.course.title} {x.name}
                        </p>
                        <p className="mt-1 text-[15px] text-adm-soft">{when(x)}</p>
                        <p className="mt-0.5 text-sm text-adm-faint">
                          ผู้สมัคร {x._count.applications}
                          {x.capacity ? ` จาก ${x.capacity}` : ""} คน
                          {x.instructorsNeeded ? ` · ต้องการวิทยากร ${x.instructorsNeeded} คน` : ""}
                        </p>
                      </div>
                    </div>
                    {link?.status === "INTERESTED" && <Chip tone="warn">ลงชื่อแล้ว รอจัดสรร</Chip>}
                    {link?.status === "NOT_SELECTED" && <Chip>ไม่ได้รับเลือกรุ่นนี้</Chip>}
                  </div>
                  {link?.status !== "NOT_SELECTED" && (
                    <div className="mt-4 flex flex-wrap items-start gap-3 sm:ml-16">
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
              <StatGrid cols={4} className="mb-5">
          <Stat label="รุ่นที่สอนแล้ว" value={s.taught} hint={s.asLead ? `วิทยากรหลัก ${s.asLead} รุ่น` : undefined} />
          <Stat label="กำลังจะสอน" value={s.upcoming} />
          <Stat label="ผู้เข้าอบรมที่สอน" value={s.participants.toLocaleString()} hint={`อัตราผ่าน ${pct(s.passRate)}`} />
          <Stat label="คะแนนจากผู้เข้าอบรม" value={fmtScore(s.participantEval?.average)} hint={s.participantEval ? `${s.participantEval.count} แบบประเมิน · เต็ม 5` : "ยังไม่มีแบบประเมิน"} />
        </StatGrid>
        {past.length === 0 ? (
          <p className="text-sm text-adm-soft">ยังไม่มีรุ่นที่สอนจบ</p>
        ) : (
          <ul className="divide-y divide-adm-line rounded-2xl bg-white shadow-adm">
            {past.map((l) => {
              const ev = evalAvg(l.sessionId);
              return (
                <li key={l.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-6 py-4">
                  <div className="min-w-52 flex-1">
                    <p className="font-semibold text-adm-ink">
                      {l.session.course.title} · {l.session.name}
                    </p>
                    <p className="text-sm text-adm-soft">
                      {fmt(l.session.startDate)} – {fmt(l.session.endDate)} · {ASSIGNMENT_ROLE[l.role]} · ผู้เข้าอบรม {l.session._count.applications} คน
                    </p>
                  </div>
                  <p className="text-sm text-adm-soft">
                    คะแนนประเมิน <b className="text-adm-ink">{fmtScore(ev?.avg)}</b>
                    {ev && <span className="text-[13px] text-adm-faint"> ({ev.n} คน)</span>}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {password && (
        <details className="rounded-2xl bg-white shadow-adm px-6 py-4">
        <summary className="cursor-pointer font-semibold text-adm-ink">เปลี่ยนรหัสผ่าน</summary>
        <div className="mt-5 max-w-2xl">
          <ChangePasswordForm action={changeInstructorPassword} />
        </div>
      </details>
      )}
    </div>
  );
}
