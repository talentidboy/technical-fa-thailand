import Link from "next/link";
import { LogOut } from "lucide-react";
import { getPlayerUser } from "@/lib/talent-id/data";
import { playerLogout } from "@/app/talent-id/account-actions";
import { Emblem, tf } from "@/components/talent-id/TidUi";

export const metadata = { title: "Talent ID — FA Thailand", description: "สมัครคัดเลือกนักฟุตบอลเยาวชน รับคำเชิญ และ Player ID ประจำตัว" };

// หน้าสาธารณะ + หน้าของนักกีฬา: แถบบนเทาเข้ม · เนื้อหาพื้นขาว เรียบ อ่านง่าย
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const me = await getPlayerUser();
  return (
    <div className="flex min-h-svh flex-col bg-white text-[#1f2328]">
      <header className="sticky top-0 z-40 bg-[#23272b] text-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4 sm:px-6">
          <Link href="/talent-id" className="flex flex-none items-center gap-2.5">
            <Emblem className="h-8 w-8" />
            <span className={`${tf} whitespace-nowrap text-base font-bold tracking-[0.12em]`}>TALENT ID</span>
          </Link>
          <nav className="ml-auto flex items-center gap-1 text-sm">
            {me?.player ? (
              <>
                <Link href="/talent-id/me" className="whitespace-nowrap rounded-lg bg-[#f2c62e] px-3.5 py-1.5 font-bold text-[#1f2328] hover:bg-[#e6b800]">
                  หน้าของฉัน
                </Link>
                <form action={playerLogout}>
                  <button aria-label="ออกจากระบบ" className="flex h-9 w-9 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white">
                    <LogOut className="h-4 w-4" />
                  </button>
                </form>
              </>
            ) : (
              <>
                <Link href="/talent-id/login" className="whitespace-nowrap rounded-lg px-3 py-1.5 text-white/80 hover:text-white">
                  เข้าสู่ระบบ
                </Link>
                <Link href="/talent-id/register" className="whitespace-nowrap rounded-lg bg-[#f2c62e] px-3.5 py-1.5 font-bold text-[#1f2328] hover:bg-[#e6b800]">
                  สมัครนักกีฬา
                </Link>
              </>
            )}
          </nav>
        </div>
        <div className="h-1 bg-[#f2c62e]" />
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-[#e3e6ea] px-4 py-6 text-center text-xs text-[#5b6470]">
        Talent ID · ฝ่ายเทคนิค สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์ ·{" "}
        <Link href="/technical" className="hover:text-[#1f2328]">
          FA Thailand Technical
        </Link>{" "}
        ·{" "}
        <Link href="/talent-id/scout/login" className="hover:text-[#1f2328]">
          สำหรับสเกาต์
        </Link>
      </footer>
    </div>
  );
}
