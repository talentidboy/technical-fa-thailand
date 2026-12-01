import { redirect } from "next/navigation";

// บัญชีผู้ดูแลอยู่ในหน้ารายละเอียดของแต่ละอคาเดมี (แท็บ "บัญชีผู้ดูแล") — ลิงก์เดิมส่งต่อไปที่นั่น
// ไม่ระบุอคาเดมี → หน้าภาพรวม (คิวงานมีคำขอสิทธิ์ดูแลที่รออนุมัติทุกรายการ)
export default async function AcademyAccountsRedirect({ searchParams }: { searchParams: Promise<{ academy?: string }> }) {
  const id = Number((await searchParams).academy);
  redirect(Number.isInteger(id) && id > 0 ? `/academies/manage/${id}?tab=accounts` : "/academies/manage#queue");
}
