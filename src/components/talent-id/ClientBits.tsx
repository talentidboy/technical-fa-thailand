"use client";

import { usePathname, useRouter } from "next/navigation";
import { Printer } from "lucide-react";

// ติ๊กเลือกทั้งหมด (ช่อง checkbox ชื่อเดียวกันในฟอร์มเดียวกัน)
export function SelectAll({ name }: { name: string }) {
  return (
    <input
      type="checkbox"
      aria-label="เลือกทั้งหมด"
      className="h-4 w-4 accent-[#f2c62e]"
      onChange={(e) => e.currentTarget.form?.querySelectorAll<HTMLInputElement>(`input[type=checkbox][name="${name}"]`).forEach((c) => (c.checked = e.currentTarget.checked))}
    />
  );
}

export function PrintButton({ label = "พิมพ์", className = "" }: { label?: string; className?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={className}>
      <Printer className="h-4 w-4" /> {label}
    </button>
  );
}

// เลือกอีเวนต์ของหน้าทำงาน (ผู้สมัคร · คำเชิญ · จัดทีม · ลงทะเบียน · ประเมิน) → ?event=
export function EventPicker({ events, value, className = "" }: { events: { id: number; label: string }[]; value?: number; className?: string }) {
  const router = useRouter();
  const path = usePathname();
  return (
    <select aria-label="เลือกอีเวนต์" value={value ?? ""} onChange={(e) => router.push(`${path}?event=${e.target.value}`)} className={className}>
      {value == null && <option value="">— เลือกอีเวนต์ —</option>}
      {events.map((e) => (
        <option key={e.id} value={e.id}>
          {e.label}
        </option>
      ))}
    </select>
  );
}
