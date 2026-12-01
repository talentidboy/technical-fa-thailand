import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowUpRight, House, ListChecks, LogOut, Settings } from "lucide-react";
import { logout } from "@/app/login/actions";

// ทางออกของระบบจัดการ — ทุกหมวดใช้ชุดเดียวกัน ลำดับเดียวกัน ที่ท้ายแถบซ้ายเสมอ (มือถือ: ท้ายเมนูลิ้นชัก)
// ศูนย์ควบคุม (งานของทุกหมวด) · ดูหน้าเว็บของหมวดนี้ (ถ้าหมวดมีหน้าเว็บ) · หน้าแรก → แล้วตามด้วยบัญชีของฉัน / ออกจากระบบ
// ไอคอนบ้าน + คำว่า "หน้าแรก" หมายถึงหน้าแรกของเว็บ (/) เสมอ เหมือนปุ่มหน้าแรกมุมขวาบนของหน้าเว็บทุกหมวด
export function ManageExits({ site, hub = false, email, roleLabel }: { site?: string; hub?: boolean; email: string; roleLabel: string }) {
  return (
    <div className="flex-none border-t border-white/10">
      <nav aria-label="ไปส่วนอื่นของเว็บ" className="space-y-0.5 px-3 py-2.5">
        {!hub && <Exit href="/admin" icon={ListChecks} label="ศูนย์ควบคุม" />}
        {site && <Exit href={site} icon={ArrowUpRight} label="ดูหน้าเว็บของหมวดนี้" />}
        <Exit href="/" icon={House} label="หน้าแรก" />
      </nav>
      <div className="border-t border-white/10 px-3 py-3">
        <Link href="/settings" title="ตั้งค่าบัญชี / เปลี่ยนรหัสผ่าน" className="flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-white/10">
          <span className="flex h-9 w-9 flex-none items-center justify-center rounded-md bg-white/10 text-sm font-semibold uppercase text-amber-300">{email.charAt(0)}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-white">{email}</span>
            <span className="block text-[11px] text-white/50">{roleLabel} · ตั้งค่าบัญชี</span>
          </span>
          <Settings className="h-4 w-4 flex-none text-white/40" />
        </Link>
        <form action={logout}>
          <button type="submit" className="mt-1 flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-white/60 transition-colors hover:bg-white/10 hover:text-white">
            <LogOut className="h-4 w-4 flex-none" />
            ออกจากระบบ
          </button>
        </form>
      </div>
    </div>
  );
}

function Exit({ href, icon: Icon, label }: { href: string; icon: LucideIcon; label: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white">
      <Icon className="h-4 w-4 flex-none text-white/45" />
      {label}
    </Link>
  );
}
