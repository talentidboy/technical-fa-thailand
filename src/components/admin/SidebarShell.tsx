"use client";

import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

// โครงแถบซ้ายของระบบจัดการทุกหมวด: จอใหญ่ = แถบซ้ายติดจอ · จอเล็ก = แถบบน (โลโก้ + ปุ่มเมนู) แล้วเปิดแผงเดียวกันเป็นลิ้นชักจากซ้าย
// แผงในลิ้นชักคือแผงเดียวกับจอใหญ่ — ลิงก์กลับหน้าเลือกระบบ (HubLink) และทางออก (ManageExits) จึงมีครบทุกขนาดจอ
export function SidebarShell({
  brand,
  bar,
  bg,
  accent,
  dot = false,
  children,
}: {
  // โลโก้หัวแผง · bar = โลโก้บนแถบบนของมือถือ (ไม่ระบุ = ใช้ brand)
  brand: React.ReactNode;
  bar?: React.ReactNode;
  bg: string;
  accent: string;
  // จุดแจ้งเตือนบนปุ่มเมนูมือถือ
  dot?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  // เปิดลิ้นชักอยู่: ห้ามเลื่อนหน้าด้านหลัง · Esc ปิด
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

  const panel = (drawer: boolean) => (
    <div className="flex h-full flex-col text-white" style={{ background: bg }}>
      <div className="h-0.75 flex-none" style={{ background: accent }} />
      <div className="flex flex-none items-start justify-between gap-2 px-5 pb-4 pt-5">
        {brand}
        {drawer && (
          <button type="button" onClick={() => setOpen(false)} aria-label="ปิดเมนู" className="flex h-9 w-9 flex-none items-center justify-center rounded-md text-white/70 hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
      {children}
    </div>
  );

  return (
    <>
      <aside className="hidden h-screen w-72 flex-none lg:sticky lg:top-0 lg:block">{panel(false)}</aside>

      <div className="sticky top-0 z-30 flex items-center justify-between gap-3 border-t-[3px] px-4 py-2.5 lg:hidden" style={{ background: bg, borderTopColor: accent }}>
        {bar ?? brand}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="เปิดเมนู"
          aria-expanded={open}
          className="relative flex h-10 w-10 flex-none items-center justify-center rounded-md bg-white/10 text-white hover:bg-white/15"
        >
          <Menu className="h-5 w-5" />
          {dot && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-amber-400" style={{ boxShadow: `0 0 0 2px ${bg}` }} />}
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="เมนู">
          <button type="button" aria-label="ปิดเมนู" onClick={() => setOpen(false)} className="absolute inset-0 bg-slate-950/60" />
          {/* กดลิงก์ใดในลิ้นชักก็ปิดลิ้นชัก (รวมลิงก์ ?tab= ที่ไม่เปลี่ยน path) */}
          <div className="absolute inset-y-0 left-0 w-[min(20rem,85vw)] shadow-2xl" onClickCapture={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
            {panel(true)}
          </div>
        </div>
      )}
    </>
  );
}
