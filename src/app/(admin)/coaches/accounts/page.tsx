import { redirect } from "next/navigation";
import { requireCoachManagerPage } from "@/lib/auth";

// บัญชีเข้าสู่ระบบย้ายไปอยู่ในหน้าของผู้ฝึกสอนแต่ละคนแล้ว (ลิงก์เดิมพาไปรายชื่อ)
export default async function CoachAccountsPage() {
  await requireCoachManagerPage();
  redirect("/coaches");
}
