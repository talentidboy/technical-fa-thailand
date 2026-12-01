import type { CriterionItem } from "@/lib/academy-criteria";
import type { AutoCheck } from "@/lib/academy-checks";
import { DOC_ACCEPT } from "@/lib/academy-docs";
import { ResultForm } from "@/components/ResultForm";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { AutoCheckBox, DocumentLink, EvidenceStatusChip } from "@/components/academy/EvidenceBits";
import { fieldClass } from "@/components/academy/AcademyShell";
import { deleteDocument, saveEvidence } from "@/app/academies/portal/actions";
import { Save, Trash2 } from "lucide-react";

type Evidence = {
  id: number;
  note: string | null;
  status: string;
  reviewNote: string | null;
  documents: { id: number; fileName: string; size: number }[];
};

// เกณฑ์หนึ่งข้อในใบสมัคร (ฝั่งอคาเดมี): คำอธิบาย + เอกสารแนบ + ผลตรวจจากระบบ/สมาคมฯ + ฟอร์มบันทึกข้อนี้
export function EvidenceCard({
  c,
  e,
  auto,
  editable,
  canUpload,
  showStatus,
}: {
  c: CriterionItem;
  e: Evidence;
  auto?: AutoCheck;
  editable: boolean;
  canUpload: boolean;
  showStatus: boolean;
}) {
  const filled = !!auto || !!e.note || e.documents.length > 0;
  const highlight = e.status === "FIX" || e.status === "FAIL";
  return (
    <article
      id={`c-${c.code}`}
      className={`scroll-mt-24 rounded-2xl border border-l-4 bg-white p-5 ${highlight ? "border-amber-300 border-l-amber-500" : filled ? "border-slate-200 border-l-emerald-500" : "border-slate-200 border-l-slate-300"}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-[#0b6cb0]">ข้อ {c.code}</p>
          <p className="mt-0.5 font-semibold text-[#0b1220]">{c.th}</p>
          <p className="text-xs text-slate-400">{c.en}</p>
        </div>
        {showStatus ? (
          <EvidenceStatusChip status={e.status} />
        ) : (
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${filled ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{filled ? "กรอกแล้ว" : "ยังไม่ได้กรอก"}</span>
        )}
      </div>
      {auto && <AutoCheckBox check={auto} />}
      {e.reviewNote && (
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <span className="font-semibold">ความเห็นจากสมาคมฯ: </span>
          {e.reviewNote}
        </p>
      )}
      {e.documents.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {e.documents.map((d) => (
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
      )}
      {editable ? (
        <ResultForm action={saveEvidence} className="mt-4 space-y-2">
          <input type="hidden" name="id" value={e.id} />
          <label className="block text-xs font-semibold text-slate-600" htmlFor={`note-${c.code}`}>
            คำอธิบาย {auto ? "(ไม่บังคับ)" : ""}
          </label>
          <textarea
            id={`note-${c.code}`}
            name="note"
            rows={3}
            defaultValue={e.note ?? ""}
            placeholder={auto ? "ระบบตรวจจากข้อมูลบุคลากร/ทีมให้แล้ว — เพิ่มคำอธิบายได้ถ้าต้องการ" : "อธิบายสิ่งที่อคาเดมีมีตามเกณฑ์ข้อนี้ และ/หรือแนบเอกสาร"}
            className={fieldClass}
          />
          <div className="flex flex-wrap items-center gap-2">
            {canUpload && (
              <input
                name="files"
                type="file"
                multiple
                accept={DOC_ACCEPT}
                aria-label={`แนบเอกสารข้อ ${c.code}`}
                className="min-w-0 flex-1 text-xs text-slate-600 file:mr-2 file:rounded-md file:border-0 file:bg-[#0b1220] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
              />
            )}
            <button type="submit" className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-[#1e96dc] px-4 py-2 text-sm font-bold text-white hover:bg-[#0b6cb0]">
              <Save className="h-4 w-4" />
              บันทึกข้อ {c.code}
            </button>
          </div>
        </ResultForm>
      ) : (
        e.note && <p className="mt-3 whitespace-pre-line rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700">{e.note}</p>
      )}
    </article>
  );
}
