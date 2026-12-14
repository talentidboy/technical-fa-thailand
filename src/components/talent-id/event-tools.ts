import { ClipboardList, Flag, LayoutGrid, Mail, ScanLine, Settings, Star, Trophy } from "lucide-react";

// เครื่องมือในกล่องอีเวนต์ (แท็บด้านบน + กล่องเครื่องมือในหน้าภาพรวม) — key = ส่วนท้ายของลิงก์ /talent-id/manage/events/<id>/<key>
export const EVENT_TOOLS = [
  { key: "", label: "ภาพรวม", icon: LayoutGrid, desc: "" },
  { key: "applicants", label: "ผู้สมัคร", icon: ClipboardList, desc: "ตรวจรายชื่อ ค้นหา ให้สิทธิ์ หรือคัดออกทีละหลายคน" },
  { key: "invites", label: "เรียกตัว", icon: Mail, desc: "เชิญจากฐานข้อมูลหรือจากผลประเมิน ติดตามการตอบรับ" },
  { key: "teams", label: "จัดทีม", icon: Flag, desc: "แบ่งทีมอัตโนมัติ แก้ทีม เบอร์เสื้อ และตำแหน่ง" },
  { key: "checkin", label: "ลงทะเบียนหน้างาน", icon: ScanLine, desc: "สแกน QR หรือพิมพ์ Player ID ในวันงาน" },
  { key: "scout", label: "ประเมิน", icon: Star, desc: "เกรด A–D ดาวน่าจับตามอง และบันทึก (ข้อมูลลับ)" },
  { key: "results", label: "ผลคัดเลือก", icon: Trophy, desc: "จัดอันดับจากเกรดเฉลี่ยและดาวของสเกาต์ แล้วเรียกเข้าแคมป์ต่อได้" },
  { key: "settings", label: "ตั้งค่า", icon: Settings, desc: "แก้รายละเอียด สเกาต์ประจำอีเวนต์ ทำสำเนา ลบอีเวนต์" },
] as const;

// เครื่องมือที่เป็นข้อมูลลับ (ผลประเมินของสเกาต์)
export const SECRET_TOOLS: readonly string[] = ["scout", "results"];
