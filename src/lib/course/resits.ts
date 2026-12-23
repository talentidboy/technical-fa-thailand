import { prisma } from "../prisma";

// สอบซ่อม: ผู้ที่ไม่ผ่านข้อเขียน (โปร) หรือปฏิบัติ (เฟรม) → รอนัด → เข้ารอบสอบซ่อม → ผ่าน = ออกใบอนุญาต · ไม่ผ่าน = ซ่อมอีก หรือเรียนใหม่

// ผู้รอสอบซ่อมที่ยังไม่อยู่ในรอบที่รอสอบ (คนที่ตอบว่ามาไม่ได้ กลับมารอนัดใหม่)
export const WAITING_RESIT = { status: "RESIT", resits: { none: { result: "PENDING", confirmStatus: { not: "DECLINED" } } } } as const;
// ยังต้องสอบในรอบนั้น
export const ACTIVE_ENTRY = { result: "PENDING", confirmStatus: { not: "DECLINED" } } as const;

export async function resitTodos(now = new Date()) {
  const [waiting, toGrade] = await Promise.all([
    prisma.application.count({ where: WAITING_RESIT }),
    prisma.resitEntry.count({ where: { ...ACTIVE_ENTRY, round: { examDate: { lt: now } } } }),
  ]);
  return { waiting, toGrade };
}

export async function resitTodoCount(now = new Date()) {
  const { waiting, toGrade } = await resitTodos(now);
  return waiting + toGrade;
}

// รายชื่อที่รอนัดสอบซ่อม
export async function waitingForResit() {
  return prisma.application.findMany({
    where: WAITING_RESIT,
    orderBy: [{ reviewedAt: "asc" }, { id: "asc" }],
    include: {
      coach: { select: { id: true, nameTh: true, surnameTh: true, nameEn: true, familyNameEn: true } },
      courseSession: { select: { id: true, name: true, course: { select: { title: true, licenseType: true } } } },
      _count: { select: { resits: { where: { result: "FAILED" } } } },
    },
  });
}
