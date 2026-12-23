"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Loader2 } from "lucide-react";
import { gradeResits, type ResitVerdict } from "@/app/(admin)/course-sessions/resits/actions";
import { defaultExpiry, nthCertificateNo, resitLabel, toDateInput } from "@/lib/course/workflow";
import { Chip, FieldLabel, btn, inputCls } from "@/components/admin/ui";

export type ResitPerson = { id: number; name: string; course: string; part: string | null; tries: number };

// ช่องเลือกคน (ใช้ทั้งตอนเปิดรอบใหม่และเพิ่มเข้ารอบเดิม)
export function ResitPicker({ people, checked = false }: { people: ResitPerson[]; checked?: boolean }) {
  return (
    <ul className="divide-y divide-adm-line rounded-xl ring-1 ring-adm-line">
      {people.map((p) => (
        <li key={p.id}>
          <label className="flex cursor-pointer items-center gap-4 px-4 py-3 hover:bg-adm-bg">
            <input type="checkbox" name="applicationId" value={p.id} defaultChecked={checked} className="h-5 w-5 flex-none accent-[var(--color-adm-blue)]" />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium text-adm-ink">{p.name}</span>
              <span className="block text-sm text-adm-soft">
                {p.course}
                {p.tries > 0 && ` · เคยสอบซ่อมแล้ว ${p.tries} ครั้ง`}
              </span>
            </span>
            <Chip tone="warn">{resitLabel(p.part)}</Chip>
          </label>
        </li>
      ))}
    </ul>
  );
}

export type RoundDefaults = { title: string; date: string; time: string; venue: string; note: string };

export function RoundFields({ defaults }: { defaults: RoundDefaults }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <FieldLabel label="ชื่อรอบ" className="sm:col-span-2">
        <input name="title" required maxLength={200} defaultValue={defaults.title} className={inputCls} />
      </FieldLabel>
      <FieldLabel label="วันสอบ">
        <input name="date" type="date" required defaultValue={defaults.date} className={inputCls} />
      </FieldLabel>
      <FieldLabel label="เวลา">
        <input name="time" type="time" required defaultValue={defaults.time} className={inputCls} />
      </FieldLabel>
      <FieldLabel label="สถานที่">
        <input name="venue" maxLength={300} defaultValue={defaults.venue} className={inputCls} />
      </FieldLabel>
      <FieldLabel label="ข้อความถึงผู้สอบ">
        <input name="note" maxLength={1000} defaultValue={defaults.note} placeholder="เช่น นำชุดฝึกซ้อมมาด้วย" className={inputCls} />
      </FieldLabel>
    </div>
  );
}

const VERDICTS: { key: ResitVerdict; label: string; on: string }[] = [
  { key: "PASSED", label: "ผ่าน", on: "bg-emerald-600 text-white" },
  { key: "AGAIN", label: "ซ่อมอีก", on: "bg-amber-400 text-adm-ink" },
  { key: "FAILED", label: "ตก", on: "bg-red-600 text-white" },
];

export type GradeRow = { id: number; name: string; course: string; level: string | null; part: string };

