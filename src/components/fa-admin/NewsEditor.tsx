"use client";

import { useCallback, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ExternalLink, Heading2, ImagePlus, Loader2, Pilcrow, Plus, Trash2, X } from "lucide-react";
import { MAX_HERO, MAX_HIGHLIGHTS, NEWS_CATEGORIES } from "@/lib/fa-cms/docs";
import { deleteFaNews, saveFaNews, type NewsInput } from "@/app/fa-admin/actions";
import { useFeedback, useUnsaved } from "./Feedback";
import { ImageInput } from "./FieldInputs";
import { BackLink, btn, cardCls, inputCls, labelCls } from "./ui";

type Block = { p: string } | { h: string } | { img: { src: string; w: number; h: number } | null } | { tags: string[] };
type Row = { k: number; b: Block };

const KIND = (b: Block) => ("p" in b ? "ย่อหน้า" : "h" in b ? "หัวข้อย่อย" : "img" in b ? "ภาพ" : "แท็ก");
// ช่องข้อความสูงตามเนื้อหา (field-sizing) — เบราว์เซอร์ที่ยังไม่รองรับใช้จำนวนบรรทัดโดยประมาณแทน
const rowsOf = (s: string, per: number, min: number) => Math.max(min, s.split("\n").reduce((n, l) => n + Math.max(1, Math.ceil(l.length / per)), 0));
const writeCls = "block w-full resize-none rounded-xl border border-transparent bg-transparent px-4 text-adm-ink transition-colors field-sizing-content placeholder:text-[#8f9aab] hover:bg-adm-bg focus:border-adm-blue focus:bg-white focus:outline-none focus:ring-3 focus:ring-adm-blue/15";

