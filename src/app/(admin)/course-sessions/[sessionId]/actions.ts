"use server";

import { coachName } from "@/lib/coach/name";
import { prisma } from "@/lib/prisma";
import { requireCoachManager } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { findCoaches } from "@/lib/coach/search";
import { needsConfirm, requestConfirmation } from "@/lib/course/confirm";
import { createLicence, leadInstructorId, prepareIssue } from "@/lib/course/issue";
import { signerChoice } from "@/lib/license/signatures";
import { getHighestCoreLevel } from "@/lib/license/rank";
import { APPLICATION_STATUS, LIVE_APPLICATION_STATUSES, RESIT_PARTS } from "@/lib/course/workflow";
import { audit } from "@/lib/audit";
import { notifyCoaches } from "@/lib/coach/notify";

async function sessionLabel(sessionId: number) {
  const s = await prisma.courseSession.findUnique({ where: { id: sessionId }, select: { name: true, course: { select: { title: true } } } });
  return s ? `${s.course.title} ${s.name}` : `รุ่น #${sessionId}`;
}

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

async function attempt(fn: () => Promise<string | void>): Promise<ActionResult> {
  try {
    const message = await fn();
    return { ok: true, ...(message ? { message } : {}) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "บันทึกไม่สำเร็จ" };
  }
}

function revalidateSession(sessionId: number, coachIds: number[] = []) {
  revalidatePath(`/course-sessions/${sessionId}`);
  revalidatePath("/course-sessions");
  revalidatePath(`/apply/${sessionId}`);
  for (const id of coachIds) revalidatePath(`/coaches/${id}`);
}

// คัดเลือก: อนุมัติ / ไม่อนุมัติ / ย้อนกลับเป็นรออนุมัติ ทีละหลายคน (ยังไม่ออกใบอนุญาต — ออกตอนยืนยันผลการอบรม)
// อนุมัติแล้วระบบส่งอีเมลให้ผู้สมัครกดยืนยันว่ามาอบรมได้ (รุ่นที่เริ่มอบรมแล้วไม่ต้องยืนยัน)
export async function reviewApplications(
  sessionId: number,
  ids: number[],
  decision: "APPROVED" | "REJECTED" | "PENDING",
): Promise<ActionResult> {
  const admin = await requireCoachManager();
  return attempt(async () => {
    if (!["APPROVED", "REJECTED", "PENDING"].includes(decision)) throw new Error("คำสั่งไม่ถูกต้อง");
    const session = await prisma.courseSession.findUnique({ where: { id: sessionId }, include: { course: { select: { title: true } } } });
    if (!session) throw new Error("ไม่พบรุ่นอบรม");
    // คนที่มีผลแล้ว (ผ่าน/ซ่อม/ตก) เปลี่ยนจากตรงนี้ไม่ได้ ต้องยกเลิกผลก่อน · คนที่สถานะเป็นแบบนั้นอยู่แล้วข้าม (ไม่ส่งอีเมลซ้ำ)
    const apps = await prisma.application.findMany({
      where: { id: { in: ids }, courseSessionId: sessionId, status: { in: ["PENDING", "APPROVED", "REJECTED", "CANCELLED"].filter((x) => x !== decision) } },
      select: { id: true, coachId: true },
    });
    const count = apps.length;
    const noConfirm = { confirmStatus: null, confirmToken: null, confirmRequestedAt: null, confirmDeadline: null, confirmedAt: null };
    await prisma.application.updateMany({
      where: { id: { in: apps.map((x) => x.id) } },
      data: { ...(decision === "PENDING" ? { reviewedAt: null, reviewedBy: null } : { reviewedAt: new Date(), reviewedBy: admin.email }), status: decision, ...noConfirm },
    });
    const label = `${session.course.title} ${session.name}`;
    const verb = decision === "APPROVED" ? "อนุมัติเข้าอบรม" : decision === "REJECTED" ? "ไม่อนุมัติ" : "ย้อนเป็นรออนุมัติ";
    await audit(admin.email, "APPLICATION_REVIEW", { summary: `${verb} ${count} คน — ${label}`, details: { sessionId, applicationIds: apps.map((x) => x.id), decision } });
    const ask = decision === "APPROVED" && needsConfirm(session);
    if (ask) await requestConfirmation(apps, session);
    else if (decision !== "PENDING") {
      await notifyCoaches(
        apps.map(({ coachId }) => ({
          coachId,
          type: decision === "APPROVED" ? "APPLICATION_APPROVED" : "APPLICATION_REJECTED",
          title: decision === "APPROVED" ? `ได้รับการอนุมัติเข้าอบรม ${label}` : `ใบสมัคร ${label} ไม่ได้รับอนุมัติ`,
          body: decision === "APPROVED" ? "ดูวันและสถานที่อบรมได้ในหน้าสมัครอบรม" : "สอบถามรายละเอียดเพิ่มเติมได้ที่เจ้าหน้าที่",
          href: "/me/courses",
        })),
      );
    }
    revalidateSession(sessionId);
    return `${verb} ${count} คน${ask && count ? " — ส่งแจ้งเตือนให้ยืนยันเข้าร่วมแล้ว" : ""}`;
  });
}

