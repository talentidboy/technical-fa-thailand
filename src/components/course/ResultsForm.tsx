"use client";

import { Thumb } from "@/components/ui/Thumb";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, BadgeCheck, Loader2, UserRound } from "lucide-react";
import { nthCertificateNo, defaultExpiry, toDateInput } from "@/lib/course/workflow";
import { confirmResults, type ActionResult } from "@/app/(admin)/course-sessions/[sessionId]/actions";
import { FieldLabel, btn, inputCls } from "@/components/admin/ui";

export type ResultRow = { id: number; name: string; nameEn: string | null; photoUrl: string | null; warnings: string[] };

type Verdict = "PASS" | "WRITTEN" | "PRACTICAL" | "FAIL" | null;

// โปร/เฟรม = ไม่ต้องเรียนใหม่ สอบซ่อมเฉพาะส่วนนั้น · ตก = เรียนใหม่
const CHOICES = [
  { key: "PASS", label: "ผ่าน", hint: "", on: "bg-emerald-600 text-white" },
  { key: "WRITTEN", label: "โปร", hint: "ไม่ผ่านข้อเขียน", on: "bg-amber-400 text-adm-ink" },
  { key: "PRACTICAL", label: "เฟรม", hint: "ไม่ผ่านปฏิบัติ", on: "bg-amber-400 text-adm-ink" },
  { key: "FAIL", label: "ตก", hint: "เรียนใหม่", on: "bg-red-600 text-white" },
] as const;

