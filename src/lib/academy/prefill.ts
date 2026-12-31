import { prisma } from "../prisma";
import { isLevel, type AcademyLevel } from "./";
import { inputSpec, isRowFile, parseAnswers, type Answer, type Answers, type Row } from "./inputs";
import { groupPeople, type StaffForCheck, type TeamForCheck } from "./checks";

// ข้อมูลเดิมของข้อที่ยังไม่ได้กรอก (ต้องกดบันทึกข้อนั้นจึงจะเก็บ) — แก้ไขหรือลบก่อนบันทึกได้
// 1) คำตอบข้อเดียวกันจากใบสมัครอื่นของอคาเดมี (ใบล่าสุดก่อน) 2) ข้อมูลอคาเดมี บุคลากร และทีม
export type Prefill = Record<string, Answers>;

function fromRegistry(academy: { province: string | null; address: string | null }, data: { staff: StaffForCheck[]; teams: TeamForCheck[] }): Prefill {
  const names = (roles: string[]): Row[] => groupPeople(data.staff.filter((s) => roles.includes(s.role))).map((g) => ({ name: g[0].name }));
  return {
    "1.1.1": { province: academy.province ?? "", address: academy.address ?? "" },
    "1.2.1": { people: names(["COORDINATOR", "ADMIN", "MEDICAL", "OTHER"]) },
    "2.6.1": { teams: data.teams.map((t) => ({ team: t.name })) },
    "3.1.1": { coaches: names(["HEAD", "COACH", "ASSISTANT", "GK_COACH", "FITNESS"]) },
  };
}

// ไฟล์เป็นของใบสมัครเดิม นำมาใช้ซ้ำไม่ได้ → เอาเฉพาะข้อความในแถว
const withoutFiles = (v: Answer): Answer =>
  Array.isArray(v) && v.some((r) => typeof r === "object") ? (v as Row[]).map((r) => Object.fromEntries(Object.entries(r).filter(([, x]) => !isRowFile(x)))) : v;

export async function evidencePrefill(
  academy: { id: number; province: string | null; address: string | null },
  data: { staff: StaffForCheck[]; teams: TeamForCheck[] },
  app: { id: number; level: AcademyLevel },
): Promise<Prefill> {
  const out = fromRegistry(academy, data);
  const older = await prisma.academyEvidence.findMany({
    where: { note: { not: null }, application: { academyId: academy.id, id: { not: app.id } } },
    select: { criterion: true, note: true, application: { select: { level: true } } },
    orderBy: { applicationId: "desc" },
  });
  const taken = new Set<string>();
  for (const e of older) {
    const spec = inputSpec(e.criterion, app.level);
    const answers = parseAnswers(e.note);
    if (spec.mode !== "form" || !answers || !isLevel(e.application.level)) continue;
    const source = inputSpec(e.criterion, e.application.level);
    if (source.mode !== "form") continue;
    for (const f of spec.fields) {
      const id = `${e.criterion}/${f.key}`;
      // ช่องเดียวกันและชนิดเดียวกันเท่านั้น (บางข้อถามคนละเรื่องในแต่ละระดับ)
      if (taken.has(id) || answers[f.key] === undefined || source.fields.find((x) => x.key === f.key)?.type !== f.type) continue;
      taken.add(id);
      out[e.criterion] = { ...out[e.criterion], [f.key]: withoutFiles(answers[f.key]) };
    }
  }
  return out;
}
