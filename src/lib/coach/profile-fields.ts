// ช่องข้อมูลส่วนตัวตามใบสมัครเข้ารับการอบรมของสมาคมฯ (กรอกครั้งเดียว ใช้สมัครได้ทุกรุ่น)
// ไฟล์นี้ไม่แตะฐานข้อมูล ใช้ได้ทั้งฝั่ง server และ client

export const ENGLISH_LEVELS = [
  { value: "FLUENT", label: "ดี" },
  { value: "INTERMEDIATE", label: "พอใช้" },
  { value: "BEGINNER", label: "ปรับปรุง" },
];

export const EDUCATION_LEVELS = [
  { value: "PRIMARY", label: "ประถมศึกษา" },
  { value: "LOWER_SECONDARY", label: "มัธยมศึกษาตอนต้น" },
  { value: "UPPER_SECONDARY", label: "มัธยมศึกษาตอนปลาย / ปวช." },
  { value: "DIPLOMA", label: "อนุปริญญา / ปวส." },
  { value: "BACHELOR", label: "ปริญญาตรี" },
  { value: "MASTER", label: "ปริญญาโท" },
  { value: "DOCTORATE", label: "ปริญญาเอก" },
];

export const RELIGIONS = ["พุทธ", "อิสลาม", "คริสต์", "ฮินดู", "ซิกข์", "ไม่นับถือศาสนา", "อื่นๆ", "ไม่ประสงค์ระบุ"].map((v) => ({ value: v, label: v }));

// ขนาดชุดอบรม (เลือกตอนสมัครแต่ละรุ่น)
export const KIT_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"];

const TEXT = ["race", "medicalNotes", "educationField", "occupation", "currentClub", "houseNo", "moo", "soi", "road", "emergencyName", "emergencyRelation", "emergencyTel"] as const;
const CHOICE = { religion: RELIGIONS, educationLevel: EDUCATION_LEVELS, englishSpeaking: ENGLISH_LEVELS, englishReading: ENGLISH_LEVELS, englishWriting: ENGLISH_LEVELS } as const;

export type ExtraField = (typeof TEXT)[number] | keyof typeof CHOICE;
export type ExtraProfile = Record<ExtraField, string | null>;
export const EXTRA_FIELDS = [...TEXT, ...(Object.keys(CHOICE) as (keyof typeof CHOICE)[])] as ExtraField[];
export const extraSelect = Object.fromEntries(EXTRA_FIELDS.map((k) => [k, true])) as Record<ExtraField, true>;

// ข้อมูลอ่อนไหว (สุขภาพ ศาสนา เชื้อชาติ) — ไม่เก็บสำเนาลงบันทึกการแก้ไข
export const SENSITIVE_FIELDS: string[] = ["race", "religion", "medicalNotes"];
export const withoutSensitive = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([k]) => !SENSITIVE_FIELDS.includes(k)));

// อ่านค่าจากฟอร์ม: ตัวเลือกต้องอยู่ในรายการ · ข้อความจำกัดความยาว
export function extraFieldsFromForm(fd: FormData): ExtraProfile {
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  return Object.fromEntries([
    ...TEXT.map((k) => [k, get(k).slice(0, k === "medicalNotes" ? 500 : 150) || null]),
    ...Object.entries(CHOICE).map(([k, options]) => [k, options.some((o) => o.value === get(k)) ? get(k) : null]),
  ]) as ExtraProfile;
}

// ที่อยู่บรรทัดบ้านเลขที่ (ต่อด้วยตำบล อำเภอ จังหวัด จาก formatThaiAddress)
export const addressLine = (c: Pick<ExtraProfile, "houseNo" | "moo" | "soi" | "road">) =>
  [c.houseNo, c.moo && `หมู่ ${c.moo}`, c.soi && `ซอย${c.soi}`, c.road && `ถนน${c.road}`].filter(Boolean).join(" ");
