import type { Metadata } from "next";
import { requireFaUser } from "@/lib/auth";
import { FaAdminSidebar } from "@/components/fa-admin/FaAdminSidebar";
import { FeedbackProvider } from "@/components/fa-admin/Feedback";

export const metadata: Metadata = { title: { default: "ระบบจัดการเว็บ FA Thailand", template: "%s | ระบบจัดการเว็บ FA Thailand" }, robots: { index: false, follow: false } };

// หลังบ้านเว็บ FA Thailand (หน้าแรก / · ข่าว · ฟุตบอลทีมชาติไทย) — เข้าได้เฉพาะผู้ดูแลระบบ (ADMIN) และเจ้าหน้าที่เว็บ FA Thailand (FA_STAFF)
// แยกจากระบบจัดการฝ่ายเทคนิค (/admin): บัญชี FA_STAFF เข้าฝ่ายเทคนิคไม่ได้ · เจ้าหน้าที่ฝ่ายเทคนิค (STAFF) เข้าที่นี่ไม่ได้
export default async function FaAdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireFaUser();
  return (
    <FeedbackProvider>
      <div className="min-h-screen bg-adm-bg text-adm-ink lg:flex">
        <FaAdminSidebar email={user.email} isAdmin={user.role === "ADMIN"} />
        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-8 lg:pt-9">{children}</div>
        </main>
      </div>
    </FeedbackProvider>
  );
}
