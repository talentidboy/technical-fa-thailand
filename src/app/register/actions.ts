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

// ตรวจข้อมูลทั้งหมด + หาโค้ชที่ตรงในระบบ แล้วสร้างบัญชีทันที (ไม่ต้องรอยืนยัน OTP ทางอีเมล)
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

  // ต้องพบข้อมูลโค้ชที่มีอยู่จริงในระบบเท่านั้น (นำเข้าไว้ล่วงหน้าโดยเจ้าหน้าที่) — ไม่สร้างประวัติโค้ชใหม่จากฟอร์มสมัครอีกต่อไป
  const match = await prisma.coach.findFirst({
    where: { systemUser: null, idNumber: { in: thaiIdVariants(idNumber) } },
  });
  if (!match) {
    err(
      "/register",
      "ไม่พบประวัติผู้ฝึกสอนของเลขบัตรนี้ ถ้ายังไม่เคยอบรม ให้เลือกรุ่นที่เปิดรับในศูนย์อบรมแล้วสร้างบัญชีจากหน้าสมัครได้เลย ถ้าเคยอบรมแล้ว กรุณาติดต่อเจ้าหน้าที่",
    );
  }
  // ถ้าข้อมูลเบอร์โทร/วันเกิดมีอยู่แล้วในระบบ ต้องตรงกันเพื่อยืนยันตัวตนอีกชั้น (กันเดาแค่เลขบัตรมั่วๆ)
  if (match.telNo && match.telNo.replace(/\D/g, "") !== telNo.replace(/\D/g, "")) {
    err("/register", "เบอร์โทรศัพท์ไม่ตรงกับข้อมูลที่มีอยู่ในระบบ กรุณาตรวจสอบอีกครั้ง");
  }
  if (match.dob && match.dob.toISOString().slice(0, 10) !== dob.toISOString().slice(0, 10)) {
    err("/register", "วันเกิดไม่ตรงกับข้อมูลที่มีอยู่ในระบบ กรุณาตรวจสอบอีกครั้ง");
  }

  const passwordHash = await hashPassword(password);

  let photoUrl: string | null = null;
  try {
    photoUrl = await saveUploadedPhoto(formData.get("photo") as File | null);
  } catch (e) {
    err("/register", e instanceof Error ? e.message : "อัปโหลดรูปถ่ายไม่สำเร็จ");
  }

  const user = await prisma.$transaction(async (tx) => {
    await tx.coach.update({
      where: { id: match.id },
      data: {
        telNo,
        dob,
        email,
        nameEn: optionalString(formData, "nameEn"),
        familyNameEn: optionalString(formData, "familyNameEn"),
        gender: optionalString(formData, "gender"),
        nationalityCode: optionalString(formData, "nationalityCode"),
        provinceCode: optionalString(formData, "provinceCode"),
        districtCode: optionalString(formData, "districtCode"),
        subdistrictCode: optionalString(formData, "subdistrictCode"),
        ...(photoUrl ? { photoUrl } : {}),
      },
    });
    return tx.systemUser.create({
      data: { email, passwordHash, role: "COACH", coachId: match.id },
    });
  });

  await createSession(user.id);
  redirect("/me");
}
