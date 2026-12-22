"use client";

import { useCallback, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCcw } from "lucide-react";
import type { Field } from "@/lib/fa-cms/fields";
import { resetFaDoc, saveFaDoc } from "@/app/fa-admin/actions";
import { useFeedback, useUnsaved } from "./Feedback";
import { Fields } from "./FieldInputs";
import { btn, cardCls } from "./ui";

type Obj = Record<string, unknown>;

// แก้หัวข้อเนื้อหาหนึ่งหัวข้อ (ทีมงาน · โปรแกรมแข่ง · ทำเนียบโค้ช · เอกสาร ฯลฯ) แล้วกดบันทึกทีเดียวทั้งหัวข้อ
// แถบบันทึกลอยขึ้นมาล่างจอเมื่อมีการแก้ · บันทึกแล้วหน้าเว็บเปลี่ยนทันที
export function DocEditor({ docKey, fields, initial, saved }: { docKey: string; fields: Field[]; initial: Obj; saved: boolean }) {
  const router = useRouter();
  const { notify, confirm } = useFeedback();
  const [value, setValue] = useState<Obj>(initial);
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();

  const save = useCallback(
    () =>
      start(async () => {
        const res = await saveFaDoc(docKey, value);
        if (!res.ok) return notify(res.error, "error");
        setDirty(false);
        notify("บันทึกแล้ว หน้าเว็บเปลี่ยนแล้ว");
        router.refresh();
      }),
    [docKey, value, notify, router],
  );
  useUnsaved(dirty, save);

  const reset = async () => {
    if (!(await confirm({ title: "กลับไปใช้ข้อมูลตั้งต้น?", body: "สิ่งที่เคยแก้ไว้ทั้งหมดของหัวข้อนี้จะหายไป", action: "ใช้ข้อมูลตั้งต้น", danger: true }))) return;
    start(async () => {
      const res = await resetFaDoc(docKey);
      if (!res.ok) return notify(res.error, "error");
      setDirty(false);
      notify("กลับไปใช้ข้อมูลตั้งต้นแล้ว");
      router.refresh();
    });
  };

  const form = (
    <Fields
      fields={fields}
      value={value}
      onChange={(v) => {
        setValue(v);
        setDirty(true);
      }}
    />
  );

  return (
    <div>
      {/* หัวข้อแบบรายการมีกล่องของตัวเองอยู่แล้ว · ฟอร์มธรรมดาใส่กล่องให้ */}
      {fields[0]?.type === "list" ? form : <div className={`p-6 ${cardCls}`}>{form}</div>}

      {saved && !dirty && (
        <button type="button" onClick={reset} disabled={pending} className={`${btn.ghost} mt-4`}>
          <RotateCcw className="h-4 w-4" />
          กลับไปใช้ข้อมูลตั้งต้น
        </button>
      )}

      {dirty && (
        <div className="sticky bottom-4 z-20 mt-6 flex items-center gap-3 rounded-2xl bg-white py-3 pl-5 pr-3 shadow-[0_8px_30px_rgb(16_29_48/0.18)]">
          <p className="min-w-0 flex-1 text-[15px] font-medium">ยังไม่ได้บันทึก</p>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setValue(initial);
              setDirty(false);
            }}
            className={btn.ghost}
          >
            ยกเลิก
          </button>
          <button type="button" onClick={save} disabled={pending} className={btn.primary}>
            {pending && <Loader2 className="h-4.5 w-4.5 animate-spin" />}
            บันทึก
          </button>
        </div>
      )}
    </div>
  );
}
