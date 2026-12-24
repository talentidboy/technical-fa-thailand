"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCoachManager } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { coachName } from "@/lib/coach/name";
import { notifyCoaches } from "@/lib/coach/notify";
import { needsConfirm, newConfirmToken } from "@/lib/course/confirm";
import { sessionEnded } from "@/lib/course/instructors";
import { createLicence, leadInstructorId, prepareIssue } from "@/lib/course/issue";
import { ACTIVE_ENTRY, REQUESTED_ENTRY, closeIfFinished, joinSession, tellResit } from "@/lib/course/resits";
import type { FormResult } from "@/components/ui/ResultForm";

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : "บันทึกไม่สำเร็จ" });
const messageOf = (fd: FormData) => String(fd.get("message") ?? "").trim().slice(0, 1000) || null;

function refresh(sessionId: number) {
  for (const p of ["/course-sessions/resits", `/course-sessions/${sessionId}`, "/course-sessions", "/dashboard", "/me", "/me/courses"]) revalidatePath(p);
}

// แอดมินส่งคนที่รอสอบซ่อมไปสอบร่วมกับรุ่นที่เลือก (= อนุมัติในตัว) แล้วขอให้ผู้สอบยืนยันว่ามาได้
export async function sendToSession(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  try {
    const sessionId = Number(fd.get("sessionId"));
    const ids = [...new Set(fd.getAll("applicationId").map(Number).filter(Number.isInteger))];
    if (!Number.isInteger(sessionId) || sessionId < 1) throw new Error("กรุณาเลือกรุ่นที่จะให้ไปสอบ");
    if (ids.length === 0) throw new Error("กรุณาเลือกอย่างน้อย 1 คน");
    const { label, asked } = await joinSession(sessionId, ids, { by: admin.email, message: messageOf(fd) });
    await audit(admin.email, "COURSE_RESIT", { summary: `ให้ ${ids.length} คนสอบซ่อมร่วมกับ ${label}`, details: { sessionId, applicationIds: ids } });
    refresh(sessionId);
    return { ok: true, message: `ส่งชื่อแล้ว ${ids.length} คน${asked ? " — แจ้งให้ยืนยันว่ามาได้แล้ว" : ""}` };
  } catch (e) {
    return fail(e);
  }
}

// ตอบคำขอสอบซ่อมร่วมรุ่นของผู้ฝึกสอน: อนุมัติ (ผู้ฝึกสอนขอมาเอง จึงนับว่ายืนยันมาได้แล้ว) / ไม่อนุมัติ (กลับไปเลือกรุ่นอื่น)
export async function reviewResitRequest(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  try {
    const op = String(fd.get("op") ?? "");
    if (!["approve", "reject"].includes(op)) throw new Error("คำสั่งไม่ถูกต้อง");
    const entry = await prisma.resitEntry.findFirst({
      where: { id: Number(fd.get("entryId")), ...REQUESTED_ENTRY },
      include: { courseSession: { include: { course: true } }, application: { include: { coach: true } } },
    });
    if (!entry) throw new Error("คำขอนี้มีคำตอบแล้ว กรุณาโหลดหน้าใหม่");
    const ok = op === "approve";
    if (ok && sessionEnded(entry.courseSession)) throw new Error("รุ่นนี้จบแล้ว อนุมัติไม่ได้");
    const now = new Date();
    const message = messageOf(fd);
    // เงื่อนไขสถานะในคำสั่งแก้: กดพร้อมกันสองคน คำตอบแรกเท่านั้นที่มีผล
    const { count } = await prisma.resitEntry.updateMany({
      where: { id: entry.id, ...REQUESTED_ENTRY },
      data: { approval: ok ? "APPROVED" : "REJECTED", message, reviewedAt: now, reviewedBy: admin.email, ...(ok ? { confirmStatus: "CONFIRMED", confirmedAt: now } : {}) },
    });
    if (count === 0) throw new Error("คำขอนี้มีคำตอบแล้ว กรุณาโหลดหน้าใหม่");
    const label = `${entry.courseSession.course.title} ${entry.courseSession.name}`;
    if (ok) await tellResit({ id: entry.id }, "APPROVED");
    else
      await notifyCoaches([
        {
          coachId: entry.application.coachId,
          type: "COURSE_RESIT",
          title: `ยังไม่อนุมัติให้สอบซ่อมร่วมกับ ${label}`,
          body: [message, "เลือกรุ่นอื่นได้ในหน้าการอบรม"].filter(Boolean).join(" — "),
          href: "/me/courses",
        },
      ]);
    await audit(admin.email, "COURSE_RESIT", { coachId: entry.application.coachId, summary: `${ok ? "อนุมัติ" : "ไม่อนุมัติ"}ให้ ${coachName(entry.application.coach)} สอบซ่อมร่วมกับ ${label}` });
    refresh(entry.courseSessionId);
    return { ok: true, message: ok ? "อนุมัติแล้ว" : "ไม่อนุมัติแล้ว" };
  } catch (e) {
    return fail(e);
  }
}

