import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "../prisma";
import { coachName } from "../coach/name";
import { CORE_LICENSE_PROGRESSION } from "../constants";
import { ONE_PER_LEVEL_HINT } from "../license/guard";
import { getHighestCoreLevel } from "../license/rank";
import { certificatePrefix, nthCertificateNo } from "./workflow";

// ออกใบอนุญาตให้ผู้ผ่านการอบรม — ใช้ทั้งตอนยืนยันผลของรุ่น และตอนสอบซ่อมผ่าน

type Holder = {
  coachId: number;
  coach: { nameTh: string; surnameTh: string; nameEn: string | null; familyNameEn: string | null; licenseRecords: { licenseType: string }[] };
};

// เลขที่ใบประกาศถัดไปของระดับนั้นในปีที่ออกใบ เช่น C-26/0012
export async function nextCertificateNo(licenseType: string, issueDate: Date) {
  const prefix = certificatePrefix(licenseType, issueDate);
  const used = await prisma.licenseRecord.findMany({ where: { certificateNo: { startsWith: prefix } }, select: { certificateNo: true } });
  const max = Math.max(0, ...used.map((r) => Number(r.certificateNo!.slice(prefix.length).match(/^\d+/)?.[0] ?? 0)));
  return `${prefix}${String(max + 1).padStart(4, "0")}`;
}

// ตรวจก่อนออกใบ แล้วคืนเลขที่ใบเรียงตามลำดับคน — โยน error เมื่อวันที่ผิด / มีใบระดับนี้อยู่แล้ว / เลขที่ซ้ำ
export async function prepareIssue(people: Holder[], licenseType: string, issueDate: Date | null, expireDate: Date | null, startNo: string) {
  if (people.length === 0) return [];
  if (!issueDate || Number.isNaN(issueDate.getTime())) throw new Error("กรุณาระบุวันที่ออกใบ");
  if (expireDate && expireDate <= issueDate) throw new Error("วันหมดอายุต้องหลังวันที่ออกใบ");
  if (!startNo.trim()) throw new Error("กรุณาระบุเลขที่ใบประกาศเริ่มต้น");
  // 1 คน 1 ใบต่อ 1 ระดับ: คนที่มีใบระดับนี้อยู่แล้วออกใบใหม่ไม่ได้
  const holders = people.filter((a) => a.coach.licenseRecords.some((r) => r.licenseType === licenseType));
  if (holders.length > 0) {
    throw new Error(`มีใบอนุญาตระดับนี้อยู่แล้ว ${holders.length} คน: ${holders.map((a) => coachName(a.coach)).join(", ")} — ${ONE_PER_LEVEL_HINT}`);
  }
  const numbers = people.map((_, i) => nthCertificateNo(startNo.trim(), i));
  const taken = await prisma.licenseRecord.findMany({ where: { certificateNo: { in: numbers } }, select: { certificateNo: true } });
  if (taken.length > 0) throw new Error(`เลขที่ใบประกาศซ้ำกับที่มีอยู่แล้ว: ${taken.map((t) => t.certificateNo).join(", ")} — กรุณาเปลี่ยนเลขเริ่มต้น`);
  return numbers;
}

// วิทยากรผู้สอนในใบอนุญาต = วิทยากรหลักของรุ่น (ไม่มี = คนแรกที่ได้รับมอบหมาย)
export async function leadInstructorId(sessionId: number) {
  const lead = await prisma.courseSessionInstructor.findFirst({
    where: { sessionId, status: "ASSIGNED" },
    orderBy: [{ role: "desc" }, { decidedAt: "asc" }],
    select: { instructorId: true },
  });
  return lead?.instructorId ?? null;
}

export async function createLicence(
  tx: Prisma.TransactionClient,
  person: Holder,
  data: { licenseType: string; certificateNo: string; issueDate: Date; expireDate: Date | null; confirmedBy: string; instructorId: number | null },
) {
  const before = CORE_LICENSE_PROGRESSION.indexOf(getHighestCoreLevel(person.coach.licenseRecords) ?? "");
  const record = await tx.licenseRecord.create({
    data: { coachId: person.coachId, recordType: "TRAINING", isLevelUp: before >= 0 && before < CORE_LICENSE_PROGRESSION.indexOf(data.licenseType), ...data },
  });
  return record.id;
}
