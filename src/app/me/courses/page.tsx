import Link from "next/link";
import { requireCoach } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getHighestCoreLevel, getNextCoreLevel } from "@/lib/license/rank";
import { APPLICATION_STATUS, LIVE_APPLICATION_STATUSES } from "@/lib/course/workflow";
import { applyToSession, saveParticipantEvaluation } from "./actions";
import { ASSIGNMENT_ROLE, sessionEnded } from "@/lib/course/instructors";
import { EvaluationForm } from "@/components/course/EvaluationForm";
import { CalendarDays, MapPin, Lock, CheckCircle2, Clock, Star } from "lucide-react";

function formatDate(date: Date | null) {
  if (!date) return null;
  return date.toLocaleDateString("th-TH", { year: "numeric", month: "short", day: "numeric" });
}

type SessionRowData = {
  id: number;
  name: string;
  venue: string | null;
  startDate: Date | null;
  endDate: Date | null;
  applicationOpenDate: Date | null;
  applicationDeadline: Date | null;
  capacity: number | null;
  course: { title: string; licenseType: string | null; courseType: string };
  _count: { applications: number };
};

// แถวรายการรุ่นอบรม 1 แถว ใช้ร่วมกันทั้งหมวด "ตามระดับใบอนุญาต" และ "อบรมทั่วไป"
// อบรมทั่วไปเปิดรับทุกระดับ (eligible = true เสมอ) ส่วนหลักสูตรตามระดับต้องตรงกับ nextLevel เป๊ะๆ เท่านั้น
function SessionRow({
  session,
  nextLevel,
  appliedSessionIds,
}: {
  session: SessionRowData;
  nextLevel: string | null;
  appliedSessionIds: Set<number>;
}) {
  const isGeneral = session.course.courseType === "GENERAL";
  const eligible = isGeneral || session.course.licenseType === nextLevel;
  const alreadyApplied = appliedSessionIds.has(session.id);
  const full = session.capacity != null && session._count.applications >= session.capacity;
  const deadlinePassed = session.applicationDeadline != null && session.applicationDeadline < new Date();
  const notYetOpen = session.applicationOpenDate != null && session.applicationOpenDate > new Date();
  const canApply = eligible && !alreadyApplied && !full && !deadlinePassed && !notYetOpen;

  return (
    <li className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
      <div>
        <p className="font-medium text-slate-900">
          {session.course.title}{" "}
          <span className="text-xs font-normal text-slate-400">
            ({isGeneral ? "อบรมทั่วไป" : session.course.licenseType}) · {session.name}
          </span>
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
          {(session.startDate || session.endDate) && (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5" />
              {formatDate(session.startDate)} - {formatDate(session.endDate)}
            </span>
          )}
          {session.venue && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {session.venue}
            </span>
          )}
          {session.capacity != null && (
            <span>
              รับ {session._count.applications}/{session.capacity} คน
            </span>
          )}
        </div>
        {(session.applicationOpenDate || session.applicationDeadline) && (
          <p className="mt-1 text-xs text-slate-400">
            รับสมัคร {formatDate(session.applicationOpenDate) ?? "วันนี้"} -{" "}
            {formatDate(session.applicationDeadline) ?? "ไม่กำหนด"}
          </p>
        )}
      </div>

      {alreadyApplied ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-600">
          <CheckCircle2 className="h-3.5 w-3.5" />
          สมัครแล้ว
        </span>
      ) : canApply ? (
        <form action={applyToSession}>
          <input type="hidden" name="courseSessionId" value={session.id} />
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700"
          >
            สมัคร
          </button>
        </form>
      ) : (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-500">
          {!eligible && <Lock className="h-3.5 w-3.5" />}
          {!eligible
            ? `ต้องผ่านระดับก่อนหน้าก่อน`
            : full
              ? "เต็มแล้ว"
              : notYetOpen
                ? "ยังไม่เปิดรับสมัคร"
                : deadlinePassed
                  ? "หมดเขตสมัคร"
                  : "สมัครไม่ได้"}
        </span>
      )}
    </li>
  );
}

