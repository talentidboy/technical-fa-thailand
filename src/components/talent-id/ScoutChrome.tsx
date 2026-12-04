"use client";

import { usePathname } from "next/navigation";
import { LogOut, Star } from "lucide-react";
import { scoutLogout } from "@/app/talent-id/scout/actions";
import { Shell, seg } from "./Shell";

// โครงของสเกาต์ (SCOUT WORKSPACE · บัญชีแยก): อีเวนต์ที่ได้รับมอบหมาย → กระดานประเมิน (ข้อมูลลับ)
export function ScoutChrome({ name, email, children }: { name: string; email: string; children: React.ReactNode }) {
  const path = usePathname();
  const onEvent = path.startsWith("/talent-id/scout/events/");
  return (
    <Shell
      sections={[
        {
          label: "SCOUT WORKSPACE",
          items: [{ href: "/talent-id/scout", label: "อีเวนต์ที่ต้องประเมิน", icon: Star, active: true, badge: <span className="rounded-full bg-[#422629] px-2 py-0.5 text-[10px] text-[#ffaaaa]">ลับ</span> }],
        },
      ]}
      title={onEvent ? "ประเมินนักกีฬา" : "อีเวนต์ที่ต้องประเมิน"}
      tools={
        <>
          <div className={seg.wrap} aria-label="บัญชี">
            <span className={seg.item(true)}>SCOUT</span>
          </div>
          <form action={scoutLogout}>
            <button aria-label="ออกจากระบบ" title="ออกจากระบบ" className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#252a2d] text-[#aeb6b9] transition-colors hover:text-[#f2c62e]">
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </>
      }
      foot={
        <>
          <p className="tracking-[0.08em]">TALENT ID · SCOUT</p>
          <p className="mt-1 truncate text-[#d9dfdd]">{name}</p>
          <p className="truncate">{email}</p>
        </>
      }
    >
      {children}
    </Shell>
  );
}