// ผลสอบซ่อมรายคน — ผ่านแล้วออกใบอนุญาตทันที (เลขที่ใบแยกตามระดับ)
export function ResitGrading({ roundId, rows, startNos, defaultIssueDate }: { roundId: number; rows: GradeRow[]; startNos: Record<string, string>; defaultIssueDate: string }) {
  const [verdict, setVerdict] = useState<Record<number, ResitVerdict | undefined>>({});
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [issueDate, setIssueDate] = useState(defaultIssueDate);
  const [starts, setStarts] = useState(startNos);
  const [expiry, setExpiry] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  const passed = rows.filter((r) => verdict[r.id] === "PASSED");
  const levels = [...new Set(passed.map((r) => r.level).filter((l): l is string => Boolean(l)))];
  const expiryOf = (level: string) => expiry[level] ?? (issueDate ? toDateInput(defaultExpiry(level, new Date(issueDate))) : "");
  const numberOf = (r: GradeRow) => (r.level ? nthCertificateNo((starts[r.level] ?? "").trim(), passed.filter((x) => x.level === r.level).indexOf(r)) : null);
  const chosen = rows.filter((r) => verdict[r.id]);

  const submit = () => {
    if (!confirm(`บันทึกผลสอบซ่อม ${chosen.length} คน${levels.length ? `\nระบบจะออกใบอนุญาตให้คนที่ผ่าน ${passed.length} คนทันที` : ""}`)) return;
    start(async () => {
      setError(null);
      const res = await gradeResits({
        roundId,
        issueDate,
        issue: Object.fromEntries(levels.map((l) => [l, { startNo: starts[l] ?? "", expireDate: expiryOf(l) }])),
        results: chosen.map((r) => ({ entryId: r.id, verdict: verdict[r.id]!, note: notes[r.id] ?? "" })),
      });
      if (res.ok) {
        setVerdict({});
        router.refresh();
      } else setError(res.error);
    });
  };

  return (
    <div>
      <ul className="divide-y divide-adm-line">
        {rows.map((r) => (
          <li key={r.id} className="space-y-3 px-6 py-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <div className="min-w-52 flex-1">
                <p className="text-[15px] font-medium text-adm-ink">{r.name}</p>
                <p className="text-sm text-adm-soft">
                  {r.course} · {resitLabel(r.part)}
                </p>
              </div>
              <div role="radiogroup" aria-label={`ผลสอบซ่อม ${r.name}`} className="flex gap-1 rounded-xl bg-[#e6eaf0] p-1">
                {VERDICTS.map((v) => (
                  <button
                    key={v.key}
                    type="button"
                    role="radio"
                    aria-checked={verdict[r.id] === v.key}
                    onClick={() => setVerdict((p) => ({ ...p, [r.id]: p[r.id] === v.key ? undefined : v.key }))}
                    className={`h-9 rounded-lg px-4 text-[15px] font-medium ${verdict[r.id] === v.key ? v.on : "text-adm-soft hover:bg-white hover:text-adm-ink"}`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
            {verdict[r.id] === "PASSED" && r.level && <p className="text-sm text-emerald-700">เลขที่ใบประกาศ {numberOf(r)}</p>}
            {verdict[r.id] && verdict[r.id] !== "PASSED" && (
              <input aria-label={`หมายเหตุของ ${r.name}`} value={notes[r.id] ?? ""} onChange={(e) => setNotes((p) => ({ ...p, [r.id]: e.target.value }))} maxLength={500} placeholder="คะแนนหรือเหตุผล (ผู้ฝึกสอนเห็นในหน้าของตัวเอง)" className={inputCls} />
            )}
          </li>
        ))}
      </ul>
      {levels.length > 0 && (
        <div className="space-y-4 border-t border-adm-line px-6 py-5">
          <div className="max-w-60">
            <FieldLabel label="วันที่ออกใบ">
              <input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} className={inputCls} />
            </FieldLabel>
          </div>
          {levels.map((l) => (
            <div key={l} className="grid gap-4 sm:grid-cols-2">
              <FieldLabel label={`เลขที่ใบประกาศเริ่มต้น (ระดับ ${l})`}>
                <input value={starts[l] ?? ""} onChange={(e) => setStarts((p) => ({ ...p, [l]: e.target.value }))} className={inputCls} />
              </FieldLabel>
              <FieldLabel label={`วันหมดอายุ (ระดับ ${l})`}>
                <input type="date" value={expiryOf(l)} onChange={(e) => setExpiry((p) => ({ ...p, [l]: e.target.value }))} className={inputCls} />
              </FieldLabel>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-4 border-t border-adm-line px-6 py-4">
        <p role={error ? "alert" : undefined} className={`mr-auto text-[15px] ${error ? "font-medium text-red-700" : "text-adm-soft"}`}>
          {error ?? `เลือกผลแล้ว ${chosen.length} จาก ${rows.length} คน`}
        </p>
        <button type="button" onClick={submit} disabled={pending || chosen.length === 0} className={btn.primary}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <BadgeCheck className="h-4 w-4" />}
          บันทึกผลสอบซ่อม
        </button>
      </div>
    </div>
  );
}
