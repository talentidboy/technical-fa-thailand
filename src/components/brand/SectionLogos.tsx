import Image from "next/image";
import academyLogo from "@/assets/sections/academy-logo.png";
import coachLogo from "@/assets/sections/coach-centre-logo.png";
import coachLogoWhite from "@/assets/sections/coach-centre-logo-white.png";
import afcMark from "@/assets/sections/afc-mark.png";
import afcMarkWhite from "@/assets/sections/afc-mark-white.png";
import knowledgeMark from "@/assets/sections/knowledge-centre-mark.png";
import knowledgeLogo from "@/assets/sections/knowledge-centre-logo.png";

// โลโก้ประจำหมวดงาน (ไฟล์อยู่ที่ src/assets/sections/) — กำหนดความสูงผ่าน className ความกว้างตามสัดส่วนโลโก้

// Academy Licensing: ป้ายพื้นขาวมุมโค้ง ใช้ได้ทั้งบนพื้นสว่างและพื้นเข้ม
export function AcademyLogo({ className = "h-9" }: { className?: string }) {
  return <Image src={academyLogo} alt="Academy Licensing" sizes="180px" className={`w-auto flex-none ${className}`} />;
}

// Data Knowledge Center (ศูนย์ข้อมูลและบทความด้านเทคนิค): โลโก้ FA Thailand Knowledge Center (กรมท่า + หนังสือสีฟ้า พื้นโปร่งใส ใช้บนพื้นสว่าง)
// DataCentreLogo = เฉพาะสัญลักษณ์ สำหรับที่เล็ก (แถบบน ไอคอนหมวด) · DataCentreLogoFull = มีตัวหนังสือใต้สัญลักษณ์ ใช้เมื่อสูง 6rem ขึ้นไป
export function DataCentreLogo({ className = "h-9" }: { className?: string }) {
  return <Image src={knowledgeMark} alt="Data Knowledge Center" sizes="80px" className={`w-auto flex-none ${className}`} />;
}
export function DataCentreLogoFull({ className = "h-28" }: { className?: string }) {
  return <Image src={knowledgeLogo} alt="FA Thailand Knowledge Center" sizes="160px" className={`w-auto flex-none ${className}`} />;
}

// ศูนย์อบรมผู้ฝึกสอนฟุตบอล: โลโก้ AFC Coaching Convention แนวนอน (กว้างราว 6 เท่าของความสูง) — tone="white" บนพื้นเข้ม · tone="navy" บนพื้นสว่าง
export function CoachCentreLogo({ tone = "navy", className = "h-6" }: { tone?: "white" | "navy"; className?: string }) {
  return <Image src={tone === "white" ? coachLogoWhite : coachLogo} alt="AFC Coaching Convention — ศูนย์อบรมผู้ฝึกสอนฟุตบอล" sizes="384px" className={`w-auto flex-none ${className}`} />;
}

// ตัวอักษร AFC อย่างเดียว — สำหรับที่แคบ/สี่เหลี่ยมเล็ก (ไอคอนหมวด บัตรใบอนุญาต) ที่โลโก้แนวนอนเล็กจนอ่านไม่ออก
export function AfcMark({ tone = "navy", className = "h-6" }: { tone?: "white" | "navy"; className?: string }) {
  return <Image src={tone === "white" ? afcMarkWhite : afcMark} alt="AFC" sizes="120px" className={`w-auto flex-none ${className}`} />;
}