// ส่งอีเมลขอยืนยันอีกครั้ง (คนที่ยังไม่ตอบ) — ลิงก์เดิมใช้ไม่ได้แล้ว ใช้ลิงก์ในอีเมลฉบับใหม่
export async function resendConfirmation(sessionId: number, ids: number[]): Promise<ActionResult> {
  const admin = await requireCoachManager();
  return attempt(async () => {
    const session = await prisma.courseSession.findUnique({ where: { id: sessionId }, include: { course: { select: { title: true } } } });
    if (!session) throw new Error("ไม่พบรุ่นอบรม");
    if (!needsConfirm(session)) throw new Error("รุ่นนี้เริ่มอบรมแล้ว ไม่ต้องยืนยันเข้าร่วม");
    const apps = await prisma.application.findMany({
      where: { id: { in: ids }, courseSessionId: sessionId, status: "APPROVED", OR: [{ confirmStatus: null }, { confirmStatus: "PENDING" }] },
      select: { id: true, coachId: true },
    });
    if (apps.length === 0) throw new Error("ไม่มีคนที่รอยืนยัน");
    await requestConfirmation(apps, session);
    await audit(admin.email, "APPLICATION_CONFIRM", { summary: `ส่งคำขอยืนยันเข้าร่วมอีกครั้ง ${apps.length} คน — ${session.course.title} ${session.name}` });
    revalidateSession(sessionId);
    return `ส่งคำขอยืนยันอีกครั้ง ${apps.length} คน`;
  });
}

// เจ้าหน้าที่บันทึกแทน (เช่น โทรถามแล้ว) — มาไม่ได้ = คืนที่นั่ง
export async function setConfirmation(sessionId: number, applicationId: number, answer: "CONFIRMED" | "DECLINED"): Promise<ActionResult> {
  const admin = await requireCoachManager();
  return attempt(async () => {
    if (!["CONFIRMED", "DECLINED"].includes(answer)) throw new Error("คำสั่งไม่ถูกต้อง");
    const app = await prisma.application.findFirst({ where: { id: applicationId, courseSessionId: sessionId, status: "APPROVED" }, include: { coach: true } });
    if (!app) throw new Error("ไม่พบผู้ที่รอยืนยัน");
    await prisma.application.update({ where: { id: app.id }, data: { confirmStatus: answer, confirmedAt: new Date(), ...(answer === "DECLINED" ? { status: "CANCELLED" } : {}) } });
    const what = answer === "CONFIRMED" ? "ยืนยันเข้าร่วม" : "มาไม่ได้";
    await audit(admin.email, "APPLICATION_CONFIRM", { coachId: app.coachId, summary: `บันทึกแทน ${coachName(app.coach)}: ${what} — ${await sessionLabel(sessionId)}` });
    revalidateSession(sessionId);
    return `บันทึกแล้ว: ${coachName(app.coach)} ${what}`;
  });
}

