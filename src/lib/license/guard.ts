import { prisma } from "../prisma";
import { LICENSE_TYPES, labelFor } from "../constants";

// กฎ: ผู้ฝึกสอน 1 คนมีใบอนุญาตได้ 1 ใบต่อ 1 ระดับ — ต่ออายุ = เลื่อนวันหมดอายุของใบเดิม ไม่ใช่ออกใบใหม่
export const ONE_PER_LEVEL_HINT = "1 คนมีได้ 1 ใบต่อ 1 ระดับ — ถ้าต้องการขยายวันหมดอายุ ให้ใช้ “ต่ออายุ” แทน";

export async function assertNoSameLevel(coachId: number, licenseType: string) {
  const existing = await prisma.licenseRecord.findFirst({ where: { coachId, licenseType }, select: { certificateNo: true } });
  if (existing) {
    throw new Error(`ผู้ฝึกสอนคนนี้มีใบอนุญาตระดับ ${labelFor(LICENSE_TYPES, licenseType)} อยู่แล้ว${existing.certificateNo ? ` (เลขที่ ${existing.certificateNo})` : ""} — ${ONE_PER_LEVEL_HINT}`);
  }
}

// วันที่ของใบอนุญาตต้องสมเหตุสมผล — กันพิมพ์ปีผิด (เช่น 2058 แทน 2025 / ใส่ปี พ.ศ. ในช่อง ค.ศ.) ที่ทำให้รายงานเพี้ยน
// และกันวันหมดอายุที่ไม่หลังวันออก (ระบบแจ้งเตือนหมดอายุผิด) · คืนข้อความผิดพลาด หรือ null ถ้าผ่าน
export function licenseDatesError(issueDate: Date | null, expireDate: Date | null): string | null {
  if (issueDate && issueDate.getTime() > new Date().getTime() + 86_400_000) return "วันที่ออกใบอยู่ในอนาคต — ตรวจปีอีกครั้ง (ใช้ปี ค.ศ.)";
  if (issueDate && expireDate && expireDate <= issueDate) return "วันหมดอายุต้องหลังวันที่ออกใบ";
  return null;
}
