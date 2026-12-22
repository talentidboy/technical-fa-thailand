import { can } from "@/lib/auth/permissions";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AdminFrame, GENERAL_ITEMS } from "@/components/admin/AdminFrame";

// ระบบจัดการทั่วไป (ข่าว / ปฏิทิน / ผู้ใช้งาน): แถบซ้ายแบบเดียวกับทุกหมวด
export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!can(user, "calendar")) redirect("/technical");
  return (
    <AdminFrame area="calendar" title="ปฏิทินงาน" user={user} items={GENERAL_ITEMS(user)}>
      {children}
    </AdminFrame>
  );
}
