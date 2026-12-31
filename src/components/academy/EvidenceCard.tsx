import Link from "next/link";
import type { CriterionItem } from "@/lib/academy/criteria";
import type { AutoCheck } from "@/lib/academy/checks";
import { DOC_ACCEPT } from "@/lib/academy/docs";
import { CRITERION_ABOUT, criterionTitle, encodeAnswers, itemState, legacyText, parseAnswers, rowFileIds, type Answers, type InputSpec, type ItemState } from "@/lib/academy/inputs";
import type { AcademyLevel } from "@/lib/academy";
import { ResultForm } from "@/components/ui/ResultForm";
import { ConfirmSubmit } from "@/components/ui/ConfirmSubmit";
import { AutoCheckBox, DocumentLink, EvidenceStatusChip } from "@/components/academy/EvidenceBits";
import { AnswerList, FormFields, SpecBadges, WhenStyle } from "@/components/academy/EvidenceFields";
import { fieldClass } from "@/components/academy/AcademyShell";
import { deleteDocument, saveEvidence } from "@/app/academies/portal/actions";
import { ArrowRight, CircleAlert, Paperclip, Save, Trash2, Upload } from "lucide-react";

type Evidence = {
  id: number;
  note: string | null;
  status: string;
  reviewNote: string | null;
  documents: { id: number; fileName: string; size: number }[];
};

