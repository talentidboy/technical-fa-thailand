import { Cog, Paperclip, PenLine } from "lucide-react";
import { answerRows, dayText, isRowFile, legacyText, parseAnswers, wantsFiles, YES_NO, type Answer, type Answers, type Col, type Field, type GameRow, type InputSpec, type Row, type When } from "@/lib/academy/inputs";
import { DOC_ACCEPT } from "@/lib/academy/docs";
import thailandMap from "@/lib/geo/thailand-map.json";
import { fieldClass } from "@/components/academy/AcademyShell";
import { GamesField } from "@/components/academy/GamesField";
import { RowsField } from "@/components/academy/RowsField";
import { MapField } from "@/components/academy/MapField";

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

// ป้ายของข้อ — ข้อแบบกรอกข้อมูลที่มีไฟล์แนบด้วย แสดงสองป้าย
export const SpecBadges = ({ spec }: { spec: InputSpec }) => (
  <>
    <ModeBadge mode={spec.mode} />
    {wantsFiles(spec) && <ModeBadge mode="file" />}
  </>
);

const PROVINCES = thailandMap.provinces.map((p) => p.th).sort((a, b) => a.localeCompare(b, "th"));

const wide = (f: Field) => ["textarea", "checks", "games", "rows", "map"].includes(f.type);
const SPAN = { 3: "sm:col-span-3", 4: "sm:col-span-4", 5: "sm:col-span-5" };
const spanOf = (f: Field) => (wide(f) ? "sm:col-span-12" : "span" in f && f.span ? SPAN[f.span] : "sm:col-span-6");

// ซ่อนส่วนที่มี data-when จนกว่าจะเลือกคำตอบที่กำหนด (CSS ล้วน ทำงานทันทีที่กดเลือก)
export const WhenStyle = ({ code, when }: { code: string; when: When }) => (
  <style>{`[id="c-${code}"]:not(:has(input[name="f_${when.key}"][value="${when.is}"]:checked)) [data-when="${when.key}"]{display:none}`}</style>
);

