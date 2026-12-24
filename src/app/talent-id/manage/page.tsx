import { redirect } from "next/navigation";
import { requireArea } from "@/lib/auth";

// เข้าส่วนจัดการ Talent ID → หน้าอีเวนต์เลย (หน้าภาพรวมเดิมซ้ำกับหน้านี้)
export default async function TalentManage() {
  await requireArea("talent");
  redirect("/talent-id/manage/events");
}
