"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireArea, requireCoachManager } from "@/lib/auth";
import { saveUploadedPhoto } from "@/lib/upload";
import { audit } from "@/lib/audit";
import { tellAssigned } from "@/lib/course/assign-notice";
import { coachName } from "@/lib/coach/name";
import { findCoaches } from "@/lib/coach/search";
import { getHighestCoreLevel } from "@/lib/license/rank";
import { scoresFromForm } from "@/lib/course/evaluation";
import { ASSIGNMENT_ROLE, sessionEnded } from "@/lib/course/instructors";

export type FormResult = { ok: true } | { ok: false; error: string };

const fail = (e: unknown): FormResult => ({ ok: false, error: e instanceof Error ? e.message : "บันทึกไม่สำเร็จ" });

function optional(fd: FormData, key: string) {
  const value = String(fd.get(key) ?? "").trim();
  return value || null;
}

function fieldsFromForm(fd: FormData) {
  const name = String(fd.get("name") ?? "").trim();
  if (!name) throw new Error("กรุณากรอกชื่อวิทยากร");
  return {
    name,
    email: optional(fd, "email")?.toLowerCase() ?? null,
    telNo: optional(fd, "telNo"),
    affiliation: optional(fd, "affiliation"),
    afcInstructorId: optional(fd, "afcInstructorId"),
    maxLevel: optional(fd, "maxLevel"),
    teachesCore: fd.get("teachesCore") === "on",
    teachesGoalkeeper: fd.get("teachesGoalkeeper") === "on",
    teachesFitness: fd.get("teachesFitness") === "on",
    note: optional(fd, "note"),
  };
}

function revalidateInstructors(id?: number) {
  revalidatePath("/instructors");
  revalidatePath("/instructors/allocation");
  revalidatePath("/instructors/evaluations");
  if (id) revalidatePath(`/instructors/${id}`);
}

// ---------- ข้อมูลวิทยากร ----------

export async function createInstructor(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  let id: number;
  try {
    const data = fieldsFromForm(fd);
    const photoUrl = await saveUploadedPhoto(fd.get("photo") as File | null);
    id = (await prisma.instructor.create({ data: { ...data, photoUrl } })).id;
    await audit(admin.email, "INSTRUCTOR_CREATE", { summary: `เพิ่มวิทยากร ${data.name}` });
  } catch (e) {
    return fail(e);
  }
  revalidateInstructors();
  redirect(`/instructors/${id}?created=1`);
}

export async function updateInstructor(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  const id = Number(fd.get("id"));
  try {
    const data = fieldsFromForm(fd);
    const photoUrl = await saveUploadedPhoto(fd.get("photo") as File | null);
    await prisma.instructor.update({ where: { id }, data: { ...data, ...(photoUrl ? { photoUrl } : {}) } });
    await audit(admin.email, "INSTRUCTOR_UPDATE", { summary: `แก้ไขข้อมูลวิทยากร ${data.name}` });
  } catch (e) {
    return fail(e);
  }
  revalidateInstructors(id);
  redirect(`/instructors/${id}`);
}

// พักงาน / กลับมาเป็นวิทยากร — ประวัติการสอนยังอยู่ · วิทยากรที่พักงานเข้าพอร์ทัลไม่ได้และไม่อยู่ในตัวเลือกจัดสรร
export async function setInstructorActive(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  const id = Number(fd.get("id"));
  const isActive = fd.get("active") === "1";
  try {
    const i = await prisma.instructor.update({ where: { id }, data: { isActive } });
    await audit(admin.email, "INSTRUCTOR_UPDATE", { summary: `${isActive ? "เปิดใช้งาน" : "พักงาน"}วิทยากร ${i.name}` });
  } catch (e) {
    return fail(e);
  }
  revalidateInstructors(id);
  return { ok: true };
}

