import { prisma } from "../prisma";
import { ACADEMY_LEVELS, isLevel, type AcademyLevel } from "./";
import { autoChecks, type StaffForCheck, type TeamForCheck } from "./checks";
import { criteriaCount } from "./criteria";
import { docsEnabled } from "./docs";
import { evidenceStates } from "./inputs";
import { OPEN_STATUSES } from "./portal";

export type LevelProgress = { level: AcademyLevel; total: number; open: { id: number; status: string; filled: number } | null };

// ความคืบหน้าของแต่ละระดับ: ระดับที่มีใบสมัครค้างอยู่ = กรอกไปแล้วกี่ข้อ · ระดับอื่น = จำนวนข้อที่ต้องกรอก
export async function levelProgress(academyId: number, check: { staff: StaffForCheck[]; teams: TeamForCheck[] }): Promise<LevelProgress[]> {
  const app = await prisma.academyApplication.findFirst({
    where: { academyId, status: { in: OPEN_STATUSES } },
    orderBy: { createdAt: "desc" },
    include: { evidence: { select: { criterion: true, note: true, _count: { select: { documents: true } } } } },
  });
  return ACADEMY_LEVELS.map((level) => {
    if (!app || !isLevel(app.level) || app.level !== level) return { level, total: criteriaCount(level), open: null };
    const states = evidenceStates(level, app.evidence.map((e) => ({ criterion: e.criterion, note: e.note, docCount: e._count.documents })), autoChecks(level, check.staff, check.teams), docsEnabled());
    return { level, total: states.size, open: { id: app.id, status: app.status, filled: [...states.values()].filter((s) => s.state.filled).length } };
  });
}
