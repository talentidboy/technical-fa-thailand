import { can } from "@/lib/auth/permissions";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AdminFrame } from "@/components/admin/AdminFrame";

// ปฏิทินงานของฝ่ายฯ: แถบซ้ายแบบเดียวกับทุกหมวด
export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!can(user, "calendar")) redirect("/technical");
  return (
    <AdminFrame area="calendar" title="ปฏิทินงาน" user={user} items={[{ href: "/calendar", label: "ปฏิทินงาน", icon: "calendar" }]}>
      {children}
    </AdminFrame>
  );
}
