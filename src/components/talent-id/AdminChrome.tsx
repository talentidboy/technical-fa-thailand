"use client";

import { useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Binoculars, CalendarClock, ClipboardList, Database, ExternalLink, Flag, LayoutDashboard, Mail, ScanLine, Star } from "lucide-react";
import { setAdminGender } from "@/app/talent-id/manage/actions";
import { Shell, pickActive, seg } from "./Shell";

// โครงฝั่งเจ้าหน้าที่: เมนูแบ่ง 3 กลุ่ม (ภาพรวม · งานของอีเวนต์เรียงตามขั้นตอน · ข้อมูล) · สลับฐานข้อมูลชาย/หญิง (จำไว้ในคุกกี้) · ลิงก์ไปหน้านักกีฬา
// เมนูที่ทำงานกับอีเวนต์ (ผู้สมัคร · คำเชิญ · จัดทีม · ลงทะเบียน · ประเมิน) พกอีเวนต์ที่เลือกอยู่ไปด้วย (?event=)
const NAV = [
  { href: "/talent-id/manage", label: "ภาพรวม", icon: LayoutDashboard, exact: true, group: "" },
  { href: "/talent-id/manage/events", label: "อีเวนต์ทั้งหมด", icon: CalendarClock, group: "อีเวนต์" },
  { href: "/talent-id/manage/applicants", label: "ผู้สมัคร", icon: ClipboardList, ev: true, group: "อีเวนต์" },
  { href: "/talent-id/manage/invites", label: "เรียกตัว / คำเชิญ", icon: Mail, ev: true, group: "อีเวนต์" },
  { href: "/talent-id/manage/teams", label: "จัดทีมและพิมพ์ใบรายชื่อ", icon: Flag, ev: true, group: "อีเวนต์" },
  { href: "/talent-id/manage/checkin", label: "ลงทะเบียนหน้างาน", icon: ScanLine, ev: true, group: "อีเวนต์" },
  { href: "/talent-id/manage/scout", label: "ประเมิน Scout", icon: Star, ev: true, secret: true, group: "อีเวนต์" },
  { href: "/talent-id/manage/players", label: "ฐานข้อมูลนักกีฬา", icon: Database, group: "ข้อมูล" },
  { href: "/talent-id/manage/scouts", label: "บัญชีสเกาต์", icon: Binoculars, group: "ข้อมูล" },
];
const TITLES: Record<string, string> = { "/talent-id/manage/events": "อีเวนต์", "/talent-id/manage/applicants": "ผู้สมัครอีเวนต์" };

export function AdminChrome({ gender, email, children }: { gender: "M" | "F"; email: string; children: React.ReactNode }) {
  const path = usePathname();
  const sp = useSearchParams();
  const router = useRouter();
  const [pending, start] = useTransition();
  const eventId = sp.get("event") ?? path.match(/^\/talent-id\/manage\/events\/(\d+)/)?.[1];
  const active = pickActive(NAV, path);

  const item = (n: (typeof NAV)[number]) => ({
    href: "ev" in n && n.ev && eventId ? `${n.href}?event=${eventId}` : n.href,
    label: n.label,
    icon: n.icon,
    active: n === active,
    badge: "secret" in n && n.secret ? <span className="text-xs text-[#ff9b9b]">ลับ</span> : undefined,
  });
  const sections = ["", "อีเวนต์", "ข้อมูล"].map((g) => ({ label: g, items: NAV.filter((n) => n.group === g).map(item) }));
  // แถบล่างบนโทรศัพท์: งานที่ทำบนมือถือบ่อย (สแกนลงทะเบียนวันงาน · ผู้สมัคร · ค้นนักกีฬา) — ที่เหลืออยู่ในปุ่มเมนู
  const SHORT: Record<string, string> = { "/talent-id/manage/checkin": "สแกนวันงาน", "/talent-id/manage/players": "นักกีฬา" };
  const tabs = ["/talent-id/manage", "/talent-id/manage/applicants", "/talent-id/manage/checkin", "/talent-id/manage/players"].map((h) => {
    const n = NAV.find((x) => x.href === h)!;
    const { href, icon, active: on } = item(n);
    return { href, icon, active: on, label: SHORT[h] ?? n.label };
  });

  return (
    <Shell
      sections={sections}
      tabs={tabs}
      title={(active && (TITLES[active.href] ?? active.label)) ?? "Talent ID"}
      tools={
        <>
          {/* สลับฐานข้อมูลชาย/หญิง */}
          <span className="hidden text-sm text-[#8b9499] sm:inline">ฐานข้อมูล</span>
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
                {g === "M" ? "ชาย" : "หญิง"}
              </button>
            ))}
          </div>
          <Link
            href="/talent-id"
            target="_blank"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm text-[#9aa2a7] transition-colors hover:bg-[#181b1d] hover:text-[#f5f5f1]"
          >
            หน้านักกีฬา <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </>
      }
      foot={
        <>
          <p className="truncate">{email}</p>
          <Link href="/admin" className="mt-1 inline-block hover:text-[#f5f5f1]">
            ระบบจัดการอื่นของสมาคมฯ
          </Link>
        </>
      }
    >
      {children}
    </Shell>
  );
}
