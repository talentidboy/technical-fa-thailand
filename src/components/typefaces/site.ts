import { IBM_Plex_Sans_Thai_Looped } from "next/font/google";

// ฟอนต์ตัวเดียวทั้งเว็บ: IBM Plex Sans Thai Looped (ตัวมีหัว) ทั้งหัวข้อและเนื้อหา — เลือกแทน Kanit + Noto Sans Thai ที่ถูกทักว่า "ฟอนต์ AI"
// น้ำหนักสูงสุด 700 (คลาส font-extrabold/black จะได้ 700) · ไม่มีตัวเอียง (globals.css ปิดการเอียงเทียม)
// ใบประกาศ/ใบอนุญาต PDF ยังใช้ไฟล์ Noto Sans Thai จาก @fontsource ตามเดิม (src/lib/license)
export const siteFont = IBM_Plex_Sans_Thai_Looped({ subsets: ["thai", "latin"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-site" });
