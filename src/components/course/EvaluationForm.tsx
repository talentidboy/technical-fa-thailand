"use client";

import { ResultForm, type FormResult } from "@/components/ui/ResultForm";
import { btn, textareaCls } from "@/components/admin/ui";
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
      {note && <p className="text-[15px] text-adm-soft">{note}</p>}
      <div className="divide-y divide-adm-line rounded-xl border border-adm-line">
        {EVAL_CRITERIA.map((c) => (
          <fieldset key={c.key} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <legend className="sr-only">{c.label}</legend>
            <span aria-hidden className="text-[15px] text-adm-ink">
              {c.label}
            </span>
            <span className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} title={SCORE_LABELS[n]} className="cursor-pointer">
                  <input type="radio" name={c.key} value={n} required defaultChecked={defaults?.[c.key] === n} className="peer sr-only" id={`${uid}-${c.key}-${n}`} />
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d3dae4] bg-white text-[15px] font-medium tabular-nums text-adm-soft transition-colors hover:border-adm-soft peer-checked:border-adm-blue peer-checked:bg-adm-blue peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-adm-blue/30">
                    {n}
                  </span>
                </label>
              ))}
            </span>
          </fieldset>
        ))}
      </div>
      <p className="text-sm text-adm-faint">1 = ควรปรับปรุง · 2 = พอใช้ · 3 = ดี · 4 = ดีมาก · 5 = ดีเยี่ยม</p>
      <label className="flex flex-col gap-1.5">
        <span className="text-[15px] font-medium">ความคิดเห็นเพิ่มเติม (ไม่บังคับ)</span>
        <textarea
          name="comment"
          rows={3}
          maxLength={1000}
          defaultValue={defaults?.comment ?? ""}
          className={textareaCls}
        />
      </label>
      <button className={btn.primary}>{submitLabel}</button>
    </ResultForm>
  );
}
