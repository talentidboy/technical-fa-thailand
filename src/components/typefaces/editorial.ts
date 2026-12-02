import { Instrument_Serif, JetBrains_Mono, Trirong } from "next/font/google";

// ตัวอักษรของเว็บสมาคมฯ (กลุ่ม (fa)) — หัวข้อใหญ่ตัวมีเชิง + บรรทัดเน้นตัวเอียง + ป้ายเล็กแบบเครื่องพิมพ์ · เนื้อหายังเป็น Noto Sans Thai ของทั้งเว็บ
// display = หัวข้อ (ไทย + อังกฤษ) · accent = บรรทัดภาษาอังกฤษตัวเอียง · mono = ป้ายเล็ก/ตัวเลข (ภาษาอังกฤษเท่านั้น)
export const display = Trirong({ subsets: ["thai", "latin"], weight: ["400", "500", "600", "700"], display: "swap" });
export const accent = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap" });
export const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["500", "700", "800"], display: "swap" });
