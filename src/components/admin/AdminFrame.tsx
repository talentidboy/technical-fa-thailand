import { can } from "@/lib/auth/permissions";
import { AdminSidebar, type AdminNavItem } from "./AdminSidebar";

// โครงหน้าระบบจัดการ: แถบซ้าย (AdminSidebar) + พื้นที่เนื้อหา — ใช้กับทุกหมวดที่ยังไม่มีแถบซ้ายของตัวเอง
export function AdminFrame({
  area,
  title,
  items,
  user,
  children,
}: {
  area: string;
  title: string;
  items: AdminNavItem[];
  user: { email: string; role: string };
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <AdminSidebar area={area} title={title} items={items} email={user.email} role={user.role} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export type { AdminNavItem };

// เมนูหมวด "ทั่วไป" (ปฏิทิน / ผู้ใช้งาน) ใช้ร่วมกัน · ข่าวประกาศของฝ่ายเทคนิคยกเลิกแล้ว (2026-12-21) — ข่าวอยู่ที่ระบบจัดการเว็บ FA Thailand
export const GENERAL_ITEMS = (user: { role: string; permissions: string | null }): AdminNavItem[] => [
  ...(can(user, "calendar") ? [{ href: "/calendar", label: "ปฏิทินงาน", icon: "calendar" as const }] : []),
  ...(user.role === "ADMIN" ? [{ href: "/users", label: "ผู้ใช้งานระบบ", icon: "users" as const, match: ["/users/"] }] : []),
];
