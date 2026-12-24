import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "../prisma";
import { notifyCoaches } from "../coach/notify";
import { confirmPath, needsConfirm, newConfirmToken } from "./confirm";
import { sessionEnded } from "./instructors";
import { examName } from "./workflow";

// สอบซ่อม: ผู้ที่ไม่ผ่านข้อเขียน (โปร) หรือปฏิบัติ (เฟรม) ไปสอบเฉพาะส่วนนั้นร่วมกับรุ่นถัดไปของหลักสูตรเดียวกัน (ไม่เปิดรอบแยก)
// ผู้ฝึกสอนขอไปสอบกับรุ่นที่สนใจ → แอดมินอนุมัติ · หรือแอดมินส่งชื่อไปเอง → ผู้สอบยืนยันว่ามาได้ → ผ่าน = ออกใบอนุญาต · ไม่ผ่าน = ซ่อมอีก หรือเรียนใหม่

// อนุมัติแล้ว รอสอบ/รอผล
export const ACTIVE_ENTRY = { result: "PENDING", approval: "APPROVED", confirmStatus: { not: "DECLINED" } } satisfies Prisma.ResitEntryWhereInput;
// มีรุ่นที่จะไปสอบแล้ว (รวมที่ยังรออนุมัติ)
export const OPEN_ENTRY = { result: "PENDING", approval: { in: ["REQUESTED", "APPROVED"] }, confirmStatus: { not: "DECLINED" } } satisfies Prisma.ResitEntryWhereInput;
export const REQUESTED_ENTRY = { ...OPEN_ENTRY, approval: "REQUESTED" } satisfies Prisma.ResitEntryWhereInput;
// ยังไม่มีรุ่นที่จะไปสอบ (คนที่ตอบว่ามาไม่ได้ หรือไม่ได้รับอนุมัติ กลับมาอยู่ตรงนี้)
export const WAITING_RESIT = { status: "RESIT", resits: { none: OPEN_ENTRY } } satisfies Prisma.ApplicationWhereInput;

// รุ่นที่ไปสอบร่วมได้: หลักสูตรเดียวกันและยังอบรมไม่จบ · upcoming = ยังไม่เริ่มอบรม (ใช้กับคำขอของผู้ฝึกสอน)
export async function resitHosts(courseIds: number[], { upcoming = false, now = new Date() } = {}) {
  if (courseIds.length === 0) return [];
  return prisma.courseSession.findMany({
    where: {
      courseId: { in: courseIds },
      status: { not: "COMPLETED" },
      AND: [{ OR: [{ endDate: null }, { endDate: { gte: now } }] }, ...(upcoming ? [{ OR: [{ startDate: null }, { startDate: { gt: now } }] }] : [])],
    },
    orderBy: [{ startDate: "asc" }, { id: "asc" }],
    select: { id: true, courseId: true, name: true, venue: true, startDate: true, endDate: true, course: { select: { title: true, licenseType: true } } },
  });
}
export type ResitHost = Awaited<ReturnType<typeof resitHosts>>[number];

// รุ่นที่คนนี้เลือกได้ — ไม่รวมรุ่นเดิมของตัวเอง และรุ่นที่สอบไปแล้วหรือไม่ได้รับอนุมัติ
export function hostsFor(app: { courseSessionId: number; courseSession: { courseId: number }; resits: { courseSessionId: number; result: string; approval: string }[] }, hosts: ResitHost[]) {
  const used = new Set(app.resits.filter((e) => e.result !== "PENDING" || e.approval === "REJECTED").map((e) => e.courseSessionId));
  return hosts.filter((h) => h.courseId === app.courseSession.courseId && h.id !== app.courseSessionId && !used.has(h.id));
}

export async function waitingForResit(courseId?: number) {
  return prisma.application.findMany({
    where: { ...WAITING_RESIT, ...(courseId ? { courseSession: { courseId } } : {}) },
    orderBy: [{ reviewedAt: "asc" }, { id: "asc" }],
    include: {
      coach: { select: { id: true, nameTh: true, surnameTh: true, nameEn: true, familyNameEn: true } },
      courseSession: { select: { id: true, name: true, courseId: true, course: { select: { title: true, licenseType: true } } } },
      resits: { select: { courseSessionId: true, result: true, approval: true } },
    },
  });
}

