"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Activity, Brain, CalendarRange, House, IdCard, LogOut, NotebookPen, QrCode } from "lucide-react";
import { playerLogout } from "@/app/talent-id/account-actions";
import { Shell, pickActive } from "./Shell";
import { QrDialog } from "./QrDialog";
import { PLAYER_QR_NOTE } from "@/lib/talent-id/constants";

// โครงหน้าของนักกีฬา: หน้าของนักกีฬา · อีเวนต์ · โปรไฟล์และ Player ID (แก้ไขข้อมูลอยู่ในโปรไฟล์) · กลุ่มเครื่องมือ (IDP · ทดสอบร่างกาย · ความกดดัน)
const NAV = [
  { href: "/talent-id/me", label: "หน้าของนักกีฬา", icon: House, exact: true, group: "" },
  { href: "/talent-id/me/events", label: "อีเวนต์", icon: CalendarRange, group: "" },
  { href: "/talent-id/me/profile", label: "โปรไฟล์และ Player ID", icon: IdCard, group: "" },
  { href: "/talent-id/me/idp", label: "IDP แผนพัฒนาตัวเอง", icon: NotebookPen, group: "เครื่องมือ" },
  { href: "/talent-id/me/physical", label: "ทดสอบสมรรถภาพร่างกาย", icon: Activity, group: "เครื่องมือ" },
  { href: "/talent-id/me/mental", label: "แบบทดสอบความกดดัน", icon: Brain, group: "เครื่องมือ" },
];

// qr = svg ของ QR ประจำตัว (สร้างใน layout) → แท็บ "QR วันงาน" บนโทรศัพท์กดแล้วเด้งขึ้นทันที
export function PlayerChrome({ name, code, qr, children }: { name: string; code: string | null; gender: string | null; qr: string | null; children: React.ReactNode }) {
  const path = usePathname();
  const [qrOpen, setQrOpen] = useState(false);
  const active = pickActive(NAV, path);
  return (
    <Shell
      theme="light"
      sections={["", "เครื่องมือ"].map((g) => ({ label: g, items: NAV.filter((n) => n.group === g).map((n) => ({ href: n.href, label: n.label, icon: n.icon, active: n === active })) }))}
      title={active?.label ?? "หน้าของนักกีฬา"}
      tabs={[
        { href: "/talent-id/me", label: "หน้าของฉัน", icon: House, active: active?.href === "/talent-id/me" },
        ...(qr ? [{ href: "#qr", label: "QR วันงาน", icon: QrCode, onClick: () => setQrOpen(true) }] : []),
        { href: "/talent-id/me/profile", label: "โปรไฟล์", icon: IdCard, active: active?.href === "/talent-id/me/profile" },
        { href: "/talent-id/me/events", label: "อีเวนต์", icon: CalendarRange, active: active?.href === "/talent-id/me/events" },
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
      {qr && <QrDialog svg={qr} title="QR ประจำตัว" code={code ?? undefined} note={PLAYER_QR_NOTE} open={qrOpen} onClose={() => setQrOpen(false)} />}
    </Shell>
  );
}
