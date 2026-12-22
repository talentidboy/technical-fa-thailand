import type { Row } from "./inputs";
import type { StaffForCheck, TeamForCheck } from "./checks";

// ค่าเริ่มต้นของข้อที่ยังไม่ได้กรอก — ดึงจากข้อมูลอคาเดมี บุคลากร และทีมที่กรอกไว้แล้ว (ต้องกดบันทึกข้อนั้นจึงจะเก็บ)
export type Prefill = Record<string, Record<string, string | Row[]>>;

export function evidencePrefill(academy: { province: string | null; address: string | null }, data: { staff: StaffForCheck[]; teams: TeamForCheck[] }): Prefill {
  const names = (roles: string[]): Row[] => data.staff.filter((s) => roles.includes(s.role)).map((s) => ({ name: s.name }));
  return {
    "1.1.1": { province: academy.province ?? "", address: academy.address ?? "" },
    "1.2.1": { people: names(["COORDINATOR", "ADMIN", "MEDICAL", "OTHER"]) },
    "2.6.1": { teams: data.teams.map((t) => ({ team: t.name })) },
    "3.1.1": { coaches: names(["HEAD", "COACH", "ASSISTANT", "GK_COACH", "FITNESS"]) },
  };
}
