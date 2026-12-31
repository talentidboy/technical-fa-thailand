"use client";

import { useRef, useState } from "react";
import { FileText, Loader2, Plus, Trash2, Upload, X } from "lucide-react";
import { DAYS, isRowFile, type Col, type Row } from "@/lib/academy/inputs";
import { shrinkImage, UPLOAD_LIMIT_BYTES } from "@/lib/image-shrink";
import { uploadRowFile } from "@/app/academies/portal/actions";
import { fieldClass } from "@/components/academy/AcademyShell";

type Item = { key: number; row: Row };

// รายการเพิ่มได้หลายแถว (สนาม / เจ้าหน้าที่ / รุ่นอายุ / ผู้ฝึกสอน ...) → ส่งเป็น JSON ในช่องซ่อน
// ช่องไฟล์อัปโหลดทันทีที่เลือก (หลายแถวรวมกันจึงไม่ติดขีดจำกัดขนาดของการกดบันทึกครั้งเดียว)
export function RowsField({
  name,
  id,
  cols,
  item,
  add,
  initial,
  evidenceId,
  accept,
  canUpload,
}: {
  name: string;
  id: string;
  cols: Col[];
  item: string;
  add: string;
  initial: Row[];
  evidenceId: number;
  accept: string;
  canUpload: boolean;
}) {
  const seq = useRef(Math.max(1, initial.length));
  const [items, setItems] = useState<Item[]>(() => (initial.length ? initial : [{}]).map((row, key) => ({ key, row })));
  const set = (key: number, col: string, value: Row[string] | undefined) =>
    setItems((list) =>
      list.map((x) => {
        if (x.key !== key) return x;
        const row = { ...x.row };
        if (value === undefined) delete row[col];
        else row[col] = value;
        return { ...x, row };
      }),
    );
  const blank = () => ({ key: seq.current++, row: {} });

  return (
    <div id={id} className="space-y-3">
      <input type="hidden" name={name} value={JSON.stringify(items.map((x) => x.row))} />
      {items.map(({ key, row }, i) => (
        <div key={key} data-row={i + 1} role="group" aria-label={`${item} ${i + 1}`} className="rounded-2xl bg-[#f4f8fc] p-3.5 ring-1 ring-slate-200">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-bold text-[#0b1220]">
              {item} {i + 1}
            </span>
            <button
              type="button"
              aria-label={`ลบ${item} ${i + 1}`}
              onClick={() => setItems((list) => (list.length > 1 ? list.filter((x) => x.key !== key) : [blank()]))}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
              ลบ
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {cols.map((c) => {
              const v = row[c.key];
              const cid = `${id}-${key}-${c.key}`;
              const text = typeof v === "string" ? v : "";
              return (
                <div key={c.key} data-col={c.key} className={c.kind === "days" ? "sm:col-span-2" : ""}>
                  <label htmlFor={c.kind === "days" ? undefined : cid} id={`${cid}-label`} className="mb-1.5 block text-xs font-semibold text-slate-600">
                    {c.label}
                    {c.optional ? <span className="font-normal text-slate-400"> (ไม่บังคับ)</span> : <span className="text-red-500"> *</span>}
                  </label>
                  {c.kind === "select" ? (
                    <select id={cid} value={text} onChange={(e) => set(key, c.key, e.target.value)} className={fieldClass}>
                      <option value="">— เลือก —</option>
                      {c.options?.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  ) : c.kind === "days" ? (
                    <div role="group" aria-labelledby={`${cid}-label`} className="flex flex-wrap gap-1.5">
                      {DAYS.map((d) => {
                        const picked = Array.isArray(v) ? v : [];
                        const on = picked.includes(d);
                        return (
                          <button
                            key={d}
                            type="button"
                            aria-pressed={on}
                            onClick={() => set(key, c.key, on ? picked.filter((x) => x !== d) : [...picked, d])}
                            className={`rounded-xl px-3 py-2 text-sm ring-1 ${on ? "bg-[#1e96dc] font-semibold text-white ring-[#1e96dc]" : "bg-white text-slate-700 ring-slate-200 hover:ring-[#9fd0f0]"}`}
                          >
                            {d}
                          </button>
                        );
                      })}
                    </div>
                  ) : c.kind === "file" ? (
                    <FileCell id={cid} label={`${c.label} ${item} ${i + 1}`} value={isRowFile(v) ? v : null} onChange={(f) => set(key, c.key, f ?? undefined)} evidenceId={evidenceId} accept={accept} canUpload={canUpload} />
                  ) : (
                    <div className="relative">
                      <input
                        id={cid}
                        type={c.kind === "number" || c.kind === "date" ? c.kind : "text"}
                        inputMode={c.kind === "number" ? "numeric" : undefined}
                        min={c.min}
                        max={c.max}
                        value={text}
                        placeholder={c.placeholder}
                        onChange={(e) => set(key, c.key, e.target.value)}
                        className={`${fieldClass} ${c.unit ? "pr-16" : ""}`}
                      />
                      {c.unit && <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-sm text-slate-400">{c.unit}</span>}
                    </div>
                  )}
                  {c.hint && <p className="mt-1 text-xs text-slate-500">{c.hint}</p>}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <button type="button" onClick={() => setItems((list) => [...list, blank()])} className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#0b6cb0] ring-1 ring-[#9fd0f0] hover:bg-[#e6f3fc]">
        <Plus className="h-4 w-4" />
        {add}
      </button>
    </div>
  );
}

function FileCell({
  id,
  label,
  value,
  onChange,
  evidenceId,
  accept,
  canUpload,
}: {
  id: string;
  label: string;
  value: { id: number; name: string } | null;
  onChange: (f: { id: number; name: string } | null) => void;
  evidenceId: number;
  accept: string;
  canUpload: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async (input: HTMLInputElement) => {
    const picked = input.files?.[0];
    if (!picked) return;
    setBusy(true);
    setError(null);
    try {
      const file = await shrinkImage(picked);
      if (file.size > UPLOAD_LIMIT_BYTES) throw new Error("ไฟล์ต้องไม่เกิน 4MB");
      const fd = new FormData();
      fd.set("id", String(evidenceId));
      fd.set("file", file);
      const res = await uploadRowFile(fd);
      if (!res.ok) throw new Error(res.error);
      onChange(res.file);
    } catch (err) {
      setError(err instanceof Error ? err.message : "อัปโหลดไม่สำเร็จ");
    } finally {
      input.value = "";
      setBusy(false);
    }
  };

  if (value)
    return (
      <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 text-sm ring-1 ring-slate-200">
        <a href={`/academies/docs/${value.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-w-0 flex-1 items-center gap-1.5 text-[#0b6cb0] hover:underline">
          <FileText className="h-4 w-4 flex-none" />
          <span className="truncate">{value.name}</span>
        </a>
        <button type="button" aria-label={`เอาไฟล์ออก: ${label}`} onClick={() => onChange(null)} className="flex-none rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600">
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  if (!canUpload) return <p className="rounded-xl bg-white px-3 py-2.5 text-xs text-amber-700 ring-1 ring-slate-200">ระบบแนบไฟล์ยังไม่เปิดใช้งาน — แนบภายหลังได้</p>;
  return (
    <>
      <label
        htmlFor={id}
        className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-violet-300 bg-white px-3 py-2.5 text-sm font-semibold text-violet-700 hover:bg-violet-50 has-focus-visible:ring-3 has-focus-visible:ring-violet-300"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
        {busy ? "กำลังอัปโหลด..." : "เลือกไฟล์"}
        <input id={id} type="file" accept={accept} disabled={busy} aria-label={label} onChange={(e) => void pick(e.currentTarget)} className="sr-only" />
      </label>
      {error && (
        <p role="alert" className="mt-1 text-xs font-medium text-red-700">
          {error}
        </p>
      )}
    </>
  );
}
