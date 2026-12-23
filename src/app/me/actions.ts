"use server";

import { prisma } from "@/lib/prisma";
import { requireCoach } from "@/lib/auth";
import { saveUploadedPhoto } from "@/lib/upload";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isValidThaiIdNumber, thaiIdVariants } from "@/lib/validation";
import { extraFieldsFromForm } from "@/lib/coach/profile-fields";
import { applicationCompleteness, applicationSelect } from "@/lib/coach/profile-completeness";
import { parseId } from "@/lib/route-id";
import type { FormResult } from "@/components/ui/ResultForm";

function optionalString(formData: FormData, key: string) {
  const value = String(formData.get(key) ?? "").trim();
  return value || null;
}

// โค้ชแก้ไขข้อมูลโปรไฟล์ของตัวเองได้ทันที ไม่ต้องรอแอดมินอนุมัติ
// บันทึกได้ทีละส่วน (ไม่บังคับครบ) — ความครบถ้วนตรวจตอนสมัครอบรม
// เลขบัตร/พาสปอร์ต/วันเกิด: ถ้ายังว่างอยู่ โค้ชกรอกเองได้ครั้งเดียว หลังจากนั้นแก้ได้เฉพาะเจ้าหน้าที่
export async function updateMyProfile(formData: FormData): Promise<FormResult> {
  const user = await requireCoach();
  const coachId = user.coachId!;
  const fail = (error: string): FormResult => ({ ok: false, error });

  const telNo = String(formData.get("telNo") ?? "").trim();
  if (!telNo) return fail("กรุณากรอกเบอร์โทรศัพท์");
  // อีเมลติดต่อ (รับแจ้งเตือน) — ไม่ใช่ชื่อผู้ใช้สำหรับเข้าสู่ระบบ
  const email = optionalString(formData, "email")?.toLowerCase() ?? null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("รูปแบบอีเมลไม่ถูกต้อง");

  const before = await prisma.coach.findUnique({ where: { id: coachId }, select: { idNumber: true, passportNumber: true, dob: true } });
  if (!before) return fail("ไม่พบข้อมูลผู้ฝึกสอนของคุณ");

  const identity: { idNumber?: string; passportNumber?: string; dob?: Date } = {};
  if (!before.idNumber && !before.passportNumber) {
    const idNumber = String(formData.get("idNumber") ?? "").replace(/\D/g, "");
    const passportNumber = String(formData.get("passportNumber") ?? "").trim().toUpperCase();
    if (idNumber) {
      if (!isValidThaiIdNumber(idNumber)) return fail("เลขบัตรประชาชนไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง");
      identity.idNumber = idNumber;
    } else if (passportNumber) {
      if (!/^[A-Z0-9]{5,20}$/.test(passportNumber)) return fail("เลขพาสปอร์ตไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง");
      identity.passportNumber = passportNumber;
    }
    if (idNumber || passportNumber) {
      const taken = await prisma.coach.findFirst({
        where: { id: { not: coachId }, ...(idNumber ? { idNumber: { in: thaiIdVariants(idNumber) } } : { passportNumber: { equals: passportNumber, mode: "insensitive" } }) },
        select: { id: true },
      });
      if (taken) return fail("เลขนี้มีประวัติอยู่ในระบบแล้ว กรุณาติดต่อเจ้าหน้าที่ให้รวมประวัติ");
    }
  }
  const dobRaw = String(formData.get("dob") ?? "").trim();
  if (!before.dob && dobRaw) {
    const dob = new Date(dobRaw);
    if (Number.isNaN(dob.getTime()) || dob > new Date()) return fail("วันเกิดไม่ถูกต้อง");
    identity.dob = dob;
  }

  let photoUrl: string | null = null;
  try {
    photoUrl = await saveUploadedPhoto(formData.get("photo") as File | null);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "อัปโหลดรูปถ่ายไม่สำเร็จ");
  }

  const coach = await prisma.coach.update({
    where: { id: coachId },
    data: {
      ...identity,
      ...extraFieldsFromForm(formData),
      telNo,
      email,
      // ใบสมัครให้ใช้ตัวพิมพ์ใหญ่ตามบัตรประชาชน
      nameEn: optionalString(formData, "nameEn")?.toUpperCase() ?? null,
      familyNameEn: optionalString(formData, "familyNameEn")?.toUpperCase() ?? null,
      gender: optionalString(formData, "gender"),
      nationalityCode: optionalString(formData, "nationalityCode"),
      provinceCode: optionalString(formData, "provinceCode"),
      districtCode: optionalString(formData, "districtCode"),
      subdistrictCode: optionalString(formData, "subdistrictCode"),
      ...(photoUrl ? { photoUrl } : {}),
    },
    select: applicationSelect,
  });

  revalidatePath("/me");
  revalidatePath("/me/settings");
  // มาจากหน้าสมัครอบรม: ครบแล้วพากลับไปสมัครต่อ · ยังไม่ครบอยู่หน้าเดิมพร้อมรายการที่ขาด
  const applyId = parseId(String(formData.get("apply") ?? ""));
  if (applyId && applicationCompleteness(coach).missing.length === 0) redirect(`/apply/${applyId}?ready=1`);
  redirect(`/me/settings?saved=profile${applyId ? `&apply=${applyId}` : ""}`);
}
