"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, ChevronUp, ExternalLink, FileText, Handshake, House, KeyRound, LogOut, Menu, Newspaper, Phone, Shirt, UserCog, UserRound, UsersRound, X, type LucideIcon } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { faLogout } from "@/app/fa-admin/actions";
import { NT_NAME } from "@/lib/nt-labels";

type Item = { href: string; label: string; icon: LucideIcon; deep?: boolean };

const link = "flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium transition-colors";
const quiet = `${link} text-adm-soft hover:bg-adm-bg hover:text-adm-ink`;

// เมนูของหลังบ้านเว็บ FA Thailand: จอใหญ่ = แถบซ้ายสีขาว · จอเล็ก = แถบบน + ลิ้นชักจากซ้าย (เมนูชุดเดียวกัน)
export function FaAdminSidebar({ email, isAdmin }: { email: string; isAdmin: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const groups: { title?: string; items: Item[] }[] = [
    {
      items: [
        { href: "/fa-admin", label: "หน้าแรก", icon: House },
        { href: "/fa-admin/news", label: "ข่าว", icon: Newspaper, deep: true },
      ],
    },
    {
      title: NT_NAME,
      items: [
        { href: "/fa-admin/teams", label: "ทีมและการเรียกตัว", icon: Shirt, deep: true },
        { href: "/fa-admin/players", label: "นักฟุตบอล", icon: UsersRound, deep: true },
        { href: "/fa-admin/content/coaches", label: "โค้ชชุดใหญ่", icon: UserRound },
      ],
    },
    {
      title: "ข้อมูลสมาคมฯ",
      items: [
        { href: "/fa-admin/content/documents", label: "เอกสาร", icon: FileText },
        { href: "/fa-admin/content/sponsors", label: "ผู้สนับสนุน", icon: Handshake },
        { href: "/fa-admin/content/contact", label: "ติดต่อ", icon: Phone },
      ],
    },
  ];

  const brand = (
    <Link href="/fa-admin" className="flex min-w-0 items-center gap-3">
      <BrandLogo tone="navy" className="h-9" />
      <span className="truncate text-[15px] font-semibold text-adm-ink">จัดการเว็บ</span>
    </Link>
  );

  const menu = (
    <>
      <nav aria-label="เมนูหลังบ้านเว็บ FA Thailand" className="flex-1 space-y-5 overflow-y-auto px-3 pb-4 pt-2">
        {groups.map((g, i) => (
          <div key={i} className="space-y-0.5">
            {g.title && <p className="px-3 pb-1 text-[13px] text-adm-faint">{g.title}</p>}
            {g.items.map((it) => {
              const on = pathname === it.href || (!!it.deep && pathname.startsWith(`${it.href}/`));
              return (
                <Link key={it.href} href={it.href} aria-current={on ? "page" : undefined} className={on ? `${link} bg-adm-tint text-adm-blue` : quiet}>
                  <it.icon className="h-5 w-5 flex-none" strokeWidth={on ? 2.2 : 1.8} />
                  {it.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="flex-none space-y-0.5 border-t border-adm-line p-3">
        <a href="/" target="_blank" rel="noreferrer" className={quiet}>
          <ExternalLink className="h-5 w-5 flex-none" strokeWidth={1.8} />
          เปิดหน้าเว็บจริง
        </a>
        {/* บัญชีของฉัน: เปิดดูเมนูย่อย (เปลี่ยนรหัสผ่าน · ผู้ใช้งาน · ออกจากระบบ) */}
        <details className="group">
          <summary className={`${quiet} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
            <span className="-ml-1 flex h-7 w-7 flex-none items-center justify-center rounded-full bg-adm-blue text-sm font-semibold uppercase text-white">{email.charAt(0)}</span>
            <span className="min-w-0 flex-1 truncate">{email}</span>
            <ChevronUp className="h-4 w-4 flex-none transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-0.5 space-y-0.5">
            {isAdmin && (
              <>
                <Link href="/fa-admin/users" className={quiet}>
                  <UserCog className="h-5 w-5 flex-none" strokeWidth={1.8} />
                  บัญชีเจ้าหน้าที่
                </Link>
                <Link href="/admin" className={quiet}>
                  <ArrowLeftRight className="h-5 w-5 flex-none" strokeWidth={1.8} />
                  ไประบบฝ่ายเทคนิค
                </Link>
              </>
            )}
            <Link href="/fa-admin/account" className={quiet}>
              <KeyRound className="h-5 w-5 flex-none" strokeWidth={1.8} />
              เปลี่ยนรหัสผ่าน
            </Link>
            <form action={faLogout}>
              <button type="submit" className={`${quiet} w-full`}>
                <LogOut className="h-5 w-5 flex-none" strokeWidth={1.8} />
                ออกจากระบบ
              </button>
            </form>
          </div>
        </details>
      </div>
    </>
  );

  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-64 flex-none flex-col border-r border-adm-line bg-white lg:flex">
        <div className="flex h-18 flex-none items-center px-6">{brand}</div>
        {menu}
      </aside>

      <div className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-adm-line bg-white px-4 lg:hidden">
        {brand}
        <button type="button" onClick={() => setOpen(true)} aria-label="เปิดเมนู" aria-expanded={open} className="-mr-2 flex h-11 w-11 flex-none items-center justify-center rounded-xl text-adm-ink hover:bg-adm-bg">
          <Menu className="h-6 w-6" />
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="เมนู">
          <button type="button" aria-label="ปิดเมนู" onClick={() => setOpen(false)} className="absolute inset-0 bg-[#101d30]/45" />
          <div className="absolute inset-y-0 left-0 flex w-[min(19rem,85vw)] flex-col bg-white shadow-2xl" onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
            <div className="flex h-14 flex-none items-center justify-between pl-4 pr-2">
              {brand}
              <button type="button" onClick={() => setOpen(false)} aria-label="ปิดเมนู" className="flex h-11 w-11 items-center justify-center rounded-xl text-adm-soft hover:bg-adm-bg">
                <X className="h-5 w-5" />
              </button>
            </div>
            {menu}
          </div>
        </div>
      )}
    </>
  );
}
