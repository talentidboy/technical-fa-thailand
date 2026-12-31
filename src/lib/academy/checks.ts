// ตรวจเกณฑ์ที่นับได้จากข้อมูลในระบบให้อัตโนมัติ (บุคลากร / ทีม / ผู้เล่น) — ใช้ประกอบการตรวจของแอดมิน ไม่ได้ตัดสินแทน
import type { AcademyLevel } from "./";

export const STAFF_ROLES: Record<string, string> = {
  HEAD: "หัวหน้าอคาเดมี",
  COORDINATOR: "ผู้ประสานงาน",
  COACH: "ผู้ฝึกสอน",
  ASSISTANT: "ผู้ช่วยผู้ฝึกสอน",
  GK_COACH: "ผู้ฝึกสอนผู้รักษาประตู",
  FITNESS: "ผู้ฝึกสอนฟิตเนส",
  MEDICAL: "เจ้าหน้าที่การแพทย์",
  ADMIN: "เจ้าหน้าที่ / เลขานุการ",
  OTHER: "อื่น ๆ",
};
// บุคลากรแบ่ง 2 ส่วน: ส่วนบริหาร (ผู้ประสานงาน) · ส่วนเทคนิค (ผู้ฝึกสอนแต่ละรุ่น)
export const OFFICE_ROLES = ["HEAD", "COORDINATOR", "ADMIN", "OTHER"];
export const TECH_ROLES = ["COACH", "ASSISTANT", "GK_COACH", "FITNESS", "MEDICAL"];
export const ageList = (v: string | null) => (v ? v.split(",").map(Number).filter(Boolean) : []);
export const LICENCE_LEVELS: Record<string, string> = { PRO: "AFC Pro", A: "AFC A", B: "AFC B", C: "AFC C", G: "FAT G Diploma", OTHER: "อื่น ๆ" };
export const LICENCE_RANK: Record<string, number> = { G: 1, C: 2, B: 3, A: 4, PRO: 5 };
export const POSITIONS: Record<string, string> = { GK: "ผู้รักษาประตู", DF: "กองหลัง", MF: "กองกลาง", FW: "กองหน้า" };

// ข้อกำหนดตามระดับ เกณฑ์ปี 2025 (1.1.3 หัวหน้าอคาเดมี / 1.3.1 ผู้ฝึกสอน / 1.6.1 ทีมหรือจำนวนผู้เล่น / 1.6.2 ผู้เล่นต่อทีม)
// Bronze: ไม่กำหนดจำนวนทีม — ต้องมีผู้เล่นรวมอย่างน้อย 10 คน (players) และไม่มีเกณฑ์ 1.6.2
const REQ: Record<AcademyLevel, { head: string; coaches: { n: number; min: string }; assistants?: { n: number; min: string }; teams?: number; players?: number }> = {
  BRONZE: { head: "G", coaches: { n: 1, min: "G" }, players: 10 },
  SILVER: { head: "C", coaches: { n: 2, min: "G" }, teams: 2 },
  GOLD: { head: "A", coaches: { n: 1, min: "B" }, assistants: { n: 1, min: "C" }, teams: 3 },
};

export type StaffForCheck = { name: string; coachId?: number | null; role: string; licence: string | null; verifiedLicence: string | null };
export type TeamForCheck = { name: string; ageGroup: number; players: { position: string }[] };
export type AutoCheck = { ok: boolean; detail: string };

// คนเดียวกันมีได้หลายหน้าที่ (เช่น หัวหน้าอคาเดมีและผู้ฝึกสอน) → รวมเป็นคนเดียวก่อนนับ
// คนเดียวกัน = ผูกผู้ฝึกสอนคนเดียวกันในฐานข้อมูล หรือชื่อ-สกุลตรงกัน (ไม่นับคำนำหน้าและเว้นวรรค)
const nameKey = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .replace(/^(นางสาว|นาง|นาย|น\.ส\.|mr\.?\s|mrs\.?\s|ms\.?\s|miss\s)/, "")
    .replace(/\s+/g, "");
export function groupPeople<T extends { name: string; coachId?: number | null }>(staff: T[]): T[][] {
  const groups: { coachId: number | null; key: string; rows: T[] }[] = [];
  // แถวที่ผูกฐานข้อมูลแล้วมาก่อน เพื่อให้แถวที่มีแต่ชื่อเข้ากลุ่มได้
  for (const s of [...staff.filter((x) => x.coachId), ...staff.filter((x) => !x.coachId)]) {
    const key = nameKey(s.name);
    const g = groups.find((x) => (x.coachId && s.coachId ? x.coachId === s.coachId : x.key === key));
    if (g) g.rows.push(s);
    else groups.push({ coachId: s.coachId ?? null, key, rows: [s] });
  }
  return groups.map((g) => g.rows).sort((a, b) => staff.indexOf(a[0]) - staff.indexOf(b[0]));
}

