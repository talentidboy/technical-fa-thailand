"use client";

import { useState, useTransition } from "react";
import { renewLicenses } from "@/app/(admin)/renewals/actions";
import { renewedExpiry, thaiDate, todayThai, formatThaiDate, RENEWAL_YEARS } from "@/lib/license/renewal";
import { btn, inputSmCls } from "@/components/admin/ui";

// ปุ่มต่ออายุใบเดียว (หน้าประวัติโค้ช) — กดแล้วกางช่องวันที่/อายุ พร้อมพรีวิววันหมดอายุใหม่
export function RenewOneButton({ recordId, expireIso, nowIso }: { recordId: number; expireIso: string | null; nowIso: string }) {
  const today = todayThai(new Date(nowIso));
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(today);
  const [years, setYears] = useState(RENEWAL_YEARS);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const d = thaiDate(date);
  const next = d ? renewedExpiry(expireIso ? new Date(expireIso) : null, d, years) : null;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="ต่ออายุใบอนุญาต"
        className={btn.small}
      >
        ต่ออายุ
      </button>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-adm-bg p-3">
      <input
        type="date"
        value={date}
        max={today}
        onChange={(e) => setDate(e.target.value)}
        aria-label="วันที่ต่ออายุ"
        className={inputSmCls}
      />
      <select
        value={years}
        onChange={(e) => setYears(Number(e.target.value))}
        aria-label="อายุใบอนุญาต"
        className={inputSmCls}
      >
        {[1, 2, 3, 4, 5].map((y) => (
          <option key={y} value={y}>
            {y} ปี
          </option>
        ))}
      </select>
      {next && <span className="text-sm font-semibold text-emerald-800">→ {formatThaiDate(next)}</span>}
      <button
        type="button"
        disabled={pending || !d}
        onClick={() =>
          startTransition(async () => {
            const res = await renewLicenses({ recordIds: [recordId], requestIds: [], date, years, note: "" });
            if (res.ok) setOpen(false);
            else setError(res.error);
          })
        }
        className={btn.smallPrimary}
      >
        {pending ? "..." : "ยืนยัน"}
      </button>
      <button type="button" onClick={() => setOpen(false)} className="h-9 px-2 text-sm text-adm-soft hover:text-adm-ink">
        ยกเลิก
      </button>
      {error && <p className="w-full text-sm text-red-700">{error}</p>}
    </div>
  );
}
