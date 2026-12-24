"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { EVENT_TOOLS } from "./event-tools";

const line = (on: boolean) => `-mb-px inline-flex min-h-12 items-center gap-2 border-b-2 text-sm transition-colors ${on ? "border-tid-gold-ink font-semibold text-tid-text" : "border-transparent text-tid-muted hover:text-tid-text"}`;

// แท็บงานในกล่องอีเวนต์ (เลื่อนซ้าย-ขวาได้บนโทรศัพท์) · ตัวเลขสีทอง = งานที่รออยู่
export function EventTabs({ id, badges }: { id: number; badges: Partial<Record<string, number>> }) {
  const path = usePathname();
  const base = `/talent-id/manage/events/${id}`;
  return (
    <nav aria-label="งานของอีเวนต์" className="-mx-4 mt-5 overflow-x-auto border-b border-tid-line px-4 sm:-mx-8 sm:px-8">
      <div className="flex min-w-max gap-x-6">
        {EVENT_TOOLS.map((t) => {
          const href = t.key ? `${base}/${t.key}` : base;
          const on = path === href || ("also" in t && path === `${base}/${t.also}`);
          const n = badges[t.key];
          return (
            <Link key={t.key} href={href} aria-current={on ? "page" : undefined} className={line(on)}>
              <t.icon aria-hidden className={`h-4 w-4 ${on ? "text-tid-gold-ink" : ""}`} />
              {t.label}
              {n ? <span className="rounded-full bg-tid-gold px-1.5 text-xs font-bold leading-5 text-tid-on-gold">{n}</span> : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

// สลับ 2 หน้าในแท็บรายชื่อ: รายชื่อทั้งหมด (ตรวจ/ให้สิทธิ์) · เรียกตัวเพิ่ม (คำเชิญและการตอบรับ)
export function ListSwitch({ id, waiting }: { id: number; waiting?: number }) {
  const path = usePathname();
  const base = `/talent-id/manage/events/${id}`;
  return (
    <div role="group" aria-label="รายชื่อ" className="mb-5 inline-flex rounded-lg bg-tid-raised p-1 text-sm">
      {[
        ["applicants", "รายชื่อทั้งหมด"],
        ["invites", `เรียกตัว${waiting ? ` (รอตอบ ${waiting})` : ""}`],
      ].map(([k, label]) => {
        const on = path === `${base}/${k}`;
        return (
          <Link key={k} href={`${base}/${k}`} aria-current={on ? "page" : undefined} className={`inline-flex min-h-10 items-center rounded-md px-4 ${on ? "bg-tid-card font-semibold shadow-sm" : "text-tid-muted hover:text-tid-text"}`}>
            {label}
          </Link>
        );
      })}
    </div>
  );
}
