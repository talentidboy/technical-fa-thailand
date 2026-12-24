import { prisma } from "@/lib/prisma";
import { sessionEnded } from "./instructors";
import { ACTIVE_ENTRY, REQUESTED_ENTRY } from "./resits";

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
  counts: { pending: number; approved: number; passed: number; failed: number; resit: number };
  unconfirmed: number; // ได้รับคัดเลือกแล้ว แต่ยังไม่ตอบยืนยันเข้าร่วม
  assigned: number;
  interested: number;
  staffEvaluated: number; // วิทยากรที่ได้รับมอบหมายและเจ้าหน้าที่ประเมินแล้ว (คน)
  participantEvals: number; // แบบประเมินจากผู้เข้าอบรม (แบบ)
  participantRespondents: number; // ผู้เข้าอบรมที่ประเมินแล้ว (คน)
  resitRequests: number; // คนจากรุ่นก่อนที่ขอมาสอบซ่อมร่วม รออนุมัติ
  resitGuests: number; // คนที่มาสอบซ่อมร่วม อนุมัติแล้ว รอผล
};

export type ProgressStep = { key: StepKey; title: string; state: StepState; detail: string };
export type NextAction = { tab: StepKey; title: string; text?: string; tone: "warn" | "info" };

export function sessionProgress(p: ProgressInput, now = new Date()): { steps: ProgressStep[]; next: NextAction | null; ended: boolean } {
  const ended = sessionEnded(p, now);
  const { pending, approved, passed, failed, resit } = p.counts;
  const attended = approved + passed + failed + resit;
  const decided = passed + failed + resit;

  const steps: ProgressStep[] = [
    {
      key: "applicants",
      title: "ผู้สมัคร",
      state: pending + p.resitRequests > 0 ? "attention" : attended > 0 ? "done" : "todo",
      detail: pending > 0 ? `รออนุมัติ ${pending} คน` : p.resitRequests > 0 ? `ขอสอบซ่อม ${p.resitRequests} คน` : p.unconfirmed > 0 && !ended ? `รอตอบยืนยัน ${p.unconfirmed} คน` : attended > 0 ? `เข้าอบรม ${attended} คน` : "ยังไม่มีผู้สมัคร",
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
      state: approved + p.resitGuests > 0 && ended ? "attention" : approved + p.resitGuests === 0 && decided > 0 ? "done" : "todo",
      detail: decided > 0 ? `ผ่าน ${passed}${resit ? ` · ซ่อม ${resit}` : ""} · ตก ${failed}${approved ? ` · รอ ${approved}` : ""}` : ended ? `รอผล ${approved + p.resitGuests} คน` : "หลังอบรมจบ",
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
      ? { tab: "applicants", title: `มีผู้สมัครรออนุมัติ ${pending} คน`, text: "ตรวจคุณสมบัติแล้วเลือกคนที่ได้เข้าอบรม — ระบบส่งอีเมลให้ยืนยันเข้าร่วมทันที", tone: "warn" }
      : p.resitRequests > 0
        ? { tab: "applicants", title: `มีคนขอมาสอบซ่อมร่วมรุ่นนี้ ${p.resitRequests} คน`, text: "ตรวจแล้วกดอนุมัติ ระบบแจ้งผู้สอบให้ทันที", tone: "warn" }
      : p.assigned === 0 && !ended
        ? p.interested > 0
          ? { tab: "instructors", title: `มีวิทยากรลงชื่อสนใจ ${p.interested} คน รอจัดสรร`, text: "เลือกวิทยากรหลักและวิทยากรร่วมของรุ่นนี้", tone: "warn" }
          : { tab: "instructors", title: "ยังไม่มีวิทยากรของรุ่นนี้", text: "วิทยากรลงชื่อสนใจได้จากพอร์ทัลวิทยากร หรือเพิ่มเองได้เลย", tone: "info" }
        : approved > 0 && ended
          ? {
              tab: "results",
              title: `อบรมจบแล้ว — บันทึกผล ${approved} คน`,
              text: p.licenseType ? `คนที่ผ่านได้ใบอนุญาตระดับ ${p.licenseType} พร้อมเลขที่ใบประกาศทันที` : undefined,
              tone: "warn",
            }
          : p.resitGuests > 0 && ended
            ? { tab: "results", title: `บันทึกผลสอบซ่อม ${p.resitGuests} คน`, text: "คนจากรุ่นก่อนที่มาสอบซ่อมร่วมกับรุ่นนี้", tone: "warn" }
          : ended && p.assigned > p.staffEvaluated
            ? { tab: "evaluation", title: `ประเมินวิทยากร ${p.assigned - p.staffEvaluated} คน`, text: `ผู้เข้าอบรมประเมินแล้ว ${p.participantRespondents} จาก ${attended} คน`, tone: "info" }
            : null;

  return { steps, next, ended };
}

// ข้อมูลประกอบความคืบหน้าของหลายรุ่นในครั้งเดียว (รายการรุ่น / ภาพรวม)
export async function progressData(sessionIds: number[]) {
  if (sessionIds.length === 0) return () => ({ counts: { pending: 0, approved: 0, passed: 0, failed: 0, resit: 0 }, unconfirmed: 0, assigned: 0, interested: 0, staffEvaluated: 0, participantEvals: 0, participantRespondents: 0, resitRequests: 0, resitGuests: 0 });
  const where = { in: sessionIds };
  const [apps, links, staff, participant, unconfirmed, requests, guests] = await Promise.all([
    prisma.application.groupBy({ by: ["courseSessionId", "status"], where: { courseSessionId: where }, _count: true }),
    prisma.courseSessionInstructor.groupBy({ by: ["sessionId", "status"], where: { sessionId: where }, _count: true }),
    prisma.instructorEvaluation.groupBy({ by: ["sessionId", "instructorId"], where: { sessionId: where, source: "STAFF" } }),
    prisma.instructorEvaluation.groupBy({ by: ["sessionId", "applicationId"], where: { sessionId: where, source: "PARTICIPANT" }, _count: true }),
    prisma.application.groupBy({ by: ["courseSessionId"], where: { courseSessionId: where, status: "APPROVED", confirmStatus: "PENDING" }, _count: true }),
    prisma.resitEntry.groupBy({ by: ["courseSessionId"], where: { courseSessionId: where, ...REQUESTED_ENTRY }, _count: true }),
    prisma.resitEntry.groupBy({ by: ["courseSessionId"], where: { courseSessionId: where, ...ACTIVE_ENTRY }, _count: true }),
  ]);
  return (sessionId: number) => {
    const a = (status: string) => apps.find((x) => x.courseSessionId === sessionId && x.status === status)?._count ?? 0;
    const l = (status: string) => links.find((x) => x.sessionId === sessionId && x.status === status)?._count ?? 0;
    const mine = participant.filter((x) => x.sessionId === sessionId);
    return {
      counts: { pending: a("PENDING"), approved: a("APPROVED"), passed: a("PASSED"), failed: a("FAILED"), resit: a("RESIT") },
      unconfirmed: unconfirmed.find((x) => x.courseSessionId === sessionId)?._count ?? 0,
      assigned: l("ASSIGNED"),
      interested: l("INTERESTED"),
      staffEvaluated: staff.filter((x) => x.sessionId === sessionId).length,
      participantEvals: mine.reduce((t, x) => t + x._count, 0),
      participantRespondents: mine.length,
      resitRequests: requests.find((x) => x.courseSessionId === sessionId)?._count ?? 0,
      resitGuests: guests.find((x) => x.courseSessionId === sessionId)?._count ?? 0,
    };
  };
}
