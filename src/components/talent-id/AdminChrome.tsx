"use client";

import { useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, Binoculars, Brain, CalendarClock, Database, NotebookPen, ScanLine } from "lucide-react";
import { setAdminGender } from "@/app/talent-id/manage/actions";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { AdminMenu, MenuBrand } from "@/components/admin/AdminMenu";
import { ManageExits } from "@/components/admin/ManageExits";
import { SidebarShell } from "@/components/admin/SidebarShell";
import { pickActive, seg } from "./Shell";
import "./tid-theme.css";

// โครงฝั่งเจ้าหน้าที่ของ Talent ID: แถบซ้ายแบบเดียวกับระบบจัดการทุกหมวด · เนื้อหาใช้สีของ Talent ID (พื้นขาว)
// งานของแต่ละอีเวนต์ (ผู้สมัคร · เรียกตัว · จัดทีม · ลงทะเบียน · ประเมิน) อยู่ในกล่องอีเวนต์ · สลับฐานข้อมูลชาย/หญิง (จำไว้ในคุกกี้)
const NAV = [
  { href: "/talent-id/manage/events", label: "อีเวนต์", icon: CalendarClock, group: "" },
  { href: "/talent-id/manage/players", label: "นักกีฬา", icon: Database, group: "" },
  { href: "/talent-id/manage/physical", label: "สมรรถภาพร่างกาย", icon: Activity, group: "" },
  { href: "/talent-id/manage/mental", label: "แบบทดสอบความกดดัน", icon: Brain, group: "" },
  { href: "/talent-id/manage/scouts", label: "บัญชีสเกาต์", icon: Binoculars, group: "" },
  { href: "/talent-id/manage/idp", label: "IDP แผนพัฒนารายบุคคล", icon: NotebookPen, group: "" },
];

export function AdminChrome({ gender, email, isAdmin, children }: { gender: "M" | "F"; email: string; isAdmin: boolean; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [pending, start] = useTransition();
  const eventId = path.match(/^\/talent-id\/manage\/events\/(\d+)/)?.[1];
  const scanning = path.endsWith("/checkin");
  const active = pickActive(NAV, path);

  const groups = [""].map((g) => ({
    title: g || undefined,
    items: NAV.filter((n) => n.group === g).map((n) => ({ href: n.href, label: n.label, icon: n.icon, active: n === active })),
  }));

  // แถบล่างบนโทรศัพท์: อีเวนต์ · สแกนวันงาน (อีเวนต์ที่เปิดอยู่ หรือที่ใกล้ที่สุด) · นักกีฬา · IDP — เมนูเต็มอยู่ในปุ่มเมนูมุมบน
  const tabs = [
    { href: "/talent-id/manage/events", label: "อีเวนต์", icon: CalendarClock, active: active?.href === "/talent-id/manage/events" && !scanning },
    { href: eventId ? `/talent-id/manage/events/${eventId}/checkin` : "/talent-id/manage/checkin", label: "สแกนวันงาน", icon: ScanLine, active: scanning },
    { href: "/talent-id/manage/players", label: "นักกีฬา", icon: Database, active: active?.href === "/talent-id/manage/players" },
    { href: "/talent-id/manage/idp", label: "IDP", icon: NotebookPen, active: active?.href === "/talent-id/manage/idp" },
  ];

  return (
    <div className="min-h-svh bg-white lg:flex">
      <SidebarShell brand={<MenuBrand href="/talent-id/manage/events" title="Talent ID" logo={<BrandLogo tone="navy" className="h-9" />} />}>
        <AdminMenu label="เมนู Talent ID" groups={groups} />
        <ManageExits site="/talent-id" email={email} roleLabel={isAdmin ? "ผู้ดูแลระบบ" : "เจ้าหน้าที่"} />
      </SidebarShell>

      <div className="tid-light min-w-0 flex-1 bg-tid-bg text-tid-text print:bg-white print:text-black">
        <header className="flex min-h-16 items-center justify-end gap-3 border-b border-tid-line-soft px-4 py-2.5 print:hidden sm:px-8 lg:sticky lg:top-0 lg:z-30 lg:bg-tid-bg">
          <span className="text-sm text-tid-dim">ฐานข้อมูล</span>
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
        </header>
        <main className="mx-auto max-w-[1400px] px-4 pb-28 pt-6 print:max-w-none print:p-0 sm:px-8 sm:pt-8 lg:pb-8">{children}</main>
        <nav aria-label="เมนูลัด" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-tid-line-soft bg-tid-bg pb-[env(safe-area-inset-bottom)] print:hidden lg:hidden">
          {tabs.map((t) => (
            <Link key={t.label} href={t.href} aria-current={t.active ? "page" : undefined} className={`flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-xs ${t.active ? "font-semibold text-tid-text" : "text-tid-dim"}`}>
              <t.icon aria-hidden className={`h-5 w-5 ${t.active ? "text-tid-gold-ink" : ""}`} />
              <span className="max-w-full truncate">{t.label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
