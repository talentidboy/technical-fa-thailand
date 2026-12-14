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
    <div className="tid-light min-h-svh bg-tid-bg px-4 text-tid-text">
      <header className="mx-auto flex h-16 max-w-md items-center">
        <Link href="/talent-id" className="leading-none">
          <span className={`${tf} block text-xl font-bold tracking-[0.08em] text-tid-gold-ink`}>TALENT ID</span>
          <span className="mt-1 block text-[9px] tracking-[0.15em] text-tid-muted">SCOUT · PRIVATE DATA</span>
        </Link>
      </header>
      <main>{children}</main>
    </div>
  );
}
