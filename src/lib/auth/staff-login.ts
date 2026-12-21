import crypto from "node:crypto";

// หน้าเข้าสู่ระบบของแอดมิน/เจ้าหน้าที่อยู่ที่ลิงก์ลับ /staff-access/<key> — ไม่มีลิงก์จากหน้าไหนในเว็บ และ key ผิดจะขึ้น 404 เหมือนหน้าที่ไม่มีอยู่จริง
// หน้าเข้าสู่ระบบสาธารณะ (/login · ศูนย์อบรมผู้ฝึกสอน · อคาเดมี) ไม่รับบัญชีเจ้าหน้าที่ — ตอบเหมือนรหัสผิดทุกประการ (คนนอกเดาไม่ได้ว่าเป็นบัญชีเจ้าหน้าที่)
// key: ตั้งเองได้ที่ ADMIN_LOGIN_KEY (อย่างน้อย 16 ตัว · เปลี่ยนค่า = ลิงก์เดิมใช้ไม่ได้ทันที)
// ไม่ตั้ง → สร้างจาก DATABASE_URL (ลับอยู่แล้วและมีทุกเครื่อง) — ได้ค่าเดิมทุกครั้ง ไม่ต้องตั้งค่าเพิ่มบน Vercel
// แอดมิน/เจ้าหน้าที่ที่ล็อกอินอยู่เห็นลิงก์นี้ที่หน้าเลือกระบบจัดการ (/admin)
export function staffLoginKey(): string {
  const custom = process.env.ADMIN_LOGIN_KEY?.trim();
  if (custom && custom.length >= 16) return custom;
  const seed = process.env.DATABASE_URL;
  if (!seed) throw new Error("ต้องตั้งค่า ADMIN_LOGIN_KEY หรือ DATABASE_URL");
  return crypto.createHmac("sha256", seed).update("fat-staff-login-v1").digest("base64url").slice(0, 24);
}

export const staffLoginPath = () => `/staff-access/${staffLoginKey()}`;

export function isStaffLoginKey(key: string): boolean {
  const a = Buffer.from(key);
  const b = Buffer.from(staffLoginKey());
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export const isStaffRole = (role: string) => role === "ADMIN" || role === "STAFF";


// คุกกี้จำเครื่องของเจ้าหน้าที่ (ตั้งหลังเข้าสู่ระบบผ่านลิงก์ลับสำเร็จ · ส่งไปเฉพาะหน้า /login)
// session หมดอายุแล้วถูกพาไปหน้า /login → เครื่องที่มีคุกกี้นี้ (ค่าตรงกับ key ปัจจุบัน) จะเห็นปุ่มไปหน้าเข้าสู่ระบบเจ้าหน้าที่ · เครื่องอื่นไม่เห็นอะไรเลย
export const STAFF_DEVICE_COOKIE = "staff_device";
