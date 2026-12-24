"use server";

import { prisma } from "@/lib/prisma";
import { requireCoachManager } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { audit } from "@/lib/audit";
import { tellAssigned } from "@/lib/course/assign-notice";
import { CORE_LICENSE_PROGRESSION } from "@/lib/constants";
import { defaultCourseTitle } from "@/lib/course/workflow";
import { tellWaitingResits } from "@/lib/course/resits";

function optionalString(formData: FormData, key: string) {
  const value = String(formData.get(key) ?? "").trim();
  return value || null;
}

function optionalDate(formData: FormData, key: string) {
  const value = String(formData.get(key) ?? "").trim();
  return value ? new Date(value) : null;
}

function sessionFields(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const venue = optionalString(formData, "venue");
  if (!name) throw new Error("กรุณากรอกชื่อรุ่น");
  const applicationOpenDate = optionalDate(formData, "applicationOpenDate");
  const applicationDeadline = optionalDate(formData, "applicationDeadline");
  if (applicationOpenDate && applicationDeadline && applicationOpenDate > applicationDeadline) {
    throw new Error("วันเปิดรับสมัครต้องมาก่อนวันปิดรับสมัคร");
  }
  const startDate = optionalDate(formData, "startDate");
  const endDate = optionalDate(formData, "endDate");
  if (startDate && endDate && startDate > endDate) throw new Error("วันเริ่มอบรมต้องมาก่อนวันจบอบรม");
  const whole = (key: string, label: string, max: number) => {
    const raw = String(formData.get(key) ?? "").trim();
    if (!raw) return null;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 1 || n > max) throw new Error(`${label}ต้องเป็นตัวเลข 1-${max}`);
    return n;
  };
  const mapUrl = optionalString(formData, "mapUrl");
  if (mapUrl && !/^https?:\/\//i.test(mapUrl)) throw new Error("ลิงก์แผนที่ต้องขึ้นต้นด้วย https://");
  return {
    name,
    venue,
    startDate,
    endDate,
    applicationOpenDate,
    applicationDeadline,
    capacity: whole("capacity", "จำนวนที่รับ", 1000),
    instructorsNeeded: whole("instructorsNeeded", "จำนวนวิทยากร", 30),
    totalHours: whole("totalHours", "จำนวนชั่วโมง", 1000),
    confirmDays: whole("confirmDays", "จำนวนวันที่ให้ยืนยัน", 60) ?? 3,
    description: optionalString(formData, "description"),
    qualifications: optionalString(formData, "qualifications"),
    documents: optionalString(formData, "documents"),
    schedule: optionalString(formData, "schedule"),
    fee: optionalString(formData, "fee"),
    mapUrl,
    contactName: optionalString(formData, "contactName"),
    contactTel: optionalString(formData, "contactTel"),
    contactLine: optionalString(formData, "contactLine"),
  };
}

export type FormResult = { ok: false; error: string } | null;