// ลบได้เฉพาะวิทยากรที่ยังไม่เคยได้รับมอบหมายและยังไม่มีผลประเมิน (มีประวัติแล้วให้ "พักงาน" แทน)
export async function deleteInstructor(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  const id = Number(fd.get("id"));
  try {
    const i = await prisma.instructor.findUnique({
      where: { id },
      include: { _count: { select: { evaluations: true, sessions: { where: { status: "ASSIGNED" } } } } },
    });
    if (!i) throw new Error("ไม่พบวิทยากร");
    if (i._count.sessions > 0 || i._count.evaluations > 0) throw new Error("วิทยากรคนนี้มีประวัติการสอน/ผลประเมินแล้ว ลบไม่ได้ — ใช้ \"พักงาน\" แทน");
    await prisma.$transaction(async (tx) => {
      await tx.instructor.delete({ where: { id } });
      if (i.userId) await tx.systemUser.delete({ where: { id: i.userId } });
    });
    await audit(admin.email, "INSTRUCTOR_DELETE", { summary: `ลบวิทยากร ${i.name}` });
  } catch (e) {
    return fail(e);
  }
  revalidateInstructors();
  redirect("/instructors");
}

// ---------- วิทยากรที่เป็นผู้ฝึกสอนในระบบ ----------

export type InstructorCandidate = { id: number; name: string; level: string | null; photoUrl: string | null; hasAccount: boolean; isInstructor: boolean };

export async function searchInstructorCandidates(q: string): Promise<InstructorCandidate[]> {
  await requireCoachManager();
  return (await findCoaches(q)).map((c) => ({
    id: c.id,
    name: coachName(c),
    level: getHighestCoreLevel(c.licenseRecords),
    photoUrl: c.photoUrl,
    hasAccount: c.systemUser?.isActive ?? false,
    isInstructor: c.instructor != null,
  }));
}

// ดึงผู้ฝึกสอนมาเป็นวิทยากร — เข้าสู่ระบบด้วยบัญชีผู้ฝึกสอนเดิม แล้วจะเห็นเมนู "งานวิทยากร" เพิ่ม
// instructorId = ผูกกับวิทยากรที่มีอยู่แล้ว (ประวัติการสอนเดิมยังอยู่) · null = เพิ่มเป็นวิทยากรใหม่
export async function makeCoachInstructor(coachId: number, instructorId: number | null): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  const admin = await requireCoachManager();
  try {
    const coach = await prisma.coach.findUnique({ where: { id: coachId }, include: { instructor: true, systemUser: { select: { email: true } }, licenseRecords: { select: { licenseType: true, issueDate: true, expireDate: true } } } });
    if (!coach) throw new Error("ไม่พบผู้ฝึกสอน");
    if (coach.instructor) throw new Error("ผู้ฝึกสอนคนนี้เป็นวิทยากรอยู่แล้ว");
    const name = coachName(coach);
    const email = coach.email ?? coach.systemUser?.email ?? null;
    const row = instructorId
      ? await prisma.instructor.update({ where: { id: instructorId }, data: { coachId } })
      : await prisma.instructor.create({ data: { name, email, telNo: coach.telNo, photoUrl: coach.photoUrl, maxLevel: getHighestCoreLevel(coach.licenseRecords), teachesCore: true, coachId } });
    await audit(admin.email, instructorId ? "INSTRUCTOR_UPDATE" : "INSTRUCTOR_CREATE", {
      coachId,
      summary: instructorId ? `ผูกวิทยากร ${row.name} กับประวัติผู้ฝึกสอน ${name}` : `ดึงผู้ฝึกสอน ${name} มาเป็นวิทยากร`,
    });
    revalidateInstructors(row.id);
    return { ok: true, id: row.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "บันทึกไม่สำเร็จ" };
  }
}

