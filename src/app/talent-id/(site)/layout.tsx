import Link from "next/link";
import { LogOut } from "lucide-react";
import { getPlayerUser } from "@/lib/talent-id/data";
import { playerLogout } from "@/app/talent-id/account-actions";
import { tf } from "@/components/talent-id/TidUi";
import "@/components/talent-id/tid-theme.css";

export const metadata = { title: "Talent ID — FA Thailand", description: "สมัครคัดเลือกนักฟุตบอลเยาวชน รับคำเชิญ และ Player ID ประจำตัว" };

// หน้าสาธารณะ (หน้าแรก · อีเวนต์ · เข้าสู่ระบบ · สมัคร): ธีมขาว เหมือนฝั่งเจ้าหน้าที่และหน้าของนักกีฬา · แถบบนแบรนด์ TALENT ID
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const me = await getPlayerUser();
  return (
    <div className="tid-light flex min-h-svh flex-col bg-tid-bg text-tid-text">
      <header className="sticky top-0 z-40 border-b border-tid-line-soft bg-tid-bg">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link href="/talent-id" className="flex-none leading-none">
            <span className={`${tf} block text-xl font-bold tracking-[0.06em] text-tid-gold-ink`}>TALENT ID</span>
          </Link>
          <nav className="ml-auto flex items-center gap-1.5 text-sm">
            {me?.player ? (
              <>
                <Link href="/talent-id/me" className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg bg-tid-gold px-4 font-bold text-tid-on-gold hover:bg-tid-gold-hover">
                  หน้าของฉัน
                </Link>
                <form action={playerLogout}>
                  <button aria-label="ออกจากระบบ" title="ออกจากระบบ" className="flex h-10 w-10 items-center justify-center rounded-lg text-tid-muted hover:bg-tid-hover hover:text-tid-text">
                    <LogOut className="h-4 w-4" />
                  </button>
                </form>
              </>
            ) : (
              <>
                <Link href="/talent-id/login" className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg px-3 text-tid-text-2 hover:text-tid-text">
                  เข้าสู่ระบบ
                </Link>
                <Link href="/talent-id/register" className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg bg-tid-gold px-4 font-bold text-tid-on-gold hover:bg-tid-gold-hover">
                  สมัครนักกีฬา
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-tid-line-soft px-4 py-6 text-center text-xs text-tid-dim">
        Talent ID · ฝ่ายเทคนิค สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์ ·{" "}
        <Link href="/technical" className="hover:text-tid-gold-ink">
          FA Thailand Technical
        </Link>{" "}
        ·{" "}
        <Link href="/talent-id/scout/login" className="hover:text-tid-gold-ink">
          สำหรับสเกาต์
        </Link>
      </footer>
    </div>
  );
}
