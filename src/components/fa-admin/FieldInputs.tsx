"use client";
/* eslint-disable @next/next/no-img-element -- รูปตัวอย่างในหลังบ้าน (ไฟล์อัปโหลด) */

import { useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ImageIcon, Loader2, Plus, X } from "lucide-react";
import { btn, inputCls, textareaCls } from "@/components/admin/ui";
import { shrinkImage } from "@/lib/image-shrink";
import { emptyItem, type Field } from "@/lib/fa-cms/fields";
import { uploadFaImage } from "@/app/fa-admin/actions";

// ช่องกรอกของหลังบ้านเว็บ FA Thailand — วาดจากรายการ Field (lib/fa-cms/fields.ts) ชุดเดียวกับที่เซิร์ฟเวอร์ใช้ตรวจค่า
// รายการ: ช่องสั้นๆ ทั้งแถว (เอกสาร ผู้สนับสนุน ทีมงาน โปรแกรมแข่ง) = ตารางแก้ในแถวได้เลย · ช่องเยอะ (ทำเนียบโค้ช) = การ์ดกดเปิดแก้

type Obj = Record<string, unknown>;
export type ImageInfo = { w: number; h: number; cut: boolean };

// ขนาดจริงของภาพ + ภาพตัดพื้นหลังหรือไม่ (PNG/WEBP ที่ขอบบนและขอบข้างเป็นพื้นโปร่งใสเกือบทั้งหมด)
async function imageInfo(file: File): Promise<ImageInfo | null> {
  try {
    const bmp = await createImageBitmap(file);
    const info = { w: bmp.width, h: bmp.height, cut: false };
    if (/png|webp/.test(file.type)) {
      const w = 64;
      const h = Math.max(1, Math.round((64 * bmp.height) / bmp.width));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      if (ctx) {
        ctx.drawImage(bmp, 0, 0, w, h);
        const d = ctx.getImageData(0, 0, w, h).data;
        const a = (x: number, y: number) => d[(y * w + x) * 4 + 3];
        let clear = 0;
        let total = 0;
        for (let x = 0; x < w; x++, total++) if (a(x, 0) < 16) clear++;
        for (let y = 0; y < h; y++, total += 2) clear += Number(a(0, y) < 16) + Number(a(w - 1, y) < 16);
        info.cut = clear / total > 0.6;
      }
    }
    bmp.close();
    return info;
  } catch {
    return null;
  }
}

