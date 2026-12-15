"use client";

import { useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Binoculars, CalendarClock, Database, ExternalLink, LayoutDashboard, NotebookPen, ScanLine } from "lucide-react";
import { setAdminGender } from "@/app/talent-id/manage/actions";
import { Shell, pickActive, seg } from "./Shell";

// โครงฝั่งเจ้าหน้าที่ (ธีมขาว): เมนูสั้น ภาพรวม · อีเวนต์ · ข้อมูล · เครื่องมือ (IDP) — งานของแต่ละอีเวนต์ (ผู้สมัคร · เรียกตัว · จัดทีม · ลงทะเบียน · ประเมิน) อยู่ในกล่องอีเวนต์
// สลับฐานข้อมูลชาย/หญิง (จำไว้ในคุกกี้) · ลิงก์ไปหน้านักกีฬา
const NAV = [
  { href: "/talent-id/manage", label: "ภาพรวม", icon: LayoutDashboard, exact: true, group: "" },
  { href: "/talent-id/manage/events", label: "อีเวนต์", icon: CalendarClock, group: "" },
  { href: "/talent-id/manage/players", label: "ฐานข้อมูลนักกีฬา", icon: Database, group: "ข้อมูล" },
  { href: "/talent-id/manage/scouts", label: "บัญชีสเกาต์", icon: Binoculars, group: "ข้อมูล" },
  { href: "/talent-id/manage/idp", label: "IDP แผนพัฒนารายบุคคล", icon: NotebookPen, group: "เครื่องมือ" },
];

export function AdminChrome({ gender, email, children }: { gender: "M" | "F"; email: string; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [pending, start] = useTransition();
  const eventId = path.match(/^\/talent-id\/manage\/events\/(\d+)/)?.[1];
  const scanning = path.endsWith("/checkin");
  const active = pickActive(NAV, path);

  const sections = ["", "ข้อมูล", "เครื่องมือ"].map((g) => ({
    label: g,
    items: NAV.filter((n) => n.group === g).map((n) => ({ href: n.href, label: n.label, icon: n.icon, active: n === active })),
  }));
  // แถบล่างบนโทรศัพท์: ภาพรวม · อีเวนต์ · สแกนวันงาน (อีเวนต์ที่เปิดอยู่ หรือที่ใกล้ที่สุด) · นักกีฬา — ที่เหลืออยู่ในปุ่มเมนู
  const tab = (h: string, label: string) => {
    const n = NAV.find((x) => x.href === h)!;
    return { href: h, icon: n.icon, label, active: n === active && !scanning };
  };
  const tabs = [
    tab("/talent-id/manage", "ภาพรวม"),
    tab("/talent-id/manage/events", "อีเวนต์"),
    { href: eventId ? `/talent-id/manage/events/${eventId}/checkin` : "/talent-id/manage/checkin", icon: ScanLine, label: "สแกนวันงาน", active: scanning },
    tab("/talent-id/manage/players", "นักกีฬา"),
  ];

  return (
    <Shell
      theme="light"
      sections={sections}
      tabs={tabs}
      title={active?.label ?? "Talent ID"}
      tools={
        <>
          {/* สลับฐานข้อมูลชาย/หญิง */}
          <span className="hidden text-sm text-tid-dim sm:inline">ฐานข้อมูล</span>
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
          <Link href="/talent-id" target="_blank" className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm text-tid-muted transition-colors hover:bg-tid-hover hover:text-tid-text">
            หน้านักกีฬา <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </>
      }
      foot={
        <>
          <p className="truncate">{email}</p>
          <Link href="/admin" className="mt-1 inline-block hover:text-tid-text">
            ระบบจัดการอื่นของสมาคมฯ
          </Link>
        </>
      }
    >
      {children}
    </Shell>
  );
}
