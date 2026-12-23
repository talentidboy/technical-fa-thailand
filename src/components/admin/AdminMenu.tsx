import Link from "next/link";
import type { LucideIcon } from "lucide-react";

// หน้าตาของรายการเมนูแถบซ้าย — ระบบจัดการทุกหมวดใช้ชุดนี้ (แบบเดียวกับหลังบ้านเว็บ FA Thailand)
export const navLink = "flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium transition-colors";
export const navQuiet = `${navLink} text-adm-soft hover:bg-adm-bg hover:text-adm-ink`;

export type MenuItem = { href: string; label: string; icon: LucideIcon; active: boolean; badge?: number | null };
export type MenuGroup = { title?: string; items: MenuItem[] };

// ตัวเลขท้ายเมนู = จำนวนงานที่รอทำ
export function AdminMenu({ groups, label }: { groups: MenuGroup[]; label: string }) {
  return (
    <nav aria-label={label} className="flex-1 space-y-5 overflow-y-auto px-3 pb-4 pt-2">
      {groups.map((g, i) => (
        <div key={g.title ?? i} className="space-y-0.5">
          {g.title && <p className="px-3 pb-1 text-[13px] text-adm-faint">{g.title}</p>}
          {g.items.map((it) => (
            <Link key={it.href} href={it.href} aria-current={it.active ? "page" : undefined} className={it.active ? `${navLink} bg-adm-tint text-adm-blue` : navQuiet}>
              <it.icon className="h-5 w-5 flex-none" strokeWidth={it.active ? 2.2 : 1.8} />
              <span className="min-w-0 flex-1">{it.label}</span>
              {Boolean(it.badge) && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[13px] font-semibold leading-none tabular-nums text-amber-900">{it.badge}</span>}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}

// หัวแผงเมนู: โลโก้สมาคมฯ + ชื่อหมวด (กดแล้วกลับหน้าแรกของหมวด)
export function MenuBrand({ href, title, logo }: { href: string; title: string; logo: React.ReactNode }) {
  return (
    <Link href={href} className="flex min-w-0 items-center gap-3">
      {logo}
      <span className="min-w-0 text-[15px] font-semibold leading-snug text-adm-ink">{title}</span>
    </Link>
  );
}