// ลายเซ็นบนใบประกาศของรุ่นนี้ (แต่ละช่องเลือกได้ · "auto" = ตามวันที่ออกใบ)
export async function saveSessionSigners(fd: FormData): Promise<ActionResult> {
  const admin = await requireCoachManager();
  return attempt(async () => {
    const sessionId = Number(fd.get("sessionId"));
    const choice = signerChoice(Object.fromEntries([1, 2, 3].map((slot) => [slot, String(fd.get(`slot${slot}`) ?? "")])));
    const picked = Object.values(choice);
    if (new Set(picked).size !== picked.length) throw new Error("เลือกลายเซ็นเดียวกันซ้ำหลายช่อง");
    const empty = picked.length === 0;
    await prisma.courseSession.update({ where: { id: sessionId }, data: { signers: empty ? Prisma.DbNull : (choice as Prisma.InputJsonObject) } });
    await audit(admin.email, "SIGNATURE_UPDATE", { summary: `เลือกลายเซ็นใบประกาศของ ${await sessionLabel(sessionId)}`, details: { sessionId, choice } });
    revalidateSession(sessionId);
  });
}

export type CoachSearchRow = {
  id: number;
  name: string;
  nameEn: string | null;
  idTail: string | null;
  level: string | null;
  certificateNo: string | null;
  inSession: boolean;
};

// ค้นหาผู้ฝึกสอนในระบบเพื่อเพิ่มเป็นผู้เข้าอบรมเอง (คนที่ไม่ได้สมัครออนไลน์ / walk-in)
export async function searchCoaches(sessionId: number, q: string): Promise<CoachSearchRow[]> {
  await requireCoachManager();
  const coaches = await findCoaches(q);
  return coaches.map((c) => ({
    id: c.id,
    name: coachName(c),
    nameEn: [c.nameEn, c.familyNameEn].filter(Boolean).join(" ") || null,
    idTail: c.idNumber ? c.idNumber.replace(/\D/g, "").slice(-4) : null,
    level: getHighestCoreLevel(c.licenseRecords),
    certificateNo: c.licenseRecords.find((r) => r.certificateNo)?.certificateNo ?? null,
    inSession: c.applications.some((a) => a.courseSessionId === sessionId && LIVE_APPLICATION_STATUSES.includes(a.status)),
  }));
}

// เพิ่มผู้เข้าอบรมเอง → อนุมัติเข้าอบรมทันที
export async function addParticipants(sessionId: number, coachIds: number[]): Promise<ActionResult> {
  const admin = await requireCoachManager();
  return attempt(async () => {
    const session = await prisma.courseSession.findUnique({ where: { id: sessionId }, include: { course: { select: { title: true } } } });
    if (!session) throw new Error("ไม่พบรุ่นอบรม");
    // ใบสมัครที่มีอยู่แล้วแต่ยังไม่มีผล → อนุมัติ · ที่ยังไม่มี → สร้างใหม่ (คนที่มีผลแล้วไม่ถูกแก้)
    const now = new Date();
    const review = { status: "APPROVED", reviewedAt: now, reviewedBy: admin.email };
    await prisma.$transaction([
      prisma.application.updateMany({ where: { courseSessionId: sessionId, coachId: { in: coachIds }, status: { in: ["PENDING", "REJECTED", "CANCELLED"] } }, data: { ...review, confirmStatus: null } }),
      prisma.application.createMany({ data: coachIds.map((coachId) => ({ coachId, courseSessionId: sessionId, ...review, note: "เพิ่มโดยเจ้าหน้าที่" })), skipDuplicates: true }),
    ]);
    const label = `${session.course.title} ${session.name}`;
    await audit(admin.email, "APPLICATION_ADD", { summary: `เพิ่มผู้เข้าอบรม ${coachIds.length} คน — ${label}`, details: { sessionId, coachIds } });
    if (needsConfirm(session)) {
      await requestConfirmation(await prisma.application.findMany({ where: { courseSessionId: sessionId, coachId: { in: coachIds }, status: "APPROVED", confirmStatus: null }, select: { id: true, coachId: true } }), session);
    } else {
      await notifyCoaches(coachIds.map((coachId) => ({ coachId, type: "APPLICATION_APPROVED", title: `มีรายชื่อเข้าอบรม ${label}`, href: "/me/courses" })));
    }
    revalidateSession(sessionId, coachIds);
    return `เพิ่มผู้เข้าอบรม ${coachIds.length} คน`;
  });
}

