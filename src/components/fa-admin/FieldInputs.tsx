"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, ChevronRight, ImageIcon, Loader2, Plus, Trash2 } from "lucide-react";
import { btn, inputCls, textareaCls } from "@/components/admin/ui";
import { shrinkImage } from "@/lib/image-shrink";
import { emptyItem, type Field } from "@/lib/fa-cms/fields";
import { uploadFaImage } from "@/app/fa-admin/actions";

// ช่องกรอกของหลังบ้านเว็บ FA Thailand — วาดจากรายการ Field (lib/fa-cms/fields.ts) ชุดเดียวกับที่เซิร์ฟเวอร์ใช้ตรวจค่า
// รายการ (list) แสดงเป็นแถวพับได้: แถวที่พับไว้บอกชื่อรายการ · กดเพื่อแก้ · ปุ่มเลื่อนขึ้น/ลง/ลบ อยู่ท้ายแถว

type Obj = Record<string, unknown>;

// ขนาดจริงของภาพ (ใช้จัดสัดส่วนภาพในเนื้อข่าว)
function imageSize(file: File): Promise<{ w: number; h: number } | null> {
  return createImageBitmap(file)
    .then((b) => {
      const s = { w: b.width, h: b.height };
      b.close();
      return s;
    })
    .catch(() => null);
}

