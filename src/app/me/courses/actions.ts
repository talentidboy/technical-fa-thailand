"use server";

import { prisma } from "@/lib/prisma";
import { requireCoach } from "@/lib/auth";
import { getHighestCoreLevel, getNextCoreLevel } from "@/lib/license/rank";
import { ATTENDED_STATUSES, LIVE_APPLICATION_STATUSES } from "@/lib/course/workflow";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sessionEnded } from "@/lib/course/instructors";
import { scoresFromForm } from "@/lib/course/evaluation";
import { applicationCompleteness, applicationSelect } from "@/lib/coach/profile-completeness";
import { KIT_SIZES } from "@/lib/coach/profile-fields";
import { REQUESTED_ENTRY, joinSession } from "@/lib/course/resits";
import type { FormResult } from "@/components/ui/ResultForm";

export async function applyToSession(formData: FormData) {
  const user = await requireCoach();
  const coachId = user.coachId!;
  const courseSessionId = Number(formData.get("courseSessionId"));
  // ระบุชนิดของตัวแปรตรงๆ (never) เพื่อให้ TypeScript รู้ว่าโค้ดหลังเรียก back() จะไม่ทำงานต่อ
  const back: (query: string) => never = (query) => redirect(Number.isInteger(courseSessionId) && courseSessionId > 0 ? `/apply/${courseSessionId}?${query}` : `/me/courses?${query}`);

  // ต้องกรอกข้อมูลส่วนตัวครบก่อน (ตรวจที่เซิร์ฟเวอร์ทุกครั้ง ไม่ใช่แค่ซ่อนปุ่ม)
  const coach = await prisma.coach.findUniqueOrThrow({ where: { id: coachId }, select: applicationSelect });
  if (applicationCompleteness(coach).missing.length > 0) back("error=" + encodeURIComponent("กรอกข้อมูลส่วนตัวให้ครบก่อนสมัคร"));
  const shirtSize = String(formData.get("shirtSize") ?? "");
  const pantsSize = String(formData.get("pantsSize") ?? "");
  if (!KIT_SIZES.includes(shirtSize) || !KIT_SIZES.includes(pantsSize)) back("error=" + encodeURIComponent("กรุณาเลือกขนาดเสื้อและกางเกง"));

  const session = await prisma.courseSession.findUnique({
    where: { id: courseSessionId },
    include: {
      course: true,
      _count: { select: { applications: { where: { status: { in: LIVE_APPLICATION_STATUSES } } } } },
    },
  });
  if (!session || session.status !== "OPEN") {
    back("error=" + encodeURIComponent("รุ่นอบรมนี้ไม่เปิดรับสมัครแล้ว"));
  }
  if (session.applicationOpenDate && session.applicationOpenDate > new Date()) {
    back("error=" + encodeURIComponent("ยังไม่เปิดรับสมัคร"));
  }
  if (session.applicationDeadline && session.applicationDeadline < new Date()) {
    back("error=" + encodeURIComponent("หมดเขตรับสมัครแล้ว"));
  }
  if (session.capacity != null && session._count.applications >= session.capacity) {
    back("error=" + encodeURIComponent("รุ่นอบรมนี้เต็มแล้ว"));
  }

  // ติดแค่โปร/เฟรมของหลักสูตรนี้ → ไปสอบซ่อมร่วมรุ่น ไม่ต้องสมัครเรียนใหม่
  if (await prisma.application.findFirst({ where: { coachId, status: "RESIT", courseSession: { courseId: session.courseId } }, select: { id: true } })) {
    back("error=" + encodeURIComponent("คุณรอสอบซ่อมหลักสูตรนี้อยู่ ไม่ต้องสมัครใหม่ กดขอสอบซ่อมกับรุ่นนี้ได้เลย"));
  }

  // หลักสูตรอบรมทั่วไป (GENERAL) เปิดรับทุกระดับ ไม่ต้องตรวจสอบลำดับขั้นใบอนุญาต
  if (session.course.courseType !== "GENERAL") {
    const licenseRecords = await prisma.licenseRecord.findMany({
      where: { coachId },
      select: { licenseType: true, expireDate: true, issueDate: true },
    });
    const nextLevel = getNextCoreLevel(getHighestCoreLevel(licenseRecords));
    if (session.course.licenseType !== nextLevel) {
      back("error=" + encodeURIComponent("คุณยังไม่มีคุณสมบัติสมัครหลักสูตรนี้ ต้องเรียงตามลำดับขั้น"));
    }
  }

  const existing = await prisma.application.findUnique({
    where: { coachId_courseSessionId: { coachId, courseSessionId } },
  });
  if (existing && LIVE_APPLICATION_STATUSES.includes(existing.status)) {
    back("error=" + encodeURIComponent("คุณสมัครรุ่นนี้ไปแล้ว"));
  }

  if (existing) {
    await prisma.application.update({
      where: { id: existing.id },
      data: { status: "PENDING", shirtSize, pantsSize, appliedAt: new Date(), reviewedAt: null, reviewedBy: null, resultNote: null, resitPart: null, confirmStatus: null, confirmToken: null, confirmRequestedAt: null, confirmDeadline: null, confirmedAt: null },
    });
  } else {
    await prisma.application.create({
      data: { coachId, courseSessionId, status: "PENDING", shirtSize, pantsSize },
    });
  }

  revalidatePath("/me/courses");
  revalidatePath("/me");
  revalidatePath(`/course-sessions/${courseSessionId}`);
  redirect("/me/courses?applied=1");
}

