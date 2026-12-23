"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireCoachManager } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { coachName } from "@/lib/coach/name";
import { notifyCoaches } from "@/lib/coach/notify";
import { confirmPath, newConfirmToken } from "@/lib/course/confirm";
import { createLicence, leadInstructorId, prepareIssue } from "@/lib/course/issue";
import { ACTIVE_ENTRY, WAITING_RESIT } from "@/lib/course/resits";
import { examName } from "@/lib/course/workflow";
import type { FormResult } from "@/components/ui/ResultForm";

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : "บันทึกไม่สำเร็จ" });
const when = (d: Date) => `${d.toLocaleString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })} น.`;

function refresh(roundId?: number) {
  revalidatePath("/course-sessions/resits");
  if (roundId) revalidatePath(`/course-sessions/resits/${roundId}`);
  revalidatePath("/course-sessions");
  revalidatePath("/dashboard");
  revalidatePath("/me");
  revalidatePath("/me/courses");
}

function roundFields(fd: FormData) {
  const text = (key: string, max: number) => String(fd.get(key) ?? "").trim().slice(0, max) || null;
  const date = String(fd.get("date") ?? "");
  const time = String(fd.get("time") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) throw new Error("กรุณาระบุวันและเวลาสอบซ่อม");
  const examDate = new Date(`${date}T${time}:00+07:00`); // เวลาไทยเสมอ ไม่ขึ้นกับเขตเวลาของเครื่องเซิร์ฟเวอร์
  if (Number.isNaN(examDate.getTime())) throw new Error("วันสอบซ่อมไม่ถูกต้อง");
  const title = text("title", 200);
  if (!title) throw new Error("กรุณาตั้งชื่อรอบสอบซ่อม");
  return { title, examDate, venue: text("venue", 300), note: text("note", 1000) };
}

const idsOf = (fd: FormData) => [...new Set(fd.getAll("applicationId").map(Number).filter(Number.isInteger))];

type Round = { id: number; examDate: Date; venue: string | null; note: string | null };

// แจ้งวันสอบซ่อม + ขอให้ยืนยันว่ามาได้ (ลิงก์เดียวกับการยืนยันเข้าอบรม)
async function invite(entries: { confirmToken: string; part: string; application: { coachId: number; courseSession: { name: string; course: { title: string } } } }[], round: Round, changed = false) {
  await notifyCoaches(
    entries.map((e) => ({
      coachId: e.application.coachId,
      type: "COURSE_RESIT",
      title: `${changed ? "เปลี่ยนนัด" : "นัด"}สอบซ่อม ${e.application.courseSession.course.title} ${e.application.courseSession.name} — กรุณายืนยันว่ามาได้`,
      body: [examName(e.part), when(round.examDate), round.venue ? `สถานที่ ${round.venue}` : null, round.note].filter(Boolean).join(" · "),
      href: confirmPath(e.confirmToken),
    })),
  );
}

const inviteSelect = { confirmToken: true, part: true, application: { select: { coachId: true, courseSession: { select: { name: true, course: { select: { title: true } } } } } } } as const;

// เพิ่มผู้รอสอบซ่อมเข้ารอบ — เคยอยู่ในรอบนี้แล้วตอบว่ามาไม่ได้ = เชิญใหม่ในรายการเดิม
async function addEntries(round: Round, ids: number[]) {
  const waiting = await prisma.application.findMany({ where: { AND: [WAITING_RESIT, { id: { in: ids } }] }, select: { id: true, resitPart: true, resits: { where: { roundId: round.id } } } });
  if (waiting.length !== ids.length) throw new Error("มีคนที่ถูกจัดเข้ารอบอื่นไปแล้ว กรุณาโหลดหน้าใหม่");
  if (waiting.some((a) => a.resits.some((e) => e.result !== "PENDING"))) throw new Error("มีคนที่สอบซ่อมรอบนี้ไปแล้ว กรุณาจัดเข้ารอบใหม่");
  const rows = waiting.map((a) => ({ applicationId: a.id, part: a.resitPart ?? "WRITTEN", confirmToken: newConfirmToken() }));
  await prisma.$transaction([
    ...rows.map((r) =>
      prisma.resitEntry.upsert({
        where: { roundId_applicationId: { roundId: round.id, applicationId: r.applicationId } },
        create: { roundId: round.id, ...r },
        update: { part: r.part, confirmToken: r.confirmToken, confirmStatus: "PENDING", confirmedAt: null },
      }),
    ),
    prisma.resitRound.update({ where: { id: round.id }, data: { status: "OPEN" } }),
  ]);
  await invite(await prisma.resitEntry.findMany({ where: { confirmToken: { in: rows.map((r) => r.confirmToken) } }, select: inviteSelect }), round);
}