export function ImageInput({
  value,
  onChange,
  shape = "wide",
  hint,
}: {
  value: string | null;
  onChange: (url: string | null, info?: ImageInfo | null) => void;
  // wide = ภาพแนวนอน (ปกข่าว โลโก้) · face = รูปคน · small = ช่องเล็กในแถวตาราง
  shape?: "wide" | "face" | "small";
  hint?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function pick(raw: File | undefined) {
    if (!raw) return;
    setBusy(true);
    setErr("");
    try {
      const file = await shrinkImage(raw);
      const info = await imageInfo(file);
      const fd = new FormData();
      fd.set("file", file);
      const res = await uploadFaImage(fd);
      if (res.ok) onChange(res.url, info);
      else setErr(res.error);
    } catch {
      setErr("อัปโหลดไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setBusy(false);
    }
  }

  const box = shape === "small" ? "h-10 w-10 rounded-md" : shape === "face" ? "h-24 w-20 rounded-lg" : "h-24 w-40 rounded-lg";
  const input = <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => pick(e.target.files?.[0]).then(() => (e.target.value = ""))} />;

  // ช่องเล็กในแถว: กดที่รูปเพื่อเลือกไฟล์
  if (shape === "small")
    return (
      <span className="flex items-center gap-1">
        <label title={value ? "เปลี่ยนรูป" : "อัปโหลดรูป"} className={`relative flex flex-none cursor-pointer items-center justify-center overflow-hidden border border-dashed border-slate-300 bg-slate-50 hover:border-slate-400 ${box} ${busy ? "pointer-events-none" : ""}`}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin text-slate-400" /> : value ? <img src={value} alt="" width={40} height={40} className="h-full w-full object-cover" /> : <ImageIcon className="h-4 w-4 text-slate-300" />}
          {input}
        </label>
        {value && !busy && (
          <button type="button" onClick={() => onChange(null)} aria-label="เอารูปออก" title="เอารูปออก" className="rounded p-0.5 text-slate-300 hover:text-red-600">
            <X className="h-3.5 w-3.5" />
          </button>
        )}
        {err && <span className="sr-only" role="alert">{err}</span>}
      </span>
    );

  return (
    <div className="flex items-start gap-4">
      <label className={`relative flex flex-none cursor-pointer items-center justify-center overflow-hidden border border-dashed border-slate-300 bg-slate-50 hover:border-slate-400 ${box} ${busy ? "pointer-events-none" : ""}`}>
        {busy ? <Loader2 className="h-5 w-5 animate-spin text-slate-400" /> : value ? <img src={value} alt="" width={shape === "face" ? 80 : 160} height={96} className={`h-full w-full ${shape === "face" ? "object-cover object-top" : "object-contain"}`} /> : <ImageIcon className="h-6 w-6 text-slate-300" />}
        {input}
      </label>
      <div className="min-w-0 flex-1 space-y-2 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <label className={`${btn.small} cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
            {busy ? "กำลังอัปโหลด..." : value ? "เปลี่ยนรูป" : "เลือกรูป"}
            {input}
          </label>
          {value && !busy && (
            <button type="button" className={btn.smallDanger} onClick={() => onChange(null)}>
              เอารูปออก
            </button>
          )}
        </div>
        <p className="text-xs leading-relaxed text-slate-500">{hint ?? "JPEG PNG หรือ WEBP — รูปใหญ่ถูกย่อให้อัตโนมัติ"}</p>
        {err && <p className="text-xs text-red-600">{err}</p>}
      </div>
    </div>
  );
}

const photoSrc = (v: unknown) => (typeof v === "string" ? v : v && typeof v === "object" && typeof (v as Obj).src === "string" ? ((v as Obj).src as string) : null);

// ค่ารูปบุคคล { src, credit, cut, size } — รูปเดิมไม่เปลี่ยนคงเครดิตเดิม · รูปใหม่ = ไม่มีเครดิต
const photoValue = (old: unknown, url: string | null, info?: ImageInfo | null) =>
  !url ? null : photoSrc(old) === url ? old : { src: url, credit: null, ...(info?.cut ? { cut: true } : {}), ...(info ? { size: [info.w, info.h] } : {}) };

function FieldInput({ f, v, set, small = false }: { f: Field; v: unknown; set: (v: unknown) => void; small?: boolean }) {
  const cls = small ? "h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0a4a75] focus:outline-none focus:ring-2 focus:ring-[#0a4a75]/15" : inputCls;
  switch (f.type) {
    case "text":
    case "url":
      return <input value={(v as string) ?? ""} onChange={(e) => set(e.target.value)} placeholder={f.placeholder} aria-label={f.label} className={cls} />;
    case "textarea":
      return <textarea value={(v as string) ?? ""} onChange={(e) => set(e.target.value)} placeholder={f.placeholder} rows={3} aria-label={f.label} className={textareaCls} />;
    case "number":
      return <input type="number" inputMode="numeric" value={v == null ? "" : String(v)} onChange={(e) => set(e.target.value === "" ? null : Number(e.target.value))} aria-label={f.label} className={cls} />;
    case "date":
      return <input type="date" value={(v as string) ?? ""} onChange={(e) => set(e.target.value || null)} aria-label={f.label} className={cls} />;
    case "select":
      return (
        <select value={(v as string) ?? ""} onChange={(e) => set(e.target.value || null)} aria-label={f.label} className={cls}>
          {!f.required && <option value="">—</option>}
          {f.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
    case "bool":
      return (
        <label className="flex h-9 items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={v === true} onChange={(e) => set(e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
          {f.label}
        </label>
      );
    case "tags":
      return <textarea value={Array.isArray(v) ? v.join("\n") : ""} onChange={(e) => set(e.target.value.split("\n"))} rows={3} aria-label={f.label} className={textareaCls} />;
    case "image":
      return <ImageInput shape={small ? "small" : f.photo ? "face" : "wide"} value={photoSrc(v)} onChange={(url, info) => set(f.photo ? photoValue(v, url, info) : url)} />;
    case "list":
      return <ListInput f={f} v={v} set={set} />;
  }
}

const WIDE = (f: Field) => f.type === "list" || f.type === "textarea" || f.type === "tags" || f.type === "image";

// ฟอร์มธรรมดา: ป้ายชื่อเหนือช่อง สองคอลัมน์บนจอใหญ่
export function Fields({ fields, value, onChange }: { fields: Field[]; value: Obj; onChange: (v: Obj) => void }) {
  return (
    <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
      {fields.map((f) => {
        const set = (v: unknown) => onChange({ ...value, [f.key]: v });
        if (f.type === "list")
          return (
            <div key={f.key} className="sm:col-span-2">
              <ListInput f={f} v={value[f.key]} set={set} />
            </div>
          );
        return (
          <div key={f.key} className={`flex flex-col gap-1.5 ${WIDE(f) ? "sm:col-span-2" : ""}`}>
            {f.type !== "bool" && (
              <span className="text-sm font-medium text-slate-700">
                {f.label}
                {"required" in f && f.required ? <span className="text-red-500"> *</span> : null}
              </span>
            )}
            <FieldInput f={f} v={value[f.key]} set={set} />
            {f.hint && <span className="text-xs text-slate-500">{f.hint}</span>}
          </div>
        );
      })}
    </div>
  );
}

// ช่องแบบไหนใส่ในแถวตารางได้ (ไม่ใช่ข้อความยาว/รายการย่อย)
const rowable = (fields: Field[]) => fields.every((f) => f.type !== "list" && f.type !== "textarea" && f.type !== "tags") && fields.length <= 9;
const COL: Partial<Record<Field["type"], string>> = { image: "3rem", number: "5.5rem", date: "9.5rem", select: "7.5rem", bool: "5rem" };

function ListInput({ f, v, set }: { f: Extract<Field, { type: "list" }>; v: unknown; set: (v: unknown) => void }) {
  const items = (Array.isArray(v) ? v : []) as Obj[];
  return rowable(f.fields) ? <RowList f={f} items={items} set={set} /> : <CardList f={f} items={items} set={set} />;
}

function useListOps(items: Obj[], set: (v: unknown) => void, fields: Field[], item: string) {
  return {
    move: (i: number, d: -1 | 1) => {
      const j = i + d;
      if (j < 0 || j >= items.length) return;
      const next = [...items];
      [next[i], next[j]] = [next[j], next[i]];
      set(next);
    },
    remove: (i: number, label: string) => {
      if (label && !window.confirm(`ลบ “${label}” ?`)) return;
      set(items.filter((_, k) => k !== i));
    },
    add: () => set([...items, emptyItem(fields)]),
    update: (i: number, nv: Obj) => set(items.map((x, k) => (k === i ? nv : x))),
    item,
  };
}

const labelOf = (fields: Field[], it: Obj) => {
  const k = fields.find((x) => x.type === "text" && x.required)?.key ?? fields[0]?.key;
  return k && typeof it[k] === "string" ? (it[k] as string) : "";
};

// ตาราง: หนึ่งแถว = หนึ่งรายการ แก้ในช่องได้ทันที · ลูกศรเลื่อนลำดับ · กากบาทลบ
function RowList({ f, items, set }: { f: Extract<Field, { type: "list" }>; items: Obj[]; set: (v: unknown) => void }) {
  const ops = useListOps(items, set, f.fields, f.item);
  const cols = `${f.fields.map((x) => COL[x.type] ?? "minmax(7rem,1fr)").join(" ")} 4.5rem`;
  return (
    <div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <div className="min-w-[44rem]">
          <div className="grid items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-500" style={{ gridTemplateColumns: cols }}>
            {f.fields.map((x) => (
              <span key={x.key} className="truncate">
                {x.label}
                {"required" in x && x.required ? <span className="text-red-500"> *</span> : null}
              </span>
            ))}
            <span />
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-slate-400">ยังไม่มี{f.item} — กด “เพิ่ม{f.item}” ด้านล่าง</p>
          ) : (
            <ol className="divide-y divide-slate-100">
              {items.map((it, i) => (
                <li key={i} className="grid items-center gap-2 px-3 py-2" style={{ gridTemplateColumns: cols }}>
                  {f.fields.map((x) => (
                    <FieldInput key={x.key} f={x} v={it[x.key]} set={(nv) => ops.update(i, { ...it, [x.key]: nv })} small />
                  ))}
                  <span className="flex items-center justify-end">
                    <button type="button" onClick={() => ops.move(i, -1)} disabled={i === 0} aria-label="เลื่อนขึ้น" className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-25">
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => ops.move(i, 1)} disabled={i === items.length - 1} aria-label="เลื่อนลง" className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-25">
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => ops.remove(i, labelOf(f.fields, it))} aria-label={`ลบ${f.item}`} className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600">
                      <X className="h-4 w-4" />
                    </button>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
      <button type="button" onClick={ops.add} className={`${btn.secondary} mt-3`}>
        <Plus className="h-4 w-4" />
        เพิ่ม{f.item}
      </button>
    </div>
  );
}

// การ์ด: แสดงชื่อรายการ กดเพื่อเปิดแก้ทุกช่อง (ใช้กับรายการที่มีช่องเยอะ เช่น ทำเนียบโค้ช)
function CardList({ f, items, set }: { f: Extract<Field, { type: "list" }>; items: Obj[]; set: (v: unknown) => void }) {
  const ops = useListOps(items, set, f.fields, f.item);
  const [open, setOpen] = useState<number | null>(null);
  const sub = (it: Obj) =>
    f.fields
      .filter((x) => x.type === "text" && !x.required)
      .map((x) => it[x.key])
      .concat(f.fields.filter((x) => x.type === "text" && x.required).slice(1).map((x) => it[x.key]))
      .filter((x) => typeof x === "string" && x)
      .slice(0, 2)
      .join(" · ");
  return (
    <div>
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-400">ยังไม่มี{f.item}</p>
      ) : (
        <ol className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {items.map((it, i) => {
            const isOpen = open === i;
            const photo = photoSrc(it.photo);
            return (
              <li key={i}>
                <div className="flex items-center gap-3 px-3 py-2">
                  <button type="button" onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-md px-1 text-left hover:bg-slate-50">
                    <span className="w-6 flex-none text-right text-xs tabular-nums text-slate-400">{i + 1}</span>
                    {"photo" in it && <span className="flex h-10 w-10 flex-none items-center justify-center overflow-hidden rounded-full bg-slate-100">{photo ? <img src={photo} alt="" width={40} height={40} loading="lazy" className="h-full w-full object-cover object-top" /> : null}</span>}
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-sm font-medium ${labelOf(f.fields, it) ? "text-slate-900" : "italic text-slate-400"}`}>{labelOf(f.fields, it) || `${f.item}ใหม่`}</span>
                      {sub(it) && <span className="block truncate text-xs text-slate-500">{sub(it)}</span>}
                    </span>
                    <ChevronDown className={`h-4 w-4 flex-none text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                  </button>
                  <span className="flex flex-none items-center">
                    <button type="button" onClick={() => ops.move(i, -1)} disabled={i === 0} aria-label="เลื่อนขึ้น" className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-25">
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => ops.move(i, 1)} disabled={i === items.length - 1} aria-label="เลื่อนลง" className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-25">
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => (ops.remove(i, labelOf(f.fields, it) || `${f.item}ใหม่`), setOpen(null))} aria-label={`ลบ${f.item}`} className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600">
                      <X className="h-4 w-4" />
                    </button>
                  </span>
                </div>
                {isOpen && (
                  <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-5 sm:px-6">
                    <Fields fields={f.fields} value={it} onChange={(nv) => ops.update(i, nv)} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
      <button
        type="button"
        onClick={() => {
          ops.add();
          setOpen(items.length);
        }}
        className={`${btn.secondary} mt-3`}
      >
        <Plus className="h-4 w-4" />
        เพิ่ม{f.item}
      </button>
    </div>
  );
}