export default async function MyCoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; applied?: string }>;
}) {
  const user = await requireCoach();
  const coachId = user.coachId!;
  const { error, applied } = await searchParams;

  const [licenseRecords, sessions, myApplications] = await Promise.all([
    prisma.licenseRecord.findMany({
      where: { coachId },
      select: { licenseType: true, expireDate: true, issueDate: true },
    }),
    prisma.courseSession.findMany({
      where: { status: "OPEN" },
      include: {
        course: true,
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

  // ประเมินวิทยากร: รุ่นที่เข้าอบรมแล้ว (อนุมัติ/ผ่าน/ไม่ผ่าน) และอบรมจบแล้ว ที่มีวิทยากร
  const toEvaluate = myApplications.filter(
    (a) => ["APPROVED", "PASSED", "FAILED"].includes(a.status) && sessionEnded(a.courseSession) && a.courseSession.instructors.length > 0,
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

  const licenseSessions = sessions.filter((s) => s.course.courseType !== "GENERAL");
  const generalSessions = sessions.filter((s) => s.course.courseType === "GENERAL");

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">สมัครเข้าอบรม</h1>
        <p className="mt-1 text-sm text-slate-500">
          {currentLevel
            ? `ระดับปัจจุบันของคุณ: ${currentLevel}`
            : "คุณยังไม่มีใบอนุญาต — เริ่มจากระดับ G"}
          {nextLevel ? ` · สมัครได้ต่อไปที่ระดับ ${nextLevel}` : " · คุณผ่านระดับสูงสุดแล้ว"}
        </p>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>
      )}
      {applied && (
        <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-600">
          ส่งใบสมัครแล้ว รอเจ้าหน้าที่อนุมัติ — เมื่อผ่านการอบรม ใบประกาศจะขึ้นที่หน้าแรกของคุณให้ดาวน์โหลดได้ทันที
        </p>
      )}

      {toEvaluate.length > 0 && (
        <div className={`rounded-2xl border bg-white shadow-sm ${evalPending.length ? "border-amber-300" : "border-slate-200"}`}>
          <div className="flex items-start gap-3 border-b border-slate-100 px-6 py-4">
            <div className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Star className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-semibold text-slate-900">ประเมินวิทยากร</h2>
              <p className="mt-0.5 text-xs text-slate-500">ความเห็นของท่านช่วยพัฒนาการอบรมรุ่นต่อไป · ไม่แสดงชื่อผู้ประเมินให้วิทยากรเห็น · แก้ไขได้ภายหลัง</p>
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {[...evalPending, ...evalDone].map((a) => (
              <div key={a.id} className="px-6 py-5">
                <p className="text-sm font-semibold text-slate-900">
                  {a.courseSession.course.title} · {a.courseSession.name}
                </p>
                <div className="mt-3 space-y-3">
                  {a.courseSession.instructors.map((l) => {
                    const mine = a.evaluations.find((e) => e.instructorId === l.instructorId) ?? null;
                    return (
                      <details key={l.instructorId} open={!mine && evalPending.length === 1 && a.courseSession.instructors.length === 1} className="group rounded-xl border border-slate-200">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3">
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium text-slate-900">{l.instructor.name}</span>
                            <span className="block text-xs text-slate-500">{ASSIGNMENT_ROLE[l.role]}</span>
                          </span>
                          {mine ? (
                            <span className="inline-flex flex-none items-center gap-1 text-xs font-medium text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              ประเมินแล้ว · แก้ไข
                            </span>
                          ) : (
                            <span className="flex-none rounded-lg bg-[#04223a] px-3 py-1.5 text-xs font-medium text-white group-open:hidden">ประเมิน</span>
                          )}
                        </summary>
                        <div className="border-t border-slate-100 px-4 py-4">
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
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="font-semibold text-slate-900">หลักสูตรตามระดับใบอนุญาต</h2>
        </div>
        {licenseSessions.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-slate-400">
            ยังไม่มีรุ่นอบรมที่เปิดรับสมัครในขณะนี้
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {licenseSessions.map((session) => (
              <SessionRow key={session.id} session={session} nextLevel={nextLevel} appliedSessionIds={appliedSessionIds} />
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="font-semibold text-slate-900">อบรมทั่วไป</h2>
          <p className="mt-0.5 text-xs text-slate-400">เปิดรับสมัครทุกระดับ ไม่จำกัดใบอนุญาต</p>
        </div>
        {generalSessions.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-slate-400">
            ยังไม่มีรุ่นอบรมทั่วไปที่เปิดรับสมัครในขณะนี้
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {generalSessions.map((session) => (
              <SessionRow key={session.id} session={session} nextLevel={nextLevel} appliedSessionIds={appliedSessionIds} />
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Clock className="h-4 w-4" />
          </div>
          <h2 className="font-semibold text-slate-900">ใบสมัครของฉัน</h2>
        </div>
        {myApplications.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-400">
            ยังไม่มีประวัติการสมัคร
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {myApplications.map((app) => {
              const style = APPLICATION_STATUS[app.status] ?? APPLICATION_STATUS.CANCELLED;
              return (
                <li key={app.id} className="flex items-center justify-between gap-4 px-6 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {app.courseSession.course.title} · {app.courseSession.name}
                    </p>
                    <p className="text-xs text-slate-400">
                      สมัครเมื่อ {formatDate(app.appliedAt)}
                    </p>
                    {app.resultNote && (app.status === "FAILED" || app.status === "PASSED") && (
                      <p className={`mt-1 text-xs ${app.status === "FAILED" ? "text-red-600" : "text-slate-500"}`}>หมายเหตุจากเจ้าหน้าที่: {app.resultNote}</p>
                    )}
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${style.className}`}>
                    {style.label}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Link
        href="/me"
        className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-700"
      >
        ← กลับไปหน้าโปรไฟล์
      </Link>
    </div>
  );
}
