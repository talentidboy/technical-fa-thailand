import { prisma } from "@/lib/prisma";
import { sessionEnded } from "./instructors";

// ความคืบหน้าของรุ่นอบรม 5 ขั้น (ใช้ร่วมกัน: รายการรุ่น · หน้าทำงานของรุ่น · ภาพรวม)
// 1 ผู้สมัคร → 2 วิทยากร → 3 ผลการอบรม → 4 ใบประกาศ → 5 ประเมินวิทยากร

export const STEP_KEYS = ["applicants", "instructors", "results", "certificates", "evaluation"] as const;
export type StepKey = (typeof STEP_KEYS)[number];
export type StepState = "done" | "todo" | "attention";

export type ProgressInput = {
  status: string;
  endDate: Date | null;
  instructorsNeeded: number | null;
  licenseType: string | null;
  counts: { pending: number; approved: number; passed: number; failed: number };
  assigned: number;
  interested: number;
  staffEvaluated: number; // วิทยากรที่ได้รับมอบหมายและเจ้าหน้าที่ประเมินแล้ว (คน)
  participantEvals: number; // แบบประเมินจากผู้เข้าอบรม (แบบ)
  participantRespondents: number; // ผู้เข้าอบรมที่ประเมินแล้ว (คน)
};

export type ProgressStep = { key: StepKey; title: string; state: StepState; detail: string };
export type NextAction = { tab: StepKey; title: string; text?: string; tone: "warn" | "info" };

export function sessionProgress(p: ProgressInput, now = new Date()): { steps: ProgressStep[]; next: NextAction | null; ended: boolean } {
  const ended = sessionEnded(p, now);
  const { pending, approved, passed, failed } = p.counts;
  const attended = approved + passed + failed;
  const decided = passed + failed;

  const steps: ProgressStep[] = [
    {
      key: "applicants",
      title: "ผู้สมัคร",
      state: pending > 0 ? "attention" : attended > 0 ? "done" : "todo",
      detail: pending > 0 ? `รออนุมัติ ${pending} คน` : attended > 0 ? `เข้าอบรม ${attended} คน` : "ยังไม่มีผู้สมัคร",
    },
    {
      key: "instructors",
      title: "วิทยากร",
      state: p.interested > 0 && !ended ? "attention" : p.assigned > 0 && p.assigned >= (p.instructorsNeeded ?? 1) ? "done" : "todo",
      detail: p.interested > 0 && !ended ? `ลงชื่อรอ ${p.interested} คน` : `${p.assigned}${p.instructorsNeeded ? `/${p.instructorsNeeded}` : ""} คน`,
    },
    {
      key: "results",
      title: "ผลการอบรม",
      state: approved > 0 && ended ? "attention" : approved === 0 && decided > 0 ? "done" : "todo",
      detail: decided > 0 ? `ผ่าน ${passed} · ไม่ผ่าน ${failed}${approved ? ` · รอ ${approved}` : ""}` : ended ? `รอผล ${approved} คน` : "หลังอบรมจบ",
    },
    {
      key: "certificates",
      title: p.licenseType ? "ใบประกาศ" : "ผู้ผ่านการอบรม",
      state: passed > 0 ? "done" : "todo",
      detail: passed > 0 ? (p.licenseType ? `ออกแล้ว ${passed} ใบ` : `${passed} คน`) : "ยังไม่มีผู้ผ่าน",
    },
    {
      key: "evaluation",
      title: "ประเมินวิทยากร",
      state: p.assigned > 0 && p.staffEvaluated >= p.assigned ? "done" : ended && p.assigned > p.staffEvaluated ? "attention" : "todo",
      detail: p.assigned === 0 ? "ยังไม่มีวิทยากร" : `ผู้เข้าอบรม ${p.participantEvals} แบบ · เจ้าหน้าที่ ${p.staffEvaluated}/${p.assigned}`,
    },
  ];

  const next: NextAction | null =
    pending > 0
      ? { tab: "applicants", title: `มีผู้สมัครรออนุมัติ ${pending} คน`, text: "ตรวจคุณสมบัติแล้วอนุมัติเข้าอบรม — เลือกหลายคนแล้วกดทีเดียวได้", tone: "warn" }
      : p.assigned === 0 && !ended
        ? p.interested > 0
          ? { tab: "instructors", title: `มีวิทยากรลงชื่อสนใจ ${p.interested} คน รอจัดสรร`, text: "เลือกวิทยากรหลักและวิทยากรร่วมของรุ่นนี้", tone: "warn" }
          : { tab: "instructors", title: "ยังไม่มีวิทยากรของรุ่นนี้", text: "วิทยากรลงชื่อสนใจได้จากพอร์ทัลวิทยากร หรือเพิ่มเองได้เลย", tone: "info" }
        : approved > 0 && ended
          ? {
              tab: "results",
              title: `อบรมจบแล้ว — บันทึกผลผ่าน/ไม่ผ่าน ${approved} คน`,
              text: p.licenseType ? `คนที่ผ่านได้ใบอนุญาตระดับ ${p.licenseType} พร้อมเลขที่ใบประกาศทันที` : undefined,
              tone: "warn",
            }
          : ended && p.assigned > p.staffEvaluated
            ? { tab: "evaluation", title: `ประเมินวิทยากร ${p.assigned - p.staffEvaluated} คน`, text: `ผู้เข้าอบรมประเมินแล้ว ${p.participantRespondents} จาก ${attended} คน`, tone: "info" }
            : null;

  return { steps, next, ended };
}

// ข้อมูลประกอบความคืบหน้าของหลายรุ่นในครั้งเดียว (รายการรุ่น / ภาพรวม)
export async function progressData(sessionIds: number[]) {
  if (sessionIds.length === 0) return () => ({ counts: { pending: 0, approved: 0, passed: 0, failed: 0 }, assigned: 0, interested: 0, staffEvaluated: 0, participantEvals: 0, participantRespondents: 0 });
  const where = { in: sessionIds };
  const [apps, links, staff, participant] = await Promise.all([
    prisma.application.groupBy({ by: ["courseSessionId", "status"], where: { courseSessionId: where }, _count: true }),
    prisma.courseSessionInstructor.groupBy({ by: ["sessionId", "status"], where: { sessionId: where }, _count: true }),
    prisma.instructorEvaluation.groupBy({ by: ["sessionId", "instructorId"], where: { sessionId: where, source: "STAFF" } }),
    prisma.instructorEvaluation.groupBy({ by: ["sessionId", "applicationId"], where: { sessionId: where, source: "PARTICIPANT" }, _count: true }),
  ]);
  return (sessionId: number) => {
    const a = (status: string) => apps.find((x) => x.courseSessionId === sessionId && x.status === status)?._count ?? 0;
    const l = (status: string) => links.find((x) => x.sessionId === sessionId && x.status === status)?._count ?? 0;
    const mine = participant.filter((x) => x.sessionId === sessionId);
    return {
      counts: { pending: a("PENDING"), approved: a("APPROVED"), passed: a("PASSED"), failed: a("FAILED") },
      assigned: l("ASSIGNED"),
      interested: l("INTERESTED"),
      staffEvaluated: staff.filter((x) => x.sessionId === sessionId).length,
      participantEvals: mine.reduce((t, x) => t + x._count, 0),
      participantRespondents: mine.length,
    };
  };
}
