"use server";

import { prisma } from "@/lib/prisma";
import { createSession, hashPassword } from "@/lib/auth";
import { isValidThaiIdNumber, thaiIdVariants } from "@/lib/validation";
import { saveUploadedPhoto } from "@/lib/upload";
import { redirect } from "next/navigation";

function optionalString(formData: FormData, key: string) {
  const value = String(formData.get(key) ?? "").trim();
  return value || null;
}

function err(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

// สมัครบัญชี (ไม่ใช่สมัครอบรม) — ใครก็สมัครได้ ไม่ต้องรอยืนยัน OTP ทางอีเมล
// เลขบัตรตรงกับประวัติเดิม = ผูกกับประวัตินั้น, ไม่พบ = สร้างประวัติผู้ฝึกสอนใหม่
export async function registerCoach(formData: FormData) {
  const nameTh = String(formData.get("nameTh") ?? "").trim();
  const surnameTh = String(formData.get("surnameTh") ?? "").trim();
  const idNumber = String(formData.get("idNumber") ?? "").trim();
  const telNo = String(formData.get("telNo") ?? "").trim();
  const dobRaw = String(formData.get("dob") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!nameTh || !surnameTh || !idNumber || !telNo || !dobRaw || !email || password.length < 8) {
    err("/register", "กรุณากรอกข้อมูลให้ครบทุกช่อง และรหัสผ่านอย่างน้อย 8 ตัวอักษร");
  }
  if (!isValidThaiIdNumber(idNumber)) {
    err("/register", "เลขบัตรประชาชนไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง");
  }
  const dob = new Date(dobRaw);
  if (Number.isNaN(dob.getTime())) {
    err("/register", "วันเกิดไม่ถูกต้อง");
  }

  // อีเมลเดียวกับบัญชีอคาเดมี/เจ้าหน้าที่ได้ — ห้ามซ้ำเฉพาะในบัญชีโค้ชด้วยกัน
  const existingUser = await prisma.systemUser.findUnique({ where: { email_role: { email, role: "COACH" } } });
  if (existingUser) {
    err("/register", "อีเมลนี้มีผู้ใช้งานแล้ว");
  }

  const idWhere = { idNumber: { in: thaiIdVariants(idNumber) } };
  if (await prisma.coach.findFirst({ where: { ...idWhere, systemUser: { isNot: null } }, select: { id: true } })) {
    err("/register", "เลขบัตรประชาชนนี้มีบัญชีอยู่แล้ว กรุณาเข้าสู่ระบบ ถ้าลืมรหัสผ่านให้กดลืมรหัสผ่านในหน้าเข้าสู่ระบบ");
  }
  const match = await prisma.coach.findFirst({ where: idWhere });
  // ถ้าข้อมูลเบอร์โทร/วันเกิดมีอยู่แล้วในระบบ ต้องตรงกันเพื่อยืนยันตัวตนอีกชั้น (กันเดาแค่เลขบัตรมั่วๆ)
  if (match?.telNo && match.telNo.replace(/\D/g, "") !== telNo.replace(/\D/g, "")) {
    err("/register", "เบอร์โทรศัพท์ไม่ตรงกับข้อมูลที่มีอยู่ในระบบ กรุณาตรวจสอบอีกครั้ง");
  }
  if (match?.dob && match.dob.toISOString().slice(0, 10) !== dob.toISOString().slice(0, 10)) {
    err("/register", "วันเกิดไม่ตรงกับข้อมูลที่มีอยู่ในระบบ กรุณาตรวจสอบอีกครั้ง");
  }

  const passwordHash = await hashPassword(password);

  let photoUrl: string | null = null;
  try {
    photoUrl = await saveUploadedPhoto(formData.get("photo") as File | null);
  } catch (e) {
    err("/register", e instanceof Error ? e.message : "อัปโหลดรูปถ่ายไม่สำเร็จ");
  }

  // ช่องที่ไม่ได้กรอกไม่ส่งไปบันทึก — ไม่ให้ลบข้อมูลเดิมที่เจ้าหน้าที่บันทึกไว้
  const optional = Object.fromEntries(
    (["nameEn", "familyNameEn", "gender", "nationalityCode", "provinceCode", "districtCode", "subdistrictCode"] as const).flatMap((k) => {
      const v = optionalString(formData, k);
      return v ? [[k, v]] : [];
    }),
  );
  const data = { telNo, dob, email, ...optional, ...(photoUrl ? { photoUrl } : {}) };

  let userId: number;
  try {
    userId = await prisma.$transaction(async (tx) => {
      const coach = match
        ? await tx.coach.update({ where: { id: match.id }, data })
        : await tx.coach.create({ data: { ...data, idNumber: idNumber.replace(/\D/g, ""), nameTh, surnameTh } });
      const user = await tx.systemUser.create({ data: { email, passwordHash, role: "COACH", coachId: coach.id } });
      return user.id;
    });
  } catch {
    err("/register", "สร้างบัญชีไม่สำเร็จ (อีเมลหรือข้อมูลอาจถูกใช้ไปแล้ว) กรุณาลองใหม่อีกครั้ง");
  }

  await createSession(userId);
  redirect(match ? "/me" : "/me?welcome=1");
}
