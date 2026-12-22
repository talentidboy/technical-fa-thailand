"use server";

import { prisma } from "@/lib/prisma";
import { requireCoachManager } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import { notifyCoaches } from "@/lib/coach/notify";
import { assertNoSameLevel, licenseDatesError } from "@/lib/license/guard";
import { normalizeCertNo } from "@/lib/license/cert-no";
import { coachName } from "@/lib/coach/name";
import type { FormResult } from "@/components/ui/ResultForm";

function optionalString(formData: FormData, key: string) {
  const value = String(formData.get(key) ?? "").trim();
  return value || null;
}

function optionalDate(formData: FormData, key: string) {
  const value = String(formData.get(key) ?? "").trim();
  return value ? new Date(value) : null;
}

function optionalInt(formData: FormData, key: string) {
  const value = String(formData.get(key) ?? "").trim();
  return value ? Number(value) : null;
}

// คืนผลแทนการ throw — ฟอร์มแสดงข้อความผิดพลาดใต้ปุ่มได้ (เช่น มีใบระดับนี้อยู่แล้ว)
export async function createLicenseRecord(formData: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  const coachId = Number(formData.get("coachId"));
  const licenseType = String(formData.get("licenseType") ?? "").trim();
  const recordType = String(formData.get("recordType") ?? "").trim();

  if (!licenseType || !recordType) return { ok: false, error: "กรุณาเลือกระดับใบอนุญาตและประเภทการได้มา" };
  const dateError = licenseDatesError(optionalDate(formData, "issueDate"), optionalDate(formData, "expireDate"));
  if (dateError) return { ok: false, error: dateError };
  try {
    await assertNoSameLevel(coachId, licenseType);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "เพิ่มใบอนุญาตไม่สำเร็จ" };
  }

  const created = await prisma.licenseRecord.create({
    data: {
      coachId,
      licenseType,
      recordType,
      isLevelUp: formData.get("isLevelUp") === "on",
      certificateNo: optionalString(formData, "certificateNo"),
      issueDate: optionalDate(formData, "issueDate"),
      expireDate: optionalDate(formData, "expireDate"),
      instructorId: optionalInt(formData, "instructorId"),
    },
  });
  await audit(admin.email, "LICENSE_CREATE", { coachId, summary: `เพิ่มใบอนุญาต ${licenseType} ${created.certificateNo ?? ""}`.trim(), details: created });

  revalidatePath(`/coaches/${coachId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

// อนุญาตให้ Admin และ Staff ยืนยันอัปเกรดระดับได้ทั้งคู่ แต่ต้องติ๊กยืนยันว่าผู้ฝึกสอนผ่านการประเมินก่อนเสมอ
export async function confirmLicenseUpgrade(formData: FormData) {
  // ออกใบอนุญาตระดับใหม่ได้เฉพาะผู้ดูแลระบบ (เดิม requireUser ทำให้บัญชีโค้ชเรียกได้)
  const approver = await requireCoachManager();
  const coachId = Number(formData.get("coachId"));
  const licenseType = String(formData.get("licenseType") ?? "").trim();
  const recordType = String(formData.get("recordType") ?? "").trim();
  const confirmedPass = formData.get("confirmedPass") === "on";

  if (!licenseType || !recordType) {
    throw new Error("ข้อมูลระดับใบอนุญาตไม่ถูกต้อง");
  }
  if (!confirmedPass) {
    throw new Error("กรุณายืนยันว่าผู้ฝึกสอนผ่านการประเมิน/อบรมระดับนี้แล้ว");
  }
  const dateError = licenseDatesError(optionalDate(formData, "issueDate"), optionalDate(formData, "expireDate"));
  if (dateError) throw new Error(dateError);
  await assertNoSameLevel(coachId, licenseType);

  const created = await prisma.licenseRecord.create({
    data: {
      coachId,
      licenseType,
      recordType,
      isLevelUp: true,
      certificateNo: optionalString(formData, "certificateNo"),
      issueDate: optionalDate(formData, "issueDate"),
      expireDate: optionalDate(formData, "expireDate"),
      confirmedBy: approver.email,
      instructorId: optionalInt(formData, "instructorId"),
    },
  });
  await audit(approver.email, "LICENSE_UPGRADE", { coachId, summary: `ยืนยันอัปเกรดเป็นระดับ ${licenseType}`, details: created });
  await notifyCoaches([{ coachId, type: "LICENSE_ISSUED", title: `ได้รับใบอนุญาตระดับ ${licenseType}`, body: "ดาวน์โหลด Diploma / Licence ได้ในหน้าใบอนุญาตของฉัน", href: "/me", key: `license:${created.id}` }]);

  revalidatePath(`/coaches/${coachId}`);
  revalidatePath("/dashboard");
}

// แก้เลขที่ใบ / วันที่ออก / วันหมดอายุ ของใบที่บันทึกไว้ (ข้อมูลเดิมไม่ครบหรือพิมพ์ผิด) — ระดับแก้ไม่ได้ (ลบแล้วเพิ่มใหม่แทน)
export async function updateLicenseRecord(formData: FormData): Promise<FormResult> {
  const admin = await requireCoachManager();
  try {
    const id = Number(formData.get("id"));
    const record = await prisma.licenseRecord.findUnique({ where: { id }, include: { coach: { select: { nameTh: true, surnameTh: true, nameEn: true, familyNameEn: true } } } });
    if (!record) return { ok: false, error: "ไม่พบใบอนุญาตนี้" };
    const certificateNo = optionalString(formData, "certificateNo");
    const issueDate = optionalDate(formData, "issueDate");
    const expireDate = optionalDate(formData, "expireDate");
    const dateError = licenseDatesError(issueDate, expireDate);
    if (dateError) return { ok: false, error: dateError };
    if (certificateNo) {
      const key = normalizeCertNo(certificateNo);
      const same = await prisma.licenseRecord.findMany({
        where: { id: { not: id }, licenseType: record.licenseType, certificateNo: { not: null } },
        select: { certificateNo: true, coachId: true, coach: { select: { nameTh: true, surnameTh: true, nameEn: true, familyNameEn: true } } },
      });
      const taken = same.find((r) => normalizeCertNo(r.certificateNo) === key);
      if (taken) return { ok: false, error: `เลขที่ ${certificateNo} เป็นของ ${coachName(taken.coach)} อยู่แล้ว — ถ้าเป็นคนเดียวกัน ให้รวมประวัติแทน` };
    }
    const updated = await prisma.licenseRecord.update({ where: { id }, data: { certificateNo, issueDate, expireDate } });
    await audit(admin.email, "LICENSE_UPDATE", {
      coachId: record.coachId,
      summary: `แก้ไขใบอนุญาต ${record.licenseType} ของ ${coachName(record.coach)}`,
      details: { before: { certificateNo: record.certificateNo, issueDate: record.issueDate, expireDate: record.expireDate }, after: { certificateNo, issueDate, expireDate } },
    });
    revalidatePath(`/coaches/${record.coachId}`);
    revalidatePath("/coaches/data-check");
    return updated ? { ok: true } : { ok: false, error: "บันทึกไม่สำเร็จ" };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "บันทึกไม่สำเร็จ" };
  }
}

export async function deleteLicenseRecord(formData: FormData) {
  const admin = await requireCoachManager();
  const id = Number(formData.get("id"));
  const coachId = Number(formData.get("coachId"));
  const record = await prisma.licenseRecord.findUnique({ where: { id } });
  await prisma.licenseRecord.delete({ where: { id } });
  if (record) await audit(admin.email, "LICENSE_DELETE", { coachId, summary: `ลบใบอนุญาต ${record.licenseType} ${record.certificateNo ?? ""}`.trim(), details: record });
  revalidatePath(`/coaches/${coachId}`);
  revalidatePath("/dashboard");
}

export async function createEmployment(formData: FormData) {
  await requireCoachManager();
  const coachId = Number(formData.get("coachId"));
  const clubName = String(formData.get("clubName") ?? "").trim();

  if (!clubName) {
    throw new Error("กรุณากรอกชื่อสโมสร");
  }

  await prisma.employment.create({
    data: {
      coachId,
      clubName,
      division: optionalString(formData, "division"),
      position: optionalString(formData, "position"),
    },
  });

  revalidatePath(`/coaches/${coachId}`);
}

export async function deleteEmployment(formData: FormData) {
  await requireCoachManager();
  const id = Number(formData.get("id"));
  const coachId = Number(formData.get("coachId"));
  await prisma.employment.delete({ where: { id } });
  revalidatePath(`/coaches/${coachId}`);
}