// ใบอนุญาตที่ใช้นับ: ยืนยันจากฐานข้อมูลผู้ฝึกสอน (ถ้าผูกไว้) ไม่งั้นใช้ที่อคาเดมีแจ้ง
export const effectiveLicence = (s: StaffForCheck) => s.verifiedLicence ?? s.licence;
const atLeast = (licence: string | null, min: string) => (LICENCE_RANK[licence ?? ""] ?? 0) >= LICENCE_RANK[min];

// ผู้เล่นขั้นต่ำต่อทีม: U12 ลงไป 12 คน · อื่นๆ 18 คน · ผู้รักษาประตู 2 คนทุกรุ่น
export const minPlayers = (ageGroup: number) => (ageGroup <= 12 ? 12 : 18);
export function teamCheck(t: TeamForCheck): AutoCheck {
  const gk = t.players.filter((p) => p.position === "GK").length;
  const need = minPlayers(t.ageGroup);
  return { ok: t.players.length >= need && gk >= 2, detail: `${t.name}: ${t.players.length}/${need} คน · ผู้รักษาประตู ${gk}/2` };
}

export function autoChecks(level: AcademyLevel, staff: StaffForCheck[], teams: TeamForCheck[]): Record<string, AutoCheck> {
  const req = REQ[level];
  const heads = staff.filter((s) => s.role === "HEAD");
  const headOk = heads.some((s) => atLeast(effectiveLicence(s), req.head));
  // นับเป็นคน ไม่ใช่จำนวนหน้าที่ · คนเดียวกันนับเป็นทั้งผู้ฝึกสอนและผู้ช่วยพร้อมกันไม่ได้
  const people = groupPeople(staff);
  const isCoach = (g: StaffForCheck[]) => g.some((s) => (s.role === "HEAD" || s.role === "COACH") && atLeast(effectiveLicence(s), req.coaches.min));
  const isAssistant = (g: StaffForCheck[]) => !!req.assistants && g.some((s) => s.role === "ASSISTANT" && atLeast(effectiveLicence(s), req.assistants!.min));
  const coaches = people.filter(isCoach).length;
  const either = people.filter((g) => isCoach(g) || isAssistant(g)).length;
  const assistants = Math.min(people.filter(isAssistant).length, either - Math.min(coaches, req.coaches.n));
  const teamResults = teams.map(teamCheck);
  const totalPlayers = teams.reduce((n, t) => n + t.players.length, 0);
  return {
    "1.1.3": {
      ok: headOk,
      detail: heads.length
        ? `หัวหน้าอคาเดมี: ${heads.map((h) => `${h.name} (${LICENCE_LEVELS[effectiveLicence(h) ?? ""] ?? "ไม่มีใบอนุญาต"})`).join(", ")} · ต้องการ ${LICENCE_LEVELS[req.head]} ขึ้นไป`
        : "ยังไม่ได้ระบุหัวหน้าอคาเดมีในรายชื่อบุคลากร",
    },
    "1.3.1": {
      ok: coaches >= req.coaches.n && (!req.assistants || assistants >= req.assistants.n),
      detail:
        `ผู้ฝึกสอน ${LICENCE_LEVELS[req.coaches.min]} ขึ้นไป ${coaches}/${req.coaches.n} คน` +
        (req.assistants ? ` · ผู้ช่วยผู้ฝึกสอน ${LICENCE_LEVELS[req.assistants.min]} ขึ้นไป ${assistants}/${req.assistants.n} คน` : "") +
        (people.length < staff.length ? " (คนเดียวกันหลายหน้าที่ นับเป็น 1 คน)" : ""),
    },
    "1.6.1": req.players
      ? { ok: totalPlayers >= req.players, detail: `ผู้เล่นรวม ${totalPlayers}/${req.players} คน` }
      : { ok: teams.length >= (req.teams ?? 0), detail: `มีทีม ${teams.length}/${req.teams} ทีม${teams.length ? ` (${teams.map((t) => t.name).join(", ")})` : ""}` },
    ...(req.teams
      ? {
          "1.6.2": {
            ok: teams.length > 0 && teamResults.every((r) => r.ok),
            detail: teamResults.length ? teamResults.map((r) => r.detail).join(" · ") : "ยังไม่มีทีม",
          },
        }
      : {}),
  };
}

// ระดับใบอนุญาตสูงสุดที่ยังไม่หมดอายุของผู้ฝึกสอน (จากฐานข้อมูลใบอนุญาต) — นับ FAT G Diploma ขึ้นไป (ไม่นับใบ GK และหลักสูตรอื่น)
export function verifiedCoachLicence(records: { licenseType: string; expireDate: Date | null }[], now: Date) {
  let best: string | null = null;
  for (const r of records) {
    if (!(r.licenseType in LICENCE_RANK)) continue;
    if (r.expireDate && r.expireDate < now) continue;
    if (!best || LICENCE_RANK[r.licenseType] > LICENCE_RANK[best]) best = r.licenseType;
  }
  return best;
}