// หน้าเขียน/แก้ข่าว: ซ้าย = หน้ากระดาษแบบเดียวกับที่คนอ่านเห็น (ภาพปก หัวข้อ เนื้อข่าว) · ขวา = การแสดงผล หมวด วันที่
// ปุ่มบันทึกอยู่แถบบนตลอด · กด + ระหว่างชิ้นเพื่อแทรกย่อหน้า หัวข้อย่อย หรือภาพ
export function NewsEditor({
  initial,
  slug,
  counts,
  edited,
}: {
  initial: NewsInput;
  slug: string | null;
  // จำนวนข่าว "อื่น" ที่ปักเรื่องเด่น / ขึ้นสไลด์อยู่ตอนนี้
  counts: { highlight: number; hero: number };
  edited?: string;
}) {
  const router = useRouter();
  const { notify, confirm } = useFeedback();
  const [v, setV] = useState<NewsInput>(initial);
  const [rows, setRows] = useState<Row[]>(() => (initial.blocks as Block[]).map((b, k) => ({ k, b })));
  const nextKey = useRef(initial.blocks.length);
  const [dirty, setDirty] = useState(false);
  const [insertAt, setInsertAt] = useState<number | null>(null);
  const [focusKey, setFocusKey] = useState<number | null>(null);
  const [pending, start] = useTransition();

  const patch = (p: Partial<NewsInput>) => {
    setV((x) => ({ ...x, ...p }));
    setDirty(true);
  };
  const edit = (fn: (xs: Row[]) => Row[]) => {
    setRows(fn);
    setDirty(true);
  };
  const setBlock = (k: number, b: Block) => edit((xs) => xs.map((x) => (x.k === k ? { k, b } : x)));
  const move = (i: number, d: -1 | 1) =>
    edit((xs) => {
      const j = i + d;
      if (j < 0 || j >= xs.length) return xs;
      const n = [...xs];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  const insert = (at: number, b: Block) => {
    const k = nextKey.current++;
    edit((xs) => [...xs.slice(0, at), { k, b }, ...xs.slice(at)]);
    setInsertAt(null);
    setFocusKey(k);
  };
  const removeRow = async (r: Row) => {
    const empty = "p" in r.b ? !r.b.p.trim() : "h" in r.b ? !r.b.h.trim() : "img" in r.b ? !r.b.img : r.b.tags.length === 0;
    if (!empty && !(await confirm({ title: `ลบ${KIND(r.b)}นี้?`, action: "ลบ", danger: true }))) return;
    edit((xs) => xs.filter((x) => x.k !== r.k));
  };

  const save = useCallback(
    () =>
      start(async () => {
        const res = await saveFaNews({ ...v, blocks: rows.map((r) => r.b).filter((b) => !("img" in b) || b.img) });
        if (!res.ok) return notify(res.error, "error");
        setDirty(false);
        notify(v.published ? "บันทึกแล้ว ข่าวแสดงบนเว็บแล้ว" : "บันทึกฉบับร่างแล้ว คนทั่วไปยังไม่เห็น");
        if (!v.id && res.id) router.replace(`/fa-admin/news/${res.id}`);
        else router.refresh();
      }),
    [v, rows, notify, router],
  );
  useUnsaved(dirty, save);

  const remove = async () => {
    if (!(await confirm({ title: "ลบข่าวนี้?", body: "ลบแล้วกู้คืนไม่ได้ ถ้าแค่ไม่อยากให้คนเห็น ให้ปิดสวิตช์ “แสดงบนเว็บ” แทน", action: "ลบข่าว", danger: true }))) return;
    start(async () => {
      const res = await deleteFaNews(v.id!);
      if (!res.ok) return notify(res.error ?? "ลบไม่สำเร็จ", "error");
      setDirty(false);
      notify("ลบข่าวแล้ว");
      router.replace("/fa-admin/news");
    });
  };

  const hlFull = counts.highlight >= MAX_HIGHLIGHTS && !initial.highlight;
  const heroFull = counts.hero >= MAX_HERO && !initial.heroSlide;

  return (
    <>
      {/* แถบบน: กลับ · สถานะ · ปุ่มบันทึก — ติดขอบบนตลอดที่เลื่อน */}
      <div className="sticky top-14 z-20 -mx-4 -mt-6 mb-6 flex h-16 items-center gap-3 border-b border-adm-line bg-adm-bg px-4 sm:-mx-8 sm:px-8 lg:top-0 lg:-mt-9 lg:h-18">
        <BackLink href="/fa-admin/news" label="ข่าวทั้งหมด" />
        <h1 className="sr-only">{v.id ? "แก้ไขข่าว" : "เขียนข่าว"}</h1>
        <p className={`ml-auto hidden text-sm sm:block ${dirty ? "text-amber-800" : "text-adm-soft"}`}>{dirty ? "ยังไม่ได้บันทึก" : edited}</p>
        {slug && initial.published && (
          <a href={`/news/fa-${slug}`} target="_blank" rel="noreferrer" aria-label="ดูข่าวบนเว็บ" className={`${btn.secondary} max-sm:ml-auto max-sm:px-3`}>
            <ExternalLink className="h-4.5 w-4.5" />
            <span className="hidden sm:inline">ดูบนเว็บ</span>
          </a>
        )}
        <button type="button" onClick={save} disabled={pending || (!!v.id && !dirty)} className={`${btn.primary} ${slug && initial.published ? "" : "max-sm:ml-auto"}`}>
          {pending && <Loader2 className="h-4.5 w-4.5 animate-spin" />}
          {v.published ? (initial.id && initial.published ? "บันทึก" : "เผยแพร่ข่าว") : "บันทึกฉบับร่าง"}
        </button>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        {/* หน้ากระดาษข่าว */}
        <div className={`min-w-0 p-3 sm:p-6 ${cardCls}`}>
          <ImageInput shape="cover" value={v.coverUrl} onChange={(src, size) => patch({ coverUrl: src, coverW: size?.w ?? v.coverW, coverH: size?.h ?? v.coverH, ...(src ? {} : { heroSlide: false }) })} />
          <textarea
            value={v.title}
            onChange={(e) => patch({ title: e.target.value.replace(/\n/g, " ") })}
            rows={rowsOf(v.title, 42, 1)}
            placeholder="พิมพ์หัวข้อข่าว"
            aria-label="หัวข้อข่าว"
            className={`${writeCls} mt-5 py-2 text-2xl font-semibold leading-snug sm:text-[1.75rem]`}
          />

          <div className="mt-3">
            {rows.map((r, i) => {
              const b = r.b;
              const auto = focusKey === r.k;
              return (
                <div key={r.k}>
                  {i > 0 && <Inserter open={insertAt === i} onOpen={() => setInsertAt(insertAt === i ? null : i)} onInsert={(nb) => insert(i, nb)} />}
                  <div className="flex items-start gap-1">
                    <div className="min-w-0 flex-1">
                      {"p" in b ? (
                        <textarea
                          value={b.p}
                          autoFocus={auto}
                          onChange={(e) => setBlock(r.k, { p: e.target.value })}
                          rows={rowsOf(b.p, 85, 2)}
                          placeholder="พิมพ์หรือวางเนื้อข่าวทั้งข่าวตรงนี้ได้เลย เว้นบรรทัดว่างเพื่อขึ้นย่อหน้าใหม่"
                          aria-label={`ย่อหน้าที่ ${i + 1}`}
                          className={`${writeCls} min-h-18 py-2 text-[17px] leading-[1.8]`}
                        />
                      ) : "h" in b ? (
                        <input value={b.h} autoFocus={auto} onChange={(e) => setBlock(r.k, { h: e.target.value })} placeholder="หัวข้อย่อย" aria-label="หัวข้อย่อย" className={`${writeCls} h-12 text-xl font-semibold`} />
                      ) : "img" in b ? (
                        <div className="px-1 py-1">
                          <ImageInput shape="photo" value={b.img?.src ?? null} onChange={(src, size) => setBlock(r.k, { img: src ? { src, w: size?.w ?? b.img?.w ?? 1600, h: size?.h ?? b.img?.h ?? 900 } : null })} />
                        </div>
                      ) : (
                        <label className="flex items-center gap-2 pl-4 text-sm text-adm-soft">
                          แท็ก
                          <input value={b.tags.join(", ")} onChange={(e) => setBlock(r.k, { tags: e.target.value.split(",").map((t) => t.trimStart()) })} placeholder="ทีมชาติไทย, ฟุตบอลหญิง" className={inputCls} />
                        </label>
                      )}
                    </div>
                    <span className="flex flex-none flex-col">
                      {rows.length > 1 && (
                        <>
                          <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`เลื่อน${KIND(b)}ขึ้น`} title="เลื่อนขึ้น" className={btn.icon}>
                            <ArrowUp className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={`เลื่อน${KIND(b)}ลง`} title="เลื่อนลง" className={btn.icon}>
                            <ArrowDown className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => removeRow(r)} aria-label={`ลบ${KIND(b)}`} title={`ลบ${KIND(b)}`} className={btn.iconDanger}>
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 border-t border-adm-line px-1 pt-5">
            <InsertButtons onInsert={(b) => insert(rows.length, b)} />
            <p className="mt-3 text-sm text-adm-soft">วางภาพหลายภาพต่อกัน เว็บจะจัดเป็นตารางภาพให้</p>
          </div>
        </div>

        {/* การแสดงผลและรายละเอียด */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className={`p-5 ${cardCls}`}>
            <h2 className="normal-case text-[17px] font-semibold">การแสดงผล</h2>
            <div className="mt-2 divide-y divide-adm-line">
              <Switch checked={v.published} onChange={(c) => patch({ published: c, ...(c ? {} : { highlight: false, heroSlide: false }) })} label="แสดงบนเว็บ" sub={v.published ? "ทุกคนเห็นข่าวนี้" : "เก็บเป็นฉบับร่าง"} />
              <Switch
                checked={v.highlight}
                disabled={!v.published || (hlFull && !v.highlight)}
                onChange={(c) => patch({ highlight: c })}
                label="ปักเป็นเรื่องเด่น"
                sub={hlFull && !v.highlight ? `ครบ ${MAX_HIGHLIGHTS} ข่าวแล้ว เลิกปักข่าวอื่นก่อน` : `ปักอยู่ ${counts.highlight + (v.highlight ? 1 : 0)} จาก ${MAX_HIGHLIGHTS} ข่าว`}
              />
              <Switch
                checked={v.heroSlide}
                disabled={!v.published || !v.coverUrl || (heroFull && !v.heroSlide)}
                onChange={(c) => patch({ heroSlide: c })}
                label="ขึ้นสไลด์หน้าแรก"
                sub={!v.coverUrl ? "ใส่ภาพปกก่อน" : heroFull && !v.heroSlide ? `ครบ ${MAX_HERO} ข่าวแล้ว เอาข่าวอื่นออกก่อน` : `ใช้อยู่ ${counts.hero + (v.heroSlide ? 1 : 0)} จาก ${MAX_HERO} ข่าว`}
              />
            </div>
          </div>

          <div className={`space-y-5 p-5 ${cardCls}`}>
            <fieldset>
              <legend className={labelCls}>หมวดข่าว</legend>
              <div className="mt-1.5 space-y-1">
                {NEWS_CATEGORIES.map((c) => (
                  <label key={c.value} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 text-[15px] transition-colors has-focus-visible:outline-2 has-focus-visible:outline-adm-blue ${v.category === c.value ? "bg-adm-tint font-medium text-adm-blue" : "hover:bg-adm-bg"}`}>
                    <input type="radio" name="category" checked={v.category === c.value} onChange={() => patch({ category: c.value })} className="h-4 w-4 accent-adm-blue" />
                    {c.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="flex flex-col gap-1.5">
              <span className={labelCls}>วันที่ข่าว</span>
              <input type="date" value={v.date} onChange={(e) => patch({ date: e.target.value })} className={inputCls} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={labelCls}>ลิงก์ที่เกี่ยวข้อง</span>
              <input value={v.linkUrl ?? ""} onChange={(e) => patch({ linkUrl: e.target.value || null })} placeholder="https://…" className={inputCls} />
              <span className="text-[13px] text-adm-soft">แสดงเป็นปุ่มท้ายข่าว ไม่มีก็เว้นว่างได้</span>
            </label>
          </div>

          {v.id && (
            <button type="button" disabled={pending} onClick={remove} className={`${btn.ghostDanger} w-full`}>
              <Trash2 className="h-4.5 w-4.5" />
              ลบข่าวนี้
            </button>
          )}
        </aside>
      </div>
    </>
  );
}

function InsertButtons({ onInsert }: { onInsert: (b: Block) => void }) {
  return (
    <span className="flex flex-wrap gap-2">
      <button type="button" onClick={() => onInsert({ p: "" })} className={btn.smallTint}>
        <Pilcrow className="h-4 w-4" />
        เพิ่มย่อหน้า
      </button>
      <button type="button" onClick={() => onInsert({ h: "" })} className={btn.smallTint}>
        <Heading2 className="h-4 w-4" />
        เพิ่มหัวข้อย่อย
      </button>
      <button type="button" onClick={() => onInsert({ img: null })} className={btn.smallTint}>
        <ImagePlus className="h-4 w-4" />
        เพิ่มภาพ
      </button>
    </span>
  );
}

// ปุ่ม + ระหว่างชิ้นเนื้อข่าว: กดแล้วเลือกสิ่งที่จะแทรกตรงนั้น
function Inserter({ open, onOpen, onInsert }: { open: boolean; onOpen: () => void; onInsert: (b: Block) => void }) {
  return (
    <div className="flex min-h-8 items-center gap-2 pl-2">
      <button type="button" onClick={onOpen} aria-expanded={open} aria-label={open ? "ปิด" : "แทรกตรงนี้"} title={open ? "ปิด" : "แทรกตรงนี้"} className="flex h-8 w-8 flex-none items-center justify-center rounded-full text-[#9aa6b8] transition-colors hover:bg-adm-tint hover:text-adm-blue focus-visible:outline-2 focus-visible:outline-adm-blue">
        {open ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
      </button>
      {open && <InsertButtons onInsert={onInsert} />}
    </div>
  );
}

function Switch({ checked, onChange, label, sub, disabled }: { checked: boolean; onChange: (c: boolean) => void; label: string; sub: string; disabled?: boolean }) {
  return (
    <label className={`flex items-center gap-3 py-3.5 ${disabled ? "" : "cursor-pointer"}`}>
      <span className="min-w-0 flex-1">
        <span className={`block text-[15px] font-medium ${disabled ? "text-adm-faint" : ""}`}>{label}</span>
        <span className="block text-[13px] leading-relaxed text-adm-soft">{sub}</span>
      </span>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className={`relative h-7 w-12 flex-none rounded-full transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-6 after:w-6 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-adm-blue ${checked ? "bg-adm-blue" : "bg-[#c5cedb]"} ${disabled ? "opacity-50" : ""}`}
      />
    </label>
  );
}
