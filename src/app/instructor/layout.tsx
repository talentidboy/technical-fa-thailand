import Link from "next/link";
import { getInstructorUser } from "@/lib/auth";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { instructorLogout } from "./actions";
import { LogOut } from "lucide-react";

export const metadata = { title: "พอร์ทัลวิทยากร | ศูนย์อบรมผู้ฝึกสอน", robots: { index: false, follow: false } };

// พอร์ทัลวิทยากร: แถบบนสีกรมท่าเรียบๆ + ชื่อวิทยากร/ออกจากระบบ (เมื่อล็อกอินแล้ว)
export default async function InstructorLayout({ children }: { children: React.ReactNode }) {
  const me = await getInstructorUser();
  return (
    <div className="min-h-svh bg-slate-50">
      <header className="bg-[#04223a]">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-5 sm:px-8">
          <Link href={me ? "/instructor" : "/coach-center"} className="flex min-w-0 items-center gap-3">
            <BrandLogo tone="white" className="h-9" />
            <span className="min-w-0 border-l border-white/20 pl-3 leading-tight">
              <span className="block truncate text-sm font-semibold text-white">พอร์ทัลวิทยากร</span>
              <span className="block truncate text-[11px] text-white/60">ศูนย์อบรมผู้ฝึกสอน</span>
            </span>
          </Link>
          {me && (
            <div className="ml-auto flex items-center gap-3">
              <span className="hidden max-w-48 truncate text-sm text-white/80 sm:block">{me.instructor.name}</span>
              <form action={instructorLogout}>
                <button className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm text-white/80 hover:bg-white/10 hover:text-white">
                  <LogOut className="h-4 w-4" />
                  ออกจากระบบ
                </button>
              </form>
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-10">{children}</main>
    </div>
  );
}
