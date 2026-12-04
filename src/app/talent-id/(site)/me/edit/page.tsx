import { redirect } from "next/navigation";

// แก้ไขข้อมูลอยู่ในหน้าของฉันแล้ว (หน้าเดียวจบ) — ลิงก์เดิมพามาที่นั่น
export default function EditMe() {
  redirect("/talent-id/me#edit");
}
