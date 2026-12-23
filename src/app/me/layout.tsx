import Link from "next/link";
import { LogOut } from "lucide-react";
import { getInstructorUser, requireCoach } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logout } from "@/app/login/actions";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { NotificationBell, MeNav, MeTabBar } from "@/components/coach/MeNav";
import { HomeButton } from "@/components/ui/HomeButton";

// หน้าของผู้ฝึกสอน — แถบบนกรมท่าเดียวกับ /coach-center · จอใหญ่มีเมนูในแถบบน จอเล็กมีเมนูพร้อมชื่ออยู่ล่างจอ
export default async function MeLayout({ children }: { children: React.ReactNode }) {
  const user = await requireCoach();
  const [unread, me] = await Promise.all([prisma.notification.count({ where: { coachId: user.coachId!, readAt: null } }).catch(() => 0), getInstructorUser()]);
  const teaching = me != null;

  return (
    <div className="min-h-svh bg-adm-bg text-adm-ink">
      <header className="sticky top-0 z-30 bg-[#031a2c] text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link href="/me" className="flex min-w-0 items-center gap-3">
            <BrandLogo tone="white" className="h-9" />
            <span className="truncate text-[15px] font-semibold lg:hidden xl:block">ศูนย์อบรมผู้ฝึกสอน</span>
          </Link>
          <MeNav teaching={teaching} />
          <div className="ml-auto flex flex-none items-center gap-1.5">
            <NotificationBell unread={unread} />
            <form action={logout} className="hidden lg:block">
              <button type="submit" aria-label="ออกจากระบบ" title="ออกจากระบบ" className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white">
                <LogOut className="h-5 w-5" />
              </button>
            </form>
            {/* มุมขวาสุด = กลับหน้าแรกของเว็บ เหมือนทุกหมวด */}
            <HomeButton tone="dark" />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-32 pt-8 sm:px-6 lg:pb-20 lg:pt-10">{children}</main>
      <MeTabBar teaching={teaching} />
    </div>
  );
}
