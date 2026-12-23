import Link from "next/link";
import { ArrowLeft, ChevronUp, ExternalLink, House, KeyRound, LogOut } from "lucide-react";
import { logout } from "@/app/login/actions";
import { navQuiet } from "./AdminMenu";

// ท้ายแถบซ้ายของระบบจัดการทุกหมวด — ชุดเดียวกัน ลำดับเดียวกันเสมอ:
// กลับหน้าเลือกระบบ (/admin) · หน้าเว็บของหมวดนี้ (ถ้ามี) · บัญชีของฉัน (หน้าแรกของเว็บ · เปลี่ยนรหัสผ่าน · ออกจากระบบ)
export function ManageExits({ site, email, roleLabel }: { site?: string; email: string; roleLabel: string }) {
  return (
    <div className="flex-none space-y-0.5 border-t border-adm-line p-3">
      <Link href="/admin" className={navQuiet}>
        <ArrowLeft className="h-5 w-5 flex-none" strokeWidth={1.8} />
        เลือกระบบอื่น
      </Link>
      {site && (
        <a href={site} target="_blank" rel="noreferrer" className={navQuiet}>
          <ExternalLink className="h-5 w-5 flex-none" strokeWidth={1.8} />
          เปิดหน้าเว็บจริง
        </a>
      )}
      <details className="group">
        <summary className={`${navQuiet} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
          <span className="-ml-1 flex h-7 w-7 flex-none items-center justify-center rounded-full bg-adm-blue text-sm font-semibold uppercase text-white">{email.charAt(0)}</span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate">{email}</span>
            <span className="block text-[13px] font-normal text-adm-faint">{roleLabel}</span>
          </span>
          <ChevronUp className="h-4 w-4 flex-none transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-0.5 space-y-0.5">
          <Link href="/technical" className={navQuiet}>
            <House className="h-5 w-5 flex-none" strokeWidth={1.8} />
            หน้าแรกของเว็บ
          </Link>
          <Link href="/settings" className={navQuiet}>
            <KeyRound className="h-5 w-5 flex-none" strokeWidth={1.8} />
            เปลี่ยนรหัสผ่าน
          </Link>
          <form action={logout}>
            <button type="submit" className={`${navQuiet} w-full`}>
              <LogOut className="h-5 w-5 flex-none" strokeWidth={1.8} />
              ออกจากระบบ
            </button>
          </form>
        </div>
      </details>
    </div>
  );
}
