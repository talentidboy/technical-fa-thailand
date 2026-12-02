import { Cog, Paperclip, PenLine } from "lucide-react";
import { answerRows, legacyText, parseAnswers, type Answers, type Field, type GameRow, type InputSpec } from "@/lib/academy/inputs";
import { fieldClass } from "@/components/academy/AcademyShell";
import { GamesField } from "@/components/academy/GamesField";

// ป้ายบอกรูปแบบของข้อ: กรอกข้อมูล / แนบไฟล์ / ระบบตรวจให้
export const MODE_UI: Record<InputSpec["mode"], { label: string; Icon: typeof PenLine; cls: string }> = {
  form: { label: "กรอกข้อมูล", Icon: PenLine, cls: "bg-[#e6f3fc] text-[#0b6cb0]" },
  file: { label: "แนบไฟล์", Icon: Paperclip, cls: "bg-violet-50 text-violet-700" },
  auto: { label: "ระบบตรวจให้", Icon: Cog, cls: "bg-slate-100 text-slate-600" },
};

export function ModeBadge({ mode, className = "" }: { mode: InputSpec["mode"]; className?: string }) {
  const m = MODE_UI[mode];
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${m.cls} ${className}`}>
      <m.Icon className="h-3 w-3" />
      {m.label}
    </span>
  );
}

const wide = (f: Field) => f.type === "textarea" || f.type === "checks" || f.type === "games";

// ช่องกรอกของข้อแบบ "กรอกข้อมูล" (ชื่อช่อง f_<key>) — แต่ละข้อมีช่องต่างกันตามเนื้อหาเกณฑ์
export function FormFields({ fields, code, answers }: { fields: Field[]; code: string; answers: Answers | null }) {
  return (
    <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
      {fields.map((f) => {
        const id = `f-${code}-${f.key}`;
        const v = answers?.[f.key];
        const label = (
          <>
            {f.label}
            {f.optional ? <span className="font-normal text-slate-400"> (ไม่บังคับ)</span> : <span className="text-red-500"> *</span>}
          </>
        );
        if (f.type === "checks" || f.type === "yesno") {
          const opts = f.type === "yesno" ? ["ใช่", "ไม่ใช่"] : f.options;
          const picked = new Set(Array.isArray(v) ? (v as string[]) : v ? [String(v)] : []);
          return (
            <fieldset key={f.key} className={wide(f) ? "sm:col-span-2" : ""}>
              <legend className="mb-1.5 text-xs font-semibold text-slate-600">
                {label}
                {f.type === "checks" && <span className="font-normal text-slate-400"> · เลือกได้หลายข้อ</span>}
              </legend>
              <div className="flex flex-wrap gap-2">
                {opts.map((o) => (
                  <label
                    key={o}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:border-[#9fd0f0] has-checked:border-[#1e96dc] has-checked:bg-[#e6f3fc] has-checked:font-semibold has-checked:text-[#0b1220]"
                  >
                    <input type={f.type === "yesno" ? "radio" : "checkbox"} name={`f_${f.key}`} value={o} defaultChecked={picked.has(o)} className="h-4 w-4 accent-[#1e96dc]" />
                    {o}
                  </label>
                ))}
              </div>
            </fieldset>
          );
        }
        return (
          <div key={f.key} className={wide(f) ? "sm:col-span-2" : ""}>
            <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-slate-600">
              {label}
            </label>
            {f.type === "games" ? (
              <GamesField name={`f_${f.key}`} id={id} initial={Array.isArray(v) ? (v as GameRow[]) : []} />
            ) : f.type === "textarea" ? (
              <textarea id={id} name={`f_${f.key}`} rows={3} defaultValue={typeof v === "string" ? v : ""} placeholder={f.placeholder} className={fieldClass} />
            ) : f.type === "select" ? (
              <select id={id} name={`f_${f.key}`} defaultValue={typeof v === "string" ? v : ""} className={fieldClass}>
                <option value="" disabled>
                  — เลือก —
                </option>
                {f.options.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ) : f.type === "number" ? (
              <div className="relative">
                <input
                  id={id}
                  name={`f_${f.key}`}
                  type="number"
                  inputMode="numeric"
                  min={f.min}
                  max={f.max}
                  defaultValue={typeof v === "string" ? v : ""}
                  className={`${fieldClass} ${f.unit ? "pr-16" : ""}`}
                />
                {f.unit && <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-sm text-slate-400">{f.unit}</span>}
              </div>
            ) : (
              <input id={id} name={`f_${f.key}`} type={f.type} defaultValue={typeof v === "string" ? v : ""} placeholder={f.placeholder} className={fieldClass} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// คำตอบที่อคาเดมีกรอก (อ่านอย่างเดียว) — หน้าตรวจของสมาคมฯ และใบสมัครที่ส่งแล้ว
export function AnswerList({ spec, note }: { spec: InputSpec; note: string | null }) {
  const rows = spec.mode === "form" ? answerRows(spec, parseAnswers(note)) : [];
  const text = spec.mode === "form" ? legacyText(note) : note;
  if (!rows.length && !text) return null;
  return (
    <div className="space-y-2">
      {rows.length > 0 && (
        <dl className="divide-y divide-slate-100 overflow-hidden rounded-xl bg-slate-50 text-sm">
          {rows.map((r) => (
            <div key={r.label} className="grid gap-0.5 px-3 py-2 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-3">
              <dt className="text-xs font-medium text-slate-500 sm:text-sm">{r.label}</dt>
              <dd className="whitespace-pre-line text-slate-800">
                {r.games ? (
                  <table className="w-full text-left text-xs">
                    <tbody>
                      {r.games.map((g, i) => (
                        <tr key={i} className="border-b border-slate-200 last:border-0">
                          <td className="py-1 pr-2 font-semibold">
                            {g.team} {g.gender}
                          </td>
                          <td className="py-1 pr-2">{g.event}</td>
                          <td className="py-1 text-right tabular-nums">{g.matches} แมตช์</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  r.value
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {text && (
        <p className="whitespace-pre-line rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700">
          {spec.mode === "form" && <span className="mr-1 text-xs font-semibold text-slate-500">ข้อความเดิม:</span>}
          {text}
        </p>
      )}
    </div>
  );
}