// ยืนยันผลการอบรมรายคน: ผ่าน = ได้ใบอนุญาตพร้อมเลขที่ใบประกาศเรียงต่อกัน · โปร (ไม่ผ่านข้อเขียน) / เฟรม (ไม่ผ่านปฏิบัติ) = รอสอบซ่อม · ตก = เรียนใหม่
// ยืนยันบางคนก่อนได้ (คนที่ยังไม่เลือกยังรอผลอยู่) · ใบอนุญาตบันทึกวิทยากรหลักของรุ่นเป็นผู้สอน
export async function confirmResults(input: {
  sessionId: number;
  passedIds: number[];
  writtenIds: number[];
  practicalIds: number[];
  failedIds: number[];
  issueDate: string;
  expireDate: string;
  startNo: string;
  notes?: Record<number, string>;
}): Promise<ActionResult> {
  const admin = await requireCoachManager();
  return attempt(async () => {
    const ids = [...input.passedIds, ...input.writtenIds, ...input.practicalIds, ...input.failedIds];
    if (new Set(ids).size !== ids.length) throw new Error("มีคนที่ถูกเลือกผลซ้ำ");
    const session = await prisma.courseSession.findUnique({
      where: { id: input.sessionId },
      include: {
        course: true,
        applications: { where: { id: { in: ids }, status: "APPROVED" }, include: { coach: { include: { licenseRecords: { select: { licenseType: true } } } } } },
      },
    });
    if (!session) throw new Error("ไม่พบรุ่นอบรม");
    const byId = new Map(session.applications.map((a) => [a.id, a]));
    // เรียงตามลำดับที่หน้าจอส่งมา (= ลำดับเลขที่ใบประกาศที่แสดงให้ดู)
    const pick = (list: number[]) => list.map((id) => byId.get(id)).filter((a) => a !== undefined);
    const passed = pick(input.passedIds);
    const rest = [
      ...pick(input.writtenIds).map((app) => ({ app, status: "RESIT", resitPart: "WRITTEN" as string | null })),
      ...pick(input.practicalIds).map((app) => ({ app, status: "RESIT", resitPart: "PRACTICAL" as string | null })),
      ...pick(input.failedIds).map((app) => ({ app, status: "FAILED", resitPart: null as string | null })),
    ];
    if (passed.length + rest.length === 0) throw new Error("ไม่มีผู้เข้าอบรมที่รอยืนยันผล");

    const licenseType = session.course.licenseType;
    const issueDate = input.issueDate ? new Date(input.issueDate) : null;
    const expireDate = input.expireDate ? new Date(input.expireDate) : null;
    const numbers = licenseType ? await prepareIssue(passed, licenseType, issueDate, expireDate, input.startNo) : [];

    const now = new Date();
    const note = (id: number) => input.notes?.[id]?.trim().slice(0, 500) || null;
    const instructorId = await leadInstructorId(session.id);
    await prisma.$transaction(async (tx) => {
      for (const [i, app] of passed.entries()) {
        const licenseRecordId = licenseType
          ? await createLicence(tx, app, { licenseType, certificateNo: numbers[i], issueDate: issueDate!, expireDate, confirmedBy: admin.email, instructorId })
          : null;
        await tx.application.update({
          where: { id: app.id },
          data: { status: "PASSED", licenseRecordId, resitPart: null, reviewedAt: now, reviewedBy: admin.email, resultNote: note(app.id) },
        });
      }
      for (const { app, status, resitPart } of rest) {
        await tx.application.update({ where: { id: app.id }, data: { status, resitPart, reviewedAt: now, reviewedBy: admin.email, resultNote: note(app.id) } });
      }
      // ไม่มีใครรอยืนยันผลแล้ว = จบรุ่น (คนที่รอสอบซ่อมไปต่อที่หน้า "สอบซ่อม")
      const remaining = await tx.application.count({ where: { courseSessionId: session.id, status: "APPROVED" } });
      if (remaining === 0) await tx.courseSession.update({ where: { id: session.id }, data: { status: "COMPLETED" } });
    });

    const resit = rest.filter((x) => x.status === "RESIT");
    const failed = rest.filter((x) => x.status === "FAILED");
    const label = `${session.course.title} ${session.name}`;
    await audit(admin.email, "COURSE_RESULT", {
      summary: `ยืนยันผล ${label}: ผ่าน ${passed.length} · สอบซ่อม ${resit.length} · ตก ${failed.length}`,
      details: {
        sessionId: session.id,
        passed: passed.map((a, i) => ({ coachId: a.coachId, certificateNo: licenseType ? numbers[i] : null })),
        resit: resit.map((x) => ({ coachId: x.app.coachId, part: x.resitPart })),
        failed: failed.map((x) => x.app.coachId),
      },
    });
    await notifyCoaches([
      ...passed.map((a) => ({
        coachId: a.coachId,
        type: "COURSE_PASSED",
        title: `ผ่านการอบรม ${label}`,
        body: licenseType
          ? `ได้รับใบอนุญาตระดับ ${licenseType} — ดาวน์โหลด Diploma / Licence ได้ในหน้าใบอนุญาตของฉัน · ช่วยประเมินวิทยากรได้ที่หน้าสมัครอบรม`
          : "ช่วยประเมินวิทยากรได้ที่หน้าสมัครอบรม",
        href: "/me",
      })),
      ...resit.map(({ app, resitPart }) => ({
        coachId: app.coachId,
        type: "COURSE_RESIT",
        title: `ผลการอบรม ${label}: ${RESIT_PARTS[resitPart!].label} — รอสอบซ่อม`,
        body: [note(app.id), "ไม่ต้องเรียนใหม่ เจ้าหน้าที่จะแจ้งวันสอบซ่อมทางอีเมลและในระบบ"].filter(Boolean).join(" — "),
        href: "/me/courses",
      })),
      ...failed.map(({ app }) => ({
        coachId: app.coachId,
        type: "COURSE_FAILED",
        title: `ผลการอบรม ${label}: ไม่ผ่าน`,
        body: [note(app.id), "ต้องเรียนใหม่ — สมัครรุ่นถัดไปได้เมื่อเปิดรับ"].filter(Boolean).join(" — "),
        href: "/me/courses",
      })),
    ]);
    revalidateSession(session.id, [...passed, ...rest.map((x) => x.app)].map((a) => a.coachId));
    revalidatePath("/course-sessions/resits");
    revalidatePath("/me");
    return [
      licenseType ? `ยืนยันผลแล้ว — ออกใบอนุญาต ${passed.length} คน` : `ยืนยันผลแล้ว — ผ่าน ${passed.length} คน`,
      resit.length ? `รอสอบซ่อม ${resit.length} คน` : null,
      failed.length ? `ตก ${failed.length} คน` : null,
    ]
      .filter(Boolean)
      .join(" · ");
  });
}

