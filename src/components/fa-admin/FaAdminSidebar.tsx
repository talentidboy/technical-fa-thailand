"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ArrowUpRight, FileText, Handshake, KeyRound, LayoutDashboard, Link2, LogOut, Menu, Newspaper, Phone, Shirt, UserRound, Users, UsersRound, type LucideIcon } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { SidebarShell } from "@/components/admin/SidebarShell";
import { faLogout } from "@/app/fa-admin/actions";
import { NT_NAME } from "@/lib/nt-labels";

type Item = { href: string; label: string; icon: LucideIcon; match?: string };

// แถบซ้ายของหลังบ้านเว็บ FA Thailand — แยกจากระบบจัดการฝ่ายเทคนิค (สีกรมท่า-ทองของเว็บสมาคมฯ)
export function FaAdminSidebar({ email, isAdmin }: { email: string; isAdmin: boolean }) {
  const pathname = usePathname();
  const groups: { title: string; items: Item[] }[] = [
    {
      title: "เนื้อหา",
      items: [
        { href: "/fa-admin", label: "ภาพรวม", icon: LayoutDashboard },
        { href: "/fa-admin/news", label: "ข่าว", icon: Newspaper, match: "/fa-admin/news" },
        { href: "/fa-admin/content/menu", label: "แถบเมนู", icon: Menu },
        { href: "/fa-admin/content/quicklinks", label: "ลิงก์ด่วนหน้าแรก", icon: Link2 },
      ],
    },
    {
      title: NT_NAME,
      items: [
        { href: "/fa-admin/teams", label: "ทีมชาติทุกชุด", icon: Shirt, match: "/fa-admin/teams" },
        { href: "/fa-admin/content/coaches", label: "ทำเนียบโค้ช", icon: UserRound },
      ],
    },
    {
      title: "สมาคมฯ",
      items: [
        { href: "/fa-admin/content/board", label: "สภากรรมการ", icon: UsersRound },
        { href: "/fa-admin/content/documents", label: "เอกสาร", icon: FileText },
        { href: "/fa-admin/content/sponsors", label: "ผู้สนับสนุน", icon: Handshake },
        { href: "/fa-admin/content/contact", label: "ติดต่อ", icon: Phone },
      ],
    },
    ...(isAdmin ? [{ title: "ระบบ", items: [{ href: "/fa-admin/users", label: "ผู้ใช้งาน", icon: Users }] }] : []),
  ];
  const active = (it: Item) => pathname === it.href || (!!it.match && pathname.startsWith(it.match));

  const brand = (
    <Link href="/fa-admin" className="flex min-w-0 items-center gap-2.5">
      <BrandLogo tone="white" className="h-9" />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold leading-tight text-white">เว็บ FA Thailand</span>
        <span className="block truncate text-[11px] text-white/50">ระบบจัดการเนื้อหา</span>
      </span>
    </Link>
  );

  return (
    <SidebarShell brand={brand} bg="#041627" accent="#E3C46B">
      {isAdmin && (
        <div className="flex-none px-3">
          <Link href="/admin" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-white/70 ring-1 ring-white/15 transition-colors hover:bg-white/10 hover:text-white">
            <ArrowLeft className="h-4 w-4 flex-none" />
            ระบบจัดการฝ่ายเทคนิค
          </Link>
        </div>
      )}
      <nav aria-label="เมนูหลังบ้านเว็บ FA Thailand" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {groups.map((g) => (
          <div key={g.title} className="space-y-0.5">
            <p className="px-3 pb-1.5 text-[11px] font-semibold text-white/40">{g.title}</p>
            {g.items.map((it) => {
              const on = active(it);
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  aria-current={on ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${on ? "bg-white text-[#041627]" : "text-white/75 hover:bg-white/10 hover:text-white"}`}
                >
                  <it.icon className="h-4.5 w-4.5 flex-none" />
                  {it.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="flex-none border-t border-white/10">
        <div className="px-3 py-2.5">
          <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white">
            <ArrowUpRight className="h-4 w-4 flex-none text-white/45" />
            ดูหน้าเว็บ FA Thailand
          </a>
        </div>
        <div className="border-t border-white/10 px-3 py-3">
          <Link href="/fa-admin/account" title="เปลี่ยนรหัสผ่าน" className="flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-white/10">
            <span className="flex h-9 w-9 flex-none items-center justify-center rounded-md bg-white/10 text-sm font-semibold uppercase text-[#E3C46B]">{email.charAt(0)}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-white">{email}</span>
              <span className="block text-[11px] text-white/50">{isAdmin ? "ผู้ดูแลระบบ" : "เจ้าหน้าที่เว็บ FA Thailand"} · เปลี่ยนรหัสผ่าน</span>
            </span>
            <KeyRound className="h-4 w-4 flex-none text-white/40" />
          </Link>
          <form action={faLogout}>
            <button type="submit" className="mt-1 flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-white/60 transition-colors hover:bg-white/10 hover:text-white">
              <LogOut className="h-4 w-4 flex-none" />
              ออกจากระบบ
            </button>
          </form>
        </div>
      </div>
    </SidebarShell>
  );
}
