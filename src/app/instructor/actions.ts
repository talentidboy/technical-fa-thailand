"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { destroySession, requireInstructor } from "@/lib/auth";
import { signIn } from "@/lib/auth/sign-in";
import { changeOwnPassword, type PasswordState } from "@/lib/auth/password-change";
import { sessionOpenForInstructors } from "@/lib/course/instructors";
import type { FormResult } from "@/components/ui/ResultForm";

// พอร์ทัลวิทยากร (บัญชี INSTRUCTOR ที่แอดมินสร้างให้): เข้าสู่ระบบ · ลงชื่อรุ่นที่สนใจสอน / ถอนชื่อ · เปลี่ยนรหัสผ่าน

const fail = (e: unknown): FormResult => ({ ok: false, error: e instanceof Error ? e.message : "ทำรายการไม่สำเร็จ" });

function revalidate(sessionId?: number) {
  revalidatePath("/instructor");
  revalidatePath("/me/teaching");
  revalidatePath("/instructors/allocation");
  revalidatePath("/dashboard");
  if (sessionId) revalidatePath(`/course-sessions/${sessionId}`);
}

export async function instructorLogin(fd: FormData) {
  await signIn(fd, "/instructor/login", "instructor");
}

export async function instructorLogout() {
  await destroySession();
  redirect("/instructor/login");
}

// ลงชื่อสนใจสอนรุ่นนี้ (แอดมินเป็นคนเลือกมอบหมาย) — ลงซ้ำ = แก้ข้อความถึงแอดมิน
export async function registerInterest(fd: FormData): Promise<FormResult> {
  const { instructor } = await requireInstructor();
  const sessionId = Number(fd.get("sessionId"));
  const note = String(fd.get("note") ?? "").trim().slice(0, 300) || null;
  try {
    const [session, existing] = await Promise.all([
      prisma.courseSession.findUnique({ where: { id: sessionId } }),
      prisma.courseSessionInstructor.findUnique({ where: { sessionId_instructorId: { sessionId, instructorId: instructor.id } } }),
    ]);
    if (!session || !sessionOpenForInstructors(session)) throw new Error("รุ่นนี้ปิดรับวิทยากรแล้ว");
    if (existing && existing.status !== "INTERESTED") {
      throw new Error(existing.status === "ASSIGNED" ? "ท่านได้รับมอบหมายรุ่นนี้แล้ว" : "รุ่นนี้แอดมินเลือกวิทยากรครบแล้ว");
    }
    await prisma.courseSessionInstructor.upsert({
      where: { sessionId_instructorId: { sessionId, instructorId: instructor.id } },
      create: { sessionId, instructorId: instructor.id, status: "INTERESTED", interestNote: note, interestedAt: new Date() },
      update: { interestNote: note },
    });
  } catch (e) {
    return fail(e);
  }
  revalidate(sessionId);
  return { ok: true };
}

// ถอนชื่อได้เฉพาะตอนที่ยังรอจัดสรร (ได้รับมอบหมายแล้วต้องแจ้งแอดมิน)
export async function withdrawInterest(fd: FormData): Promise<FormResult> {
  const { instructor } = await requireInstructor();
  const sessionId = Number(fd.get("sessionId"));
  try {
    const { count } = await prisma.courseSessionInstructor.deleteMany({ where: { sessionId, instructorId: instructor.id, status: "INTERESTED" } });
    if (count === 0) throw new Error("ถอนชื่อไม่ได้ — ถ้าได้รับมอบหมายแล้ว กรุณาแจ้งเจ้าหน้าที่");
  } catch (e) {
    return fail(e);
  }
  revalidate(sessionId);
  return { ok: true };
}

export async function changeInstructorPassword(_prev: PasswordState, fd: FormData): Promise<PasswordState> {
  const { user } = await requireInstructor();
  return changeOwnPassword(user.id, fd);
}
