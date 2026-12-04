"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarRange, House, IdCard, LogOut, UserPen } from "lucide-react";
import { playerLogout } from "@/app/talent-id/account-actions";
import { Shell, pickActive, seg } from "./Shell";

// โครงหน้าของนักกีฬา (PLAYER PORTAL) ตามต้นแบบ: หน้าของนักกีฬา · โปรไฟล์และ Player ID · แก้ไขข้อมูล
const NAV = [
  { href: "/talent-id/me", label: "หน้าของนักกีฬา", icon: House, exact: true },
  { href: "/talent-id/me/profile", label: "โปรไฟล์และ Player ID", icon: IdCard },
  { href: "/talent-id/me/edit", label: "แก้ไขข้อมูลส่วนตัว", icon: UserPen },
];

export function PlayerChrome({ name, code, gender, children }: { name: string; code: string | null; gender: string | null; children: React.ReactNode }) {
  const path = usePathname();
  const active = pickActive(NAV, path);
  return (
    <Shell
      sections={[
        { label: "PLAYER PORTAL", items: NAV.map((n) => ({ href: n.href, label: n.label, icon: n.icon, active: n === active })) },
        { label: "TALENT ID", items: [{ href: "/talent-id#events", label: "อีเวนต์ทั้งหมด", icon: CalendarRange }] },
      ]}
      title={active?.label ?? "หน้าของนักกีฬา"}
      tools={
        <>
          <div className={seg.wrap} aria-label="บัญชี">
            <span className={seg.item(true)}>PLAYER</span>
          </div>
          {gender && (
            <div className={seg.wrap} aria-label="เพศในโปรไฟล์">
              <span className={seg.item(true)}>{gender === "F" ? "♀ หญิง" : "♂ ชาย"}</span>
            </div>
          )}
          <form action={playerLogout}>
            <button aria-label="ออกจากระบบ" title="ออกจากระบบ" className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#252a2d] text-[#aeb6b9] transition-colors hover:text-[#f2c62e]">
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </>
      }
      foot={
        <>
          <p className="tracking-[0.08em]">TALENT ID · PLAYER PORTAL</p>
          <p className="mt-1 truncate text-[#d9dfdd]">{name}</p>
          {code && <p className="text-[#f2c62e]">{code}</p>}
          <p className="mt-2">
            <Link href="/talent-id" className="hover:text-[#f2c62e]">
              หน้าแรก Talent ID
            </Link>
          </p>
        </>
      }
    >
      {children}
    </Shell>
  );
}
