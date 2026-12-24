import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";
import { requireCoach } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getHighestCoreLevel, getNextCoreLevel } from "@/lib/license/rank";
import { APPLICATION_STATUS, ATTENDED_STATUSES, LIVE_APPLICATION_STATUSES } from "@/lib/course/workflow";
import { saveParticipantEvaluation } from "./actions";
import { ASSIGNMENT_ROLE, sessionEnded } from "@/lib/course/instructors";
import { confirmPath } from "@/lib/course/confirm";
import { CourseDetails, detailsInclude, hasCourseDetails, type CourseDetailsData } from "@/components/course/CourseDetails";
import { EvaluationForm } from "@/components/course/EvaluationForm";
import { Chip, EmptyBox, PageHeader, SectionTitle, btn, cardCls, type ChipTone } from "@/components/admin/ui";
import { LevelTile, Notice } from "@/components/coach/CoachUi";
import { ResitJoin } from "@/components/coach/ResitJoin";
import { coachResits } from "@/lib/course/resits";

export const metadata = { title: "การอบรม — ศูนย์อบรมผู้ฝึกสอน" };

function formatDate(date: Date | null) {
  if (!date) return null;
  return date.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", year: "numeric", month: "short", day: "numeric" });
}
const range = (s: { startDate: Date | null; endDate: Date | null }) => [formatDate(s.startDate), formatDate(s.endDate)].filter(Boolean).join(" – ");

const STATUS_TONE: Record<string, ChipTone> = { PENDING: "warn", APPROVED: "good", PASSED: "good", RESIT: "warn", FAILED: "bad", REJECTED: "bad" };

type SessionRowData = CourseDetailsData & {
  id: number;
  courseId: number;
  name: string;
  venue: string | null;
  startDate: Date | null;
  endDate: Date | null;
  applicationOpenDate: Date | null;
  applicationDeadline: Date | null;
  capacity: number | null;
  course: { title: string; licenseType: string | null; courseType: string; requirement: string | null };
  _count: { applications: number };
};

// รุ่นที่เปิดรับ 1 รุ่น · อบรมทั่วไปเปิดรับทุกระดับ ส่วนหลักสูตรตามระดับต้องตรงกับระดับถัดไปของผู้ฝึกสอนเท่านั้น
function SessionRow({ session, nextLevel, appliedSessionIds, resitCourseIds }: { session: SessionRowData; nextLevel: string | null; appliedSessionIds: Set<number>; resitCourseIds: Set<number> }) {
  const isGeneral = session.course.courseType === "GENERAL";
  const eligible = isGeneral || session.course.licenseType === nextLevel;
  const alreadyApplied = appliedSessionIds.has(session.id);
  const full = session.capacity != null && session._count.applications >= session.capacity;
  const deadlinePassed = session.applicationDeadline != null && session.applicationDeadline < new Date();
  const notYetOpen = session.applicationOpenDate != null && session.applicationOpenDate > new Date();
  const canApply = eligible && !alreadyApplied && !full && !deadlinePassed && !notYetOpen;

  return (
    <li className="px-5 py-5 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
        <div className="flex min-w-0 flex-1 gap-4">
          <LevelTile level={isGeneral ? null : session.course.licenseType} muted={!eligible} />
          <div className="min-w-0">
            <p className="font-semibold leading-snug">
              {session.course.title} <span className="font-normal text-adm-soft">{session.name}</span>
            </p>
            <p className="mt-1 text-[15px] text-adm-soft">{[range(session), session.venue].filter(Boolean).join(" · ") || "รอกำหนดวันและสถานที่"}</p>
            <p className="mt-0.5 text-sm text-adm-faint">
              {session.applicationDeadline ? `สมัครได้ถึง ${formatDate(session.applicationDeadline)}` : "ไม่กำหนดวันปิดรับ"}
              {session.capacity != null && ` · สมัครแล้ว ${session._count.applications} จาก ${session.capacity} คน`}
            </p>
          </div>
        </div>
        {alreadyApplied ? (
          <Chip tone="good">สมัครแล้ว</Chip>
        ) : resitCourseIds.has(session.courseId) ? (
          <Chip tone="warn">คุณรอสอบซ่อมหลักสูตรนี้</Chip>
        ) : canApply ? (
          <Link href={`/apply/${session.id}`} className={`${btn.primary} w-full sm:w-auto`}>
            สมัครรุ่นนี้
          </Link>
        ) : (
          <Chip>{!eligible ? "ต้องผ่านระดับก่อนหน้าก่อน" : full ? "เต็มแล้ว" : notYetOpen ? `เปิดรับ ${formatDate(session.applicationOpenDate)}` : deadlinePassed ? "หมดเขตสมัคร" : "สมัครไม่ได้"}</Chip>
        )}
      </div>
      {hasCourseDetails(session) && (
        <details className="group mt-3 sm:ml-16">
          <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1 text-[15px] font-medium text-adm-blue [&::-webkit-details-marker]:hidden">
            รายละเอียดและวิทยากร
            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-1 max-w-2xl">
            <CourseDetails s={session} />
          </div>
        </details>
      )}
    </li>
  );
}

