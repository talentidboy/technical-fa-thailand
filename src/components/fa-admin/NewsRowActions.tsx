"use client";

import { useOptimistic, useTransition } from "react";
import { Star } from "lucide-react";
import { setFaNewsFlag } from "@/app/fa-admin/actions";
import { useFeedback } from "./Feedback";

// ดาวปัก/เลิกปัก "เรื่องเด่น" ในรายการข่าว — กดแล้วบันทึกทันที (ซ่อน/ลบ/สไลด์ ทำในหน้าแก้ข่าว)
export function NewsRowActions({ id, title, published, highlight }: { id: number; title: string; published: boolean; highlight: boolean }) {
  const { notify } = useFeedback();
  const [pending, start] = useTransition();
  // ดาวเปลี่ยนสถานะทันทีที่กด (ไม่ต้องรอเซิร์ฟเวอร์) — บันทึกไม่สำเร็จ (เช่น ปักครบ 3 แล้ว) จะกลับเป็นค่าเดิมเองพร้อมข้อความ
  const [shown, setShown] = useOptimistic(highlight);
  if (!published) return null;

  const toggle = () =>
    start(async () => {
      setShown(!highlight);
      const res = await setFaNewsFlag(id, "highlight", !highlight);
      if (res.ok) notify(highlight ? "เลิกปักเรื่องเด่นแล้ว" : "ปักเป็นเรื่องเด่นแล้ว");
      else notify(res.error, "error");
    });

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={shown}
      aria-label={`ปักเรื่องเด่น: ${title}`}
      title={shown ? "เลิกปักเรื่องเด่น" : "ปักเป็นเรื่องเด่นบนหน้าแรก"}
      className={`inline-flex h-10 flex-none items-center gap-2 rounded-xl px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-adm-blue ${shown ? "bg-amber-100 text-amber-900 hover:bg-amber-200" : "text-adm-soft hover:bg-adm-ink/5 hover:text-adm-ink"}`}
    >
      <Star className={`h-5 w-5 ${shown ? "fill-amber-500 text-amber-500" : ""}`} strokeWidth={1.8} />
      <span className="hidden sm:inline">{shown ? "เรื่องเด่น" : "ปัก"}</span>
    </button>
  );
}
