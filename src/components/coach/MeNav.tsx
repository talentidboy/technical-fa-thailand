"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserRound, GraduationCap, IdCard, Settings, Bell, ClipboardList } from "lucide-react";

// "หน้าของฉัน" ไม่ใช้คำว่า "หน้าแรก"/ไอคอนบ้าน เพราะสองอย่างนั้นสงวนไว้ให้ปุ่มกลับหน้าแรกของเว็บ (HomeButton) ทุกหมวด
const LINKS = [
  { href: "/me", label: "หน้าของฉัน", icon: UserRound },
  { href: "/me/courses", label: "การอบรม", icon: GraduationCap },
  { href: "/me/card", label: "บัตรของฉัน", icon: IdCard },
  { href: "/me/settings", label: "ตั้งค่า", icon: Settings },
];

// teaching = แอดมินดึงมาเป็นวิทยากร → มีเมนู "งานวิทยากร" เพิ่ม
const linksFor = (teaching: boolean) => (teaching ? [...LINKS.slice(0, 2), { href: "/me/teaching", label: "งานวิทยากร", icon: ClipboardList }, ...LINKS.slice(2)] : LINKS);

export function MeNav({ teaching = false }: { teaching?: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="เมนูผู้ฝึกสอน" className="ml-6 hidden h-full items-stretch gap-1 lg:flex">
      {linksFor(teaching).map(({ href, label }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex items-center whitespace-nowrap border-b-3 px-3.5 pt-0.5 text-[15px] font-medium transition-colors ${active ? "border-[#e3bb63] text-white" : "border-transparent text-white/75 hover:text-white"}`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

// เมนูล่างจอสำหรับมือถือ/แท็บเล็ต — ไอคอนพร้อมชื่อทุกปุ่ม
export function MeTabBar({ teaching = false }: { teaching?: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="เมนูผู้ฝึกสอน" className="fixed inset-x-0 bottom-0 z-30 border-t border-adm-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="mx-auto flex max-w-xl">
        {linksFor(teaching).map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <li key={href} className="min-w-0 flex-1">
              <Link href={href} aria-current={active ? "page" : undefined} className={`flex h-16 flex-col items-center justify-center gap-1 whitespace-nowrap text-[13px] font-medium ${active ? "text-adm-blue" : "text-adm-soft"}`}>
                <Icon className="h-5.5 w-5.5" strokeWidth={active ? 2.4 : 1.9} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function NotificationBell({ unread = 0 }: { unread?: number }) {
  const active = usePathname() === "/me/notifications";
  return (
    <Link
      href="/me/notifications"
      aria-label={unread ? `การแจ้งเตือน (${unread} ใหม่)` : "การแจ้งเตือน"}
      aria-current={active ? "page" : undefined}
      className={`relative inline-flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${active ? "bg-white/15 text-white" : "text-white/80 hover:bg-white/10 hover:text-white"}`}
    >
      <Bell className="h-5 w-5" />
      {unread > 0 && (
        <span className="absolute right-0 top-0 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">{unread > 9 ? "9+" : unread}</span>
      )}
    </Link>
  );
}