// ความคืบหน้าของใบสมัคร: สมัคร → คัดเลือก → ยืนยัน → อบรม → ผล
const STAGES = ["ส่งใบสมัคร", "ได้รับคัดเลือก", "ยืนยันเข้าร่วม", "เข้าอบรม", "ประกาศผล"];
function Stages({ done }: { done: number }) {
  return (
    <ol className="mt-5 grid grid-cols-5 gap-1.5" aria-label="ความคืบหน้า">
      {STAGES.map((label, i) => (
        <li key={label} aria-current={i === done ? "step" : undefined} className="min-w-0">
          <span className={`block h-1.5 rounded-full ${i < done ? "bg-emerald-600" : i === done ? "bg-adm-blue" : "bg-[#dfe4eb]"}`} />
          <span className={`mt-2 flex items-start gap-1 text-[13px] leading-snug ${i < done ? "text-emerald-800" : i === done ? "font-semibold text-adm-blue" : "text-adm-faint"}`}>
            {i < done && <Check className="mt-0.5 hidden h-3.5 w-3.5 flex-none sm:block" strokeWidth={3} aria-hidden />}
            {label}
          </span>
        </li>
      ))}
    </ol>
  );
}

// การอบรมของผู้ฝึกสอน: ที่กำลังดำเนินอยู่ → ประเมินวิทยากร → รุ่นที่เปิดรับ → ที่ผ่านมา
export default async function MyCoursesPage({ searchParams }: { searchParams: Promise<{ error?: string; applied?: string }> }) {
  const user = await requireCoach();
  const coachId = user.coachId!;
  const { error, applied } = await searchParams;

  const [resits, licenseRecords, sessions, myApplications] = await Promise.all([
    coachResits(coachId),
    prisma.licenseRecord.findMany({
      where: { coachId },
      select: { licenseType: true, expireDate: true, issueDate: true },
    }),
    prisma.courseSession.findMany({
      where: { status: "OPEN" },
      include: {
        ...detailsInclude,
        _count: { select: { applications: { where: { status: { in: LIVE_APPLICATION_STATUSES } } } } },
      },
      orderBy: { startDate: "asc" },
    }),
    prisma.application.findMany({
      where: { coachId },
      include: {
        courseSession: {
          include: {
            course: true,
            instructors: { where: { status: "ASSIGNED" }, include: { instructor: { select: { id: true, name: true, photoUrl: true } } }, orderBy: { role: "desc" } },
          },
        },
        evaluations: true,
      },
      orderBy: { appliedAt: "desc" },
    }),
  ]);

  // ประเมินวิทยากร: รุ่นที่เข้าอบรมแล้ว (รอผล หรือมีผลแล้ว) และอบรมจบแล้ว ที่มีวิทยากร
  const toEvaluate = myApplications.filter(
    (a) => ATTENDED_STATUSES.includes(a.status) && sessionEnded(a.courseSession) && a.courseSession.instructors.length > 0,
  );
  const evalPending = toEvaluate.filter((a) => a.courseSession.instructors.some((l) => !a.evaluations.some((e) => e.instructorId === l.instructorId)));
  const evalDone = toEvaluate.filter((a) => !evalPending.includes(a));

  const currentLevel = getHighestCoreLevel(licenseRecords);
  const nextLevel = getNextCoreLevel(currentLevel);
  const appliedSessionIds = new Set(
    myApplications
      .filter((a) => LIVE_APPLICATION_STATUSES.includes(a.status))
      .map((a) => a.courseSessionId),
  );

  const resitCourseIds = new Set(resits.map((r) => r.courseId));

  const licenseSessions = sessions.filter((s) => s.course.courseType !== "GENERAL");
  const generalSessions = sessions.filter((s) => s.course.courseType === "GENERAL");

  const now = new Date();
  const ongoing = myApplications.filter((a) => ["PENDING", "APPROVED", "RESIT"].includes(a.status));
  const history = myApplications.filter((a) => !ongoing.includes(a));

  return (
    <div className="space-y-12">
      <div>
        <PageHeader
          title="การอบรม"
          description={`${currentLevel ? `ระดับปัจจุบัน ${currentLevel}` : "ยังไม่มีใบอนุญาต เริ่มจากระดับ G"}${nextLevel ? (currentLevel ? ` สมัครต่อได้ที่ระดับ ${nextLevel}` : "") : " ซึ่งเป็นระดับสูงสุดแล้ว"}`}
        />
        {(error || applied) && <Notice tone={error ? "bad" : "good"}>{error ?? "ส่งใบสมัครแล้ว เมื่อเจ้าหน้าที่คัดเลือก คุณจะได้รับอีเมลให้ยืนยันว่ามาได้"}</Notice>}
      </div>

      {ongoing.length > 0 && (
        <section>
          <SectionTitle>ที่กำลังดำเนินอยู่</SectionTitle>
          <ul className="space-y-4">
            {ongoing.map((app) => {
              const s = app.courseSession;
              const resit = app.status === "RESIT" ? resits.find((r) => r.id === app.id) : undefined;
              const exam = resit?.open?.approval === "APPROVED" ? resit.open : null; // ได้รับอนุมัติให้ไปสอบแล้ว
              const token = app.status === "APPROVED" ? app.confirmToken : exam?.confirmToken;
              const answered = app.status === "APPROVED" ? app.confirmStatus : exam?.confirmStatus;
              const stage = app.status === "PENDING" ? 1 : app.status === "RESIT" ? 4 : answered === "PENDING" ? 2 : sessionEnded(s, now) ? 4 : 3;
              return (
                <li key={app.id} className={`p-5 sm:p-6 ${cardCls}`}>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
                    <div className="flex min-w-0 flex-1 gap-4">
                      <LevelTile level={s.course.courseType === "GENERAL" ? null : s.course.licenseType} />
                      <div className="min-w-0">
                        <p className="font-semibold leading-snug">
                          {s.course.title} <span className="font-normal text-adm-soft">{s.name}</span>
                        </p>
                        <p className="mt-1 text-[15px] text-adm-soft">{[range(s), s.venue].filter(Boolean).join(" · ") || "รอกำหนดวันและสถานที่"}</p>
                      </div>
                    </div>
                    {token && answered === "PENDING" ? (
                      <Link href={confirmPath(token)} className={btn.primary}>
                        ยืนยันว่ามาได้หรือไม่
                      </Link>
                    ) : token && answered === "CONFIRMED" ? (
                      <Chip tone="good">ยืนยันเข้าร่วมแล้ว</Chip>
                    ) : (
                      <Chip tone={STATUS_TONE[app.status]}>{APPLICATION_STATUS[app.status]?.label}</Chip>
                    )}
                  </div>
                  <Stages done={stage} />
                  {resit && (
                    <div className="mt-4">
                      <ResitJoin app={resit} hosts={resit.hosts} />
                    </div>
                  )}
                  {app.resultNote && app.status === "RESIT" && <p className="mt-3 text-[15px] text-adm-soft">หมายเหตุจากเจ้าหน้าที่: {app.resultNote}</p>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {toEvaluate.length > 0 && (
        <section id="evaluate" className="scroll-mt-24">
          <SectionTitle>ประเมินวิทยากร</SectionTitle>
          <p className="-mt-1 mb-4 text-[15px] text-adm-soft">ความเห็นของคุณช่วยพัฒนารุ่นต่อไป ไม่แสดงชื่อผู้ประเมินให้วิทยากรเห็น และแก้ไขได้ภายหลัง</p>
          <div className="space-y-4">
            {[...evalPending, ...evalDone].map((a) => (
              <div key={a.id} className={`overflow-hidden ${cardCls}`}>
                <p className="px-5 pb-2 pt-5 text-[15px] text-adm-soft sm:px-6">
                  {a.courseSession.course.title} {a.courseSession.name}
                </p>
                <div className="divide-y divide-adm-line">
                  {a.courseSession.instructors.map((l) => {
                    const mine = a.evaluations.find((e) => e.instructorId === l.instructorId) ?? null;
                    return (
                      <details key={l.instructorId} open={!mine && evalPending.length === 1 && a.courseSession.instructors.length === 1} className="group">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 hover:bg-adm-bg sm:px-6 [&::-webkit-details-marker]:hidden">
                          <span className="min-w-0">
                            <span className="block truncate font-semibold">{l.instructor.name}</span>
                            <span className="block text-sm text-adm-soft">{ASSIGNMENT_ROLE[l.role]}</span>
                          </span>
                          {mine ? (
                            <span className="flex-none text-[15px] font-medium text-emerald-700">ประเมินแล้ว · แก้ไข</span>
                          ) : (
                            <span className={`${btn.smallPrimary} group-open:hidden`}>ประเมิน</span>
                          )}
                        </summary>
                        <div className="px-5 pb-6 pt-1 sm:px-6">
                          <EvaluationForm
                            action={saveParticipantEvaluation}
                            hidden={{ sessionId: a.courseSessionId, instructorId: l.instructorId }}
                            defaults={mine}
                            submitLabel={mine ? "บันทึกการแก้ไข" : "ส่งแบบประเมิน"}
                          />
                        </div>
                      </details>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionTitle>รุ่นที่เปิดรับสมัคร</SectionTitle>
        {sessions.length === 0 ? (
          <EmptyBox title="ยังไม่มีรุ่นที่เปิดรับตอนนี้">เมื่อเปิดรับ รุ่นจะขึ้นที่นี่ทันที</EmptyBox>
        ) : (
          <div className="space-y-6">
            {[
              { title: "หลักสูตรตามระดับใบอนุญาต", list: licenseSessions },
              { title: "อบรมทั่วไป สมัครได้ทุกระดับ", list: generalSessions },
            ]
              .filter((g) => g.list.length > 0)
              .map((g) => (
                <div key={g.title}>
                  <h3 className="mb-2 text-[15px] text-adm-soft">{g.title}</h3>
                  <ul className={`divide-y divide-adm-line overflow-hidden ${cardCls}`}>
                    {g.list.map((session) => (
                      <SessionRow key={session.id} session={session} nextLevel={nextLevel} appliedSessionIds={appliedSessionIds} resitCourseIds={resitCourseIds} />
                    ))}
                  </ul>
                </div>
              ))}
          </div>
        )}
      </section>

      {history.length > 0 && (
        <section>
          <SectionTitle>การอบรมที่ผ่านมา</SectionTitle>
          <ul className={`divide-y divide-adm-line overflow-hidden ${cardCls}`}>
            {history.map((app) => (
              <li key={app.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4 sm:px-6">
                <div className="min-w-0">
                  <p className="font-semibold">
                    {app.courseSession.course.title} <span className="font-normal text-adm-soft">{app.courseSession.name}</span>
                  </p>
                  <p className="mt-0.5 text-sm text-adm-soft">{range(app.courseSession) || `สมัครเมื่อ ${formatDate(app.appliedAt)}`}</p>
                  {app.resultNote && ["FAILED", "PASSED"].includes(app.status) && <p className={`mt-1 text-[15px] ${app.status === "FAILED" ? "text-red-700" : "text-adm-soft"}`}>หมายเหตุจากเจ้าหน้าที่: {app.resultNote}</p>}
                </div>
                <Chip tone={STATUS_TONE[app.status]}>{(APPLICATION_STATUS[app.status] ?? APPLICATION_STATUS.CANCELLED).label}</Chip>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