// เปิดรุ่นอบรมใหม่ในฟอร์มเดียว — เลือกระดับ (G/C/B/A/PRO) แล้วระบบสร้าง/ใช้หลักสูตรของระดับนั้นให้เอง
// course = "G" | "C" | ... | "course:<id>" (หลักสูตรทั่วไปเดิม) | "general:new" (หลักสูตรทั่วไปใหม่ ใช้ชื่อจาก generalTitle)
export async function openCourseSession(_prev: FormResult, formData: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  let sessionId: number;
  try {
    const choice = String(formData.get("course") ?? "");
    const fields = sessionFields(formData);

    let courseId: number;
    if (CORE_LICENSE_PROGRESSION.includes(choice)) {
      const course =
        (await prisma.course.findUnique({ where: { licenseType: choice } })) ??
        (await prisma.course.create({
          data: { courseType: "LICENSE", licenseType: choice, title: defaultCourseTitle(choice) },
        }));
      courseId = course.id;
    } else if (choice.startsWith("course:")) {
      courseId = Number(choice.slice(7));
    } else if (choice === "general:new") {
      const title = String(formData.get("generalTitle") ?? "").trim();
      if (!title) throw new Error("กรุณากรอกชื่อหลักสูตรอบรมทั่วไป");
      courseId = (await prisma.course.create({ data: { courseType: "GENERAL", title } })).id;
    } else {
      throw new Error("กรุณาเลือกหลักสูตร");
    }

    // วิทยากรที่เลือกในฟอร์ม: ช่อง instructor = "<id>:LEAD" | "<id>:ASSISTANT"
    const team = new Map<number, string>();
    for (const v of formData.getAll("instructor")) {
      const m = String(v).match(/^(\d+):(LEAD|ASSISTANT)$/);
      if (m) team.set(Number(m[1]), m[2]);
    }
    const active = await prisma.instructor.findMany({ where: { id: { in: [...team.keys()] }, isActive: true }, select: { id: true } });
    if (active.length !== team.size) throw new Error("มีวิทยากรที่พักงานหรือถูกลบไปแล้ว กรุณาเลือกใหม่");

    const now = new Date();
    const created = await prisma.courseSession.create({
      data: {
        courseId,
        ...fields,
        status: "OPEN",
        instructors: { create: active.map((i) => ({ instructorId: i.id, status: "ASSIGNED", role: team.get(i.id)!, decidedAt: now, decidedBy: admin.email })) },
      },
      include: { course: { select: { title: true } } },
    });
    sessionId = created.id;
    const label = `${created.course.title} ${created.name}`;
    await audit(admin.email, "COURSE_CREATE", { summary: `เปิดรุ่นอบรม ${label}${active.length ? ` · วิทยากร ${active.length} คน` : ""}`, details: { sessionId } });
    // อีเมลถึงวิทยากรส่งหลังตอบผู้ใช้เสร็จ (หลายคนก็ไม่ทำให้หน้ารอนาน)
    after(async () => {
      for (const i of active) await tellAssigned(i.id, label, team.get(i.id)!);
      await tellWaitingResits(created);
    });
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "เปิดรุ่นไม่สำเร็จ" };
  }
  revalidatePath("/course-sessions");
  revalidatePath("/coach-center");
  redirect(`/course-sessions/${sessionId}?created=1`);
}

export async function updateCourseSession(_prev: FormResult, formData: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  const id = Number(formData.get("id"));
  try {
    const s = await prisma.courseSession.update({ where: { id }, data: sessionFields(formData), include: { course: { select: { title: true } } } });
    await audit(admin.email, "COURSE_UPDATE", { summary: `แก้ไขรายละเอียดรุ่น ${s.course.title} ${s.name}`, details: { sessionId: id } });
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "บันทึกไม่สำเร็จ" };
  }
  revalidatePath("/course-sessions");
  revalidatePath(`/course-sessions/${id}`);
  revalidatePath(`/apply/${id}`);
  redirect(`/course-sessions/${id}?saved=1`);
}

export async function setCourseSessionStatus(formData: FormData) {
  await requireCoachManager();
  const id = Number(formData.get("id"));
  const status = String(formData.get("status") ?? "");
  if (!["OPEN", "CLOSED", "COMPLETED"].includes(status)) return;

  await prisma.courseSession.update({ where: { id }, data: { status } });
  revalidatePath("/course-sessions");
  revalidatePath(`/course-sessions/${id}`);
  revalidatePath(`/apply/${id}`);
  revalidatePath("/coach-center");
}

// ลบรุ่นได้เฉพาะรุ่นที่ยังไม่ได้ออกใบอนุญาตให้ใคร (กันประวัติใบอนุญาตหลุดจากรุ่น)
export async function deleteCourseSession(formData: FormData) {
  const admin = await requireCoachManager();
  const id = Number(formData.get("id"));
  const issued = await prisma.application.count({ where: { courseSessionId: id, licenseRecordId: { not: null } } });
  if (issued > 0) redirect(`/course-sessions/${id}?error=${encodeURIComponent("รุ่นนี้ออกใบอนุญาตไปแล้ว ลบไม่ได้")}`);
  const s = await prisma.courseSession.delete({ where: { id }, include: { course: { select: { title: true } } } });
  await audit(admin.email, "COURSE_DELETE", { summary: `ลบรุ่นอบรม ${s.course.title} ${s.name}`, details: s });
  revalidatePath("/course-sessions");
  revalidatePath("/coach-center");
  redirect("/course-sessions");
}
