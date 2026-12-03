import Link from "next/link";
import { LogOut } from "lucide-react";
import { getPlayerUser } from "@/lib/talent-id/data";
import { playerLogout } from "@/app/talent-id/account-actions";
import { tf } from "@/components/talent-id/TidUi";

export const metadata = { title: "Talent ID — FA Thailand", description: "สมัครคัดเลือกนักฟุตบอลเยาวชน รับคำเชิญ และแฟ้มนักกีฬาพร้อม Player ID" };

// หน้าสาธารณะ + หน้าของนักกีฬา (Player Portal): แถบบนสีดำทอง · ล็อกอินแล้วเห็นปุ่มหน้าของฉัน
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const me = await getPlayerUser();
  return (
    <div className="flex min-h-svh flex-col bg-[#0d0f10] text-[#f5f5f1]">
      <header className="sticky top-0 z-30 border-b border-[#343a3e] bg-[#0d0f10]/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Link href="/talent-id" className="leading-none">
            <span className={`${tf} block text-xl font-bold tracking-[0.14em] text-[#f2c62e]`}>TALENT ID</span>
            <span className="block text-[9px] tracking-[0.2em] text-[#9aa2a7]">FA THAILAND · PLAYER PORTAL</span>
          </Link>
          <nav className="ml-auto flex items-center gap-1.5 text-sm">
            <Link href="/talent-id#events" className="hidden rounded-lg px-3 py-2 text-[#b9c0c3] hover:text-white sm:block">
              อีเวนต์
            </Link>
            {me ? (
              <>
                <Link href="/talent-id/me" className="rounded-lg px-3 py-2 font-semibold text-[#f2c62e] hover:bg-[#2c2716]">
                  หน้าของฉัน
                </Link>
                <form action={playerLogout}>
                  <button aria-label="ออกจากระบบ" className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9aa2a7] hover:bg-[#202427] hover:text-white">
                    <LogOut className="h-4 w-4" />
                  </button>
                </form>
              </>
            ) : (
              <>
                <Link href="/talent-id/login" className="rounded-lg px-3 py-2 text-[#b9c0c3] hover:text-white">
                  เข้าสู่ระบบ
                </Link>
                <Link href="/talent-id/register" className="rounded-lg bg-[#f2c62e] px-3.5 py-2 font-bold text-[#171717] hover:bg-[#ffda4e]">
                  สมัครนักกีฬา
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-[#343a3e] px-4 py-6 text-center text-xs text-[#737d82]">
        Talent ID · ฝ่ายเทคนิค สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์ ·{" "}
        <Link href="/technical" className="hover:text-white">
          FA Thailand Technical
        </Link>
      </footer>
    </div>
  );
}