// ยกเลิกผล (กรณีกดผิด) → ลบใบอนุญาตที่ออกจากรุ่นนี้ แล้วกลับเป็น "อนุมัติเข้าอบรม" ให้ยืนยันผลใหม่ได้
export async function undoResult(sessionId: number, applicationId: number): Promise<ActionResult> {
  const admin = await requireCoachManager();
  return attempt(async () => {
    const app = await prisma.application.findFirst({ where: { id: applicationId, courseSessionId: sessionId } });
    if (!app || !["PASSED", "FAILED", "RESIT"].includes(app.status)) throw new Error("ไม่พบผลการอบรมที่จะยกเลิก");
    await prisma.$transaction(async (tx) => {
      await tx.application.update({ where: { id: app.id }, data: { status: "APPROVED", licenseRecordId: null, resultNote: null, resitPart: null } });
      // ผลสอบซ่อมที่ผูกกับผลเดิมถูกยกเลิกไปด้วย
      await tx.resitEntry.deleteMany({ where: { applicationId: app.id } });
      if (app.licenseRecordId) await tx.licenseRecord.delete({ where: { id: app.licenseRecordId } });
      await tx.courseSession.updateMany({ where: { id: sessionId, status: "COMPLETED" }, data: { status: "CLOSED" } });
    });
    await audit(admin.email, "COURSE_RESULT_UNDO", {
      coachId: app.coachId,
      summary: `ยกเลิกผลการอบรม (${APPLICATION_STATUS[app.status].label}) — ${await sessionLabel(sessionId)}`,
      details: { sessionId, applicationId, licenseRecordId: app.licenseRecordId },
    });
    revalidateSession(sessionId, [app.coachId]);
    revalidatePath("/me");
    return "ยกเลิกผลแล้ว — กลับไปรอยืนยันผล";
  });
}

