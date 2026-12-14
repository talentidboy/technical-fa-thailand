"use client";

import { usePathname } from "next/navigation";
import { LogOut, Star } from "lucide-react";
import { scoutLogout } from "@/app/talent-id/scout/actions";
import { Shell } from "./Shell";

// โครงของสเกาต์ (SCOUT WORKSPACE · บัญชีแยก): อีเวนต์ที่ได้รับมอบหมาย → กระดานประเมิน (ข้อมูลลับ)
export function ScoutChrome({ name, email, children }: { name: string; email: string; children: React.ReactNode }) {
  const path = usePathname();
  const onEvent = path.startsWith("/talent-id/scout/events/");
  return (
    <Shell
      theme="light"
      sections={[{ label: "", items: [{ href: "/talent-id/scout", label: "อีเวนต์ที่ต้องประเมิน", icon: Star, active: true, badge: <span className="text-xs text-tid-red">ลับ</span> }] }]}
      title={onEvent ? "ประเมินนักกีฬา" : "อีเวนต์ที่ต้องประเมิน"}
      tools={
        <>
          <form action={scoutLogout}>
            <button className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm text-tid-muted transition-colors hover:bg-tid-hover hover:text-tid-text">
              <LogOut className="h-4 w-4" /> ออกจากระบบ
            </button>
          </form>
        </>
      }
      foot={
        <>
          <p className="truncate text-tid-text-2">{name} · สเกาต์</p>
          <p className="truncate">{email}</p>
        </>
      }
    >
      {children}
    </Shell>
  );
}
