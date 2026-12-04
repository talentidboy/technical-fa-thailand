import { Anuphan } from "next/font/google";
import localFont from "next/font/local";

// ตัวอักษรของทั้งเว็บ — ใส่ตัวแปรที่ <html> ใน app/layout.tsx · กฎการใช้อยู่ใน globals.css
// - ไทยและเนื้อความ: Anuphan (ไม่มีหัว)
// - หัวข้อ ป้าย ตัวเลขใหญ่ภาษาอังกฤษ: ฟอนต์ของสมาคมฯ (fat-custom.otf) — มีแค่ A–Z ตัวใหญ่, 0–9 และ . / :
//   จึงใช้คู่กับ text-transform: uppercase เสมอ ตัวที่ไม่มีในไฟล์ (ไทย เครื่องหมายอื่น) ตกไปที่ Anuphan
//   adjustFontFallback ต้องเป็น false ไม่งั้นตัวสำรอง Arial ของ Next จะมาแทรกก่อน Anuphan
// ใบประกาศ/ใบอนุญาต PDF ยังใช้ Noto Sans Thai (src/lib/license) ไม่เกี่ยวกับไฟล์นี้
export const thaiFont = Anuphan({ subsets: ["thai", "latin"], display: "swap", variable: "--font-anuphan" });
export const fatFont = localFont({ src: "./fat-custom.otf", weight: "100 900", display: "swap", adjustFontFallback: false, variable: "--font-fat" });
// G15 เดิมออกแบบขนาดตัวอักษรไว้กับฟอนต์ทรงแคบ — ใช้ไฟล์เดียวกันแต่ย่อรูปอักษรเหลือ 80% ชื่อและหัวข้อจะได้ไม่ล้น
export const fatCompactFont = localFont({ src: "./fat-custom.otf", weight: "100 900", display: "swap", adjustFontFallback: false, variable: "--font-fat-compact", declarations: [{ prop: "size-adjust", value: "80%" }] });

/** display = หัวข้อ/ตัวเลข (ฟอนต์สมาคมฯ ตัวใหญ่) · body = เนื้อความ */
export const display = { className: "face-display" };
export const body = { className: "face-body" };
export const displayCompact = { className: "face-compact" };
