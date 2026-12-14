"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarRange, House, IdCard, LogOut, QrCode, UserPen } from "lucide-react";
import { playerLogout } from "@/app/talent-id/account-actions";
import { Shell, pickActive } from "./Shell";

// โครงหน้าของนักกีฬา: หน้าของนักกีฬา · โปรไฟล์และ Player ID · แก้ไขข้อมูล
const NAV = [
  { href: "/talent-id/me", label: "หน้าของนักกีฬา", icon: House, exact: true },
  { href: "/talent-id/me/profile", label: "โปรไฟล์และ Player ID", icon: IdCard },
  { href: "/talent-id/me/edit", label: "แก้ไขข้อมูลส่วนตัว", icon: UserPen },
];

export function PlayerChrome({ name, code, children }: { name: string; code: string | null; gender: string | null; children: React.ReactNode }) {
  const path = usePathname();
  const active = pickActive(NAV, path);
  return (
    <Shell
      sections={[
        { label: "", items: NAV.map((n) => ({ href: n.href, label: n.label, icon: n.icon, active: n === active })) },
        { label: "Talent ID", items: [{ href: "/talent-id#events", label: "อีเวนต์ทั้งหมด", icon: CalendarRange }] },
      ]}
      title={active?.label ?? "หน้าของนักกีฬา"}
      tabs={[
        { href: "/talent-id/me", label: "หน้าของฉัน", icon: House, active: active?.href === "/talent-id/me" },
        { href: "/talent-id/me/profile#qr", label: "QR วันงาน", icon: QrCode },
        { href: "/talent-id/me/profile", label: "โปรไฟล์", icon: IdCard, active: active?.href === "/talent-id/me/profile" },
        { href: "/talent-id#events", label: "อีเวนต์", icon: CalendarRange },
      ]}
      tools={
        <>
          <form action={playerLogout}>
            <button className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm text-tid-muted transition-colors hover:bg-tid-hover hover:text-tid-text">
              <LogOut className="h-4 w-4" /> ออกจากระบบ
            </button>
          </form>
        </>
      }
      foot={
        <>
          <p className="truncate text-tid-text-2">{name}</p>
          {code && <p>Player ID {code}</p>}
          <p className="mt-2">
            <Link href="/talent-id" className="hover:text-tid-gold-ink">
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