// ผลการอบรมรายคน: ผ่าน · โปร (ไม่ผ่านข้อเขียน) · เฟรม (ไม่ผ่านปฏิบัติ) · ตก (เรียนใหม่) พร้อมเหตุผล/หมายเหตุ แล้วยืนยัน
// คนที่ยังไม่เลือกยังรอผลอยู่ — ยืนยันบางคนก่อนได้ · คนที่ผ่านได้ใบอนุญาต + เลขที่ใบประกาศเรียงต่อกันอัตโนมัติ
export function ResultsForm({
  sessionId,
  licenseType,
  rows,
  defaultIssueDate,
  defaultStartNo,
  leadInstructor,
}: {
  sessionId: number;
  licenseType: string | null;
  rows: ResultRow[];
  defaultIssueDate: string;
  defaultStartNo: string;
  leadInstructor: string | null;
}) {
  const issuesLicence = Boolean(licenseType);
  const [verdict, setVerdict] = useState<Record<number, Verdict>>({});
  const [notes, setNotes] = useState<Record<number, string>>({});
  // คนที่ผ่าน: ช่องหมายเหตุซ่อนไว้ (กดเพิ่มเอง) · คนที่ไม่ผ่าน: แสดงช่องเหตุผลทันที
  const [noteOpen, setNoteOpen] = useState<Record<number, boolean>>({});
  const [issueDate, setIssueDate] = useState(defaultIssueDate);
  const [expireDate, setExpireDate] = useState(toDateInput(defaultExpiry(licenseType, new Date(defaultIssueDate))));
  const [expiryTouched, setExpiryTouched] = useState(false);
  // ไม่แก้เอง = ใช้เลขถัดไปล่าสุดจากเซิร์ฟเวอร์เสมอ (เลขขยับเมื่อออกใบให้คนสอบซ่อมในหน้าเดียวกัน)
  const [typedNo, setStartNo] = useState<string | null>(null);
  const startNo = typedNo ?? defaultStartNo;
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const passedRows = rows.filter((r) => verdict[r.id] === "PASS");
  const failedRows = rows.filter((r) => verdict[r.id] === "FAIL");
  const writtenRows = rows.filter((r) => verdict[r.id] === "WRITTEN");
  const practicalRows = rows.filter((r) => verdict[r.id] === "PRACTICAL");
  const resitCount = writtenRows.length + practicalRows.length;
  const chosen = passedRows.length + failedRows.length + resitCount;
  const undecided = rows.length - chosen;
  const numberOf = new Map(passedRows.map((r, i) => [r.id, nthCertificateNo(startNo.trim(), i)]));
  const setAll = (v: Verdict) => setVerdict(Object.fromEntries(rows.map((r) => [r.id, v])));

  const submit = () => {
    if (chosen === 0) return;
    const missing = failedRows.filter((r) => !notes[r.id]?.trim());
    if (missing.length && !confirm(`ยังไม่ได้ใส่เหตุผลของคนที่ตก ${missing.length} คน — ผู้ฝึกสอนจะเห็นเหตุผลในหน้าของตัวเอง\nยืนยันต่อโดยไม่ใส่เหตุผล?`)) return;
    const summary = `ผ่าน ${passedRows.length} คน · สอบซ่อม ${resitCount} คน (โปร ${writtenRows.length} เฟรม ${practicalRows.length}) · ตก ${failedRows.length} คน${undecided ? ` · ยังไม่ตัดสิน ${undecided} คน (รอผลต่อ)` : ""}`;
    const extra = issuesLicence && passedRows.length ? `\nระบบจะออกใบอนุญาตระดับ ${licenseType} ให้ ${passedRows.length} คนทันที` : "";
    if (!confirm(`ยืนยันผลการอบรม: ${summary}${extra}`)) return;
    startTransition(async () => {
      const res = await confirmResults({
        sessionId,
        passedIds: passedRows.map((r) => r.id),
        writtenIds: writtenRows.map((r) => r.id),
        practicalIds: practicalRows.map((r) => r.id),
        failedIds: failedRows.map((r) => r.id),
        issueDate,
        expireDate,
        startNo,
        notes,
      });
      setResult(res);
      if (res.ok) {
        setVerdict({});
        setNotes({});
        router.push(`/course-sessions/${sessionId}?tab=results&done=${encodeURIComponent(res.message ?? "")}`);
      }
    });
  };

  return (
    <div className="space-y-6">
      {issuesLicence && (
        <div className="grid grid-cols-1 gap-5 rounded-2xl bg-white shadow-adm p-6 sm:grid-cols-2 lg:grid-cols-4">
          <FieldLabel label="วันที่ออกใบ">
            <input
              type="date"
              value={issueDate}
              onChange={(e) => {
                setIssueDate(e.target.value);
                if (!expiryTouched && e.target.value) setExpireDate(toDateInput(defaultExpiry(licenseType, new Date(e.target.value))));
              }}
              className={inputCls}
            />
          </FieldLabel>
          <FieldLabel label="วันหมดอายุ" hint={expireDate ? "ตั้งให้ 3 ปีอัตโนมัติ แก้ได้" : "เว้นว่าง = ไม่มีวันหมดอายุ"}>
            <input
              type="date"
              value={expireDate}
              onChange={(e) => {
                setExpireDate(e.target.value);
                setExpiryTouched(true);
              }}
              className={inputCls}
            />
          </FieldLabel>
          <FieldLabel label="เลขที่ใบประกาศเริ่มต้น" hint="ต่อจากเลขล่าสุดในระบบ คนถัดไป +1">
            <input value={startNo} onChange={(e) => setStartNo(e.target.value)} className={`${inputCls} font-mono`} />
          </FieldLabel>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-slate-700">วิทยากรผู้สอน (บันทึกในใบอนุญาต)</span>
            <span className="flex h-10 items-center text-sm text-slate-900">{leadInstructor ?? <span className="text-slate-400">ยังไม่ได้มอบหมายวิทยากร</span>}</span>
            <span className="text-[13px] text-slate-400">วิทยากรหลักจากขั้นที่ 2</span>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl bg-white shadow-adm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-3.5">
          <p className="text-sm text-slate-600">
            รอผล <b className="text-slate-900">{rows.length}</b> คน — โปร = ไม่ผ่านข้อเขียน · เฟรม = ไม่ผ่านปฏิบัติ (สอบซ่อม) · ตก = เรียนใหม่
          </p>
          <div className="flex gap-2 text-sm">
            <button type="button" onClick={() => setAll("PASS")} className="rounded-md px-2.5 py-1 font-medium text-emerald-700 hover:bg-emerald-50">
              ผ่านทุกคน
            </button>
            <button type="button" onClick={() => setAll(null)} className="rounded-md px-2.5 py-1 font-medium text-slate-500 hover:bg-slate-100">
              ล้างที่เลือก
            </button>
          </div>
        </div>
        <ul className="divide-y divide-slate-100">
          {rows.map((r, idx) => {
            const v = verdict[r.id] ?? null;
            return (
              <li key={r.id} className={`px-6 py-4 ${v === "FAIL" ? "bg-red-50/40" : ""}`}>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                  <span className="w-6 flex-none text-right text-[13px] tabular-nums text-slate-400">{idx + 1}</span>
                  {r.photoUrl ? (
                    <Thumb width={40} height={40} loading="lazy" decoding="async" src={r.photoUrl} alt="" className="h-10 w-10 flex-none rounded-full object-cover" />
                  ) : (
                    <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-slate-100 text-slate-400">
                      <UserRound className="h-5 w-5" />
                    </span>
                  )}
                  <div className="min-w-44 flex-1">
                    <p className="text-sm font-semibold text-slate-900">{r.name}</p>
                    {r.nameEn && <p className="text-[13px] text-slate-500">{r.nameEn}</p>}
                    {v === "PASS" && r.warnings.length > 0 && (
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[13px] text-amber-700">
                        <AlertTriangle className="h-3 w-3" />
                        {r.warnings.join(" · ")}
                      </p>
                    )}
                  </div>
                  {v === "PASS" && issuesLicence && <span className="rounded-md bg-emerald-50 px-2 py-1 font-mono text-[13px] font-semibold text-emerald-700">{numberOf.get(r.id)}</span>}
                  <div role="radiogroup" aria-label={`ผลการอบรม ${r.name}`} className="flex gap-1 rounded-xl bg-[#e6eaf0] p-1">
                    {CHOICES.map((k) => (
                      <button
                        key={k.key}
                        type="button"
                        role="radio"
                        aria-checked={v === k.key}
                        title={k.hint || undefined}
                        onClick={() => setVerdict((p) => ({ ...p, [r.id]: p[r.id] === k.key ? null : k.key }))}
                        className={`h-9 rounded-lg px-4 text-[15px] font-medium ${v === k.key ? k.on : "text-adm-soft hover:bg-white hover:text-adm-ink"}`}
                      >
                        {k.label}
                      </button>
                    ))}
                  </div>
                </div>
                {v === "PASS" && !noteOpen[r.id] && !notes[r.id] && (
                  <div className="mt-1 sm:pl-[4.5rem]">
                    <button type="button" onClick={() => setNoteOpen((p) => ({ ...p, [r.id]: true }))} className="text-[13px] font-medium text-slate-500 hover:text-slate-900">
                      + เพิ่มหมายเหตุ
                    </button>
                  </div>
                )}
                {((v && v !== "PASS") || (v === "PASS" && (noteOpen[r.id] || notes[r.id]))) && (
                  <div className="mt-3 sm:pl-[4.5rem]">
                    <input
                      value={notes[r.id] ?? ""}
                      onChange={(e) => setNotes((p) => ({ ...p, [r.id]: e.target.value }))}
                      placeholder={v === "FAIL" ? "เหตุผลที่ตก (ผู้ฝึกสอนเห็นในหน้าของตัวเอง)" : v === "PASS" ? "หมายเหตุ (ไม่บังคับ)" : "คะแนนหรือสิ่งที่ต้องแก้ (ไม่บังคับ — ผู้ฝึกสอนเห็นในหน้าของตัวเอง)"}
                      maxLength={500}
                      autoFocus={v === "PASS"}
                      className={inputCls}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {result && !result.ok && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">{result.error}</p>}

      <div className="sticky bottom-4 z-20 flex flex-wrap items-center gap-3 rounded-2xl bg-white p-3 pl-5 shadow-[0_12px_32px_-12px_rgb(15_23_42/0.35)] backdrop-blur">
        <p className="mr-auto text-sm text-slate-600">
          ผ่าน <b className="text-emerald-700">{passedRows.length}</b> · สอบซ่อม <b className="text-amber-700">{resitCount}</b> · ตก <b className="text-red-600">{failedRows.length}</b> · ยังไม่เลือก <b className="text-slate-900">{undecided}</b>
        </p>
        <button
          type="button"
          disabled={pending || chosen === 0}
          onClick={submit}
          className={btn.primary}
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <BadgeCheck className="h-4 w-4" />}
          {issuesLicence ? "ยืนยันผล + ออกใบอนุญาต" : "ยืนยันผล"}
        </button>
      </div>
    </div>
  );
}
