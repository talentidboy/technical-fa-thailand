"use client";

import { useActionState, useState } from "react";
import { requestRenewal, type RenewalRequestState } from "@/app/me/renewal-actions";
import { btn, textareaCls } from "@/components/admin/ui";
import { ThaiFileInput } from "@/components/ui/ThaiInputs";

// ปุ่ม "ขอต่ออายุ" ใต้ใบอนุญาตของโค้ช — กดแล้วกางฟอร์ม (กิจกรรม CPD + แนบรูปหลักฐาน)
export function RenewalRequestForm({ recordId, licenseLabel }: { recordId: number; licenseLabel: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<RenewalRequestState, FormData>(requestRenewal, null);

  if (state?.ok) {
    return (
      <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-[15px] font-medium text-emerald-900">
        {state.message}
      </p>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={btn.primary}>
        ขอต่ออายุใบอนุญาต
      </button>
    );
  }

  return (
    <form action={formAction} className="max-w-2xl space-y-4 rounded-xl bg-adm-bg p-4 sm:p-5">
      <input type="hidden" name="recordId" value={recordId} />
      <label className="block">
        <span className="text-[15px] font-medium">กิจกรรมพัฒนาความรู้ (CPD) ที่เข้าร่วมช่วงที่ถือใบอนุญาต {licenseLabel}</span>
        <textarea name="note" required minLength={5} maxLength={1000} rows={3} placeholder="เช่น สัมมนาผู้ฝึกสอนประจำปี 2569 (8 ชม.), คุมทีมในลีกเยาวชน" className={`mt-1.5 ${textareaCls}`} />
      </label>
      <label className="block">
        <span className="text-[15px] font-medium">รูปหลักฐาน เช่น ใบประกาศ CPD (ไม่บังคับ)</span>
        <span className="mt-1.5 block">
          <ThaiFileInput name="evidence" accept="image/jpeg,image/png,image/webp" />
        </span>
        <span className="mt-1 block text-sm text-adm-faint">ไฟล์ JPG หรือ PNG ไม่เกิน 5MB</span>
      </label>
      {state && !state.ok && (
        <p role="alert" className="text-[15px] font-medium text-red-700">
          {state.error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={btn.primary}>
          {pending ? "กำลังส่ง..." : "ส่งคำขอ"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className={btn.ghost}>
          ยกเลิก
        </button>
      </div>
    </form>
  );
}