// ยกเลิกการผูก: เมนู "งานวิทยากร" หายจากหน้าผู้ฝึกสอน · ข้อมูลและประวัติการสอนของวิทยากรยังอยู่
export async function unlinkInstructorCoach(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  const id = Number(fd.get("id"));
  try {
    const i = await prisma.instructor.update({ where: { id }, data: { coachId: null } });
    await audit(admin.email, "INSTRUCTOR_UPDATE", { summary: `ยกเลิกการผูกวิทยากร ${i.name} กับประวัติผู้ฝึกสอน` });
  } catch (e) {
    return fail(e);
  }
  revalidateInstructors(id);
  return { ok: true };
}

// ---------- บัญชีวิทยากร (role INSTRUCTOR · เข้าที่ /instructor/login) ----------

function randomPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  return Array.from(crypto.randomBytes(10), (b) => chars[b % chars.length]).join("");
}

export type AccountResult = { ok: true; email: string; password: string } | { ok: false; error: string };

// สร้างบัญชี หรือตั้งรหัสผ่านใหม่ — คืนรหัสผ่านให้แอดมินคัดลอกไปส่งให้วิทยากร (แสดงครั้งเดียว)
export async function issueInstructorAccount(instructorId: number, emailInput: string): Promise<AccountResult> {
  const admin = await requireCoachManager();
  try {
    const instructor = await prisma.instructor.findUnique({ where: { id: instructorId }, include: { user: true } });
    if (!instructor) throw new Error("ไม่พบวิทยากร");
    const password = randomPassword();
    const passwordHash = await hashPassword(password);
    if (instructor.user) {
      await prisma.systemUser.update({ where: { id: instructor.user.id }, data: { passwordHash, isActive: true } });
      await prisma.session.deleteMany({ where: { userId: instructor.user.id } });
      await audit(admin.email, "INSTRUCTOR_ACCOUNT", { summary: `ตั้งรหัสผ่านใหม่ให้วิทยากร ${instructor.name}` });
      revalidateInstructors(instructorId);
      return { ok: true, email: instructor.user.email, password };
    }
    const email = emailInput.trim().toLowerCase() || instructor.email || "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("กรุณากรอกอีเมลที่ใช้เข้าสู่ระบบให้ถูกต้อง");
    if (await prisma.systemUser.findUnique({ where: { email_role: { email, role: "INSTRUCTOR" } } })) throw new Error("อีเมลนี้มีบัญชีวิทยากรอยู่แล้ว");
    await prisma.$transaction(async (tx) => {
      const user = await tx.systemUser.create({ data: { email, role: "INSTRUCTOR", passwordHash } });
      await tx.instructor.update({ where: { id: instructorId }, data: { userId: user.id, email: instructor.email ?? email } });
    });
    await audit(admin.email, "INSTRUCTOR_ACCOUNT", { summary: `สร้างบัญชีวิทยากร ${instructor.name} (${email})` });
    revalidateInstructors(instructorId);
    return { ok: true, email, password };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "ทำรายการไม่สำเร็จ" };
  }
}

export async function setInstructorAccountActive(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  const id = Number(fd.get("id"));
  const isActive = fd.get("active") === "1";
  try {
    const i = await prisma.instructor.findUnique({ where: { id } });
    if (!i?.userId) throw new Error("วิทยากรคนนี้ยังไม่มีบัญชี");
    await prisma.systemUser.update({ where: { id: i.userId }, data: { isActive } });
    if (!isActive) await prisma.session.deleteMany({ where: { userId: i.userId } });
    await audit(admin.email, "INSTRUCTOR_ACCOUNT", { summary: `${isActive ? "เปิด" : "ระงับ"}บัญชีวิทยากร ${i.name}` });
  } catch (e) {
    return fail(e);
  }
  revalidateInstructors(id);
  return { ok: true };
}

// ---------- จัดสรรวิทยากรให้รุ่นอบรม ----------

async function sessionTitle(sessionId: number) {
  const s = await prisma.courseSession.findUnique({ where: { id: sessionId }, include: { course: { select: { title: true } } } });
  if (!s) throw new Error("ไม่พบรุ่นอบรม");
  return { session: s, label: `${s.course.title} ${s.name}` };
}

