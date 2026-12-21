"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Loader2, RotateCcw } from "lucide-react";
import { btn } from "@/components/admin/ui";
import type { Field } from "@/lib/fa-cms/fields";
import { resetFaDoc, saveFaDoc } from "@/app/fa-admin/actions";
import { Fields } from "./FieldInputs";

type Obj = Record<string, unknown>;

// แก้หัวข้อเนื้อหาหนึ่งหัวข้อ (ทีมงาน · โปรแกรมแข่ง · ทำเนียบโค้ช · เอกสาร ฯลฯ) แล้วกดบันทึกทีเดียวทั้งหัวข้อ
// แถบบันทึกติดขอบล่างจอ — แก้แล้วยังไม่บันทึกจะเห็นข้อความเตือน · บันทึกแล้วหน้าเว็บเปลี่ยนทันที
export function DocEditor({ docKey, fields, initial, saved }: { docKey: string; fields: Field[]; initial: Obj; saved: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState<Obj>(initial);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      const res = await saveFaDoc(docKey, value);
      setMsg(res.ok ? { ok: true, text: "บันทึกแล้ว หน้าเว็บเปลี่ยนแล้ว" } : { ok: false, text: res.error });
      if (res.ok) {
        setDirty(false);
        router.refresh();
      }
    });

  const reset = () => {
    if (!window.confirm("กลับไปใช้ข้อมูลเดิม? สิ่งที่แก้ไว้ทั้งหมดของหัวข้อนี้จะหายไป")) return;
    start(async () => {
      const res = await resetFaDoc(docKey);
      setMsg(res.ok ? { ok: true, text: "กลับไปใช้ข้อมูลเดิมแล้ว" } : { ok: false, text: res.error });
      // โหลดหน้าใหม่ให้ช่องกรอกแสดงค่าเริ่มต้นที่คืนแล้ว
      if (res.ok) window.location.reload();
    });
  };

  return (
    <div>
      <Fields
        fields={fields}
        value={value}
        onChange={(v) => {
          setValue(v);
          setDirty(true);
          setMsg(null);
        }}
      />

      <div className="sticky bottom-0 z-10 -mx-4 mt-8 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-10 sm:px-10">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={save} disabled={pending} className={btn.primary}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            บันทึกการแก้ไข
          </button>
          {saved && (
            <button type="button" onClick={reset} disabled={pending} className={btn.ghost}>
              <RotateCcw className="h-4 w-4" />
              กลับไปใช้ข้อมูลเดิม
            </button>
          )}
          {msg ? (
            <p role={msg.ok ? "status" : "alert"} className={`flex items-center gap-1.5 text-sm ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>
              {msg.ok ? <Check className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
              {msg.text}
            </p>
          ) : dirty ? (
            <p className="text-sm text-amber-700">มีการแก้ไขที่ยังไม่บันทึก</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
