"use client";

import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

// โครงแถบซ้ายของระบบจัดการทุกหมวด: จอใหญ่ = แถบขาวติดจอ · จอเล็ก = แถบบน (โลโก้ + ปุ่มเมนู) แล้วเปิดแผงเดียวกันเป็นลิ้นชักจากซ้าย
export function SidebarShell({
  brand,
  dot = false,
  children,
}: {
  brand: React.ReactNode;
  // จุดแจ้งเตือนบนปุ่มเมนูมือถือ (มีงานรอ)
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

  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-68 flex-none flex-col border-r border-adm-line bg-white print:hidden lg:flex">
        <div className="flex min-h-18 flex-none items-center px-6 py-3">{brand}</div>
        {children}
      </aside>

      <div className="sticky top-0 z-30 flex min-h-14 items-center justify-between gap-3 border-b border-adm-line bg-white px-4 print:hidden lg:hidden">
        {brand}
        <button type="button" onClick={() => setOpen(true)} aria-label="เปิดเมนู" aria-expanded={open} className="relative -mr-2 flex h-11 w-11 flex-none items-center justify-center rounded-xl text-adm-ink hover:bg-adm-bg">
          <Menu className="h-6 w-6" />
          {dot && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white" />}
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="เมนู">
          <button type="button" aria-label="ปิดเมนู" onClick={() => setOpen(false)} className="absolute inset-0 bg-[#101d30]/45" />
          {/* กดลิงก์ใดในลิ้นชักก็ปิดลิ้นชัก (รวมลิงก์ ?tab= ที่ไม่เปลี่ยน path) */}
          <div className="absolute inset-y-0 left-0 flex w-[min(19rem,85vw)] flex-col bg-white shadow-2xl" onClickCapture={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
            <div className="flex min-h-14 flex-none items-center justify-between gap-2 pl-4 pr-2">
              {brand}
              <button type="button" onClick={() => setOpen(false)} aria-label="ปิดเมนู" className="flex h-11 w-11 flex-none items-center justify-center rounded-xl text-adm-soft hover:bg-adm-bg">
                <X className="h-5 w-5" />
              </button>
            </div>
            {children}
          </div>
        </div>
      )}
    </>
  );
}