function revalidateAllocation(sessionId: number, instructorId?: number) {
  revalidatePath(`/course-sessions/${sessionId}`);
  revalidatePath("/course-sessions");
  revalidatePath("/dashboard");
  revalidatePath("/instructor");
  revalidatePath("/me/teaching");
  revalidateInstructors(instructorId);
}

// มอบหมายวิทยากร (จากรายชื่อที่ลงชื่อสนใจ หรือเลือกเพิ่มเองโดยไม่ต้องลงชื่อ)
export async function assignInstructor(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  const sessionId = Number(fd.get("sessionId"));
  const instructorId = Number(fd.get("instructorId"));
  const role = fd.get("role") === "LEAD" ? "LEAD" : "ASSISTANT";
  try {
    if (!instructorId) throw new Error("กรุณาเลือกวิทยากร");
    const { session, label } = await sessionTitle(sessionId);
    if (session.status === "COMPLETED") throw new Error("รุ่นนี้จบแล้ว");
    const instructor = await prisma.instructor.findUnique({ where: { id: instructorId } });
    if (!instructor) throw new Error("ไม่พบวิทยากร");
    if (!instructor.isActive) throw new Error("วิทยากรคนนี้พักงานอยู่");
    const now = new Date();
    await prisma.courseSessionInstructor.upsert({
      where: { sessionId_instructorId: { sessionId, instructorId } },
      create: { sessionId, instructorId, status: "ASSIGNED", role, decidedAt: now, decidedBy: admin.email },
      update: { status: "ASSIGNED", role, decidedAt: now, decidedBy: admin.email },
    });
    await audit(admin.email, "INSTRUCTOR_ASSIGN", { summary: `มอบหมาย ${instructor.name} เป็น${ASSIGNMENT_ROLE[role]} — ${label}`, details: { sessionId, instructorId, role } });
    await tellAssigned(instructorId, label, role);
  } catch (e) {
    return fail(e);
  }
  revalidateAllocation(sessionId, instructorId);
  return { ok: true };
}

// ไม่เลือกวิทยากรที่ลงชื่อสนใจไว้ (รุ่นนี้)
export async function declineInstructor(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  const sessionId = Number(fd.get("sessionId"));
  const instructorId = Number(fd.get("instructorId"));
  try {
    const { label } = await sessionTitle(sessionId);
    const link = await prisma.courseSessionInstructor.update({
      where: { sessionId_instructorId: { sessionId, instructorId } },
      data: { status: "NOT_SELECTED", decidedAt: new Date(), decidedBy: admin.email },
      include: { instructor: { select: { name: true } } },
    });
    await audit(admin.email, "INSTRUCTOR_ASSIGN", { summary: `ไม่เลือก ${link.instructor.name} — ${label}`, details: { sessionId, instructorId } });
  } catch (e) {
    return fail(e);
  }
  revalidateAllocation(sessionId, instructorId);
  return { ok: true };
}

// ถอนการมอบหมาย / ยกเลิกการไม่เลือก: คนที่ลงชื่อสนใจเองกลับไป "รอจัดสรร" · คนที่แอดมินเพิ่มเองถูกนำออกจากรุ่น
export async function unassignInstructor(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  const sessionId = Number(fd.get("sessionId"));
  const instructorId = Number(fd.get("instructorId"));
  try {
    const { label } = await sessionTitle(sessionId);
    const link = await prisma.courseSessionInstructor.findUnique({
      where: { sessionId_instructorId: { sessionId, instructorId } },
      include: { instructor: { select: { name: true } } },
    });
    if (!link) throw new Error("ไม่พบรายการ");
    const evaluated = await prisma.instructorEvaluation.count({ where: { sessionId, instructorId } });
    if (evaluated > 0 && link.status === "ASSIGNED") throw new Error("วิทยากรคนนี้มีผลประเมินของรุ่นนี้แล้ว ถอนการมอบหมายไม่ได้");
    if (link.interestedAt) {
      await prisma.courseSessionInstructor.update({ where: { id: link.id }, data: { status: "INTERESTED", role: "ASSISTANT", decidedAt: null, decidedBy: null } });
    } else {
      await prisma.courseSessionInstructor.delete({ where: { id: link.id } });
    }
    await audit(admin.email, "INSTRUCTOR_ASSIGN", { summary: `ถอน ${link.instructor.name} ออกจากการมอบหมาย — ${label}`, details: { sessionId, instructorId } });
  } catch (e) {
    return fail(e);
  }
  revalidateAllocation(sessionId, instructorId);
  return { ok: true };
}

