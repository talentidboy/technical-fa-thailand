"use client";
/* eslint-disable @next/next/no-img-element -- รูปตัวอย่างในหลังบ้าน (ไฟล์อัปโหลด) */

import { useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { useFeedback } from "./Feedback";
import { Face, btn, cardCls, inputCls, inputSmCls, labelCls, textareaCls } from "./ui";
import { shrinkImage } from "@/lib/image-shrink";
import { emptyItem, type Field } from "@/lib/fa-cms/fields";
import { uploadFaImage } from "@/app/fa-admin/actions";

// ช่องกรอกของหลังบ้านเว็บ FA Thailand — วาดจากรายการ Field (lib/fa-cms/fields.ts) ชุดเดียวกับที่เซิร์ฟเวอร์ใช้ตรวจค่า
// รายการ: ไม่กี่ช่อง (เอกสาร ผู้สนับสนุน ทีมงาน) = ตารางแก้ในแถวได้เลย · ช่องเยอะ (โปรแกรมแข่ง ทำเนียบโค้ช) = แถวสรุป กดเปิดแก้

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
  // cover = ภาพปกข่าวเต็มความกว้าง · photo = ภาพในเนื้อข่าว (ไม่ตัดขอบ) · wide = ภาพแนวนอน · face = รูปคน · small/logo = ช่องเล็กในแถวตาราง
  shape?: "cover" | "photo" | "wide" | "face" | "small" | "logo";
  hint?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [over, setOver] = useState(false);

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

  const input = <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => pick(e.target.files?.[0]).then(() => (e.target.value = ""))} />;
  // ลากไฟล์ภาพมาวางที่ช่องได้เลย
  const drop = {
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setOver(true);
    },
    onDragLeave: () => setOver(false),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setOver(false);
      if (!busy) pick(e.dataTransfer.files?.[0]);
    },
  };
  const zone = `relative flex cursor-pointer items-center justify-center overflow-hidden transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-adm-blue ${over ? "bg-adm-tint outline-2 outline-adm-blue" : "bg-[#edf0f5] hover:bg-adm-tint"} ${busy ? "pointer-events-none" : ""}`;
  const error = err && (
    <p role="alert" className="mt-1.5 text-sm text-red-600">
      {err}
    </p>
  );

  // ช่องเล็กในแถว: กดที่รูปเพื่อเลือกไฟล์
  if (shape === "small" || shape === "logo")
    return (
      <span className="relative block w-fit">
        <label title={value ? "เปลี่ยนรูป" : "เลือกรูป"} className={`${zone} ${shape === "logo" ? "h-12 w-24 rounded-lg" : "h-12 w-12 rounded-full"}`} {...drop}>
          <span className="sr-only">{value ? "เปลี่ยนรูป" : "เลือกรูป"}</span>
          {busy ? <Loader2 className="h-5 w-5 animate-spin text-adm-blue" /> : value ? <img src={value} alt="" width={96} height={48} className={`h-full w-full ${shape === "logo" ? "object-contain p-1" : "object-cover object-top"}`} /> : <ImagePlus className="h-5 w-5 text-adm-faint" />}
          {input}
        </label>
        {value && !busy && (
          <button type="button" onClick={() => onChange(null)} aria-label="เอารูปออก" title="เอารูปออก" className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-white text-adm-soft shadow-adm hover:text-red-600">
            <X className="h-3.5 w-3.5" />
          </button>
        )}
        {error}
      </span>
    );

  // ภาพใหญ่: ยังไม่มีภาพ = ช่องวางไฟล์เต็มความกว้าง · มีภาพแล้ว = เห็นภาพเต็ม พร้อมปุ่มใต้ภาพ
  if (shape === "cover" || shape === "photo")
    return (
      <div>
        <label className={`${zone} rounded-xl ${value ? "" : shape === "cover" ? "h-52" : "h-32"}`} {...drop}>
          {value ? (
            <img src={value} alt="" className={`block w-full ${shape === "cover" ? "max-h-96 object-contain" : "max-h-80 object-contain"} ${busy ? "opacity-40" : ""}`} />
          ) : busy ? null : (
            <span className="flex flex-col items-center gap-1 px-4 text-center">
              <ImagePlus className="mb-1 h-7 w-7 text-adm-blue" strokeWidth={1.8} />
              <span className="text-[15px] font-medium text-adm-ink">{shape === "cover" ? "เพิ่มภาพปก" : "เพิ่มภาพ"}</span>
              <span className="text-sm text-adm-soft">กดเพื่อเลือก หรือลากภาพมาวาง</span>
            </span>
          )}
          {busy && (
            <span role="status" className="absolute flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-medium text-adm-ink shadow-adm">
              <Loader2 className="h-4 w-4 animate-spin text-adm-blue" />
              กำลังอัปโหลด
            </span>
          )}
          {input}
        </label>
        {value && !busy && (
          <div className="mt-2 flex gap-1">
            <label className={`${btn.small} cursor-pointer`}>
              {shape === "cover" ? "เปลี่ยนภาพปก" : "เปลี่ยนภาพ"}
              {input}
            </label>
            <button type="button" className={btn.smallDanger} onClick={() => onChange(null)}>
              เอาภาพออก
            </button>
          </div>
        )}
        {error}
      </div>
    );

  return (
    <div className="flex items-center gap-5">
      <label className={`${zone} flex-none ${shape === "face" ? "h-32 w-26 rounded-2xl" : "h-24 w-40 rounded-xl"}`} {...drop}>
        {busy ? <Loader2 className="h-6 w-6 animate-spin text-adm-blue" /> : value ? <img src={value} alt="" width={shape === "face" ? 104 : 160} height={128} className={`h-full w-full ${shape === "face" ? "object-cover object-top" : "object-contain"}`} /> : <ImagePlus className="h-7 w-7 text-adm-blue" strokeWidth={1.8} />}
        {input}
      </label>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-1">
          <label className={`${btn.small} cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
            {busy ? "กำลังอัปโหลด" : value ? "เปลี่ยนรูป" : "เลือกรูป"}
            {input}
          </label>
          {value && !busy && (
            <button type="button" className={btn.smallDanger} onClick={() => onChange(null)}>
              เอารูปออก
            </button>
          )}
        </div>
        <p className="text-sm leading-relaxed text-adm-soft">{hint ?? "กดเลือก หรือลากรูปมาวาง"}</p>
        {error}
      </div>
    </div>
  );
}

const photoSrc = (v: unknown) => (typeof v === "string" ? v : v && typeof v === "object" && typeof (v as Obj).src === "string" ? ((v as Obj).src as string) : null);

// ค่ารูปบุคคล { src, credit, cut, size } — รูปเดิมไม่เปลี่ยนคงเครดิตเดิม · รูปใหม่ = ไม่มีเครดิต
const photoValue = (old: unknown, url: string | null, info?: ImageInfo | null) =>
  !url ? null : photoSrc(old) === url ? old : { src: url, credit: null, ...(info?.cut ? { cut: true } : {}), ...(info ? { size: [info.w, info.h] } : {}) };

function FieldInput({ f, v, set, small = false }: { f: Field; v: unknown; set: (v: unknown) => void; small?: boolean }) {
  const cls = small ? inputSmCls : inputCls;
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
        <label className="flex h-11 items-center gap-2.5 text-[15px]">
          <input type="checkbox" checked={v === true} onChange={(e) => set(e.target.checked)} className="h-5 w-5 accent-adm-blue" />
          {f.label}
        </label>
      );
    case "tags":
      return <textarea value={Array.isArray(v) ? v.join("\n") : ""} onChange={(e) => set(e.target.value.split("\n"))} rows={3} aria-label={f.label} className={textareaCls} />;
    case "image":
      return <ImageInput shape={small ? (f.photo ? "small" : "logo") : f.photo ? "face" : "wide"} value={photoSrc(v)} onChange={(url, info) => set(f.photo ? photoValue(v, url, info) : url)} />;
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
            <div key={f.key} className="min-w-0 sm:col-span-2">
              <ListInput f={f} v={value[f.key]} set={set} />
            </div>
          );
        return (
          <div key={f.key} className={`flex min-w-0 flex-col gap-1.5 ${WIDE(f) ? "sm:col-span-2" : ""}`}>
            {f.type !== "bool" && (
              <span className={labelCls}>
                {f.label}
                {"required" in f && f.required ? <span className="text-red-500"> *</span> : null}
              </span>
            )}
            <FieldInput f={f} v={value[f.key]} set={set} />
            {f.hint && <span className="text-[13px] text-adm-soft">{f.hint}</span>}
          </div>
        );
      })}
    </div>
  );
}

// ช่องแบบไหนใส่ในแถวตารางได้ (ไม่ใช่ข้อความยาว/รายการย่อย และไม่เกิน 5 ช่อง — มากกว่านั้นช่องแคบจนอ่านไม่ออก)
const rowable = (fields: Field[]) => fields.length <= 5 && fields.every((f) => f.type !== "list" && f.type !== "textarea" && f.type !== "tags");
const colOf = (f: Field) =>
  f.type === "image" ? (f.photo ? "3.5rem" : "6.5rem") : f.type === "number" ? "6rem" : f.type === "date" ? "10rem" : f.type === "select" ? "11rem" : f.key === "code" ? "8rem" : f.key === "type" ? "9rem" : "minmax(9rem,1fr)";

function ListInput({ f, v, set }: { f: Extract<Field, { type: "list" }>; v: unknown; set: (v: unknown) => void }) {
  const items = (Array.isArray(v) ? v : []) as Obj[];
  return rowable(f.fields) ? <RowList f={f} items={items} set={set} /> : <CardList f={f} items={items} set={set} />;
}

const str = (v: unknown) => (typeof v === "string" ? v : "");
const labelOf = (fields: Field[], it: Obj) => {
  // โปรแกรมแข่ง: ชื่อแถว = คู่ที่แข่ง
  if (fields.some((x) => x.key === "home") && fields.some((x) => x.key === "away")) return str(it.home) || str(it.away) ? `${str(it.home) || "?"} พบ ${str(it.away) || "?"}` : "";
  const k = fields.find((x) => x.type === "text" && x.required)?.key ?? fields[0]?.key;
  return k ? str(it[k]) : "";
};

function useListOps(items: Obj[], set: (v: unknown) => void, f: Extract<Field, { type: "list" }>) {
  const { confirm } = useFeedback();
  return {
    move: (i: number, d: -1 | 1) => {
      const j = i + d;
      if (j < 0 || j >= items.length) return;
      const next = [...items];
      [next[i], next[j]] = [next[j], next[i]];
      set(next);
    },
    remove: async (i: number) => {
      const label = labelOf(f.fields, items[i]);
      if (label && !(await confirm({ title: `ลบ “${label}”?`, body: "กดบันทึกแล้วจึงหายจากหน้าเว็บ", action: "ลบ", danger: true }))) return false;
      set(items.filter((_, k) => k !== i));
      return true;
    },
    add: () => set([...items, emptyItem(f.fields)]),
    update: (i: number, nv: Obj) => set(items.map((x, k) => (k === i ? nv : x))),
  };
}

function RowButtons({ i, n, item, onMove, onRemove }: { i: number; n: number; item: string; onMove: (d: -1 | 1) => void; onRemove: () => void }) {
  return (
    <span className="flex flex-none items-center justify-end">
      <button type="button" onClick={() => onMove(-1)} disabled={i === 0} aria-label="เลื่อนขึ้น" title="เลื่อนขึ้น" className={btn.icon}>
        <ArrowUp className="h-4 w-4" />
      </button>
      <button type="button" onClick={() => onMove(1)} disabled={i === n - 1} aria-label="เลื่อนลง" title="เลื่อนลง" className={btn.icon}>
        <ArrowDown className="h-4 w-4" />
      </button>
      <button type="button" onClick={onRemove} aria-label={`ลบ${item}`} title={`ลบ${item}`} className={btn.iconDanger}>
        <Trash2 className="h-4 w-4" />
      </button>
    </span>
  );
}

function AddButton({ item, onClick }: { item: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex h-14 w-full items-center gap-2.5 border-t border-adm-line px-5 text-[15px] font-medium text-adm-blue transition-colors hover:bg-adm-tint focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-adm-blue">
      <Plus className="h-5 w-5" />
      เพิ่ม{item}
    </button>
  );
}

// ตาราง: หนึ่งแถว = หนึ่งรายการ แก้ในช่องได้ทันที · ลูกศรเลื่อนลำดับ · ถังขยะลบ · มือถือ = เรียงช่องลงมาพร้อมป้ายชื่อ (ไม่ต้องเลื่อนข้าง)
function RowList({ f, items, set }: { f: Extract<Field, { type: "list" }>; items: Obj[]; set: (v: unknown) => void }) {
  const ops = useListOps(items, set, f);
  const cols = { "--cols": `${f.fields.map(colOf).join(" ")} 7rem` } as React.CSSProperties;
  return (
    <div className={`overflow-hidden ${cardCls}`}>
      <div className="overflow-x-auto">
        <div className="px-5 py-3 md:min-w-[42rem]">
          <div className="hidden grid-cols-(--cols) items-center gap-3 pb-1 pt-1 text-sm text-adm-soft md:grid" style={cols}>
            {f.fields.map((x) => (
              <span key={x.key} className="truncate">
                {x.label}
                {"required" in x && x.required ? <span className="text-red-500"> *</span> : null}
              </span>
            ))}
            <span />
          </div>
          {items.length === 0 ? (
            <p className="py-8 text-center text-[15px] text-adm-soft">ยังไม่มี{f.item}</p>
          ) : (
            <ol>
              {items.map((it, i) => (
                <li key={i} className="flex flex-col gap-3 border-adm-line py-5 not-first:border-t md:grid md:grid-cols-(--cols) md:items-center md:border-none md:py-1.5" style={cols}>
                  {f.fields.map((x) => (
                    <div key={x.key} className="min-w-0">
                      <span className="mb-1 block text-sm text-adm-soft md:hidden">{x.label}</span>
                      <FieldInput f={x} v={it[x.key]} set={(nv) => ops.update(i, { ...it, [x.key]: nv })} small />
                    </div>
                  ))}
                  <RowButtons i={i} n={items.length} item={f.item} onMove={(d) => ops.move(i, d)} onRemove={() => ops.remove(i)} />
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
      <AddButton item={f.item} onClick={ops.add} />
    </div>
  );
}

const isoThai = (v: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(str(v)) ? new Date(`${str(v)}T00:00:00Z`).toLocaleDateString("th-TH", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }) : "");

// แถวสรุป: แสดงชื่อรายการ กดเพื่อเปิดแก้ทุกช่อง (ใช้กับรายการที่มีช่องเยอะ เช่น โปรแกรมแข่ง ทำเนียบโค้ช)
function CardList({ f, items, set }: { f: Extract<Field, { type: "list" }>; items: Obj[]; set: (v: unknown) => void }) {
  const ops = useListOps(items, set, f);
  const [open, setOpen] = useState<number | null>(null);
  const match = f.fields.some((x) => x.key === "home");
  const sub = (it: Obj) =>
    (match
      ? [isoThai(it.date), str(it.comp)]
      : f.fields
          .filter((x) => x.type === "text" && !x.required)
          .map((x) => str(it[x.key]))
          .concat(f.fields.filter((x) => x.type === "text" && x.required).slice(1).map((x) => str(it[x.key])))
    )
      .filter(Boolean)
      .slice(0, 2)
      .join(" · ");
  const end = (it: Obj) => {
    const r = f.fields.find((x) => x.key === "result");
    const word = r?.type === "select" ? r.options.find((o) => o.value === it.result)?.label : undefined;
    return [str(it.score), word].filter(Boolean).join(" ");
  };
  return (
    <div className={`overflow-hidden ${cardCls}`}>
      {items.length === 0 ? (
        <p className="px-6 py-10 text-center text-[15px] text-adm-soft">ยังไม่มี{f.item}</p>
      ) : (
        <ol className="py-2">
          {items.map((it, i) => {
            const isOpen = open === i;
            const name = labelOf(f.fields, it);
            const buttons = (
                <RowButtons
                  i={i}
                  n={items.length}
                  item={f.item}
                  onMove={(d) => {
                    ops.move(i, d);
                    setOpen(null);
                  }}
                  onRemove={() => ops.remove(i).then((ok) => ok && setOpen(null))}
                />
            );
            return (
              <li key={i} className={isOpen ? "bg-adm-bg" : ""}>
                <div className="flex items-center gap-2 sm:pr-3">
                  <button type="button" onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen} className="flex min-h-16 min-w-0 flex-1 items-center gap-4 py-2 pl-5 pr-2 text-left transition-colors hover:bg-adm-bg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-adm-blue">
                    {"photo" in it && <Face src={photoSrc(it.photo)} size={48} />}
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-base font-medium ${name ? "" : "text-adm-faint"}`}>{name || `${f.item}ใหม่`}</span>
                      {sub(it) && <span className="block truncate text-sm text-adm-soft">{sub(it)}</span>}
                    </span>
                    {match && <span className="flex-none text-[15px] tabular-nums text-adm-soft">{end(it) || "ยังไม่มีผล"}</span>}
                    <ChevronDown className={`h-5 w-5 flex-none text-adm-faint transition-transform ${isOpen ? "rotate-180" : ""}`} />
                  </button>
                  <span className="max-sm:hidden">{buttons}</span>
                </div>
                {isOpen && (
                  <div className="px-5 pb-7 pt-3">
                    <div className="mb-3 sm:hidden">{buttons}</div>
                    <Fields fields={f.fields} value={it} onChange={(nv) => ops.update(i, nv)} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
      <AddButton
        item={f.item}
        onClick={() => {
          ops.add();
          setOpen(items.length);
        }}
      />
    </div>
  );
}
