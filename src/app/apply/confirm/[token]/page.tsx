import { notFound } from "next/navigation";
import { CheckCircle2, CircleX } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { coachName } from "@/lib/coach/name";
import { examName } from "@/lib/course/workflow";
import { CoachHeader } from "@/components/coach/CoachHeader";
import { ResultForm } from "@/components/ui/ResultForm";
import { CourseDetails, detailsInclude } from "@/components/course/CourseDetails";
import { answerConfirmation } from "../actions";

export const metadata = { title: "ยืนยันเข้าร่วม | ศูนย์อบรมผู้ฝึกสอน", robots: { index: false, follow: false }, referrer: "no-referrer" as const };

const day = (d: Date | null) => (d ? d.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "long", year: "numeric" }) : null);
const time = (d: Date) => d.toLocaleTimeString("th-TH", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit" });

// ผู้ได้รับคัดเลือกเปิดจากลิงก์ในอีเมล แล้วกดตอบว่ามาได้หรือไม่ — เปิดลิงก์เฉยๆ ไม่นับเป็นคำตอบ (โปรแกรมอีเมลบางตัวเปิดลิงก์เอง)
export default async function ConfirmPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [app, entry, user] = await Promise.all([
    prisma.application.findUnique({ where: { confirmToken: token }, include: { coach: true, courseSession: { include: detailsInclude } } }),
    prisma.resitEntry.findUnique({ where: { confirmToken: token }, include: { round: true, application: { include: { coach: true, courseSession: { include: { course: true } } } } } }),
    getCurrentUser(),
  ]);
  const coach = app?.coach ?? entry?.application.coach;
  if (!coach) notFound();

  const s = app?.courseSession ?? entry!.application.courseSession;
  const status = app ? app.confirmStatus : entry!.confirmStatus;
  const open = app ? app.status === "APPROVED" : entry!.result === "PENDING" && status !== "DECLINED";
  const askId = (coach.idNumber ?? "").replace(/\D/g, "").length >= 4 && user?.coachId !== coach.id;
  const facts: [string, string | null][] = app
    ? [
        ["วันอบรม", [day(s.startDate), day(s.endDate)].filter(Boolean).join(" – ") || null],
        ["สถานที่", s.venue],
      ]
    : [
        ["สอบ", examName(entry!.part)],
        ["วันสอบ", `${day(entry!.round.examDate)} เวลา ${time(entry!.round.examDate)} น.`],
        ["สถานที่", entry!.round.venue],
        ["หมายเหตุ", entry!.round.note],
      ];

  return (
    <div className="min-h-svh bg-adm-bg text-adm-ink">
      <CoachHeader />
      <div className="px-4 py-8 sm:py-12">
      <main className="mx-auto max-w-xl rounded-2xl bg-white p-6 shadow-adm sm:p-8">
        <p className="text-[15px] text-adm-soft">คุณ{coachName(coach)}</p>
        <h1 className="mt-1 normal-case text-2xl font-semibold leading-snug">
          {app ? "ได้รับคัดเลือกเข้าอบรม" : "นัดสอบซ่อม"} {s.course.title} {s.name}
        </h1>
        <dl className="mt-5 divide-y divide-adm-line border-y border-adm-line text-[15px]">
          {facts
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k} className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr] sm:gap-4">
                <dt className="text-adm-soft">{k}</dt>
                <dd className="whitespace-pre-line font-medium">{v}</dd>
              </div>
            ))}
        </dl>

        {status === "CONFIRMED" && open && (
          <p role="status" className="mt-6 flex items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3.5 text-[15px] font-medium text-emerald-900">
            <CheckCircle2 className="h-5 w-5 flex-none" />
            ยืนยันเข้าร่วมแล้ว พบกันในวันดังกล่าว
          </p>
        )}
        {!open && (
          <p role="status" className="mt-6 flex items-center gap-3 rounded-xl bg-slate-100 px-4 py-3.5 text-[15px] font-medium text-slate-800">
            <CircleX className="h-5 w-5 flex-none" />
            {status === "DECLINED" ? "รับทราบว่ามาไม่ได้ — ถ้าเปลี่ยนใจ กรุณาติดต่อเจ้าหน้าที่" : "คำขอนี้ปิดไปแล้ว กรุณาติดต่อเจ้าหน้าที่"}
          </p>
        )}

        {open && (
          <ResultForm action={answerConfirmation} className="mt-6 space-y-4">
            <input type="hidden" name="token" value={token} />
            {status !== "CONFIRMED" && (
              <p className="text-[15px] font-medium">
                คุณมา{app ? "อบรม" : "สอบ"}ตามวันและสถานที่นี้ได้หรือไม่
                {app?.confirmDeadline && <span className="font-normal text-adm-soft"> กรุณาตอบภายใน {day(app.confirmDeadline)}</span>}
              </p>
            )}
            {askId && (
              <label className="block">
                <span className="text-sm font-medium">เลขบัตรประชาชน 4 ตัวท้าย</span>
                <input name="idTail" required inputMode="numeric" pattern="\d{4}" maxLength={4} autoComplete="off" className="mt-1.5 block h-12 w-36 rounded-xl border border-[#d3dae4] px-3.5 text-lg tracking-[0.3em] focus:border-adm-blue focus:outline-none focus:ring-3 focus:ring-adm-blue/15" />
              </label>
            )}
            <div className="flex flex-col gap-2 sm:flex-row">
              {status !== "CONFIRMED" && (
                <button name="answer" value="CONFIRMED" className="h-12 flex-none rounded-xl sm:flex-1 bg-adm-blue px-5 text-base font-semibold text-white hover:bg-adm-blue-dark">
                  ยืนยัน มาได้
                </button>
              )}
              <button name="answer" value="DECLINED" className="h-12 flex-none rounded-xl sm:flex-1 px-5 text-base font-medium text-adm-ink ring-1 ring-inset ring-adm-line hover:bg-adm-bg">
                {status === "CONFIRMED" ? "เปลี่ยนเป็น มาไม่ได้" : "มาไม่ได้"}
              </button>
            </div>
          </ResultForm>
        )}

        {app && (
          <div className="mt-8">
            <CourseDetails s={app.courseSession} />
          </div>
        )}
      </main>
      </div>
    </div>
  );
}