export async function createResitRound(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  let id: number;
  try {
    const fields = roundFields(fd);
    if (fields.examDate < new Date()) throw new Error("วันสอบซ่อมต้องเป็นเวลาหลังจากนี้");
    const ids = idsOf(fd);
    if (ids.length === 0) throw new Error("กรุณาเลือกผู้เข้าสอบซ่อมอย่างน้อย 1 คน");
    const round = await prisma.resitRound.create({ data: { ...fields, createdBy: admin.email } });
    try {
      await addEntries(round, ids);
    } catch (e) {
      // จัดคนเข้ารอบไม่สำเร็จ → ไม่ทิ้งรอบว่างไว้
      await prisma.resitRound.deleteMany({ where: { id: round.id, entries: { none: {} } } });
      throw e;
    }
    id = round.id;
    await audit(admin.email, "COURSE_RESIT", { summary: `เปิดรอบสอบซ่อม ${round.title} ${when(round.examDate)} — ${ids.length} คน`, details: { roundId: id, applicationIds: ids } });
    refresh(id);
  } catch (e) {
    return fail(e);
  }
  redirect(`/course-sessions/resits/${id}`);
}

export async function addToResitRound(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  try {
    const round = await prisma.resitRound.findUnique({ where: { id: Number(fd.get("roundId")) } });
    if (!round) throw new Error("ไม่พบรอบสอบซ่อม");
    const ids = idsOf(fd);
    if (ids.length === 0) throw new Error("กรุณาเลือกอย่างน้อย 1 คน");
    await addEntries(round, ids);
    await audit(admin.email, "COURSE_RESIT", { summary: `เพิ่ม ${ids.length} คนเข้ารอบสอบซ่อม ${round.title}`, details: { roundId: round.id, applicationIds: ids } });
    refresh(round.id);
    return { ok: true, message: `เพิ่มแล้ว ${ids.length} คน` };
  } catch (e) {
    return fail(e);
  }
}

// แก้วัน/เวลา/สถานที่ → ทุกคนที่ยังไม่สอบต้องยืนยันใหม่
export async function updateResitRound(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  try {
    const id = Number(fd.get("roundId"));
    const fields = roundFields(fd);
    const old = await prisma.resitRound.findUnique({ where: { id }, include: { entries: { where: ACTIVE_ENTRY, select: { id: true } } } });
    if (!old) throw new Error("ไม่พบรอบสอบซ่อม");
    const moved = old.examDate.getTime() !== fields.examDate.getTime() || old.venue !== fields.venue;
    const fresh = moved ? old.entries.map((e) => ({ id: e.id, confirmToken: newConfirmToken() })) : [];
    await prisma.$transaction([
      prisma.resitRound.update({ where: { id }, data: fields }),
      ...fresh.map((e) => prisma.resitEntry.update({ where: { id: e.id }, data: { confirmToken: e.confirmToken, confirmStatus: "PENDING", confirmedAt: null } })),
    ]);
    if (fresh.length) await invite(await prisma.resitEntry.findMany({ where: { id: { in: fresh.map((e) => e.id) } }, select: inviteSelect }), { id, ...fields }, true);
    await audit(admin.email, "COURSE_RESIT", { summary: `แก้ไขรอบสอบซ่อม ${fields.title} — ${when(fields.examDate)}`, details: { roundId: id } });
    refresh(id);
    return { ok: true, message: fresh.length ? `บันทึกแล้ว — แจ้งวันใหม่ให้ ${fresh.length} คนยืนยันอีกครั้ง` : "บันทึกแล้ว" };
  } catch (e) {
    return fail(e);
  }
}