export async function setAssignmentRole(fd: FormData): Promise<FormResult> {
  await requireCoachManager();
  const sessionId = Number(fd.get("sessionId"));
  const instructorId = Number(fd.get("instructorId"));
  const role = fd.get("role") === "LEAD" ? "LEAD" : "ASSISTANT";
  try {
    await prisma.courseSessionInstructor.update({ where: { sessionId_instructorId: { sessionId, instructorId } }, data: { role } });
  } catch (e) {
    return fail(e);
  }
  revalidateAllocation(sessionId, instructorId);
  return { ok: true };
}

export async function setInstructorsNeeded(fd: FormData): Promise<FormResult> {
  await requireCoachManager();
  const sessionId = Number(fd.get("sessionId"));
  const raw = String(fd.get("instructorsNeeded") ?? "").trim();
  try {
    const n = raw ? Number(raw) : null;
    if (n != null && (!Number.isInteger(n) || n < 1 || n > 30)) throw new Error("จำนวนวิทยากรต้องเป็น 1-30 คน");
    await prisma.courseSession.update({ where: { id: sessionId }, data: { instructorsNeeded: n } });
  } catch (e) {
    return fail(e);
  }
  revalidateAllocation(sessionId);
  return { ok: true };
}

// ---------- เจ้าหน้าที่ประเมินวิทยากร ----------

// เจ้าหน้าที่/แอดมิน 1 คน ประเมินวิทยากร 1 คน ต่อรุ่น 1 แบบ (ส่งซ้ำ = แก้ไขแบบเดิม) — ประเมินได้เมื่อรุ่นเริ่มอบรมแล้ว
export async function saveStaffEvaluation(fd: FormData): Promise<FormResult> {
  const user = await requireArea("coach");
  const sessionId = Number(fd.get("sessionId"));
  const instructorId = Number(fd.get("instructorId"));
  try {
    const link = await prisma.courseSessionInstructor.findUnique({
      where: { sessionId_instructorId: { sessionId, instructorId } },
      include: { session: true, instructor: { select: { name: true } } },
    });
    if (!link || link.status !== "ASSIGNED") throw new Error("วิทยากรคนนี้ไม่ได้สอนรุ่นนี้");
    const started = link.session.startDate == null || link.session.startDate <= new Date() || sessionEnded(link.session);
    if (!started) throw new Error("ประเมินได้เมื่อรุ่นเริ่มอบรมแล้ว");
    const scores = scoresFromForm(fd);
    const comment = optional(fd, "comment");
    const existing = await prisma.instructorEvaluation.findFirst({ where: { sessionId, instructorId, source: "STAFF", evaluator: user.email } });
    if (existing) await prisma.instructorEvaluation.update({ where: { id: existing.id }, data: { ...scores, comment } });
    else await prisma.instructorEvaluation.create({ data: { sessionId, instructorId, source: "STAFF", evaluator: user.email, ...scores, comment } });
    await audit(user.email, "INSTRUCTOR_EVALUATE", { summary: `ประเมินวิทยากร ${link.instructor.name} (รุ่น #${sessionId})`, details: { sessionId, instructorId, scores } });
  } catch (e) {
    return fail(e);
  }
  revalidatePath(`/course-sessions/${sessionId}`);
  revalidateInstructors(instructorId);
  return { ok: true };
}
