// ชื่อเรียกทีมชาติที่ใช้บนหน้าเว็บ — เดิมใช้ "ช้างศึก" · เปลี่ยนเป็น "ฟุตบอลทีมชาติไทย" ทั้งหมดตามที่สมาคมฯ กำหนด (2026-12-21)
// ไฟล์นี้ไม่ import อะไร จึงใช้ได้ทั้งฝั่ง server และ client

export const NT_NAME = "ฟุตบอลทีมชาติไทย";
export const NT_NAME_EN = "Thailand National Teams";

// หมวดข่าว / ประเภททีม
export const NT_MEN = "ฟุตบอลชาย ทีมชาติไทย";
export const NT_WOMEN = "ฟุตบอลหญิง ทีมชาติไทย";
// ป้ายสั้นสำหรับปุ่มกรอง / ตัวเลือก "ชาย / หญิง"
export const NT_MEN_SHORT = "ฟุตบอลชาย";
export const NT_WOMEN_SHORT = "ฟุตบอลหญิง";

export const NT_PLAYERS = "นักฟุตบอลทีมไทย";
export const NT_NEWS = "ข่าวฟุตบอลทีมชาติไทย";

export const ntTag = (women: boolean) => (women ? NT_WOMEN : NT_MEN);