export function ImageInput({ value, onChange, compact = false }: { value: string | null; onChange: (url: string | null, size?: { w: number; h: number } | null) => void; compact?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function pick(raw: File | undefined) {
    if (!raw) return;
    setBusy(true);
    setErr("");
    try {
      const file = await shrinkImage(raw);
      const size = await imageSize(file);
      const fd = new FormData();
      fd.set("file", file);
      const res = await uploadFaImage(fd);
      if (res.ok) onChange(res.url, size);
      else setErr(res.error);
    } catch {
      setErr("อัปโหลดไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-start gap-3">
      <div className={`flex flex-none items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 ${compact ? "h-14 w-14" : "h-20 w-32"}`}>
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-full w-full object-cover" />
        ) : (
          <ImageIcon className="h-5 w-5 text-slate-300" />
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <label className={`${btn.small} cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            {busy ? "กำลังอัปโหลด..." : value ? "เปลี่ยนรูป" : "อัปโหลดรูป"}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => pick(e.target.files?.[0]).then(() => (e.target.value = ""))} />
          </label>
          {value && (
            <button type="button" className={btn.smallDanger} onClick={() => onChange(null)}>
              เอารูปออก
            </button>
          )}
        </div>
        {!compact && <p className="text-xs text-slate-500">JPEG PNG หรือ WEBP · รูปใหญ่ถูกย่อให้อัตโนมัติ</p>}
        {err && <p className="text-xs text-red-600">{err}</p>}
      </div>
    </div>
  );
}

const photoSrc = (v: unknown) => (typeof v === "string" ? v : v && typeof v === "object" && typeof (v as Obj).src === "string" ? ((v as Obj).src as string) : null);

function FieldInput({ f, v, set }: { f: Field; v: unknown; set: (v: unknown) => void }) {
  switch (f.type) {
    case "text":
    case "url":
      return <input value={(v as string) ?? ""} onChange={(e) => set(e.target.value)} placeholder={f.placeholder} className={inputCls} />;
    case "textarea":
      return <textarea value={(v as string) ?? ""} onChange={(e) => set(e.target.value)} placeholder={f.placeholder} rows={3} className={textareaCls} />;
    case "number":
      return <input type="number" inputMode="decimal" value={v == null ? "" : String(v)} onChange={(e) => set(e.target.value === "" ? null : Number(e.target.value))} className={inputCls} />;
    case "date":
      return <input type="date" value={(v as string) ?? ""} onChange={(e) => set(e.target.value || null)} className={inputCls} />;
    case "select":
      return (
        <select value={(v as string) ?? ""} onChange={(e) => set(e.target.value || null)} className={inputCls}>
          {!f.required && <option value="">— ไม่ระบุ —</option>}
          {f.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
    case "bool":
      return (
        <label className="flex h-10 items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={v === true} onChange={(e) => set(e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
          {f.label}
        </label>
      );
    case "tags":
      return <textarea value={Array.isArray(v) ? v.join("\n") : ""} onChange={(e) => set(e.target.value.split("\n"))} rows={3} className={textareaCls} />;
    case "image":
      return (
        <ImageInput
          compact={!!f.photo}
          value={photoSrc(v)}
          onChange={(url) => {
            if (!f.photo) return set(url);
            // รูปเดิมไม่เปลี่ยน → คงเครดิตภาพเดิม · รูปใหม่ = ไม่มีเครดิต
            if (!url) return set(null);
            set(photoSrc(v) === url ? v : { src: url, credit: null });
          }}
        />
      );
    case "list":
      return <ListInput f={f} v={v} set={set} />;
  }
}

const SPAN = (f: Field) => (f.type === "list" || f.type === "textarea" || f.type === "tags" || (f.type === "image" && !f.photo) ? "sm:col-span-2" : "");

export function Fields({ fields, value, onChange }: { fields: Field[]; value: Obj; onChange: (v: Obj) => void }) {
  return (
    <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
      {fields.map((f) => {
        const set = (v: unknown) => onChange({ ...value, [f.key]: v });
        if (f.type === "list") return <div key={f.key} className="sm:col-span-2"><ListInput f={f} v={value[f.key]} set={set} /></div>;
        return (
          <div key={f.key} className={`flex flex-col gap-1.5 ${SPAN(f)}`}>
            {f.type !== "bool" && <span className="text-sm font-medium text-slate-700">{f.label}{"required" in f && f.required ? <span className="text-red-500"> *</span> : null}</span>}
            <FieldInput f={f} v={value[f.key]} set={set} />
            {f.hint && <span className="text-xs text-slate-500">{f.hint}</span>}
          </div>
        );
      })}
    </div>
  );
}

function summaryOf(f: Extract<Field, { type: "list" }>, item: Obj) {
  const parts = (f.summary ?? [f.fields[0]?.key]).map((k) => {
    const def = f.fields.find((x) => x.key === k);
    const v = item[k];
    if (v == null || v === "") return null;
    if (def?.type === "select") return def.options.find((o) => o.value === v)?.label.split(" ")[0] ?? String(v);
    return String(v);
  });
  return parts.filter(Boolean).join(" · ");
}

function ListInput({ f, v, set }: { f: Extract<Field, { type: "list" }>; v: unknown; set: (v: unknown) => void }) {
  const items = (Array.isArray(v) ? v : []) as Obj[];
  const [open, setOpen] = useState<number | null>(null);
  const full = f.max != null && items.length >= f.max;

  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    set(next);
    if (open === i) setOpen(j);
    else if (open === j) setOpen(i);
  };
  const remove = (i: number) => {
    if (!window.confirm(`ลบ${f.item}นี้?`)) return;
    set(items.filter((_, k) => k !== i));
    setOpen(null);
  };
  const add = () => {
    set([...items, emptyItem(f.fields)]);
    setOpen(items.length);
  };

  return (
    <section className="rounded-xl border border-slate-200">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            {f.label} <span className="font-normal text-slate-400">({items.length})</span>
          </h3>
          {f.hint && <p className="mt-0.5 text-xs text-slate-500">{f.hint}</p>}
        </div>
        {!f.fixed && (
          <button type="button" onClick={add} disabled={full} className={btn.small}>
            <Plus className="h-3.5 w-3.5" />
            เพิ่ม{f.item}
          </button>
        )}
      </header>
      {items.length === 0 ? (
        <p className="px-4 py-5 text-sm text-slate-400">ยังไม่มี{f.item}</p>
      ) : (
        <ol className="divide-y divide-slate-100">
          {items.map((item, i) => {
            const isOpen = open === i;
            return (
              <li key={i}>
                <div className="flex items-center gap-2 px-3 py-2">
                  <button type="button" onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen} className="flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-md px-1 text-left text-sm hover:bg-slate-50">
                    <ChevronRight className={`h-4 w-4 flex-none text-slate-400 transition-transform ${isOpen ? "rotate-90" : ""}`} />
                    <span className="w-6 flex-none text-xs tabular-nums text-slate-400">{i + 1}</span>
                    <span className={`truncate ${summaryOf(f, item) ? "text-slate-800" : "italic text-slate-400"}`}>{summaryOf(f, item) || `${f.item}ใหม่`}</span>
                  </button>
                  {!f.fixed && (
                    <span className="flex flex-none items-center gap-1">
                      <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="เลื่อนขึ้น" className={btn.small}>
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="เลื่อนลง" className={btn.small}>
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => remove(i)} aria-label={`ลบ${f.item}`} className={btn.smallDanger}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  )}
                </div>
                {isOpen && (
                  <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-4 sm:px-6">
                    <Fields fields={f.fields} value={item} onChange={(nv) => set(items.map((x, k) => (k === i ? nv : x)))} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
