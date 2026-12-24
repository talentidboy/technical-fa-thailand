import { ClipboardList, Flag, LayoutGrid, ScanLine, Star, Trophy } from "lucide-react";

// งานในกล่องอีเวนต์ เรียงตามลำดับที่ทำจริง (แท็บด้านบน + รายการงานในหน้าภาพรวม) — key = ส่วนท้ายของลิงก์ /talent-id/manage/events/<id>/<key>
// also = หน้าย่อยที่อยู่ใต้แท็บเดียวกัน · ตั้งค่าอีเวนต์เป็นปุ่มที่หัวอีเวนต์
export const EVENT_TOOLS = [
  { key: "", label: "ภาพรวม", icon: LayoutGrid },
  { key: "applicants", also: "invites", label: "รายชื่อ", icon: ClipboardList },
  { key: "teams", label: "จัดทีม", icon: Flag },
  { key: "checkin", label: "ลงทะเบียนวันงาน", icon: ScanLine },
  { key: "scout", label: "ประเมิน", icon: Star },
  { key: "results", label: "ผลคัดเลือก", icon: Trophy },
] as const;
