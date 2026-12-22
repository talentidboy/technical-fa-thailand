"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { btn } from "../ui";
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
        <Plus className="h-5 w-5" />
        สร้างรอบเรียกตัวใหม่
      </button>
    );

  return (
    <div>
      <h2 className="normal-case mb-3 text-[17px] font-semibold">สร้างรอบเรียกตัวใหม่</h2>
      <CallupFields
        value={v}
        onChange={setV}
        pending={pending}
        error={err}
        submitLabel="สร้างรอบ แล้วเลือกรายชื่อ"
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
          <label className="flex cursor-pointer gap-3 rounded-xl bg-adm-bg p-4">
            <input type="checkbox" checked={copy} onChange={(e) => setCopy(e.target.checked)} className="mt-0.5 h-5 w-5 flex-none accent-adm-blue" />
            <span className="text-[15px]">
              <span className="block font-medium">เริ่มจากรายชื่อรอบล่าสุด ({latest.count} คน)</span>
              <span className="mt-0.5 block text-sm text-adm-soft">ดึงรายชื่อจาก “{latest.title}” มาให้ก่อน แล้วเพิ่มหรือเอาคนออกทีหลัง</span>
            </span>
          </label>
        )}
      </CallupFields>
    </div>
  );
}