// งานสอบซ่อมที่แอดมินต้องทำ: คำขอรออนุมัติ · รอบันทึกผล · คนที่ยังไม่มีรุ่นทั้งที่มีรุ่นให้ไปสอบแล้ว (ยังไม่มีรุ่นถัดไป = ไม่ใช่งานค้าง)
export async function resitTodos(now = new Date()) {
  const [requests, toGrade, waiting] = await Promise.all([
    prisma.resitEntry.count({ where: REQUESTED_ENTRY }),
    prisma.resitEntry.count({ where: { ...ACTIVE_ENTRY, courseSession: { endDate: { lt: now } } } }),
    waitingForResit(),
  ]);
  const hosts = await resitHosts([...new Set(waiting.map((a) => a.courseSession.courseId))], { now });
  return { requests, toGrade, placeable: waiting.filter((a) => hostsFor(a, hosts).length > 0).length };
}

export async function resitTodoCount(now = new Date()) {
  const { requests, toGrade, placeable } = await resitTodos(now);
  return requests + toGrade + placeable;
}

// คนที่มาสอบซ่อมร่วมกับรุ่นนี้
export async function sessionResits(sessionId: number) {
  return prisma.resitEntry.findMany({ where: { courseSessionId: sessionId }, orderBy: { id: "asc" }, include: entryInclude });
}
export const entryInclude = {
  application: {
    include: {
      coach: { include: { systemUser: { select: { email: true } } } },
      licenseRecord: { select: { certificateNo: true } },
      courseSession: { include: { course: true } },
    },
  },
} satisfies Prisma.ResitEntryInclude;
export type ResitEntryRow = Prisma.ResitEntryGetPayload<{ include: typeof entryInclude }>;

// ให้คนรอสอบซ่อมไปสอบร่วมกับรุ่นนี้ — by = อีเมลแอดมิน (อนุมัติในตัว) หรือ coachId = ผู้ฝึกสอนขอเอง (รอแอดมิน)
export async function joinSession(sessionId: number, applicationIds: number[], who: { by: string; message: string | null } | { coachId: number }) {
  const now = new Date();
  const host = await prisma.courseSession.findUnique({ where: { id: sessionId }, include: { course: { select: { title: true } } } });
  if (!host || sessionEnded(host, now)) throw new Error("รุ่นนี้จบแล้วหรือไม่มีอยู่ กรุณาเลือกรุ่นอื่น");
  const staff = "by" in who;
  const upcoming = needsConfirm(host, now);
  if (!staff && !upcoming) throw new Error("รุ่นนี้เริ่มอบรมแล้ว กรุณาเลือกรุ่นอื่น");

  const tokens = await prisma.$transaction(async (tx) => {
    // จับแถวใบสมัครไว้ก่อน แล้วค่อยตรวจ — กดพร้อมกันสองที่ คนเดียวต้องไม่ถูกส่งไปสองรุ่น
    await tx.application.updateMany({ where: { id: { in: applicationIds }, status: "RESIT" }, data: { status: "RESIT" } });
    const apps = await tx.application.findMany({
      where: { AND: [WAITING_RESIT, { id: { in: applicationIds }, ...(staff ? {} : { coachId: who.coachId }) }] },
      include: { courseSession: { select: { courseId: true } }, resits: { where: { courseSessionId: sessionId } } },
    });
    if (apps.length !== applicationIds.length) throw new Error("มีคนที่มีรุ่นให้ไปสอบแล้ว หรือไม่ได้รอสอบซ่อม กรุณาโหลดหน้าใหม่");
    for (const a of apps) {
      if (a.courseSession.courseId !== host.courseId) throw new Error("ต้องเป็นรุ่นของหลักสูตรเดียวกันเท่านั้น");
      if (a.courseSessionId === sessionId) throw new Error("มีคนที่มาจากรุ่นนี้เอง กรุณาเลือกรุ่นถัดไป");
      if (a.resits.some((e) => e.result !== "PENDING")) throw new Error("มีคนที่สอบซ่อมกับรุ่นนี้ไปแล้ว กรุณาเลือกรุ่นอื่น");
      if (!staff && a.resits.some((e) => e.approval === "REJECTED")) throw new Error("เจ้าหน้าที่ไม่อนุมัติรุ่นนี้ กรุณาเลือกรุ่นอื่น");
    }
    const out: string[] = [];
    for (const a of apps) {
      const data = {
        part: a.resitPart ?? "WRITTEN",
        confirmToken: newConfirmToken(),
        createdAt: now,
        ...(staff
          ? { approval: "APPROVED", message: who.message, reviewedAt: now, reviewedBy: who.by, confirmStatus: upcoming ? "PENDING" : "CONFIRMED", confirmedAt: upcoming ? null : now }
          : { approval: "REQUESTED", message: null, reviewedAt: null, reviewedBy: null, confirmStatus: "PENDING", confirmedAt: null }),
      };
      await tx.resitEntry.upsert({
        where: { courseSessionId_applicationId: { courseSessionId: sessionId, applicationId: a.id } },
        create: { courseSessionId: sessionId, applicationId: a.id, ...data },
        update: data,
      });
      out.push(data.confirmToken);
    }
    return out;
  });
  if (staff) await tellResit({ confirmToken: { in: tokens } }, upcoming ? "ASK" : "APPROVED");
  return { label: `${host.course.title} ${host.name}`, asked: staff && upcoming };
}