// จัดการทีละคน: ส่งอีเมลขอยืนยันอีกครั้ง · ยืนยันแทน · มาไม่ได้/เอาออก (กลับไปรอรุ่นถัดไป)
export async function updateResitEntry(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  try {
    const op = String(fd.get("op") ?? "");
    const entry = await prisma.resitEntry.findFirst({ where: { id: Number(fd.get("entryId")), ...ACTIVE_ENTRY }, include: { courseSession: { include: { course: true } }, application: { include: { coach: true } } } });
    if (!entry) throw new Error("ไม่พบผู้สอบซ่อม หรือมีผลแล้ว");
    const where = { id: entry.id, ...ACTIVE_ENTRY };
    let did: string;
    if (op === "resend") {
      if (!needsConfirm(entry.courseSession)) throw new Error("รุ่นนี้เริ่มอบรมแล้ว ไม่ต้องยืนยัน");
      await prisma.resitEntry.updateMany({ where, data: { confirmToken: newConfirmToken(), confirmStatus: "PENDING", confirmedAt: null } });
      await tellResit(where, "ASK");
      did = "ส่งคำขอยืนยันอีกครั้ง";
    } else if (op === "confirm" || op === "decline") {
      await prisma.$transaction(async (tx) => {
        await tx.resitEntry.updateMany({ where, data: { confirmStatus: op === "confirm" ? "CONFIRMED" : "DECLINED", confirmedAt: new Date() } });
        if (op === "decline") await closeIfFinished(tx, entry.courseSessionId);
      });
      did = op === "confirm" ? "บันทึกว่ามาได้" : "บันทึกว่ามาไม่ได้";
    } else throw new Error("คำสั่งไม่ถูกต้อง");
    await audit(admin.email, "COURSE_RESIT", { coachId: entry.application.coachId, summary: `สอบซ่อมร่วมกับ ${entry.courseSession.course.title} ${entry.courseSession.name}: ${did} — ${coachName(entry.application.coach)}` });
    refresh(entry.courseSessionId);
    return { ok: true, message: did };
  } catch (e) {
    return fail(e);
  }
}

export type ResitVerdict = "PASSED" | "AGAIN" | "FAILED";