// ช่องกรอกของข้อแบบ "กรอกข้อมูล" (ชื่อช่อง f_<key>) — แต่ละข้อมีช่องต่างกันตามเนื้อหาเกณฑ์
// prefill = ข้อมูลเดิม ใช้เฉพาะข้อที่ยังไม่เคยบันทึก (บันทึกแล้วลบช่องไหน ช่องนั้นต้องว่างจริง) · orFile = ช่องที่แนบไฟล์แทนการกรอกได้
export function FormFields({
  fields,
  code,
  answers,
  evidenceId,
  canUpload,
  prefill,
  orFile = [],
}: {
  fields: Field[];
  code: string;
  answers: Answers | null;
  evidenceId: number;
  canUpload: boolean;
  prefill?: Record<string, Answer>;
  orFile?: string[];
}) {
  return (
    <div className="grid gap-x-4 gap-y-3 sm:grid-cols-12">
      {fields.map((f) => {
        const id = `f-${code}-${f.key}`;
        const v = (answers ?? prefill)?.[f.key];
        const label = (
          <>
            {f.label}
            {f.optional ? (
              <span className="font-normal text-slate-400"> (ไม่บังคับ)</span>
            ) : orFile.includes(f.key) ? (
              <span className="font-normal text-violet-700"> (กรอก หรือแนบไฟล์แทน)</span>
            ) : (
              <span className="text-red-500"> *</span>
            )}
          </>
        );
        if (f.type === "checks" || f.type === "yesno") {
          const opts = f.type === "yesno" ? (f.options ?? YES_NO) : f.options;
          const picked = new Set(Array.isArray(v) ? (v as string[]) : v ? [String(v)] : []);
          return (
            <fieldset key={f.key} className={spanOf(f)}>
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
        if (f.type === "rows")
          return (
            <fieldset key={f.key} className="sm:col-span-12">
              <legend className="mb-1.5 text-xs font-semibold text-slate-600">{label}</legend>
              <RowsField name={`f_${f.key}`} id={id} cols={f.cols} item={f.item} add={f.add} initial={Array.isArray(v) ? (v as Row[]) : []} evidenceId={evidenceId} accept={DOC_ACCEPT} canUpload={canUpload} />
            </fieldset>
          );
        return (
          <div key={f.key} data-when={"when" in f && f.when ? f.when.key : undefined} className={spanOf(f)}>
            {"when" in f && f.when && <WhenStyle code={code} when={f.when} />}
            <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-slate-600">
              {label}
            </label>
            {f.type === "games" ? (
              <GamesField name={`f_${f.key}`} id={id} initial={Array.isArray(v) ? (v as GameRow[]) : []} />
            ) : f.type === "textarea" ? (
              <textarea id={id} name={`f_${f.key}`} rows={3} defaultValue={typeof v === "string" ? v : ""} placeholder={f.placeholder} className={fieldClass} />
            ) : f.type === "map" ? (
              <MapField name={`f_${f.key}`} id={id} initial={typeof v === "string" ? v : ""} />
            ) : f.type === "select" || f.type === "province" ? (
              <select id={id} name={`f_${f.key}`} defaultValue={typeof v === "string" ? v : ""} className={fieldClass}>
                <option value="" disabled>
                  — เลือก —
                </option>
                {(f.type === "province" ? PROVINCES : f.options).map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ) : f.type === "number" ? (
              <div className="relative">
                <input
                  id={id}
                  name={`f_${f.key}`}
                  type="number"
                  inputMode={f.decimal ? "decimal" : "numeric"}
                  step={f.decimal ? "0.1" : undefined}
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

function CellValue({ col, value, tidLinks }: { col: Col; value: Row[string] | undefined; tidLinks: boolean }) {
  if (value === undefined) return <span className="text-slate-400">–</span>;
  if (isRowFile(value))
    return (
      <a href={`/academies/docs/${value.id}`} target="_blank" rel="noopener noreferrer" className="break-all text-indigo-700 hover:underline">
        {value.name}
      </a>
    );
  if (Array.isArray(value)) return <>{value.join(", ")}</>;
  if (col.kind === "date") return <>{dayText(value)}</>;
  if (col.kind === "tid" && tidLinks)
    return (
      <a href={`/talent-id/manage/players/${encodeURIComponent(value)}`} target="_blank" rel="noopener noreferrer" className="text-indigo-700 hover:underline">
        {value}
      </a>
    );
  return (
    <>
      {value}
      {col.unit && ` ${col.unit}`}
    </>
  );
}

// คำตอบที่อคาเดมีกรอก (อ่านอย่างเดียว) — หน้าตรวจของสมาคมฯ และใบสมัครที่ส่งแล้ว
// tidLinks = ลิงก์รหัส Talent ID ไปหน้าผู้เล่น (เฉพาะเจ้าหน้าที่สมาคมฯ)
export function AnswerList({ spec, note, tidLinks = false }: { spec: InputSpec; note: string | null; tidLinks?: boolean }) {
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
                {r.rows ? (
                  <ol className="space-y-2">
                    {r.rows.items.map((row, i) => (
                      <li key={i} className="rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200">
                        <p className="text-xs font-bold text-slate-500">
                          {r.rows!.item} {i + 1}
                        </p>
                        {r.rows!.cols.map((c) => (
                          <p key={c.key}>
                            <span className="text-xs text-slate-500">{c.label}: </span>
                            <CellValue col={c} value={row[c.key]} tidLinks={tidLinks} />
                          </p>
                        ))}
                      </li>
                    ))}
                  </ol>
                ) : r.href ? (
                  <a href={r.href} target="_blank" rel="noopener noreferrer" className="text-indigo-700 hover:underline">
                    {r.value}
                  </a>
                ) : r.games ? (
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