const day = (d: Date) => d.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "long", year: "numeric" });
export const sessionDates = (s: { startDate: Date | null; endDate: Date | null }) => [s.startDate, s.endDate].filter((d) => d !== null).map(day).join(" – ") || null;

// แจ้งผู้สอบทางอีเมล + ในระบบ: ASK = ขอให้ยืนยันว่ามาได้ · APPROVED = คำขอได้รับอนุมัติแล้ว
export async function tellResit(where: Prisma.ResitEntryWhereInput, kind: "ASK" | "APPROVED") {
  const entries = await prisma.resitEntry.findMany({ where, include: { application: { select: { coachId: true } }, courseSession: { include: { course: { select: { title: true } } } } } });
  await notifyCoaches(
    entries.map((e) => {
      const s = e.courseSession;
      const label = `${s.course.title} ${s.name}`;
      return {
        coachId: e.application.coachId,
        type: "COURSE_RESIT",
        title: kind === "ASK" ? `สอบซ่อมร่วมกับ ${label} — กรุณายืนยันว่ามาได้` : `อนุมัติให้สอบซ่อมร่วมกับ ${label}`,
        body: [examName(e.part), sessionDates(s) && `อบรม ${sessionDates(s)}`, s.venue && `สถานที่ ${s.venue}`, e.message].filter(Boolean).join(" · "),
        href: confirmPath(e.confirmToken),
      };
    }),
  );
}

// เปิดรุ่นใหม่ → บอกคนที่รอสอบซ่อมหลักสูตรเดียวกันว่าขอไปสอบร่วมได้
export async function tellWaitingResits(session: { courseId: number; name: string; startDate: Date | null; endDate: Date | null; venue: string | null; course: { title: string } }) {
  const waiting = await waitingForResit(session.courseId);
  await notifyCoaches(
    waiting.map((a) => ({
      coachId: a.coachId,
      type: "COURSE_RESIT",
      title: `เปิดรุ่นใหม่ ${session.course.title} ${session.name} — ขอสอบซ่อมร่วมกับรุ่นนี้ได้`,
      body: [sessionDates(session) && `อบรม ${sessionDates(session)}`, session.venue && `สถานที่ ${session.venue}`, "กดขอสอบซ่อมในหน้าการอบรม แล้วรอเจ้าหน้าที่อนุมัติ"].filter(Boolean).join(" · "),
      href: "/me/courses",
    })),
  );
}

// ไม่มีใครรอผลแล้ว (ทั้งผู้เข้าอบรมและคนที่มาสอบซ่อม) = จบรุ่น
export async function closeIfFinished(tx: Prisma.TransactionClient, sessionId: number) {
  const [session, left, guests, decided] = await Promise.all([
    tx.courseSession.findUniqueOrThrow({ where: { id: sessionId } }),
    tx.application.count({ where: { courseSessionId: sessionId, status: "APPROVED" } }),
    tx.resitEntry.count({ where: { courseSessionId: sessionId, ...OPEN_ENTRY } }),
    tx.application.count({ where: { courseSessionId: sessionId, status: { in: ["PASSED", "RESIT", "FAILED"] } } }),
  ]);
  if (left === 0 && guests === 0 && (decided > 0 || sessionEnded(session))) await tx.courseSession.update({ where: { id: sessionId }, data: { status: "COMPLETED" } });
}

// ใบสมัครที่ติดซ่อมของผู้ฝึกสอน พร้อมคำขอล่าสุด และรุ่นที่ขอไปสอบได้
export async function coachResits(coachId: number, now = new Date()) {
  const apps = await prisma.application.findMany({
    where: { coachId, status: "RESIT" },
    include: { courseSession: { select: { courseId: true } }, resits: { orderBy: { createdAt: "desc" }, include: { courseSession: true } } },
  });
  const hosts = await resitHosts([...new Set(apps.map((a) => a.courseSession.courseId))], { upcoming: true, now });
  return apps.map((a) => ({
    id: a.id,
    courseId: a.courseSession.courseId,
    resitPart: a.resitPart,
    open: a.resits.find((e) => e.result === "PENDING" && e.approval !== "REJECTED" && e.confirmStatus !== "DECLINED") ?? null,
    rejected: a.resits[0]?.approval === "REJECTED" ? a.resits[0] : null,
    hosts: hostsFor(a, hosts),
  }));
}
