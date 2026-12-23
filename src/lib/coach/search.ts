import { prisma } from "../prisma";

// ค้นหาผู้ฝึกสอนด้วยชื่อ-นามสกุล (ไทย/อังกฤษ) · เลขบัตร (4 หลักขึ้นไป) · AFC ID · เลขที่ใบประกาศ
export function coachSearchWhere(q: string) {
  const text = q.trim();
  const digits = text.replace(/\D/g, "");
  const words = text.split(/\s+/).filter(Boolean);
  const has = (w: string) => ({ contains: w, mode: "insensitive" as const });
  return {
    OR: [
      // พิมพ์ "สมชาย ใจ" ได้
      { AND: words.map((w) => ({ OR: [{ nameTh: has(w) }, { surnameTh: has(w) }, { nameEn: has(w) }, { familyNameEn: has(w) }] })) },
      ...(digits.length >= 4 ? [{ idNumber: { contains: digits } }] : []),
      { afcId: has(text) },
      { licenseRecords: { some: { certificateNo: has(text) } } },
    ],
  };
}

export async function findCoaches(q: string, take = 12) {
  if (q.trim().length < 2) return [];
  return prisma.coach.findMany({
    where: coachSearchWhere(q),
    take,
    orderBy: [{ nameTh: "asc" }],
    include: {
      licenseRecords: { select: { licenseType: true, certificateNo: true, issueDate: true }, orderBy: { issueDate: "desc" } },
      applications: { select: { status: true, courseSessionId: true } },
      systemUser: { select: { isActive: true } },
      instructor: { select: { id: true } },
    },
  });
}
