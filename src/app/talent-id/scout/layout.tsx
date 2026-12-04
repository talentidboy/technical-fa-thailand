import Link from "next/link";
import { LogOut } from "lucide-react";
import { getScoutUser } from "@/lib/talent-id/data";
import { scoutLogout } from "./actions";
import { Emblem, tf } from "@/components/talent-id/TidUi";

export const metadata = { title: "Talent ID — สเกาต์", robots: { index: false } };

// พื้นที่ของสเกาต์ (บัญชีแยก): อีเวนต์ที่ได้รับมอบหมาย → กระดานประเมิน
export default async function ScoutLayout({ children }: { children: React.ReactNode }) {
  const me = await getScoutUser();
  return (
    <div className="min-h-svh bg-[#f6f7f8] text-[#1f2328]">
      <header className="sticky top-0 z-30 bg-[#23272b] text-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-4 px-4 sm:px-6">
          <Link href="/talent-id/scout" className="flex items-center gap-2.5 leading-none">
            <Emblem className="h-9 w-9" />
            <span>
              <span className={`${tf} block text-lg font-bold tracking-[0.14em]`}>TALENT ID</span>
              <span className="mt-0.5 block text-[10px] text-[#f2c62e]">สเกาต์ · ข้อมูลภายใน</span>
            </span>
          </Link>
          {me && (
            <div className="ml-auto flex items-center gap-2 text-sm">
              <span className="hidden text-white/80 sm:block">{me.scout.name}</span>
              <form action={scoutLogout}>
                <button aria-label="ออกจากระบบ" className="flex h-9 w-9 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white">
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
