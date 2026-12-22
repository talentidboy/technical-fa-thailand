"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Star } from "lucide-react";
import { setFaNewsFlag } from "@/app/fa-admin/actions";

// ปุ่มปัก/เลิกปัก "เรื่องเด่น" ในรายการข่าว — กดแล้วบันทึกทันที (ซ่อน/ลบ/สไลด์ ทำในหน้าแก้ข่าว)
export function NewsRowActions({ id, published, highlight }: { id: number; published: boolean; highlight: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");
  // ปุ่มเปลี่ยนสถานะทันทีที่กด (ไม่ต้องรอเซิร์ฟเวอร์) — บันทึกไม่สำเร็จ (เช่น ปักครบ 3 แล้ว) จะกลับเป็นค่าเดิมเองพร้อมข้อความ
  const [shown, setShown] = useOptimistic(highlight);

  const toggle = () =>
    start(async () => {
      setErr("");
      setShown(!highlight);
      const res = await setFaNewsFlag(id, "highlight", !highlight);
      if (!res.ok) setErr(res.error ?? "ทำรายการไม่สำเร็จ");
      router.refresh();
    });

  return (
    <div className="flex flex-none flex-col items-end gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={!published || pending}
        aria-pressed={shown}
        title={published ? (shown ? "เลิกปักเรื่องเด่น" : "ปักเป็นเรื่องเด่นบนหน้าแรก") : "ข่าวที่ซ่อนอยู่ปักเรื่องเด่นไม่ได้"}
        className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors disabled:opacity-40 ${shown ? "border-amber-300 bg-amber-50 text-amber-800" : "border-slate-300 bg-white text-slate-600 hover:border-slate-400"}`}
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Star className={`h-4 w-4 ${shown ? "fill-amber-400 text-amber-500" : ""}`} />}
        {shown ? "เรื่องเด่น" : "ปักเรื่องเด่น"}
      </button>
      {err && <p className="max-w-56 text-right text-xs text-red-600">{err}</p>}
    </div>
  );
}