// ยกเลิกรอบ (เฉพาะรอบที่ยังไม่มีผลสอบ) → ทุกคนกลับไปรอนัดใหม่
export async function deleteResitRound(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  try {
    const id = Number(fd.get("roundId"));
    const round = await prisma.resitRound.findUnique({ where: { id }, include: { entries: { include: { application: { select: { coachId: true } } } } } });
    if (!round) throw new Error("ไม่พบรอบสอบซ่อม");
    const { count } = await prisma.resitRound.deleteMany({ where: { id, entries: { none: { result: { not: "PENDING" } } } } });
    if (count === 0) throw new Error("รอบนี้มีผลสอบแล้ว ยกเลิกไม่ได้");
    await notifyCoaches(
      round.entries
        .filter((e) => e.confirmStatus !== "DECLINED")
        .map((e) => ({ coachId: e.application.coachId, type: "COURSE_RESIT", title: `ยกเลิกนัดสอบซ่อม ${when(round.examDate)}`, body: "เจ้าหน้าที่จะแจ้งวันสอบซ่อมใหม่อีกครั้ง", href: "/me/courses" })),
    );
    await audit(admin.email, "COURSE_RESIT", { summary: `ยกเลิกรอบสอบซ่อม ${round.title} — ${round.entries.length} คนกลับไปรอนัด`, details: { roundId: id } });
    refresh();
  } catch (e) {
    return fail(e);
  }
  redirect("/course-sessions/resits");
}

// จัดการทีละคน: ส่งอีเมลขอยืนยันอีกครั้ง · ยืนยันแทน · มาไม่ได้/เอาออก (กลับไปรอนัดใหม่)
export async function updateResitEntry(fd: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  try {
    const op = String(fd.get("op") ?? "");
    const entry = await prisma.resitEntry.findFirst({ where: { id: Number(fd.get("entryId")), ...ACTIVE_ENTRY }, include: { round: true, application: { include: { coach: true } } } });
    if (!entry) throw new Error("ไม่พบผู้เข้าสอบซ่อม หรือมีผลแล้ว");
    let did: string;
    if (op === "resend") {
      const confirmToken = newConfirmToken();
      await prisma.resitEntry.update({ where: { id: entry.id }, data: { confirmToken, confirmStatus: "PENDING", confirmedAt: null } });
      await invite(await prisma.resitEntry.findMany({ where: { id: entry.id }, select: inviteSelect }), entry.round);
      did = "ส่งคำขอยืนยันอีกครั้ง";
    } else if (op === "confirm" || op === "decline") {
      await prisma.resitEntry.update({ where: { id: entry.id }, data: { confirmStatus: op === "confirm" ? "CONFIRMED" : "DECLINED", confirmedAt: new Date() } });
      did = op === "confirm" ? "บันทึกว่ามาได้" : "บันทึกว่ามาไม่ได้";
    } else throw new Error("คำสั่งไม่ถูกต้อง");
    await audit(admin.email, "COURSE_RESIT", { coachId: entry.application.coachId, summary: `สอบซ่อม ${entry.round.title}: ${did} — ${coachName(entry.application.coach)}` });
    refresh(entry.roundId);
    return { ok: true, message: did };
  } catch (e) {
    return fail(e);
  }
}

export type ResitVerdict = "PASSED" | "AGAIN" | "FAILED";

