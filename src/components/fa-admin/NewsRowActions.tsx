"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, GalleryHorizontal, Loader2, Star, Trash2 } from "lucide-react";
import { btn } from "@/components/admin/ui";
import { deleteFaNews, setFaNewsFlag } from "@/app/fa-admin/actions";

// ปุ่มลัดในรายการข่าว: ปักเรื่องเด่น · ขึ้นสไลด์หน้าแรก · เผยแพร่/ซ่อน · ลบ — กดแล้วบันทึกทันที
export function NewsRowActions({ id, title, published, highlight, hero, hasCover }: { id: number; title: string; published: boolean; highlight: boolean; hero: boolean; hasCover: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setErr("");
      const res = await fn();
      if (!res.ok) setErr(res.error ?? "ทำรายการไม่สำเร็จ");
      router.refresh();
    });

  const chip = (on: boolean) => `inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium transition-colors disabled:opacity-40 ${on ? "border-[#04223a] bg-[#04223a] text-white" : "border-slate-300 bg-white text-slate-600 hover:border-slate-400"}`;

  return (
    <div className={`flex flex-col items-end gap-1 ${pending ? "pointer-events-none opacity-60" : ""}`}>
      <div className="flex flex-wrap justify-end gap-1">
        <button type="button" title="เรื่องเด่นของสมาคมฯ (สูงสุด 3 ข่าว)" aria-pressed={highlight} disabled={!published} onClick={() => run(() => setFaNewsFlag(id, "highlight", !highlight))} className={chip(highlight)}>
          <Star className="h-3.5 w-3.5" />
          เรื่องเด่น
        </button>
        <button type="button" title="สไลด์ภาพใหญ่ส่วนบนของหน้าแรก" aria-pressed={hero} disabled={!published || !hasCover} onClick={() => run(() => setFaNewsFlag(id, "heroSlide", !hero))} className={chip(hero)}>
          <GalleryHorizontal className="h-3.5 w-3.5" />
          สไลด์
        </button>
        <button type="button" title={published ? "ซ่อนข่าวนี้" : "เผยแพร่ข่าวนี้"} onClick={() => run(() => setFaNewsFlag(id, "published", !published))} className={btn.small}>
          {published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          {published ? "ซ่อน" : "เผยแพร่"}
        </button>
        <button
          type="button"
          aria-label="ลบข่าว"
          onClick={() => window.confirm(`ลบข่าว "${title}"? ลบแล้วกู้คืนไม่ได้`) && run(() => deleteFaNews(id))}
          className={btn.smallDanger}
        >
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
        </button>
      </div>
      {err && <p className="text-xs text-red-600">{err}</p>}
    </div>
  );
}
