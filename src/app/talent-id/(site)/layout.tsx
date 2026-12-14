import Link from "next/link";
import { LogOut } from "lucide-react";
import { getPlayerUser } from "@/lib/talent-id/data";
import { playerLogout } from "@/app/talent-id/account-actions";
import { tf } from "@/components/talent-id/TidUi";
import "@/components/talent-id/tid-theme.css";

export const metadata = { title: "Talent ID — FA Thailand", description: "สมัครคัดเลือกนักฟุตบอลเยาวชน รับคำเชิญ และ Player ID ประจำตัว" };

// หน้าสาธารณะ (หน้าแรก · อีเวนต์ · เข้าสู่ระบบ · สมัคร): ธีมดำ-ทองเดียวกับระบบ · แถบบนแบรนด์ TALENT ID
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const me = await getPlayerUser();
  return (
    <div className="tid-dark flex min-h-svh flex-col bg-[#0d0f10] text-[#f5f5f1]">
      <header className="sticky top-0 z-40 border-b border-[#23282b] bg-[#0d0f10]">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link href="/talent-id" className="flex-none leading-none">
            <span className={`${tf} block text-xl font-bold tracking-[0.06em] text-[#f2c62e]`}>TALENT ID</span>
          </Link>
          <nav className="ml-auto flex items-center gap-1.5 text-sm">
            {me?.player ? (
              <>
                <Link href="/talent-id/me" className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg bg-[#f2c62e] px-4 font-bold text-[#171717] hover:bg-[#ffda4e]">
                  หน้าของฉัน
                </Link>
                <form action={playerLogout}>
                  <button aria-label="ออกจากระบบ" title="ออกจากระบบ" className="flex h-10 w-10 items-center justify-center rounded-lg text-[#9aa2a7] hover:bg-[#181b1d] hover:text-[#f5f5f1]">
                    <LogOut className="h-4 w-4" />
                  </button>
                </form>
              </>
            ) : (
              <>
                <Link href="/talent-id/login" className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg px-3 text-[#c2c7c8] hover:text-[#f5f5f1]">
                  เข้าสู่ระบบ
                </Link>
                <Link href="/talent-id/register" className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg bg-[#f2c62e] px-4 font-bold text-[#171717] hover:bg-[#ffda4e]">
                  สมัครนักกีฬา
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-[#23282b] px-4 py-6 text-center text-xs text-[#8b9499]">
        Talent ID · ฝ่ายเทคนิค สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์ ·{" "}
        <Link href="/technical" className="hover:text-[#f2c62e]">
          FA Thailand Technical
        </Link>{" "}
        ·{" "}
        <Link href="/talent-id/scout/login" className="hover:text-[#f2c62e]">
          สำหรับสเกาต์
        </Link>
      </footer>
    </div>
  );
}
