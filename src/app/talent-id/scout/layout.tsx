import Link from "next/link";
import { LogOut } from "lucide-react";
import { getScoutUser } from "@/lib/talent-id/data";
import { scoutLogout } from "./actions";
import { tf } from "@/components/talent-id/TidUi";

export const metadata = { title: "Talent ID — สเกาต์", robots: { index: false } };

// พื้นที่ของสเกาต์ (บัญชีแยก): อีเวนต์ที่ได้รับมอบหมาย → กระดานประเมิน
export default async function ScoutLayout({ children }: { children: React.ReactNode }) {
  const me = await getScoutUser();
  return (
    <div className="min-h-svh bg-[#0d0f10] text-[#f5f5f1]">
      <header className="sticky top-0 z-30 border-b border-[#343a3e] bg-[#0d0f10]/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-4 px-4 sm:px-6">
          <Link href="/talent-id/scout" className="leading-none">
            <span className={`${tf} block text-xl font-bold tracking-[0.14em] text-[#f2c62e]`}>TALENT ID</span>
            <span className="block text-[9px] tracking-[0.2em] text-[#9aa2a7]">SCOUT WORKSPACE · ข้อมูลภายใน</span>
          </Link>
          {me && (
            <div className="ml-auto flex items-center gap-2 text-sm">
              <span className="hidden text-[#b9c0c3] sm:block">{me.scout.name}</span>
              <form action={scoutLogout}>
                <button aria-label="ออกจากระบบ" className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9aa2a7] hover:bg-[#202427] hover:text-white">
                  <LogOut className="h-4 w-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
