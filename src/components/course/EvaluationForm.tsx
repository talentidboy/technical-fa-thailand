"use client";

import { ResultForm, type FormResult } from "@/components/ui/ResultForm";
import { EVAL_CRITERIA, SCORE_LABELS, type EvalScores } from "@/lib/course/evaluation";

// แบบประเมินวิทยากร 5 ข้อ (คะแนน 1-5) + ความคิดเห็น — ใช้ทั้งผู้เข้าอบรม (หน้าของฉัน) และเจ้าหน้าที่ (หลังบ้าน)
export function EvaluationForm({
  action,
  hidden,
  defaults,
  submitLabel = "ส่งแบบประเมิน",
  note,
}: {
  action: (fd: FormData) => Promise<FormResult>;
  hidden: Record<string, string | number>;
  defaults?: (EvalScores & { comment: string | null }) | null;
  submitLabel?: string;
  note?: React.ReactNode;
}) {
  const uid = Object.values(hidden).join("-");
  return (
    <ResultForm action={action} successText="บันทึกผลประเมินแล้ว" className="space-y-5">
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {note && <p className="text-sm text-slate-500">{note}</p>}
      <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
        {EVAL_CRITERIA.map((c) => (
          <fieldset key={c.key} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <legend className="sr-only">{c.label}</legend>
            <span aria-hidden className="text-sm text-slate-800">
              {c.label}
            </span>
            <span className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} title={SCORE_LABELS[n]} className="cursor-pointer">
                  <input type="radio" name={c.key} value={n} required defaultChecked={defaults?.[c.key] === n} className="peer sr-only" id={`${uid}-${c.key}-${n}`} />
                  <span className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-sm font-medium tabular-nums text-slate-600 transition-colors hover:border-slate-500 peer-checked:border-[#04223a] peer-checked:bg-[#04223a] peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-[#0a4a75]/30">
                    {n}
                  </span>
                </label>
              ))}
            </span>
          </fieldset>
        ))}
      </div>
      <p className="text-xs text-slate-400">1 = ควรปรับปรุง · 2 = พอใช้ · 3 = ดี · 4 = ดีมาก · 5 = ดีเยี่ยม</p>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-slate-700">ความคิดเห็นเพิ่มเติม (ไม่บังคับ)</span>
        <textarea
          name="comment"
          rows={3}
          maxLength={1000}
          defaultValue={defaults?.comment ?? ""}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0a4a75] focus:outline-none focus:ring-2 focus:ring-[#0a4a75]/15"
        />
      </label>
      <button className="inline-flex h-10 items-center rounded-lg bg-[#04223a] px-5 text-sm font-medium text-white hover:bg-[#0a3350]">{submitLabel}</button>
    </ResultForm>
  );
}
