// /g15-womens-series/players/[id] ฉบับผู้ชมที่ไม่ได้ล็อกอิน — สร้างไว้ล่วงหน้า (อธิบายใน src/lib/guest-pages.ts)
export { default, generateMetadata } from "@/app/g15-womens-series/players/[id]/page";
export const dynamic = "force-static";
export const revalidate = 30;
// ไม่สร้างตอน build — สร้างเมื่อมีคนเปิดครั้งแรก แล้วเก็บไว้ใช้ซ้ำ
export function generateStaticParams() {
  return [];
}
