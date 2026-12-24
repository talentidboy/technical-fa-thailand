"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { deleteMyPhysical, deletePlayerTest } from "@/app/talent-id/test-actions";

// ลบผลทดสอบ 1 ครั้ง · mine = นักกีฬาลบผลที่ตัวเองกรอก
export function DeleteTestButton({ id, kind, when }: { id: number; kind: "physical" | "mental" | "mine"; when: string }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <>
      {error && (
        <span role="alert" className="text-sm text-tid-red">
          {error}
        </span>
      )}
      <button
        type="button"
        disabled={busy}
        aria-label={`ลบผลเมื่อ ${when}`}
        title="ลบผลนี้"
        onClick={() => {
          if (!confirm(`ลบผลเมื่อ ${when}? ลบแล้วกู้คืนไม่ได้`)) return;
          start(async () => {
            const res = kind === "mine" ? await deleteMyPhysical(id) : await deletePlayerTest(kind, id);
            if (res.ok) router.refresh();
            else setError(res.error);
          });
        }}
        className="grid h-11 w-11 flex-none place-items-center rounded-lg text-tid-muted hover:bg-tid-hover hover:text-tid-red"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
      </button>
    </>
  );
}
