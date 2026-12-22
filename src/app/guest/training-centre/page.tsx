// /training-centre ฉบับผู้ชมที่ไม่ได้ล็อกอิน — สร้างไว้ล่วงหน้า (อธิบายใน src/lib/guest-pages.ts)
export { default, metadata } from "@/app/training-centre/page";
export const dynamic = "force-static";
export const revalidate = 60;
