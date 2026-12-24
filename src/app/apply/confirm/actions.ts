"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { needsConfirm } from "@/lib/course/confirm";
import { ACTIVE_ENTRY } from "@/lib/course/resits";
import type { FormResult } from "@/components/ui/ResultForm";

// ผู้ได้รับคัดเลือกตอบจากลิงก์ในอีเมล: มาได้ / มาไม่ได้ — ใช้ได้ทั้งการเข้าอบรมและการสอบซ่อม
// ยืนยันตัวตน: รหัสสุ่มในลิงก์ + เลขบัตรประชาชน 4 ตัวท้าย (ไม่ถามเมื่อเข้าสู่ระบบเป็นเจ้าตัว หรือไม่มีเลขบัตรในระบบ)
export async function answerConfirmation(fd: FormData): Promise<FormResult> {
  const token = String(fd.get("token") ?? "");
  const answer = String(fd.get("answer") ?? "");
  try {
    if (!token || !["CONFIRMED", "DECLINED"].includes(answer)) throw new Error("ลิงก์ไม่ถูกต้อง");
    const [app, entry] = await Promise.all([
      prisma.application.findUnique({ where: { confirmToken: token }, include: { coach: { select: { id: true, idNumber: true } }, courseSession: true } }),
      prisma.resitEntry.findUnique({ where: { confirmToken: token }, include: { courseSession: true, application: { include: { coach: { select: { id: true, idNumber: true } } } } } }),
    ]);
    const coach = app?.coach ?? entry?.application.coach;
    if (!coach) throw new Error("ลิงก์นี้ใช้ไม่ได้แล้ว กรุณาใช้ลิงก์ในอีเมลฉบับล่าสุด หรือติดต่อเจ้าหน้าที่");

    const user = await getCurrentUser();
    const tail = (coach.idNumber ?? "").replace(/\D/g, "").slice(-4);
    if (tail.length === 4 && user?.coachId !== coach.id && String(fd.get("idTail") ?? "").trim() !== tail) throw new Error("เลขบัตรประชาชน 4 ตัวท้ายไม่ตรงกับข้อมูลผู้สมัคร");

    const confirmedAt = new Date();
    // เงื่อนไขสถานะอยู่ในคำสั่งเดียวกับการแก้ — กดสองครั้งหรือเจ้าหน้าที่แก้พร้อมกันจะไม่ทับกัน
    if (app) {
      if (!needsConfirm(app.courseSession)) throw new Error("รุ่นนี้เริ่มอบรมแล้ว กรุณาติดต่อเจ้าหน้าที่");
      const { count } = await prisma.application.updateMany({
        where: { id: app.id, confirmToken: token, status: "APPROVED" },
        data: { confirmStatus: answer, confirmedAt, ...(answer === "DECLINED" ? { status: "CANCELLED" } : {}) },
      });
      if (count === 0) throw new Error("คำขอนี้ปิดไปแล้ว กรุณาติดต่อเจ้าหน้าที่");
      revalidatePath(`/course-sessions/${app.courseSessionId}`);
    } else if (entry) {
      if (!needsConfirm(entry.courseSession)) throw new Error("รุ่นนี้เริ่มอบรมแล้ว กรุณาติดต่อเจ้าหน้าที่");
      const { count } = await prisma.resitEntry.updateMany({ where: { id: entry.id, confirmToken: token, ...ACTIVE_ENTRY }, data: { confirmStatus: answer, confirmedAt } });
      if (count === 0) throw new Error("คำขอนี้ปิดไปแล้ว กรุณาติดต่อเจ้าหน้าที่");
      revalidatePath("/course-sessions/resits");
      revalidatePath(`/course-sessions/${entry.courseSessionId}`);
    }
    revalidatePath("/me/courses");
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "บันทึกไม่สำเร็จ" };
  }
  redirect(`/apply/confirm/${token}`);
}
