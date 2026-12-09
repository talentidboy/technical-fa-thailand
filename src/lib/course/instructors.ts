import { prisma } from "@/lib/prisma";
import { summarize, type EvalScores } from "./evaluation";

// วิทยากรกับรุ่นอบรม: ลงชื่อสนใจ → แอดมินจัดสรร
export const ASSIGNMENT_STATUS: Record<string, { label: string; className: string }> = {
  INTERESTED: { label: "ลงชื่อสนใจ รอจัดสรร", className: "bg-amber-50 text-amber-800 ring-amber-200" },
  ASSIGNED: { label: "ได้รับมอบหมาย", className: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  NOT_SELECTED: { label: "ไม่ได้รับเลือกรุ่นนี้", className: "bg-slate-100 text-slate-500 ring-slate-200" },
};

export const ASSIGNMENT_ROLE: Record<string, string> = { LEAD: "วิทยากรหลัก", ASSISTANT: "วิทยากรร่วม" };

// รุ่นที่สอนจบแล้ว = จบรุ่น หรือเลยวันสุดท้ายของการอบรมแล้ว
export function sessionEnded(s: { status: string; endDate: Date | null }, now = new Date()) {
  return s.status === "COMPLETED" || (s.endDate != null && s.endDate < now);
}

// วิทยากรลงชื่อ/ถูกจัดสรรได้เฉพาะรุ่นที่ยังไม่เริ่มอบรมและยังไม่จบรุ่น
export function sessionOpenForInstructors(s: { status: string; startDate: Date | null; endDate: Date | null }, now = new Date()) {
  return s.status !== "COMPLETED" && !sessionEnded(s, now) && (s.startDate == null || s.startDate > now);
}

export type InstructorStats = {
  assigned: number;
  taught: number;
  upcoming: number;
  asLead: number;
  interested: number;
  participants: number;
  passed: number;
  failed: number;
  passRate: number | null;
  byLevel: Record<string, number>;
  byYear: Record<number, number>;
  lastTaught: Date | null;
  participantEval: ReturnType<typeof summarize>;
  staffEval: ReturnType<typeof summarize>;
};

const empty = (): InstructorStats => ({
  assigned: 0,
  taught: 0,
  upcoming: 0,
  asLead: 0,
  interested: 0,
  participants: 0,
  passed: 0,
  failed: 0,
  passRate: null,
  byLevel: {},
  byYear: {},
  lastTaught: null,
  participantEval: null,
  staffEval: null,
});

// สถิติวิทยากร (ไม่ระบุ ids = ทุกคน): จำนวนรุ่นที่สอน · ผู้เข้าอบรม · อัตราผ่าน · แยกระดับ/ปี · คะแนนประเมินแยกผู้เข้าอบรม/เจ้าหน้าที่
export async function instructorStats(ids?: number[]) {
  const where = ids ? { instructorId: { in: ids } } : {};
  const [links, evals] = await Promise.all([
    prisma.courseSessionInstructor.findMany({
      where: { ...where, status: { in: ["ASSIGNED", "INTERESTED"] } },
      select: {
        instructorId: true,
        status: true,
        role: true,
        session: { select: { id: true, status: true, startDate: true, endDate: true, course: { select: { licenseType: true, courseType: true } } } },
      },
    }),
    prisma.instructorEvaluation.findMany({
      where,
      select: { instructorId: true, source: true, knowledge: true, delivery: true, preparation: true, engagement: true, overall: true },
    }),
  ]);

  const sessionIds = [...new Set(links.filter((l) => l.status === "ASSIGNED").map((l) => l.session.id))];
  const results = sessionIds.length
    ? await prisma.application.groupBy({ by: ["courseSessionId", "status"], where: { courseSessionId: { in: sessionIds }, status: { in: ["PASSED", "FAILED"] } }, _count: true })
    : [];
  const resultOf = (sessionId: number, status: string) => results.find((r) => r.courseSessionId === sessionId && r.status === status)?._count ?? 0;

  const now = new Date();
  const map = new Map<number, InstructorStats>();
  const get = (id: number) => {
    let s = map.get(id);
    if (!s) map.set(id, (s = empty()));
    return s;
  };

  for (const l of links) {
    const s = get(l.instructorId);
    if (l.status === "INTERESTED") {
      if (!sessionEnded(l.session, now)) s.interested++;
      continue;
    }
    s.assigned++;
    if (l.role === "LEAD") s.asLead++;
    if (!sessionEnded(l.session, now)) {
      s.upcoming++;
      continue;
    }
    s.taught++;
    const passed = resultOf(l.session.id, "PASSED");
    const failed = resultOf(l.session.id, "FAILED");
    s.passed += passed;
    s.failed += failed;
    s.participants += passed + failed;
    const level = l.session.course.licenseType ?? "อบรมทั่วไป";
    s.byLevel[level] = (s.byLevel[level] ?? 0) + 1;
    const when = l.session.endDate ?? l.session.startDate;
    if (when) {
      const year = Number(when.toLocaleDateString("en-US", { timeZone: "Asia/Bangkok", year: "numeric" })) + 543;
      s.byYear[year] = (s.byYear[year] ?? 0) + 1;
      if (!s.lastTaught || when > s.lastTaught) s.lastTaught = when;
    }
  }
  for (const s of map.values()) s.passRate = s.passed + s.failed > 0 ? s.passed / (s.passed + s.failed) : null;

  const bySource = new Map<string, EvalScores[]>();
  for (const e of evals) {
    const key = `${e.instructorId}|${e.source}`;
    bySource.set(key, [...(bySource.get(key) ?? []), e]);
  }
  for (const [key, list] of bySource) {
    const [id, source] = key.split("|");
    const s = get(Number(id));
    if (source === "PARTICIPANT") s.participantEval = summarize(list);
    else s.staffEval = summarize(list);
  }

  return { get: (id: number) => map.get(id) ?? empty() };
}

export const pct = (n: number | null) => (n == null ? "–" : `${Math.round(n * 100)}%`);

// วิทยากรของแต่ละรุ่น (สำหรับกล่องจัดสรร) + รายชื่อวิทยากรที่เลือกเพิ่มได้
export async function sessionInstructorData(sessionIds: number[]) {
  const [links, active] = await Promise.all([
    prisma.courseSessionInstructor.findMany({
      where: { sessionId: { in: sessionIds } },
      include: { instructor: { select: { id: true, name: true, photoUrl: true, affiliation: true, maxLevel: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.instructor.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true, maxLevel: true } }),
  ]);
  const stats = await instructorStats([...new Set([...links.map((l) => l.instructorId), ...active.map((a) => a.id)])]);
  const bySession = (sessionId: number) =>
    links
      .filter((l) => l.sessionId === sessionId)
      .map((l) => ({
        instructorId: l.instructorId,
        name: l.instructor.name,
        photoUrl: l.instructor.photoUrl,
        affiliation: l.instructor.affiliation,
        maxLevel: l.instructor.maxLevel,
        status: l.status,
        role: l.role,
        interestNote: l.interestNote,
        interestedAt: l.interestedAt,
        taught: stats.get(l.instructorId).taught,
      }));
  const poolFor = (sessionId: number) => {
    const taken = new Set(links.filter((l) => l.sessionId === sessionId && l.status !== "NOT_SELECTED").map((l) => l.instructorId));
    return active.filter((a) => !taken.has(a.id));
  };
  return { bySession, poolFor };
}
