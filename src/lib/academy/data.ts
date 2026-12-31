import { prisma } from "../prisma";
import { bangkokDay, currentLicence, licenceState, type AcademyLevel } from "./";
import { verifiedCoachLicence, type StaffForCheck, type TeamForCheck } from "./checks";

// อคาเดมีทั้งหมด + ใบปัจจุบัน + สถานะ (ข้อมูลหลักร้อยแถว คำนวณ/กรองในโค้ดได้สบาย)
// db: หน้าสาธารณะส่ง publicDb (ตัวเก็บผลซ้ำ) มาได้ · หลังบ้านใช้ prisma ตรงเสมอ (เห็นข้อมูลล่าสุด)
export async function loadAcademies(now = new Date(), db: typeof prisma = prisma) {
  const rows = await db.academy.findMany({ include: { licences: true }, orderBy: { id: "asc" } });
  return rows.map((a) => {
    const current = currentLicence(a.licences);
    return { ...a, current, level: current?.level ?? null, state: licenceState(current, now) };
  });
}

export type AcademyRow = Awaited<ReturnType<typeof loadAcademies>>[number];

// เลขที่ใบอนุญาตรูปแบบเดียวทั้งระบบ: FAT-{G|S|B}-{ปี ค.ศ. ที่อนุมัติ}-{ลำดับ 4 หลัก} เช่น FAT-G-2026-0007
export async function nextLicenceNo(level: AcademyLevel, approvedAt: Date) {
  const prefix = `FAT-${level[0]}-${bangkokDay(approvedAt).slice(0, 4)}-`;
  const rows = await prisma.academyLicence.findMany({ where: { licenceNo: { startsWith: prefix } }, select: { licenceNo: true } });
  const max = rows.reduce((m, r) => Math.max(m, Number(r.licenceNo?.slice(prefix.length)) || 0), 0);
  return `${prefix}${String(max + 1).padStart(4, "0")}`;
}

export const matchesQuery = (a: { nameEn: string; nameTh: string | null; aliases: string | null }, q: string) =>
  !q || [a.nameEn, a.nameTh, a.aliases].some((v) => v?.toLowerCase().includes(q.toLowerCase()));

// บุคลากร + ใบอนุญาตที่ยืนยันจากฐานข้อมูลผู้ฝึกสอน (เฉพาะฝั่งเซิร์ฟเวอร์ — ผู้เรียกต้องตรวจสิทธิ์เอง)
export async function loadStaff(academyId: number, now = new Date()) {
  const staff = await prisma.academyStaff.findMany({
    where: { academyId },
    include: { coach: { include: { licenseRecords: { select: { licenseType: true, expireDate: true } } } }, documents: { select: { id: true, fileName: true, size: true }, orderBy: { id: "asc" } } },
    orderBy: { id: "asc" },
  });
  return staff.map((s) => ({ ...s, verifiedLicence: s.coach ? verifiedCoachLicence(s.coach.licenseRecords, now) : null }));
}

export async function loadTeams(academyId: number) {
  return prisma.academyTeam.findMany({
    where: { academyId },
    include: { players: { orderBy: [{ position: "asc" }, { shirtNo: "asc" }, { id: "asc" }] } },
    orderBy: [{ ageGroup: "asc" }, { id: "asc" }],
  });
}

// ข้อมูลสำหรับตรวจเกณฑ์อัตโนมัติ
export async function loadCheckData(academyId: number): Promise<{ staff: StaffForCheck[]; teams: TeamForCheck[] }> {
  const [staff, teams] = await Promise.all([loadStaff(academyId), loadTeams(academyId)]);
  return {
    staff: staff.map((s) => ({ name: s.name, coachId: s.coachId, role: s.role, licence: s.licence, verifiedLicence: s.verifiedLicence })),
    teams: teams.map((t) => ({ name: t.name, ageGroup: t.ageGroup, players: t.players.map((p) => ({ position: p.position })) })),
  };
}