// เกณฑ์หนึ่งข้อในใบสมัคร (ฝั่งอคาเดมี) — รูปแบบตามข้อ: กรอกข้อมูล (ช่องเฉพาะของข้อ) / แนบไฟล์ / ระบบตรวจจากข้อมูลบุคลากร-ทีม
export function EvidenceCard({
  c,
  e,
  level,
  prefill,
  spec,
  state,
  auto,
  editable,
  canUpload,
  showStatus,
}: {
  c: CriterionItem;
  e: Evidence;
  level: AcademyLevel;
  // ค่าเริ่มต้นจากข้อมูลอคาเดมี/บุคลากร/ทีม (เฉพาะช่องที่ยังไม่เคยบันทึก)
  prefill?: Answers;
  spec: InputSpec;
  state: ItemState;
  auto?: AutoCheck;
  editable: boolean;
  canUpload: boolean;
  showStatus: boolean;
}) {
  const highlight = e.status === "FIX" || e.status === "FAIL";
  const old = spec.mode === "form" ? legacyText(e.note) : null;
  // ข้อที่ยังไม่เคยบันทึกแต่มีข้อมูลเดิมมาเติมให้ → บอกให้ตรวจแล้วกดบันทึก และบอกเฉพาะช่องที่ยังว่างจริง
  const reused = editable && spec.mode === "form" && !e.note && !!prefill && Object.values(prefill).some((v) => v.length > 0);
  const missing = reused ? itemState(spec, { note: encodeAnswers(prefill), docCount: e.documents.length }, auto, canUpload).missing : state.missing;
  const chip = state.filled
    ? { cls: "bg-emerald-50 text-emerald-700", label: "ครบแล้ว" }
    : reused
      ? { cls: "bg-[#e6f3fc] text-[#0b5a94]", label: "มีข้อมูลเดิม รอกดบันทึก" }
      : state.started
        ? { cls: "bg-amber-50 text-amber-800", label: "ยังไม่ครบ" }
        : { cls: "bg-slate-100 text-slate-500", label: "ยังไม่ได้กรอก" };
  // ไฟล์ที่แนบอยู่ในแถว (บัตรประชาชน / ใบรับรอง) แสดงในแถวนั้นแล้ว
  const inRows = new Set(rowFileIds(spec, e.note));
  const loose = e.documents.filter((d) => !inRows.has(d.id));
  const title = criterionTitle(c, level);
  const orFile = spec.mode === "form" && canUpload ? (spec.files?.replaces ?? []) : [];
  const picker = canUpload && (
    <label className="flex cursor-pointer flex-wrap items-center gap-2 rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200 hover:ring-violet-300">
      <Upload className="h-4 w-4 text-violet-600" />
      <input
        name="files"
        type="file"
        multiple
        accept={DOC_ACCEPT}
        aria-label={`แนบเอกสารข้อ ${c.code}`}
        className="min-w-0 flex-1 text-xs text-slate-600 file:mr-2 file:rounded-md file:border-0 file:bg-[#0b1220] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
      />
    </label>
  );
  const docs = loose.length > 0 && (
    <ul className="space-y-1.5">
      {loose.map((d) => (
        <li key={d.id} className="flex items-center gap-2">
          <DocumentLink doc={d} />
          {editable && (
            <ResultForm action={deleteDocument} quiet>
              <input type="hidden" name="id" value={d.id} />
              <ConfirmSubmit message={`ลบไฟล์ ${d.fileName} ใช่ไหม?`} ariaLabel={`ลบไฟล์ ${d.fileName}`} className="rounded p-1 text-red-400 hover:bg-red-50 hover:text-red-600">
                <Trash2 className="h-3.5 w-3.5" />
              </ConfirmSubmit>
            </ResultForm>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <article
      id={`c-${c.code}`}
      className={`scroll-mt-24 rounded-2xl border border-l-4 bg-white p-5 ${highlight ? "border-amber-300 border-l-amber-500" : state.filled ? "border-slate-200 border-l-emerald-500" : "border-slate-200 border-l-slate-300"}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#0b6cb0]">
            ข้อ {c.code}
            <SpecBadges spec={spec} />
          </p>
          <p className="mt-1 font-semibold text-[#0b1220]">{title.th}</p>
          <p className="text-xs text-slate-400">{title.en}</p>
          {CRITERION_ABOUT[c.code] && <p className="mt-1.5 text-sm text-slate-600">{CRITERION_ABOUT[c.code]}</p>}
        </div>
        {showStatus ? <EvidenceStatusChip status={e.status} /> : <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${chip.cls}`}>{chip.label}</span>}
      </div>

      {auto && <AutoCheckBox check={auto} />}
      {auto && !auto.ok && editable && (
        <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold">
          <Link href="/academies/portal/staff" className="inline-flex items-center gap-1 text-[#0b6cb0] hover:underline">
            ไปเพิ่มบุคลากร <ArrowRight className="h-3 w-3" />
          </Link>
          <Link href="/academies/portal/teams" className="inline-flex items-center gap-1 text-[#0b6cb0] hover:underline">
            ไปจัดการทีม <ArrowRight className="h-3 w-3" />
          </Link>
        </p>
      )}
      {e.reviewNote && (
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <span className="font-semibold">ความเห็นจากสมาคมฯ: </span>
          {e.reviewNote}
        </p>
      )}

      {editable && spec.mode === "file" && (
        <div className="mt-4 space-y-2.5 rounded-xl border border-dashed border-violet-200 bg-violet-50/40 p-3.5">
          <p className="flex items-start gap-2 text-sm text-slate-700">
            <Paperclip className="mt-0.5 h-4 w-4 flex-none text-violet-600" />
            <span>
              <span className="font-semibold text-[#0b1220]">ต้องแนบ: </span>
              {spec.hint}
              <span className="block text-xs text-slate-500">PDF รูปภาพ Word หรือ Excel · ไม่เกิน 4MB ต่อไฟล์ · แนบได้หลายไฟล์</span>
            </span>
          </p>
          {docs}
        </div>
      )}
      {editable && spec.mode !== "file" && docs && (
        <div className="mt-3 rounded-xl bg-violet-50/60 px-3.5 py-3">
          <p className="mb-1.5 text-xs font-semibold text-slate-600">ไฟล์ที่แนบแล้ว</p>
          {docs}
        </div>
      )}

      {editable ? (
        <ResultForm action={saveEvidence} className="mt-4 space-y-3">
          <input type="hidden" name="id" value={e.id} />

          {spec.mode === "form" && (
            <>
              {old && (
                <p className="whitespace-pre-line rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">
                  <span className="font-semibold">ข้อความที่เคยกรอก: </span>
                  {old}
                </p>
              )}
              {reused && <p className="rounded-xl bg-[#e6f3fc] px-3 py-2 text-sm text-[#0b1220]">นำข้อมูลเดิมที่เคยกรอกมาใส่ให้แล้ว — แก้ไขหรือลบได้ แล้วกดบันทึก</p>}
              <FormFields fields={spec.fields} code={c.code} answers={parseAnswers(e.note)} evidenceId={e.id} canUpload={canUpload} prefill={prefill} orFile={orFile} />
              {spec.files && (
                <div data-when={spec.files.when?.key} className="space-y-2 rounded-xl border border-dashed border-violet-200 bg-violet-50/40 p-3.5">
                  {spec.files.when && <WhenStyle code={c.code} when={spec.files.when} />}
                  <p className="text-xs font-semibold text-slate-600">
                    แนบไฟล์: {spec.files.hint}
                    {orFile.length ? <span className="font-normal text-violet-700"> (แนบแทนการกรอกได้)</span> : canUpload && <span className="text-red-500"> *</span>}
                  </p>
                  {picker || <p className="text-xs text-amber-700">ระบบแนบไฟล์ยังไม่เปิดใช้งาน — บันทึกส่วนอื่นไว้ก่อน แล้วแนบไฟล์ภายหลังได้</p>}
                  {canUpload && <p className="text-xs text-slate-500">PDF รูปภาพ Word หรือ Excel · ไม่เกิน 4MB ต่อไฟล์ · แนบได้หลายไฟล์</p>}
                </div>
              )}
            </>
          )}

          {spec.mode === "file" && (
            <div className="space-y-3">
              {picker || <p className="text-xs text-amber-700">ระบบแนบไฟล์ยังไม่เปิดใช้งาน — อธิบายเอกสารที่มี (หรือใส่ลิงก์) ไว้ในช่องด้านล่างแทนได้</p>}
              {!(spec.noNote && canUpload) && (
                <div>
                  <label htmlFor={`note-${c.code}`} className="mb-1 block text-xs font-semibold text-slate-600">
                    {canUpload ? (
                      <>
                        คำอธิบายเพิ่มเติม <span className="font-normal text-slate-400">(ไม่บังคับ)</span>
                      </>
                    ) : (
                      <>
                        คำอธิบายเอกสาร <span className="text-red-500">*</span>
                      </>
                    )}
                  </label>
                  <textarea id={`note-${c.code}`} name="note" rows={2} defaultValue={e.note ?? ""} className={fieldClass} />
                </div>
              )}
            </div>
          )}

          {spec.mode === "auto" && (
            <div>
              <label htmlFor={`note-${c.code}`} className="mb-1 block text-xs font-semibold text-slate-600">
                หมายเหตุ <span className="font-normal text-slate-400">(ไม่บังคับ — ระบบตรวจข้อนี้จากรายชื่อบุคลากร/ทีมให้แล้ว)</span>
              </label>
              <textarea id={`note-${c.code}`} name="note" rows={2} defaultValue={e.note ?? ""} className={fieldClass} />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            {!state.filled && missing.length > 0 && (
              <p className="flex min-w-0 flex-1 items-start gap-1.5 text-xs text-amber-800">
                <CircleAlert className="mt-px h-3.5 w-3.5 flex-none" />
                <span>ยังขาด: {missing.join(" · ")}</span>
              </p>
            )}
            <button type="submit" className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-[#1e96dc] px-4 py-2 text-sm font-bold text-white hover:bg-[#0b6cb0]">
              <Save className="h-4 w-4" />
              บันทึกข้อ {c.code}
            </button>
          </div>
        </ResultForm>
      ) : (
        <div className="mt-3 space-y-2">
          <AnswerList spec={spec} note={e.note} />
          {docs}
        </div>
      )}
    </article>
  );
}
