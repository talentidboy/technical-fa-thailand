// ความครบถ้วนของข้อมูลผู้ฝึกสอน — ใช้ทั้งหน้าโค้ช (ชวนกรอกให้ครบ) หน้าแอดมิน และรายงาน
// ไฟล์นี้ไม่แตะฐานข้อมูล ใช้ได้ทั้งฝั่ง server และ client

import { extraSelect, type ExtraProfile } from "./profile-fields";

export type ProfileFields = {
  photoUrl: string | null;
  nameEn: string | null;
  familyNameEn: string | null;
  telNo: string | null;
  email: string | null;
  idNumber: string | null;
  passportNumber: string | null;
  dob: Date | null;
  gender: string | null;
  nationalityCode: string | null;
  nationality: string | null;
  provinceCode: string | null;
  residence: string | null;
};

// self = โค้ชแก้เองได้ในหน้าตั้งค่า · ช่องยืนยันตัวตน (เลขบัตร/วันเกิด) แก้ได้เฉพาะเจ้าหน้าที่
type Check<T> = { key: string; label: string; why: string; self: boolean; ok: (c: T) => boolean };
export const PROFILE_CHECKS: Check<ProfileFields>[] = [
  { key: "photo", label: "รูปถ่าย", why: "ใช้บนบัตรประจำตัวและใบอนุญาต", self: true, ok: (c) => !!c.photoUrl },
  { key: "nameEn", label: "ชื่อ-นามสกุลภาษาอังกฤษ", why: "ใช้บนใบประกาศ AFC", self: true, ok: (c) => !!c.nameEn?.trim() && !!c.familyNameEn?.trim() },
  { key: "tel", label: "เบอร์โทรศัพท์", why: "ใช้ติดต่อเรื่องการอบรม", self: true, ok: (c) => !!c.telNo?.trim() },
  { key: "email", label: "อีเมล", why: "รับแจ้งเตือนใบอนุญาตใกล้หมดอายุ / ผลการอบรม", self: true, ok: (c) => !!c.email?.includes("@") },
  { key: "gender", label: "เพศ", why: "ใช้ในรายงานสถิติ", self: true, ok: (c) => !!c.gender },
  { key: "nationality", label: "สัญชาติ", why: "ใช้ในรายงานต่อ AFC", self: true, ok: (c) => !!(c.nationalityCode || c.nationality) },
  { key: "province", label: "จังหวัดที่อยู่", why: "ใช้จัดรุ่นอบรมตามภูมิภาค", self: true, ok: (c) => !!(c.provinceCode || c.residence) },
  { key: "idNumber", label: "เลขบัตรประชาชน / พาสปอร์ต", why: "ยืนยันตัวตน กันประวัติซ้ำ", self: false, ok: (c) => !!(c.idNumber || c.passportNumber) },
  { key: "dob", label: "วันเกิด", why: "ยืนยันตัวตน", self: false, ok: (c) => !!c.dob },
];

export type FullProfileFields = ProfileFields & ExtraProfile & { subdistrictCode: string | null };

// ข้อมูลที่ต้องครบก่อนสมัครอบรม = ข้อมูลพื้นฐาน + ทุกช่องบังคับในใบสมัครเข้ารับการอบรม
// (หมู่ ซอย ถนน สาขาที่จบ ความสัมพันธ์ของผู้ติดต่อ ไม่บังคับ เพราะบางคนไม่มี)
export const APPLICATION_CHECKS: Check<FullProfileFields>[] = [
  ...PROFILE_CHECKS.filter((c) => c.key !== "province"),
  { key: "address", label: "ที่อยู่ (บ้านเลขที่ ตำบล อำเภอ จังหวัด)", why: "ใช้ในใบสมัครอบรม", self: true, ok: (c) => !!c.houseNo && !!c.subdistrictCode },
  { key: "race", label: "เชื้อชาติ", why: "ใช้ในใบสมัครอบรม", self: true, ok: (c) => !!c.race },
  { key: "religion", label: "ศาสนา", why: "ใช้จัดอาหารและเวลา", self: true, ok: (c) => !!c.religion },
  { key: "medical", label: "โรคประจำตัว", why: "ใช้ดูแลความปลอดภัยระหว่างอบรม", self: true, ok: (c) => !!c.medicalNotes },
  { key: "education", label: "ระดับการศึกษา", why: "ใช้ในใบสมัครอบรม", self: true, ok: (c) => !!c.educationLevel },
  { key: "occupation", label: "ตำแหน่งงาน", why: "ใช้ในใบสมัครอบรม", self: true, ok: (c) => !!c.occupation },
  { key: "club", label: "องค์กร / สโมสร", why: "ใช้ในใบสมัครอบรม", self: true, ok: (c) => !!c.currentClub },
  { key: "english", label: "ความรู้ภาษาอังกฤษ", why: "ใช้ในใบสมัครอบรม", self: true, ok: (c) => !!c.englishSpeaking && !!c.englishReading && !!c.englishWriting },
  { key: "emergency", label: "ผู้ติดต่อกรณีฉุกเฉิน", why: "ใช้ติดต่อเมื่อเกิดเหตุ", self: true, ok: (c) => !!c.emergencyName && !!c.emergencyTel },
];

function completenessOf<T>(checks: Check<T>[], c: T) {
  const missing = checks.filter((x) => !x.ok(c));
  const done = checks.length - missing.length;
  // ปัดลง: ขาดแม้เรื่องเดียวต้องไม่ขึ้น 100%
  return { done, total: checks.length, percent: Math.floor((done / checks.length) * 100), missing };
}

// ข้อมูลพื้นฐาน — ใช้ในรายงานภาพรวมของผู้ฝึกสอนทุกคน
export const profileCompleteness = (c: ProfileFields) => completenessOf(PROFILE_CHECKS, c);
// ข้อมูลครบพอสมัครอบรมหรือยัง — ใช้ในหน้าโค้ช หน้าประวัติของแอดมิน และตอนรับใบสมัคร
export const applicationCompleteness = (c: FullProfileFields) => completenessOf(APPLICATION_CHECKS, c);

// รายชื่อช่องที่ขาดแบบสั้น (หน้าที่มีที่จำกัด)
export function missingSummary(missing: { label: string }[], max = 4) {
  const head = missing.slice(0, max).map((m) => m.label).join(", ");
  return missing.length > max ? `${head} และอีก ${missing.length - max} เรื่อง` : head;
}

export const profileSelect = {
  photoUrl: true,
  nameEn: true,
  familyNameEn: true,
  telNo: true,
  email: true,
  idNumber: true,
  passportNumber: true,
  dob: true,
  gender: true,
  nationalityCode: true,
  nationality: true,
  provinceCode: true,
  residence: true,
} as const;

export const applicationSelect = { ...profileSelect, ...extraSelect, subdistrictCode: true } as const;
