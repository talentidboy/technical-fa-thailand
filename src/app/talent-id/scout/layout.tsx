import Link from "next/link";
import { getScoutUser } from "@/lib/talent-id/data";
import { ScoutChrome } from "@/components/talent-id/ScoutChrome";
import { tf } from "@/components/talent-id/TidUi";
import "@/components/talent-id/tid-theme.css";

export const metadata = { title: "Talent ID — สเกาต์", robots: { index: false } };

// พื้นที่ของสเกาต์ (บัญชีแยก): ล็อกอินแล้ว = โครงแถบเมนู SCOUT WORKSPACE · ยังไม่ล็อกอิน = หน้าเข้าสู่ระบบเรียบๆ
export default async function ScoutLayout({ children }: { children: React.ReactNode }) {
  const me = await getScoutUser();
  if (me)
    return (
      <ScoutChrome name={me.scout.name} email={me.user.email}>
        {children}
      </ScoutChrome>
    );
  return (
    <div className="tid-dark min-h-svh bg-[#0d0f10] px-4 text-[#f5f5f1]">
      <header className="mx-auto flex h-16 max-w-md items-center">
        <Link href="/talent-id" className="leading-none">
          <span className={`${tf} block text-xl font-bold tracking-[0.08em] text-[#f2c62e]`}>TALENT ID</span>
          <span className="mt-1 block text-[9px] tracking-[0.15em] text-[#9aa2a7]">SCOUT · PRIVATE DATA</span>
        </Link>
      </header>
      <main>{children}</main>
    </div>
  );
}
