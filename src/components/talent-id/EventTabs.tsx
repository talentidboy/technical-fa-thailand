"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { EVENT_TOOLS, SECRET_TOOLS } from "./event-tools";

// แท็บเครื่องมือในกล่องอีเวนต์ (เลื่อนซ้าย-ขวาได้บนโทรศัพท์) · ตัวเลขสีทอง = งานที่รออยู่
export function EventTabs({ id, badges }: { id: number; badges: Partial<Record<string, number>> }) {
  const path = usePathname();
  const base = `/talent-id/manage/events/${id}`;
  return (
    <nav aria-label="เครื่องมือของอีเวนต์" className="-mx-4 mt-6 overflow-x-auto border-b border-tid-line px-4 sm:-mx-8 sm:px-8">
      <div className="flex min-w-max gap-x-6">
        {EVENT_TOOLS.map((t) => {
          const href = t.key ? `${base}/${t.key}` : base;
          const on = t.key ? path.startsWith(href) : path === base;
          const n = badges[t.key];
          return (
            <Link
              key={t.key}
              href={href}
              aria-current={on ? "page" : undefined}
              className={`-mb-px inline-flex min-h-12 items-center gap-2 border-b-2 text-sm transition-colors ${on ? "border-tid-gold-ink font-semibold text-tid-text" : "border-transparent text-tid-muted hover:text-tid-text"}`}
            >
              <t.icon aria-hidden className={`h-4 w-4 ${on ? "text-tid-gold-ink" : ""}`} />
              {t.label}
              {SECRET_TOOLS.includes(t.key) && <span className="text-xs text-tid-red">ลับ</span>}
              {n ? <span className="rounded-full bg-tid-gold px-1.5 text-xs font-bold leading-5 text-tid-on-gold">{n}</span> : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