// ผู้เข้าอบรมประเมินวิทยากรของรุ่นที่ตัวเองเข้าอบรม (หลังวันสุดท้ายของการอบรม) — ไม่แสดงชื่อผู้ประเมินให้วิทยากร/เจ้าหน้าที่เห็น
// คนละ 1 แบบต่อวิทยากร แก้ไขได้
export async function saveParticipantEvaluation(fd: FormData): Promise<FormResult> {
  const user = await requireCoach();
  const sessionId = Number(fd.get("sessionId"));
  const instructorId = Number(fd.get("instructorId"));
  try {
    const app = await prisma.application.findFirst({
      where: { coachId: user.coachId!, courseSessionId: sessionId, status: { in: ATTENDED_STATUSES } },
      include: { courseSession: true },
    });
    if (!app) throw new Error("ประเมินได้เฉพาะรุ่นที่ท่านเข้าอบรม");
    if (!sessionEnded(app.courseSession)) throw new Error("ประเมินวิทยากรได้หลังวันสุดท้ายของการอบรม");
    const link = await prisma.courseSessionInstructor.findUnique({ where: { sessionId_instructorId: { sessionId, instructorId } } });
    if (!link || link.status !== "ASSIGNED") throw new Error("วิทยากรคนนี้ไม่ได้สอนรุ่นนี้");
    const scores = scoresFromForm(fd);
    const comment = String(fd.get("comment") ?? "").trim().slice(0, 1000) || null;
    await prisma.instructorEvaluation.upsert({
      where: { sessionId_instructorId_applicationId: { sessionId, instructorId, applicationId: app.id } },
      create: { sessionId, instructorId, applicationId: app.id, source: "PARTICIPANT", ...scores, comment },
      update: { ...scores, comment },
    });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "บันทึกไม่สำเร็จ" };
  }
  revalidatePath("/me/courses");
  revalidatePath(`/course-sessions/${sessionId}`);
  revalidatePath(`/instructors/${instructorId}`);
  revalidatePath("/instructors/evaluations");
  return { ok: true };
}

function refreshResit(sessionId: number) {
  for (const p of ["/me", "/me/courses", `/apply/${sessionId}`, "/course-sessions/resits", `/course-sessions/${sessionId}`, "/course-sessions", "/dashboard"]) revalidatePath(p);
}

// ขอสอบซ่อมร่วมกับรุ่นถัดไป — ไปได้เมื่อเจ้าหน้าที่อนุมัติ
export async function requestResit(fd: FormData): Promise<FormResult> {
  const user = await requireCoach();
  const applicationId = Number(fd.get("applicationId"));
  const sessionId = Number(fd.get("courseSessionId"));
  try {
    if (![applicationId, sessionId].every((n) => Number.isInteger(n) && n > 0)) throw new Error("กรุณาเลือกรุ่น");
    await joinSession(sessionId, [applicationId], { coachId: user.coachId! });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "ส่งคำขอไม่สำเร็จ" };
  }
  refreshResit(sessionId);
  return { ok: true, message: "ส่งคำขอแล้ว รอเจ้าหน้าที่อนุมัติ" };
}

export async function cancelResitRequest(fd: FormData): Promise<FormResult> {
  const user = await requireCoach();
  const entry = await prisma.resitEntry.findFirst({ where: { id: Number(fd.get("entryId")) || 0, application: { coachId: user.coachId! } }, select: { id: true, courseSessionId: true } });
  const { count } = entry ? await prisma.resitEntry.deleteMany({ where: { id: entry.id, ...REQUESTED_ENTRY } }) : { count: 0 };
  if (!entry || count === 0) return { ok: false, error: "คำขอนี้มีคำตอบแล้ว กรุณาโหลดหน้าใหม่" };
  refreshResit(entry.courseSessionId);
  return { ok: true, message: "ยกเลิกคำขอแล้ว" };
}
