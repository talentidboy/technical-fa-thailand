"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, hashPassword } from "@/lib/auth";
import { isValidThaiIdNumber, thaiIdVariants } from "@/lib/validation";
import { getHighestCoreLevel, getNextCoreLevel } from "@/lib/license/rank";
import { LIVE_APPLICATION_STATUSES } from "@/lib/course/workflow";

export type ApplyState = { error: string; values: Record<string, string> } | null;

const FIELDS = ["idNumber", "dob", "telNo", "nameTh", "surnameTh", "email"] as const;

// ขั้นที่ 1 ของคนที่ยังไม่มีบัญชี: สร้างบัญชีจากข้อมูลยืนยันตัวตน → พาไปกรอกข้อมูลส่วนตัวให้ครบ → กลับมาสมัคร
// เจอเลขบัตรประชาชนในระบบ = ผูกกับประวัติเดิม, ไม่เจอ = สร้างประวัติผู้ฝึกสอนใหม่ (ยังไม่ส่งใบสมัครในขั้นนี้)
export async function createAccountToApply(_prev: ApplyState, formData: FormData): Promise<ApplyState> {
  const values = Object.fromEntries(FIELDS.map((k) => [k, String(formData.get(k) ?? "").trim()])) as Record<
    (typeof FIELDS)[number],
    string
  >;
  values.email = values.email.toLowerCase();
  const fail = (error: string): ApplyState => ({ error, values });
  const password = String(formData.get("password") ?? "");
  const sessionId = Number(formData.get("sessionId"));

  if (FIELDS.some((k) => !values[k]) || password.length < 8) {
    return fail("กรุณากรอกข้อมูลที่มีเครื่องหมาย * ให้ครบ และตั้งรหัสผ่านอย่างน้อย 8 ตัวอักษร");
  }
  const idDigits = values.idNumber.replace(/\D/g, "");
  if (!isValidThaiIdNumber(idDigits)) return fail("เลขบัตรประชาชนไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง");
  const dob = new Date(values.dob);
  if (Number.isNaN(dob.getTime())) return fail("วันเกิดไม่ถูกต้อง");
  if (!/^\S+@\S+\.\S+$/.test(values.email)) return fail("รูปแบบอีเมลไม่ถูกต้อง");

  const session = await prisma.courseSession.findUnique({
    where: { id: sessionId },
    include: {
      course: true,
      _count: { select: { applications: { where: { status: { in: LIVE_APPLICATION_STATUSES } } } } },
    },
  });
  const now = new Date();
  if (!session || session.status !== "OPEN") return fail("รุ่นอบรมนี้ไม่เปิดรับสมัครแล้ว");
  if (session.applicationOpenDate && session.applicationOpenDate > now) return fail("ยังไม่ถึงวันเปิดรับสมัคร");
  if (session.applicationDeadline && session.applicationDeadline < now) return fail("หมดเขตรับสมัครแล้ว");
  if (session.capacity != null && session._count.applications >= session.capacity) return fail("รุ่นอบรมนี้เต็มแล้ว");

  if (await prisma.systemUser.findUnique({ where: { email_role: { email: values.email, role: "COACH" } } })) {
    return fail("อีเมลนี้มีบัญชีอยู่แล้ว — กรุณาเข้าสู่ระบบก่อน แล้วกดสมัครจากหน้านี้อีกครั้ง");
  }

  // หาประวัติเดิมด้วยเลขบัตร
  const existing = await prisma.coach.findFirst({
    where: { idNumber: { in: thaiIdVariants(idDigits) } },
    include: { systemUser: true, licenseRecords: { select: { licenseType: true } } },
  });

  if (existing?.systemUser) {
    return fail("เลขบัตรประชาชนนี้มีบัญชีอยู่แล้ว — กรุณาเข้าสู่ระบบ แล้วกดสมัครจากหน้านี้อีกครั้ง (ลืมรหัสผ่านติดต่อเจ้าหน้าที่)");
  }
  if (existing?.dob && existing.dob.toISOString().slice(0, 10) !== dob.toISOString().slice(0, 10)) {
    return fail("วันเกิดไม่ตรงกับข้อมูลเดิมในระบบ กรุณาตรวจสอบอีกครั้ง หรือติดต่อเจ้าหน้าที่");
  }
  // หลักสูตรตามระดับต้องเรียงขั้น — ตรวจได้เฉพาะคนที่มีประวัติในระบบ
  // คนที่ไม่พบประวัติให้สมัครได้ แล้วเจ้าหน้าที่ตรวจคุณสมบัติตอนอนุมัติ (อาจมีประวัติเดิมที่ยังไม่ได้บันทึกเลขบัตร)
  if (existing && session.course.courseType !== "GENERAL") {
    const next = getNextCoreLevel(getHighestCoreLevel(existing.licenseRecords));
    if (session.course.licenseType !== next) {
      return fail(
        next
          ? `ตามประวัติในระบบ คุณสมัครได้ที่ระดับ ${next} — หลักสูตรนี้ต้องผ่านระดับก่อนหน้าก่อน`
          : "ตามประวัติในระบบ คุณผ่านระดับสูงสุดแล้ว",
      );
    }
  }

  const passwordHash = await hashPassword(password);
  const contact = {
    dob,
    telNo: values.telNo,
    email: values.email,
  };

  let userId: number;
  try {
    userId = await prisma.$transaction(async (tx) => {
      // ประวัติเดิม: ไม่ทับชื่อทางการที่เจ้าหน้าที่บันทึกไว้ — อัปเดตเฉพาะช่องทางติดต่อ
      const coach = existing
        ? await tx.coach.update({
            where: { id: existing.id },
            data: contact,
          })
        : await tx.coach.create({
            data: {
              ...contact,
              idNumber: idDigits,
              nameTh: values.nameTh,
              surnameTh: values.surnameTh,
              nationalityCode: "TH",
            },
          });
      const user = await tx.systemUser.create({
        data: { email: values.email, passwordHash, role: "COACH", coachId: coach.id },
      });
      return user.id;
    });
  } catch {
    return fail("สร้างบัญชีไม่สำเร็จ (อีเมลหรือข้อมูลอาจถูกใช้ไปแล้ว) กรุณาลองใหม่อีกครั้ง");
  }

  await createSession(userId);
  redirect(`/me/settings?apply=${session.id}`);
}
