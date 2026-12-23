import { requireArea } from "@/lib/auth";
import { adminGender } from "@/lib/talent-id/data";
import { AdminChrome } from "@/components/talent-id/AdminChrome";

export const metadata = { title: "Talent ID — ระบบจัดการ", robots: { index: false } };

// ฝั่งเจ้าหน้าที่ของ Talent ID — แอดมิน/เจ้าหน้าที่เท่านั้น (โค้ช/นักกีฬา/อคาเดมีเข้าไม่ได้)
export default async function ManageLayout({ children }: { children: React.ReactNode }) {
  const user = await requireArea("talent");
  return (
    <AdminChrome gender={await adminGender()} email={user.email} isAdmin={user.role === "ADMIN"}>
      {children}
    </AdminChrome>
  );
}
