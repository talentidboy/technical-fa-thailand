"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Calculator, Loader2, RotateCcw, Save } from "lucide-react";
import { saveMyPhysical, savePlayerPhysical } from "@/app/talent-id/test-actions";
import type { Gender } from "@/lib/talent-id/constants";
import { TESTS, bmiOf, readBody, readPhysical, type PhysicalInput, type PhysicalValues } from "@/lib/talent-id/physical";
import { BmiGauge } from "./BmiGauge";
import { PhysicalReport } from "./PhysicalReport";
import { Card, T } from "./TidUi";

// กรอกผลทดสอบร่างกาย: 1) น้ำหนัก ส่วนสูง → คำนวณ BMI  2) ใส่ผลเทส → ประมวลผล (เห็นผลทันที ยังไม่บันทึก)  3) บันทึกผล → หน้าสรุป
// playerId = เจ้าหน้าที่กรอกให้นักกีฬา · ไม่ใส่ = นักกีฬากรอกของตัวเอง · done = ลิงก์หน้าสรุป (ต่อด้วยเลขรายการ)
export function PhysicalForm({
  gender,
  weight,
  height,
  prev,
  playerId,
  done,
}: {
  gender: Gender;
  weight: number | null;
  height: number | null;
  prev: PhysicalValues | null;
  playerId?: number;
  done: string;
}) {
  const router = useRouter();
  const [raw, setRaw] = useState<PhysicalInput>({ weightKg: weight ? String(weight) : "", heightCm: height ? String(height) : "" });
  const [errors, setErrors] = useState<Partial<Record<keyof PhysicalValues, string>>>({});
  const [note, setNote] = useState("");
  const [bmi, setBmi] = useState<number | null>(null);
  const [result, setResult] = useState<PhysicalValues | null>(null);
  const [saving, start] = useTransition();
  const report = useRef<HTMLDivElement>(null);

  const set = (k: keyof PhysicalValues, v: string) => {
    setRaw((r) => ({ ...r, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
    setNote("");
    setResult(null);
    if (k === "weightKg" || k === "heightCm") setBmi(null);
  };
  const calcBmi = () => {
    const b = readBody(raw);
    setErrors(b.errors);
    setBmi(Object.keys(b.errors).length ? null : bmiOf(b.weightKg, b.heightCm));
  };
  const process = () => {
    const r = readPhysical(raw);
    setErrors(r.errors);
    if (Object.keys(r.errors).length) return setNote("มีช่องที่ค่ายังไม่ถูกต้อง");
    if (!r.filled) return setNote("ใส่ผลทดสอบอย่างน้อย 1 รายการ");
    setBmi(bmiOf(r.values.weightKg, r.values.heightCm));
    setResult(r.values);
    setTimeout(() => report.current?.scrollIntoView({ block: "start", behavior: "smooth" }), 50);
  };
  const save = () =>
    start(async () => {
      try {
        const res = playerId ? await savePlayerPhysical(playerId, raw) : await saveMyPhysical(raw);
        if (res.ok) router.push(`${done}/${res.id}`);
        else setNote(res.error);
      } catch {
        setNote("บันทึกไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วกดบันทึกอีกครั้ง");
      }
    });

  const field = (k: keyof PhysicalValues, label: string, unit: string, hint?: string) => (
    <label key={k} className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <span className="relative block">
        <input
          name={k}
          inputMode="decimal"
          autoComplete="off"
          value={raw[k] ?? ""}
          onChange={(e) => set(k, e.target.value)}
          aria-invalid={!!errors[k]}
          aria-describedby={`${k}-note`}
          className={`${T.input} min-h-12 pr-16 !text-lg font-semibold ${errors[k] ? "!border-tid-red" : ""}`}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-tid-muted">{unit}</span>
      </span>
      <span id={`${k}-note`} className={`mt-1 block text-xs leading-relaxed ${errors[k] ? "font-medium text-tid-red" : "text-tid-muted"}`}>
        {errors[k] ?? hint}
      </span>
    </label>
  );

  return (
    <div className="space-y-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          calcBmi();
        }}
      >
        <Card title="1. น้ำหนักและส่วนสูง">
          <div className="grid items-center gap-6 md:grid-cols-2">
            <div className="space-y-3">
              {field("weightKg", "น้ำหนัก", "กก.")}
              {field("heightCm", "ส่วนสูง", "ซม.")}
              <div className="flex gap-2">
                <button className={`${T.btn} min-h-12 flex-1`}>
                  <Calculator className="h-4 w-4" /> คำนวณ BMI
                </button>
                <button type="button" aria-label="ล้างน้ำหนักและส่วนสูง" onClick={() => (set("weightKg", ""), set("heightCm", ""))} className={`${T.btn2} min-h-12`}>
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>
            {bmi != null ? <BmiGauge key={bmi} bmi={bmi} gender={gender} /> : <p className="py-8 text-center text-sm text-tid-muted">ใส่น้ำหนักและส่วนสูง แล้วกดคำนวณ BMI</p>}
          </div>
        </Card>
      </form>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          process();
        }}
      >
        <Card title="2. ใส่ผลทดสอบ">
          <p className="-mt-2 mb-4 text-sm text-tid-muted">ข้อที่ยังไม่ได้ทดสอบ เว้นว่างไว้ได้</p>
          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">{TESTS.map((t) => field(t.key, t.test, t.unit, t.how))}</div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button className={`${result ? T.btn2 : T.btn} min-h-12 w-full sm:w-auto sm:px-8`}>ประมวลผล</button>
            {note && !result && (
              <p role="alert" className="text-sm font-medium text-tid-red">
                {note}
              </p>
            )}
          </div>
        </Card>
      </form>

      {result && (
        <div ref={report} className="scroll-mt-20 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-tid-callout-line bg-tid-callout px-5 py-4">
            <p className="text-sm text-tid-callout-text">
              <b>3. ตรวจผล แล้วกดบันทึก</b> — ตอนนี้ยังไม่ได้บันทึก
              {note && (
                <span role="alert" className="block font-medium text-tid-red">
                  {note}
                </span>
              )}
            </p>
            <button type="button" onClick={save} disabled={saving} className={`${T.btn} min-h-12 w-full sm:w-auto sm:px-8`}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} บันทึกผล
            </button>
          </div>
          <PhysicalReport values={result} prev={prev} gender={gender} still />
        </div>
      )}
    </div>
  );
}
