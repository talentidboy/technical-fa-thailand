"use client";

import { useState } from "react";

// กล่องพับ/กางที่จำสถานะเอง: เปิดไว้ตอนแรกได้ (initiallyOpen) และไม่หุบเองเมื่อหน้ารีเฟรชข้อมูลหลังบันทึก
// (ใช้แทน <details open={...}> ที่ค่า open เปลี่ยนตามข้อมูล แล้วหุบทับข้อความ "บันทึกแล้ว")
export function Disclosure({
  id,
  initiallyOpen = false,
  summary,
  className = "",
  summaryClassName = "",
  children,
}: {
  id?: string;
  initiallyOpen?: boolean;
  summary: React.ReactNode;
  className?: string;
  summaryClassName?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <details id={id} open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className={className}>
      <summary className={summaryClassName}>{summary}</summary>
      {children}
    </details>
  );
}