// ผู้สมัครใหม่ที่ระบบไม่พบเลขบัตร แต่จริงๆ มีประวัติเดิมอยู่แล้ว (ประวัติเก่าไม่มีเลขบัตร) → รวมเป็นคนเดียวกัน
// ย้ายบัญชี + ใบสมัคร + ข้อมูลที่กรอกใหม่ ไปไว้ที่ประวัติเดิม (ใบอนุญาตเดิมยังอยู่ครบ) แล้วลบประวัติที่สร้างใหม่
export async function mergeIntoExistingCoach(
  sessionId: number,
  applicationId: number,
  targetCoachId: number,
): Promise<ActionResult> {
  const admin = await requireCoachManager();
  return attempt(async () => {
    const app = await prisma.application.findFirst({
      where: { id: applicationId, courseSessionId: sessionId },
      include: { coach: { include: { systemUser: true, instructor: { select: { id: true } }, _count: { select: { licenseRecords: true, employments: true } } } } },
    });
    if (!app) throw new Error("ไม่พบใบสมัคร");
    const source = app.coach;
    const target = await prisma.coach.findUnique({ where: { id: targetCoachId }, include: { systemUser: true } });
    if (!target || target.id === source.id) throw new Error("ไม่พบประวัติเดิมที่จะรวม");
    if (source._count.licenseRecords > 0 || source._count.employments > 0) {
      throw new Error("ประวัติของผู้สมัครมีข้อมูลใบอนุญาต/การทำงานอยู่แล้ว รวมอัตโนมัติไม่ได้");
    }
    if (source.instructor) throw new Error("ผู้สมัครถูกตั้งเป็นวิทยากรอยู่ — ยกเลิกการผูกวิทยากรก่อน");
    if (target.systemUser && source.systemUser) throw new Error("ประวัติเดิมมีบัญชีเข้าสู่ระบบอยู่แล้ว");

    await prisma.$transaction(async (tx) => {
      // ใบสมัครอื่นของผู้สมัคร (ถ้ามี) ย้ายตามไปด้วย — ข้ามรุ่นที่ประวัติเดิมสมัครไว้แล้ว
      const targetSessions = new Set(
        (await tx.application.findMany({ where: { coachId: target.id }, select: { courseSessionId: true } })).map(
          (a) => a.courseSessionId,
        ),
      );
      await tx.application.deleteMany({ where: { coachId: source.id, courseSessionId: { in: [...targetSessions] } } });
      await tx.application.updateMany({ where: { coachId: source.id }, data: { coachId: target.id } });
      if (source.systemUser) {
        await tx.systemUser.update({ where: { id: source.systemUser.id }, data: { coachId: null } });
      }
      await tx.coach.delete({ where: { id: source.id } });
      await tx.coach.update({
        where: { id: target.id },
        data: {
          idNumber: target.idNumber ?? source.idNumber,
          dob: target.dob ?? source.dob,
          gender: target.gender ?? source.gender,
          nameEn: target.nameEn ?? source.nameEn,
          familyNameEn: target.familyNameEn ?? source.familyNameEn,
          nationalityCode: target.nationalityCode ?? source.nationalityCode,
          // ช่องทางติดต่อ/รูป ใช้ของใหม่ที่ผู้สมัครเพิ่งกรอก
          telNo: source.telNo ?? target.telNo,
          email: source.email ?? target.email,
          photoUrl: source.photoUrl ?? target.photoUrl,
        },
      });
      if (source.systemUser) {
        await tx.systemUser.update({ where: { id: source.systemUser.id }, data: { coachId: target.id } });
      }
    });
    await audit(admin.email, "COACH_MERGE", { coachId: target.id, summary: `รวมประวัติผู้สมัคร #${source.id} เข้ากับประวัติเดิม`, details: { removed: source } });
    revalidateSession(sessionId, [target.id]);
    return `รวมกับประวัติเดิมของ ${coachName(target)} แล้ว`;
  });
}
