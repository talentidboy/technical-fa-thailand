"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { deleteIdps } from "@/app/talent-id/idp-actions";
import type { FormResult } from "@/components/ui/ResultForm";
import { T } from "./TidUi";

// ปุ่ม "ลบที่เลือก" ในหน้ารวม IDP: อ่านแถวที่ติ๊กในฟอร์มเดียวกัน → ยืนยัน → ลบ IDP ปีนี้ของคนเหล่านั้น
export function IdpBulkDelete({ season }: { season: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<FormResult | null>(null);
  return (
    <>
      <button
        type="button"
        disabled={pending}
        className={T.btnDanger}
        onClick={(e) => {
          const codes = [...(e.currentTarget.form?.querySelectorAll<HTMLInputElement>('input[type=checkbox][name="p"]:checked') ?? [])].map((c) => c.value);
          if (!codes.length) return setResult({ ok: false, error: "ติ๊กเลือกนักกีฬาก่อน" });
          if (!window.confirm(`ลบ IDP ปี ${season} ของ ${codes.length} คนที่เลือก? คำตอบของนักกีฬาและการประเมินของโค้ชปีนี้จะหายไป ย้อนกลับไม่ได้`)) return;
          const fd = new FormData();
          fd.set("season", String(season));
          codes.forEach((c) => fd.append("p", c));
          start(async () => {
            const res = await deleteIdps(fd);
            setResult(res);
            if (res.ok) router.refresh();
          });
        }}
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} ลบที่เลือก
      </button>
      {result && (
        <span role={result.ok ? "status" : "alert"} className={`text-sm font-medium ${result.ok ? "text-tid-green" : "text-tid-red"}`}>
          {result.ok ? result.message : result.error}
        </span>
      )}
    </>
  );
}
