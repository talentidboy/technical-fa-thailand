import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AdminFrame } from "./AdminFrame";

// หมวด "ผู้ดูแลระบบ" (ADMIN เท่านั้น): ผู้ใช้งาน · บันทึกการแก้ไข · ข้อผิดพลาด · ความเร็วเว็บ — แยกจากศูนย์อบรมผู้ฝึกสอน
export async function SystemFrame({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect(user.role === "STAFF" ? "/admin" : "/technical");
  // ตารางบันทึก error อ่านไม่ได้ต้องไม่ทำให้ทั้งหน้าพัง
  const errors = await prisma.errorLog.count({ where: { resolved: false } }).catch(() => 0);
  return (
    <AdminFrame
      area="system"
      title="ผู้ดูแลระบบ"
      user={user}
      items={[
        { href: "/users", label: "ผู้ใช้งานระบบ", icon: "users", match: ["/users/"] },
        { href: "/audit", label: "บันทึกการแก้ไข", icon: "history" },
        { href: "/errors", label: "บันทึกข้อผิดพลาด", icon: "bug", badge: errors },
        { href: "/dashboard/web-vitals", label: "ความเร็วเว็บ", icon: "gauge" },
      ]}
    >
      {children}
    </AdminFrame>
  );
}
