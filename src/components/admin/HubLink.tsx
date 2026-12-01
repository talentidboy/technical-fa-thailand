import Link from "next/link";
import { ArrowLeft } from "lucide-react";

// ทางกลับหน้าเลือกระบบจัดการ (/admin) — วางบนสุดของแถบซ้ายทุกหมวด
// ไม่มีปุ่มสลับไปหมวดอื่นโดยตรง: จะไปหมวดอื่นต้องกลับมาเลือกที่หน้ารวมก่อน
export function HubLink({ tone = "dark" }: { tone?: "dark" | "light" }) {
  return (
    <Link
      href="/admin"
      className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
        tone === "dark" ? "text-white/70 ring-1 ring-white/15 hover:bg-white/10 hover:text-white" : "text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 hover:text-slate-900"
      }`}
    >
      <ArrowLeft className="h-4 w-4 flex-none" />
      ระบบจัดการทั้งหมด
    </Link>
  );
}
