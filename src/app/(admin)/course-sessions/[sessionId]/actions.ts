"use server";

import { coachName } from "@/lib/coach/name";
import { prisma } from "@/lib/prisma";
import { requireCoachManager } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { CORE_LICENSE_PROGRESSION } from "@/lib/constants";
import { getHighestCoreLevel } from "@/lib/license/rank";
import { ONE_PER_LEVEL_HINT } from "@/lib/license/guard";
import { nthCertificateNo, LIVE_APPLICATION_STATUSES } from "@/lib/course/workflow";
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

// อนุมัติ / ไม่อนุมัติ / ย้อนกลับเป็นรออนุมัติ ทีละหลายคน (ยังไม่ออกใบอนุญาต — ออกตอนยืนยันผลการอบรม)
export async function reviewApplications(
  sessionId: number,
  ids: number[],
  decision: "APPROVED" | "REJECTED" | "PENDING",
): Promise<ActionResult> {
  const admin = await requireCoachManager();
  return attempt(async () => {
    if (!["APPROVED", "REJECTED", "PENDING"].includes(decision)) throw new Error("คำสั่งไม่ถูกต้อง");
    const coachIds = (await prisma.application.findMany({ where: { id: { in: ids }, courseSessionId: sessionId }, select: { coachId: true } })).map((a) => a.coachId);
    const { count } = await prisma.application.updateMany({
      // คนที่ยืนยันผลไปแล้ว (PASSED/FAILED) เปลี่ยนจากตรงนี้ไม่ได้ ต้องยกเลิกผลก่อน
      where: { id: { in: ids }, courseSessionId: sessionId, status: { in: ["PENDING", "APPROVED", "REJECTED", "CANCELLED"] } },
      data:
        decision === "PENDING"
          ? { status: "PENDING", reviewedAt: null, reviewedBy: null }
          : { status: decision, reviewedAt: new Date(), reviewedBy: admin.email },
    });
    const label = await sessionLabel(sessionId);
    const verb = decision === "APPROVED" ? "อนุมัติเข้าอบรม" : decision === "REJECTED" ? "ไม่อนุมัติ" : "ย้อนเป็นรออนุมัติ";
    await audit(admin.email, "APPLICATION_REVIEW", { summary: `${verb} ${count} คน — ${label}`, details: { sessionId, applicationIds: ids, decision } });
    if (decision !== "PENDING") {
      await notifyCoaches(
        coachIds.map((coachId) => ({
          coachId,
          type: decision === "APPROVED" ? "APPLICATION_APPROVED" : "APPLICATION_REJECTED",
          title: decision === "APPROVED" ? `ได้รับการอนุมัติเข้าอบรม ${label}` : `ใบสมัคร ${label} ไม่ได้รับอนุมัติ`,
          body: decision === "APPROVED" ? "ดูวันและสถานที่อบรมได้ในหน้าสมัครอบรม" : "สอบถามรายละเอียดเพิ่มเติมได้ที่เจ้าหน้าที่",
          href: "/me/courses",
        })),
      );
    }
    revalidateSession(sessionId);
    return `${verb} ${count} คน`;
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
  const text = q.trim();
  if (text.length < 2) return [];
  const digits = text.replace(/\D/g, "");
  const words = text.split(/\s+/).filter(Boolean);

  const coaches = await prisma.coach.findMany({
    where: {
      OR: [
        // ชื่อ + นามสกุล (พิมพ์ "สมชาย ใจ" ได้)
        {
          AND: words.map((w) => ({
            OR: [
              { nameTh: { contains: w, mode: "insensitive" as const } },
              { surnameTh: { contains: w, mode: "insensitive" as const } },
              { nameEn: { contains: w, mode: "insensitive" as const } },
              { familyNameEn: { contains: w, mode: "insensitive" as const } },
            ],
          })),
        },
        ...(digits.length >= 4 ? [{ idNumber: { contains: digits } }] : []),
        { afcId: { contains: text, mode: "insensitive" as const } },
        { licenseRecords: { some: { certificateNo: { contains: text, mode: "insensitive" as const } } } },
      ],
    },
    take: 12,
    orderBy: [{ nameTh: "asc" }],
    include: {
      licenseRecords: { select: { licenseType: true, certificateNo: true, issueDate: true }, orderBy: { issueDate: "desc" } },
      applications: { where: { courseSessionId: sessionId }, select: { status: true } },
    },
  });

  return coaches.map((c) => ({
    id: c.id,
    name: coachName(c),
    nameEn: [c.nameEn, c.familyNameEn].filter(Boolean).join(" ") || null,
    idTail: c.idNumber ? c.idNumber.replace(/\D/g, "").slice(-4) : null,
    level: getHighestCoreLevel(c.licenseRecords),
    certificateNo: c.licenseRecords.find((r) => r.certificateNo)?.certificateNo ?? null,
    inSession: c.applications.some((a) => LIVE_APPLICATION_STATUSES.includes(a.status)),
  }));
}

// เพิ่มผู้เข้าอบรมเอง → อนุมัติเข้าอบรมทันที
export async function addParticipants(sessionId: number, coachIds: number[]): Promise<ActionResult> {
  const admin = await requireCoachManager();
  return attempt(async () => {
    // ทั้งชุดในคำสั่งเดียว (เดิม upsert ทีละคน): ใบสมัครที่มีอยู่แล้ว → อนุมัติ · ที่ยังไม่มี → สร้างใหม่
    const now = new Date();
    await prisma.$transaction([
      prisma.application.updateMany({
        where: { courseSessionId: sessionId, coachId: { in: coachIds } },
        data: { status: "APPROVED", reviewedAt: now, reviewedBy: admin.email },
      }),
      prisma.application.createMany({
        data: coachIds.map((coachId) => ({ coachId, courseSessionId: sessionId, status: "APPROVED" as const, reviewedAt: now, reviewedBy: admin.email, note: "เพิ่มโดยเจ้าหน้าที่" })),
        skipDuplicates: true,
      }),
    ]);
    const label = await sessionLabel(sessionId);
    await audit(admin.email, "APPLICATION_ADD", { summary: `เพิ่มผู้เข้าอบรม ${coachIds.length} คน — ${label}`, details: { sessionId, coachIds } });
    await notifyCoaches(coachIds.map((coachId) => ({ coachId, type: "APPLICATION_APPROVED", title: `มีรายชื่อเข้าอบรม ${label}`, href: "/me/courses" })));
    revalidateSession(sessionId, coachIds);
    return `เพิ่มผู้เข้าอบรม ${coachIds.length} คน`;
  });
}

// ยืนยันผลการอบรม: เลือกผ่าน/ไม่ผ่านรายคน (พร้อมหมายเหตุ/เหตุผล) — คนที่ผ่านได้ใบอนุญาตพร้อมเลขที่ใบประกาศเรียงต่อกัน
// ยืนยันบางคนก่อนได้ (คนที่ยังไม่เลือกยังรอผลอยู่) · ใบอนุญาตบันทึกวิทยากรหลักของรุ่นเป็นผู้สอน
export async function confirmResults(input: {
  sessionId: number;
  passedIds: number[];
  failedIds: number[];
  issueDate: string;
  expireDate: string;
  startNo: string;
  notes?: Record<number, string>;
}): Promise<ActionResult> {
  const admin = await requireCoachManager();
  return attempt(async () => {
    const session = await prisma.courseSession.findUnique({
      where: { id: input.sessionId },
      include: {
        course: true,
        applications: {
          where: { id: { in: [...input.passedIds, ...input.failedIds] }, status: "APPROVED" },
          include: { coach: { include: { licenseRecords: { select: { licenseType: true } } } } },
        },
      },
    });
    if (!session) throw new Error("ไม่พบรุ่นอบรม");
    const byId = new Map(session.applications.map((a) => [a.id, a]));
    // เรียงตามลำดับที่หน้าจอส่งมา (= ลำดับเลขที่ใบประกาศที่แสดงให้ดู)
    const passed = input.passedIds.map((id) => byId.get(id)).filter((a) => a !== undefined);
    const failed = input.failedIds.map((id) => byId.get(id)).filter((a) => a !== undefined);
    if (passed.length + failed.length === 0) throw new Error("ไม่มีผู้เข้าอบรมที่รอยืนยันผล");

    const licenseType = session.course.licenseType;
    const issueDate = input.issueDate ? new Date(input.issueDate) : null;
    const expireDate = input.expireDate ? new Date(input.expireDate) : null;
    if (licenseType && passed.length > 0) {
      if (!issueDate || Number.isNaN(issueDate.getTime())) throw new Error("กรุณาระบุวันที่ออกใบ");
      if (expireDate && expireDate <= issueDate) throw new Error("วันหมดอายุต้องหลังวันที่ออกใบ");
      if (!input.startNo.trim()) throw new Error("กรุณาระบุเลขที่ใบประกาศเริ่มต้น");
    }

    // 1 คน 1 ใบต่อ 1 ระดับ: คนที่มีใบระดับนี้อยู่แล้วออกใบใหม่ไม่ได้ (ให้ต่ออายุใบเดิมแทน หรือย้ายไปกลุ่ม "ไม่ผ่าน/ไม่ออกใบ")
    if (licenseType) {
      const holders = passed.filter((a) => a.coach.licenseRecords.some((r) => r.licenseType === licenseType));
      if (holders.length > 0) {
        throw new Error(`มีใบอนุญาตระดับนี้อยู่แล้ว ${holders.length} คน: ${holders.map((a) => coachName(a.coach)).join(", ")} — ${ONE_PER_LEVEL_HINT}`);
      }
    }

    const numbers = passed.map((_, i) => nthCertificateNo(input.startNo.trim(), i));
    if (licenseType && numbers.length > 0) {
      const taken = await prisma.licenseRecord.findMany({
        where: { certificateNo: { in: numbers } },
        select: { certificateNo: true },
      });
      if (taken.length > 0) {
        throw new Error(`เลขที่ใบประกาศซ้ำกับที่มีอยู่แล้ว: ${taken.map((t) => t.certificateNo).join(", ")} — กรุณาเปลี่ยนเลขเริ่มต้น`);
      }
    }

    const now = new Date();
    const levelIdx = licenseType ? CORE_LICENSE_PROGRESSION.indexOf(licenseType) : -1;
    const note = (id: number) => input.notes?.[id]?.trim().slice(0, 500) || null;
    // วิทยากรผู้สอนในใบอนุญาต = วิทยากรหลักของรุ่น (ไม่มี = วิทยากรคนแรกที่ได้รับมอบหมาย)
    const lead = await prisma.courseSessionInstructor.findFirst({
      where: { sessionId: session.id, status: "ASSIGNED" },
      orderBy: [{ role: "desc" }, { decidedAt: "asc" }],
      select: { instructorId: true, role: true },
    });
    const instructorId = lead?.instructorId ?? null;
    await prisma.$transaction(async (tx) => {
      for (const [i, app] of passed.entries()) {
        let licenseRecordId: number | null = null;
        if (licenseType) {
          const prevIdx = CORE_LICENSE_PROGRESSION.indexOf(getHighestCoreLevel(app.coach.licenseRecords) ?? "");
          const record = await tx.licenseRecord.create({
            data: {
              coachId: app.coachId,
              licenseType,
              recordType: "TRAINING",
              isLevelUp: prevIdx >= 0 && prevIdx < levelIdx,
              certificateNo: numbers[i],
              issueDate,
              expireDate,
              confirmedBy: admin.email,
              instructorId,
            },
          });
          licenseRecordId = record.id;
        }
        await tx.application.update({
          where: { id: app.id },
          data: { status: "PASSED", licenseRecordId, reviewedAt: now, reviewedBy: admin.email, resultNote: note(app.id) },
        });
      }
      // ไม่ผ่านที่ไม่มีหมายเหตุ → คำสั่งเดียวทั้งกลุ่ม · มีหมายเหตุ → ทีละคน (หมายเหตุต่างกัน)
      const failedPlain = failed.filter((app) => !note(app.id)).map((app) => app.id);
      if (failedPlain.length) {
        await tx.application.updateMany({ where: { id: { in: failedPlain } }, data: { status: "FAILED", reviewedAt: now, reviewedBy: admin.email, resultNote: null } });
      }
      for (const app of failed.filter((a) => note(a.id))) {
        await tx.application.update({
          where: { id: app.id },
          data: { status: "FAILED", reviewedAt: now, reviewedBy: admin.email, resultNote: note(app.id) },
        });
      }
      // ไม่มีใครรอยืนยันผลแล้ว = จบรุ่น
      const remaining = await tx.application.count({ where: { courseSessionId: session.id, status: "APPROVED" } });
      if (remaining === 0) await tx.courseSession.update({ where: { id: session.id }, data: { status: "COMPLETED" } });
    });

    const label = `${session.course.title} ${session.name}`;
    await audit(admin.email, "COURSE_RESULT", {
      summary: `ยืนยันผล ${label}: ผ่าน ${passed.length} ไม่ผ่าน ${failed.length}`,
      details: { sessionId: session.id, passed: passed.map((a, i) => ({ coachId: a.coachId, certificateNo: licenseType ? numbers[i] : null })), failed: failed.map((a) => a.coachId) },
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
      ...failed.map((a) => ({
        coachId: a.coachId,
        type: "COURSE_FAILED",
        title: `ผลการอบรม ${label}: ยังไม่ผ่าน`,
        body: [note(a.id), "สมัครรุ่นถัดไปได้เมื่อเปิดรับ"].filter(Boolean).join(" — "),
        href: "/me/courses",
      })),
    ]);
    revalidateSession(session.id, [...passed, ...failed].map((a) => a.coachId));
    revalidatePath("/me");
    return licenseType
      ? `ยืนยันผลแล้ว — ออกใบอนุญาต ${passed.length} คน${failed.length ? ` · ไม่ผ่าน ${failed.length} คน` : ""}`
      : `ยืนยันผลแล้ว — ผ่าน ${passed.length} คน${failed.length ? ` · ไม่ผ่าน ${failed.length} คน` : ""}`;
  });
}

// ยกเลิกผล (กรณีกดผิด) → ลบใบอนุญาตที่ออกจากรุ่นนี้ แล้วกลับเป็น "อนุมัติเข้าอบรม" ให้ยืนยันผลใหม่ได้
export async function undoResult(sessionId: number, applicationId: number): Promise<ActionResult> {
  const admin = await requireCoachManager();
  return attempt(async () => {
    const app = await prisma.application.findFirst({ where: { id: applicationId, courseSessionId: sessionId } });
    if (!app || !["PASSED", "FAILED"].includes(app.status)) throw new Error("ไม่พบผลการอบรมที่จะยกเลิก");
    await prisma.$transaction(async (tx) => {
      await tx.application.update({ where: { id: app.id }, data: { status: "APPROVED", licenseRecordId: null, resultNote: null } });
      if (app.licenseRecordId) await tx.licenseRecord.delete({ where: { id: app.licenseRecordId } });
      await tx.courseSession.updateMany({ where: { id: sessionId, status: "COMPLETED" }, data: { status: "CLOSED" } });
    });
    await audit(admin.email, "COURSE_RESULT_UNDO", {
      coachId: app.coachId,
      summary: `ยกเลิกผลการอบรม (${app.status === "PASSED" ? "ผ่าน" : "ไม่ผ่าน"}) — ${await sessionLabel(sessionId)}`,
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
      include: { coach: { include: { systemUser: true, _count: { select: { licenseRecords: true, employments: true } } } } },
    });
    if (!app) throw new Error("ไม่พบใบสมัคร");
    const source = app.coach;
    const target = await prisma.coach.findUnique({ where: { id: targetCoachId }, include: { systemUser: true } });
    if (!target || target.id === source.id) throw new Error("ไม่พบประวัติเดิมที่จะรวม");
    if (source._count.licenseRecords > 0 || source._count.employments > 0) {
      throw new Error("ประวัติของผู้สมัครมีข้อมูลใบอนุญาต/การทำงานอยู่แล้ว รวมอัตโนมัติไม่ได้");
    }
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