// บันทึกผลสอบซ่อม: ผ่าน = ออกใบอนุญาตในชื่อรุ่นเดิม · ซ่อมอีก = กลับไปรอนัด · ตก = เรียนใหม่
// issue = วันที่และเลขเริ่มต้นแยกตามระดับ (รอบเดียวกันอาจมีหลายหลักสูตร)
export async function gradeResits(input: {
  roundId: number;
  results: { entryId: number; verdict: ResitVerdict; note: string }[];
  issueDate: string;
  issue: Record<string, { startNo: string; expireDate: string }>;
}): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const admin = await requireCoachManager();
  try {
    const verdicts = new Map(input.results.filter((r) => ["PASSED", "AGAIN", "FAILED"].includes(r.verdict)).map((r) => [r.entryId, r]));
    if (verdicts.size === 0) throw new Error("ยังไม่ได้เลือกผลของใคร");
    const round = await prisma.resitRound.findUnique({
      where: { id: input.roundId },
      include: {
        entries: {
          where: { id: { in: [...verdicts.keys()] }, ...ACTIVE_ENTRY },
          orderBy: { id: "asc" },
          include: { application: { include: { courseSession: { include: { course: true } }, coach: { include: { licenseRecords: { select: { licenseType: true } } } } } } },
        },
      },
    });
    if (!round) throw new Error("ไม่พบรอบสอบซ่อม");
    if (round.entries.length !== verdicts.size) throw new Error("มีคนที่บันทึกผลไปแล้วหรือถูกเอาออก กรุณาโหลดหน้าใหม่");

    const issueDate = input.issueDate ? new Date(input.issueDate) : null;
    const passed = round.entries.filter((e) => verdicts.get(e.id)!.verdict === "PASSED");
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
        for (const e of round.entries) {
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
        if ((await tx.resitEntry.count({ where: { roundId: round.id, ...ACTIVE_ENTRY } })) === 0) await tx.resitRound.update({ where: { id: round.id }, data: { status: "COMPLETED" } });
      },
      { timeout: 30_000 },
    );

    const count = (v: ResitVerdict) => round.entries.filter((e) => verdicts.get(e.id)!.verdict === v).length;
    const summary = `ผ่าน ${count("PASSED")} · ซ่อมอีก ${count("AGAIN")} · ตก ${count("FAILED")}`;
    await audit(admin.email, "COURSE_RESIT", {
      summary: `ผลสอบซ่อม ${round.title}: ${summary}`,
      details: { roundId: round.id, results: round.entries.map((e) => ({ coachId: e.application.coachId, verdict: verdicts.get(e.id)!.verdict, certificateNo: numbers.get(e.id) ?? null })) },
    });
    await notifyCoaches(
      round.entries.map((e) => {
        const v = verdicts.get(e.id)!.verdict;
        const label = `${e.application.courseSession.course.title} ${e.application.courseSession.name}`;
        const level = e.application.courseSession.course.licenseType;
        const tail = v === "PASSED" ? (level ? `ได้รับใบอนุญาตระดับ ${level} — ดาวน์โหลดใบประกาศได้ในหน้าของฉัน` : null) : v === "AGAIN" ? "เจ้าหน้าที่จะแจ้งวันสอบซ่อมรอบถัดไป" : "ต้องเรียนใหม่ — สมัครรุ่นถัดไปได้เมื่อเปิดรับ";
        return {
          coachId: e.application.coachId,
          type: v === "PASSED" ? "COURSE_PASSED" : v === "AGAIN" ? "COURSE_RESIT" : "COURSE_FAILED",
          title: `ผลสอบซ่อม ${label}: ${v === "PASSED" ? "ผ่าน" : "ไม่ผ่าน"}`,
          body: [noteOf(e.id), tail].filter(Boolean).join(" — ") || null,
          href: v === "PASSED" ? "/me" : "/me/courses",
        };
      }),
    );
    refresh(round.id);
    for (const e of round.entries) {
      revalidatePath(`/course-sessions/${e.application.courseSessionId}`);
      revalidatePath(`/coaches/${e.application.coachId}`);
    }
    return { ok: true, message: `บันทึกผลสอบซ่อมแล้ว — ${summary}` };
  } catch (e) {
    return fail(e);
  }
}
