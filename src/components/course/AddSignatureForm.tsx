"use client";

import { useState } from "react";
import { ResultForm } from "@/components/ui/ResultForm";
import { SignaturePad } from "@/components/course/SignaturePad";
import { createSignature } from "@/app/(admin)/signatures/actions";
import { FieldLabel, btn, inputCls } from "@/components/admin/ui";

type Slot = { slot: number; label: string; title: string };

// เพิ่มลายเซ็น: เลือกช่อง → ใส่ชื่อว่าเป็นลายเซ็นของใคร → เลือกวิธี: เซ็นบนจอนี้ / อัปโหลดรูป / ส่งลิงก์ให้เจ้าของเซ็นเอง
export function AddSignatureForm({ slots, today }: { slots: Slot[]; today: string }) {
  const [slot, setSlot] = useState(slots[0]?.slot ?? 1);
  const [title, setTitle] = useState(slots[0]?.title ?? "");
  const [method, setMethod] = useState<"draw" | "link">("draw");

  return (
    <ResultForm action={createSignature} resetOnSuccess successText={method === "link" ? "สร้างแล้ว — คัดลอกลิงก์จากรายการด้านล่างส่งให้เจ้าของลายเซ็น" : "บันทึกลายเซ็นแล้ว"} className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <FieldLabel label="ช่องบนใบประกาศ" required>
          <select
            name="slot"
            value={slot}
            onChange={(e) => {
              const s = slots.find((x) => x.slot === Number(e.target.value));
              setSlot(Number(e.target.value));
              if (s) setTitle(s.title);
            }}
            className={inputCls}
          >
            {slots.map((s) => (
              <option key={s.slot} value={s.slot}>
                {s.label} — {s.title}
              </option>
            ))}
          </select>
        </FieldLabel>
        <FieldLabel label="ตำแหน่ง (พิมพ์บนใบประกาศ)" required hint="ภาษาอังกฤษ เช่น President">
          <input name="title" value={title} onChange={(e) => setTitle(e.target.value)} required className={inputCls} />
        </FieldLabel>
        <FieldLabel label="ชื่อเจ้าของลายเซ็น (พิมพ์บนใบประกาศ)" required hint="ภาษาอังกฤษ เช่น Mr. Somchai Jaidee">
          <input name="name" required className={inputCls} />
        </FieldLabel>
        <FieldLabel label="ชื่อภาษาไทย" hint="ไว้ดูในระบบ ไม่พิมพ์บนใบประกาศ">
          <input name="nameTh" className={inputCls} />
        </FieldLabel>
        <FieldLabel label="ใช้กับใบที่ออกตั้งแต่วันที่" required hint="ใบที่ออกก่อนวันนี้ยังใช้ลายเซ็นเดิม">
          <input name="effectiveFrom" type="date" defaultValue={today} required className={inputCls} />
        </FieldLabel>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-700">ใส่ลายเซ็นอย่างไร</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            { key: "draw" as const, title: "เจ้าของลายเซ็นอยู่ที่นี่", text: "ให้เจ้าของเซ็นบนจอนี้ หรืออัปโหลดรูปลายเซ็น" },
            { key: "link" as const, title: "ส่งลิงก์ให้เจ้าของเซ็นเอง", text: "ได้ลิงก์ไปส่งทาง LINE/อีเมล เปิดเซ็นบนมือถือได้ ใช้ได้ 7 วัน" },
          ].map((m) => (
            <label key={m.key} className={`cursor-pointer rounded-lg border px-4 py-3 ${method === m.key ? "border-adm-blue bg-adm-blue/[0.03] ring-1 ring-adm-blue" : "border-slate-300 hover:border-slate-400"}`}>
              <input type="radio" name="methodChoice" value={m.key} checked={method === m.key} onChange={() => setMethod(m.key)} className="sr-only" />
              <span className="block text-sm font-semibold text-slate-900">{m.title}</span>
              <span className="block text-[13px] text-slate-500">{m.text}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {method === "draw" ? (
        <MethodDraw />
      ) : (
        <input type="hidden" name="method" value="link" />
      )}

      <button className={btn.primary}>{method === "link" ? "สร้างลิงก์ให้เซ็น" : "บันทึกลายเซ็น"}</button>
    </ResultForm>
  );
}

// เซ็นบนจอ/อัปโหลด — ส่งวิธีที่ใช้ไปด้วย (เก็บไว้เป็นประวัติว่าลายเซ็นมาจากไหน)
function MethodDraw() {
  const [mode, setMode] = useState<"draw" | "upload">("draw");
  return (
    <div>
      <input type="hidden" name="method" value={mode} />
      <SignaturePad onModeChange={setMode} />
    </div>
  );
}
