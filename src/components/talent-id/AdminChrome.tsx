"use client";

import { useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Binoculars, CalendarClock, ClipboardList, Database, Flag, LayoutDashboard, Mail, ScanLine, Star } from "lucide-react";
import { setAdminGender } from "@/app/talent-id/manage/actions";
import { Shell, pickActive, seg } from "./Shell";

// โครงฝั่งเจ้าหน้าที่ (ADMIN WORKSPACE) ตามต้นแบบ: เมนูงานเรียงตามขั้นตอน · สลับ ADMIN/PLAYER · สลับฐานข้อมูลชาย/หญิง (จำไว้ในคุกกี้)
// เมนูที่ทำงานกับอีเวนต์ (ผู้สมัคร · คำเชิญ · จัดทีม · ลงทะเบียน · ประเมิน) พกอีเวนต์ที่เลือกอยู่ไปด้วย (?event=)
const NAV = [
  { href: "/talent-id/manage", label: "ภาพรวม", icon: LayoutDashboard, exact: true },
  { href: "/talent-id/manage/events", label: "จัดการอีเวนต์", icon: CalendarClock },
  { href: "/talent-id/manage/applicants", label: "ผู้สมัคร", icon: ClipboardList, ev: true },
  { href: "/talent-id/manage/invites", label: "เรียกตัว / คำเชิญ", icon: Mail, ev: true },
  { href: "/talent-id/manage/teams", label: "จัดทีมและพิมพ์ใบรายชื่อ", icon: Flag, ev: true },
  { href: "/talent-id/manage/checkin", label: "ลงทะเบียนหน้างาน", icon: ScanLine, ev: true },
  { href: "/talent-id/manage/scout", label: "ประเมิน Scout", icon: Star, ev: true, secret: true },
  { href: "/talent-id/manage/players", label: "ฐานข้อมูลนักกีฬา", icon: Database },
  { href: "/talent-id/manage/scouts", label: "บัญชีสเกาต์", icon: Binoculars },
];
const TITLES: Record<string, string> = { "/talent-id/manage": "ภาพรวมระบบ", "/talent-id/manage/applicants": "ผู้สมัครอีเวนต์", "/talent-id/manage/scout": "ประเมิน Scout" };

export function AdminChrome({ gender, email, children }: { gender: "M" | "F"; email: string; children: React.ReactNode }) {
  const path = usePathname();
  const sp = useSearchParams();
  const router = useRouter();
  const [pending, start] = useTransition();
  const eventId = sp.get("event") ?? path.match(/^\/talent-id\/manage\/events\/(\d+)/)?.[1];
  const active = pickActive(NAV, path);

  const items = NAV.map((n) => ({
    href: n.ev && eventId ? `${n.href}?event=${eventId}` : n.href,
    label: n.label,
    icon: n.icon,
    active: n === active,
    badge: n.secret ? <span className="rounded-full bg-[#422629] px-2 py-0.5 text-[10px] text-[#ffaaaa]">ลับ</span> : undefined,
  }));

  return (
    <Shell
      sections={[{ label: "ADMIN WORKSPACE", items }]}
      title={(active && (TITLES[active.href] ?? active.label)) ?? "Talent ID"}
      tools={
        <>
          <div className={seg.wrap} aria-label="บทบาท">
            <span className={seg.item(true)}>ADMIN</span>
            <Link href="/talent-id" title="ดูหน้าฝั่งนักกีฬา" className={seg.item(false)}>
              PLAYER
            </Link>
          </div>
          {/* สลับฐานข้อมูลชาย/หญิง */}
          <div role="radiogroup" aria-label="ฐานข้อมูล" className={`${seg.wrap} ${pending ? "opacity-60" : ""}`}>
            {(["M", "F"] as const).map((g) => (
              <button
                key={g}
                type="button"
                role="radio"
                aria-checked={gender === g}
                onClick={() =>
                  start(async () => {
                    await setAdminGender(g);
                    router.refresh();
                  })
                }
                className={seg.item(gender === g)}
              >
                {g === "M" ? "♂ ชาย" : "♀ หญิง"}
              </button>
            ))}
          </div>
        </>
      }
      foot={
        <>
          <p className="tracking-[0.08em]">TALENT ID PLATFORM · FA THAILAND</p>
          <p className="mt-1 truncate">{email}</p>
          <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
            <Link href="/talent-id" className="hover:text-[#f2c62e]">
              หน้า Talent ID
            </Link>
            <Link href="/admin" className="hover:text-[#f2c62e]">
              ระบบจัดการอื่น
            </Link>
          </p>
        </>
      }
    >
      {children}
    </Shell>
  );
}
