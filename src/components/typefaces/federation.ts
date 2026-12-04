import { Kanit } from "next/font/google";

// ตัวอักษรหัวข้อของเว็บสมาคมฯ (กลุ่ม (fa)) — Kanit ตัวเดียว (ตัวเดียวกับฝ่ายเทคนิค) ใช้ตัวหนาเอียงแบบเว็บสมาคมฟุตบอลต่างประเทศ
// เนื้อหายังเป็น Noto Sans Thai ของทั้งเว็บ
export const display = Kanit({ subsets: ["thai", "latin"], weight: ["400", "500", "600", "700", "800"], style: ["normal", "italic"], display: "swap" });
