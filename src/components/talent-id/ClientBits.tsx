"use client";

import { useState } from "react";
import { Check, Copy, Printer } from "lucide-react";

// ติ๊กเลือกทั้งหมด (ช่อง checkbox ชื่อเดียวกันในฟอร์มเดียวกัน)
export function SelectAll({ name }: { name: string }) {
  return (
    <input
      type="checkbox"
      aria-label="เลือกทั้งหมด"
      className="h-4 w-4 accent-tid-gold-ink"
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

// คัดลอกข้อความ (ลิงก์สมัคร) — ขึ้น "คัดลอกแล้ว" สั้น ๆ
export function CopyButton({ text, label = "คัดลอก", className = "" }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text).catch(() => {});
        setDone(true);
        setTimeout(() => setDone(false), 1600);
      }}
      className={className}
    >
      {done ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {done ? "คัดลอกแล้ว" : label}
    </button>
  );
}
