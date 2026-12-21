"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { btn } from "@/components/admin/ui";
import { createNtCallup } from "@/app/fa-admin/nt-actions";
import { CallupFields } from "./CallupEditor";

// ปุ่ม "สร้างรอบเรียกตัวใหม่" → กรอกชื่อรายการ วันที่ สถานที่ → ไปหน้ารอบเพื่อเพิ่มรายชื่อ
// latest = จำนวนคนในรอบล่าสุด (ให้เลือกเริ่มจากรายชื่อเดิมได้)
export function NewCallup({ team, latest, startOpen }: { team: string; latest: { title: string; count: number } | null; startOpen: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(startOpen);
  const [v, setV] = useState({ title: "", startsOn: "", endsOn: "", venue: "" });
  const [copy, setCopy] = useState(false);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();

  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className={btn.primary}>
        <Plus className="h-4 w-4" />
        สร้างรอบเรียกตัวใหม่
      </button>
    );

  return (
    <div>
      <h2 className="mb-3 text-base font-semibold text-slate-900">สร้างรอบเรียกตัวใหม่</h2>
      <CallupFields
        value={v}
        onChange={setV}
        pending={pending}
        error={err}
        submitLabel="สร้างรอบ แล้วเพิ่มรายชื่อ"
        onCancel={() => setOpen(false)}
        onSubmit={(e) => {
          e.preventDefault();
          setErr("");
          start(async () => {
            const res = await createNtCallup(team, { title: v.title, startsOn: v.startsOn, endsOn: v.endsOn || null, venue: v.venue || null }, copy);
            if (!res.ok) return setErr(res.error);
            router.push(`/fa-admin/teams/${team}/callups/${res.id}`);
          });
        }}
      >
        {latest && latest.count > 0 && (
          <label className="flex cursor-pointer gap-3 rounded-lg bg-slate-50 p-3">
            <input type="checkbox" checked={copy} onChange={(e) => setCopy(e.target.checked)} className="mt-0.5 h-4 w-4 flex-none rounded border-slate-300" />
            <span className="text-sm">
              <span className="block font-medium text-slate-800">เริ่มจากรายชื่อรอบล่าสุด ({latest.count} คน)</span>
              <span className="block text-xs text-slate-500">ดึงรายชื่อจาก “{latest.title}” มาก่อน แล้วค่อยเพิ่มหรือเอาคนออก — ไม่ติ๊ก = เริ่มจากรายชื่อว่าง</span>
            </span>
          </label>
        )}
      </CallupFields>
    </div>
  );
}
