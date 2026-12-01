"use client";

import { Printer } from "lucide-react";
import { btn } from "./ui";

// พิมพ์ / บันทึกเป็น PDF ผ่านหน้าต่างพิมพ์ของเบราว์เซอร์ (ภาษาไทยออกครบ)
export function PrintButton({ label = "พิมพ์ / PDF" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={`${btn.secondary} print:hidden`}>
      <Printer className="h-4 w-4" />
      {label}
    </button>
  );
}