// บันทึกผลสอบซ่อม: ผ่าน = ออกใบอนุญาตในชื่อรุ่นเดิม · ซ่อมอีก = กลับไปรอรุ่นถัดไป · ตก = เรียนใหม่
// issue = วันที่และเลขเริ่มต้นแยกตามระดับ
export async function gradeResits(input: {
  sessionId: number;
  results: { entryId: number; verdict: ResitVerdict; note: string }[];
  issueDate: string;
  issue: Record<string, { startNo: string; expireDate: string }>;
}): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const admin = await requireCoachManager();
  try {
    const verdicts = new Map(input.results.filter((r) => ["PASSED", "AGAIN", "FAILED"].includes(r.verdict)).map((r) => [r.entryId, r]));
    if (verdicts.size === 0) throw new Error("ยังไม่ได้เลือกผลของใคร");
    const host = await prisma.courseSession.findUnique({
      where: { id: input.sessionId },
      include: {
        course: { select: { title: true } },
        resitGuests: {
          where: { id: { in: [...verdicts.keys()] }, ...ACTIVE_ENTRY },
          orderBy: { id: "asc" },
          include: { application: { include: { courseSession: { include: { course: true } }, coach: { include: { licenseRecords: { select: { licenseType: true } } } } } } },
        },
      },
    });
    if (!host) throw new Error("ไม่พบรุ่นอบรม");
    const entries = host.resitGuests;
    const hostLabel = `${host.course.title} ${host.name}`;
    if (entries.length !== verdicts.size) throw new Error("มีคนที่บันทึกผลไปแล้วหรือถูกเอาออก กรุณาโหลดหน้าใหม่");

    const issueDate = input.issueDate ? new Date(input.issueDate) : null;
    const passed = entries.filter((e) => verdicts.get(e.id)!.verdict === "PASSED");
    const levels = [...new Set(passed.map((e) => e.application.courseSession.course.licenseType).filter((l): l is string => Boolean(l)))];
    const numbers = new Map<number, string>();
    const expiry = new Map<string, Date | null>();
    for (const level of levels) {
      const people = passed.filter((e) => e.application.courseSession.course.licenseType === level);
      const conf = input.issue[level];
      const expireDate = conf?.expireDate ? new Date(conf.expireDate) : null;
      expiry.set(level, expireDate);
      const nos = await prepareIssue(people.map((e) => e.application), level, issueDate, expireDate, conf?.startNo ?? "");
      people.forEach((e, i) => numbers.set(e.id, nos[i]));
    }
    const leads = new Map<number, number | null>();
    for (const id of new Set(passed.map((e) => e.application.courseSessionId))) leads.set(id, await leadInstructorId(id));

    const now = new Date();
    const noteOf = (id: number) => verdicts.get(id)!.note.trim().slice(0, 500) || null;
    await prisma.$transaction(
      async (tx) => {
        for (const e of entries) {
          const v = verdicts.get(e.id)!.verdict;
          const app = e.application;
          const note = noteOf(e.id);
          // เงื่อนไขสถานะในคำสั่งแก้: กดบันทึกพร้อมกันสองหน้าจอ ใบอนุญาตต้องไม่ออกซ้ำ
          const locked = await tx.resitEntry.updateMany({ where: { id: e.id, ...ACTIVE_ENTRY }, data: { result: v === "PASSED" ? "PASSED" : "FAILED", note } });
          const open = await tx.application.updateMany({
            where: { id: app.id, status: "RESIT" },
            data: { reviewedAt: now, reviewedBy: admin.email, resultNote: note, ...(v === "PASSED" ? { status: "PASSED", resitPart: null } : v === "FAILED" ? { status: "FAILED", resitPart: null } : {}) },
          });
          if (locked.count !== 1 || open.count !== 1) throw new Error("ผลของบางคนถูกบันทึกไปแล้ว กรุณาโหลดหน้าใหม่");
          const level = app.courseSession.course.licenseType;
          if (v === "PASSED" && level) {
            const licenseRecordId = await createLicence(tx, app, {
              licenseType: level,
              certificateNo: numbers.get(e.id)!,
              issueDate: issueDate!,
              expireDate: expiry.get(level) ?? null,
              confirmedBy: admin.email,
              instructorId: leads.get(app.courseSessionId) ?? null,
            });
            await tx.application.update({ where: { id: app.id }, data: { licenseRecordId } });
          }
        }
        await closeIfFinished(tx, host.id);
      },
      { timeout: 30_000 },
    );

    const count = (v: ResitVerdict) => entries.filter((e) => verdicts.get(e.id)!.verdict === v).length;
    const summary = `ผ่าน ${count("PASSED")} · ซ่อมอีก ${count("AGAIN")} · ตก ${count("FAILED")}`;
    await audit(admin.email, "COURSE_RESIT", {
      summary: `ผลสอบซ่อมร่วมกับ ${hostLabel}: ${summary}`,
      details: { sessionId: host.id, results: entries.map((e) => ({ coachId: e.application.coachId, verdict: verdicts.get(e.id)!.verdict, certificateNo: numbers.get(e.id) ?? null })) },
    });
    await notifyCoaches(
      entries.map((e) => {
        const v = verdicts.get(e.id)!.verdict;
        const label = `${e.application.courseSession.course.title} ${e.application.courseSession.name}`;
        const level = e.application.courseSession.course.licenseType;
        const tail = v === "PASSED" ? (level ? `ได้รับใบอนุญาตระดับ ${level} — ดาวน์โหลดใบประกาศได้ในหน้าของฉัน` : null) : v === "AGAIN" ? "ขอสอบซ่อมร่วมกับรุ่นถัดไปได้ในหน้าการอบรม" : "ต้องเรียนใหม่ — สมัครรุ่นถัดไปได้เมื่อเปิดรับ";
        return {
          coachId: e.application.coachId,
          type: v === "PASSED" ? "COURSE_PASSED" : v === "AGAIN" ? "COURSE_RESIT" : "COURSE_FAILED",
          title: `ผลสอบซ่อม ${label}: ${v === "PASSED" ? "ผ่าน" : "ไม่ผ่าน"}`,
          body: [noteOf(e.id), tail].filter(Boolean).join(" — ") || null,
          href: v === "PASSED" ? "/me" : "/me/courses",
        };
      }),
    );
    refresh(host.id);
    for (const e of entries) {
      revalidatePath(`/course-sessions/${e.application.courseSessionId}`);
      revalidatePath(`/coaches/${e.application.coachId}`);
    }
    return { ok: true, message: `บันทึกผลสอบซ่อมแล้ว — ${summary}` };
  } catch (e) {
    return fail(e);
  }
}
