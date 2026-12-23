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
    <div className="min-h-screen bg-adm-bg text-adm-ink lg:flex">
      <AdminSidebar area={area} title={title} items={items} email={user.email} role={user.role} />
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}

export type { AdminNavItem };
