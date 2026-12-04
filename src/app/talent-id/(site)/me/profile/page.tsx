import { redirect } from "next/navigation";

// บัตร Player ID + QR อยู่ในหน้าของฉันแล้ว (หน้าเดียวจบ) — ลิงก์เดิมพามาที่นั่น
export default function MyProfile() {
  redirect("/talent-id/me#qr");
}
