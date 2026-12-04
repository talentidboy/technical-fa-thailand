import Link from "next/link";
import { ArrowUpRight, LogOut } from "lucide-react";
import { getPlayerUser } from "@/lib/talent-id/data";
import { playerLogout } from "@/app/talent-id/account-actions";
import { Emblem, tf } from "@/components/talent-id/TidUi";

export const metadata = { title: "Talent ID — FA Thailand", description: "สมัครคัดเลือกนักฟุตบอลเยาวชน รับคำเชิญ และแฟ้มนักกีฬาพร้อม Player ID" };

// หน้าสาธารณะ + หน้าของนักกีฬา (Player Portal): แถบบนโปร่งแสงลอยเหนือภาพ · ล็อกอินแล้วเห็นชื่อ + หน้าของฉัน
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const me = await getPlayerUser();
  return (
    <div className="flex min-h-svh flex-col bg-[#08090a] text-[#f5f5f1] selection:bg-[#f2c62e] selection:text-black">
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#08090a]/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/talent-id" className="group flex flex-none items-center gap-2.5 sm:gap-3">
            <Emblem className="h-9 w-9 transition-transform duration-500 group-hover:rotate-[30deg]" />
            <span className="leading-none">
              <span className={`${tf} block whitespace-nowrap text-base font-bold tracking-[0.12em] sm:text-lg sm:tracking-[0.16em]`}>TALENT ID</span>
              <span className="mt-1 hidden text-[9px] font-semibold tracking-[0.24em] text-[#f2c62e] sm:block">FA THAILAND · PLAYER PATHWAY</span>
            </span>
          </Link>
          <nav className="ml-auto flex items-center gap-0.5 text-sm sm:gap-1">
            <Link href="/talent-id#events" className="hidden rounded-lg px-3 py-2 text-[#b9c0c3] transition-colors hover:text-white md:block">
              อีเวนต์
            </Link>
            <Link href="/talent-id#pathway" className="hidden rounded-lg px-3 py-2 text-[#b9c0c3] transition-colors hover:text-white md:block">
              ขั้นตอน
            </Link>
            <Link href="/talent-id#player-id" className="hidden rounded-lg px-3 py-2 text-[#b9c0c3] transition-colors hover:text-white md:block">
              Player ID
            </Link>
            <span className="mx-2 hidden h-5 w-px bg-white/10 md:block" />
            {me?.player ? (
              <>
                <Link href="/talent-id/me" className="flex items-center gap-2 whitespace-nowrap rounded-full border border-[#f2c62e]/30 bg-[#f2c62e]/10 py-1 pl-1 pr-3.5 font-semibold text-[#f2c62e] transition-colors hover:bg-[#f2c62e]/20">
                  <span className={`${tf} grid h-7 w-7 place-items-center rounded-full bg-[#f2c62e] text-xs font-bold text-[#151515]`}>{me.player.firstName.slice(0, 1)}</span>
                  หน้าของฉัน
                </Link>
                <form action={playerLogout}>
                  <button aria-label="ออกจากระบบ" className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9aa2a7] transition-colors hover:bg-white/5 hover:text-white">
                    <LogOut className="h-4 w-4" />
                  </button>
                </form>
              </>
            ) : (
              <>
                <Link href="/talent-id/login" className="whitespace-nowrap rounded-lg px-2.5 py-2 text-[#b9c0c3] transition-colors hover:text-white sm:px-3">
                  เข้าสู่ระบบ
                </Link>
                <Link href="/talent-id/register" className="whitespace-nowrap rounded-full bg-[#f2c62e] px-4 py-2 font-bold text-[#151515] shadow-[0_8px_24px_-8px_rgb(242_198_46/0.7)] transition-[filter,transform] hover:-translate-y-px hover:brightness-110">
                  สมัครนักกีฬา
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="relative isolate overflow-hidden border-t border-white/[0.06] bg-[#060707]">
        <p aria-hidden className={`${tf} pointer-events-none absolute -bottom-[0.3em] left-1/2 -z-10 -translate-x-1/2 select-none whitespace-nowrap text-[17vw] font-bold leading-none text-transparent [-webkit-text-stroke:1px_rgb(242_198_46/0.13)]`}>
          TALENT ID
        </p>
        <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-28 pt-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8 lg:pb-44">
          <div>
            <div className="flex items-center gap-3">
              <Emblem className="h-11 w-11" />
              <span className={`${tf} text-xl font-bold tracking-[0.16em]`}>TALENT ID</span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#8f989c]">ระบบคัดเลือกและติดตามนักฟุตบอลเยาวชน ฝ่ายเทคนิค สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์</p>
          </div>
          <div className="text-sm">
            <p className={`${tf} mb-3 text-xs font-bold tracking-[0.2em] text-[#f2c62e]`}>PLAYERS</p>
            <ul className="space-y-2 text-[#b9c0c3]">
              <li>
                <Link href="/talent-id/register" className="hover:text-white">
                  สมัครบัญชีนักกีฬา
                </Link>
              </li>
              <li>
                <Link href="/talent-id/login" className="hover:text-white">
                  เข้าสู่ระบบ
                </Link>
              </li>
              <li>
                <Link href="/talent-id#events" className="hover:text-white">
                  อีเวนต์ที่เปิดรับสมัคร
                </Link>
              </li>
            </ul>
          </div>
          <div className="text-sm">
            <p className={`${tf} mb-3 text-xs font-bold tracking-[0.2em] text-[#f2c62e]`}>FA THAILAND</p>
            <ul className="space-y-2 text-[#b9c0c3]">
              <li>
                <Link href="/technical" className="inline-flex items-center gap-1 hover:text-white">
                  ฝ่ายเทคนิค <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              <li>
                <Link href="/chang-suek" className="inline-flex items-center gap-1 hover:text-white">
                  ช้างศึก ทีมชาติไทย <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              <li>
                <Link href="/talent-id/scout/login" className="hover:text-white">
                  สำหรับสเกาต์
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
