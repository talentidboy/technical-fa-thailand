"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowDown, ArrowUp, Check, Heading2, ImagePlus, Loader2, Pilcrow, Trash2 } from "lucide-react";
import { btn, inputCls, textareaCls } from "@/components/admin/ui";
import { MAX_HERO, MAX_HIGHLIGHTS, NEWS_CATEGORIES } from "@/lib/fa-cms/docs";
import { deleteFaNews, saveFaNews, type NewsInput } from "@/app/fa-admin/actions";
import { ImageInput } from "./FieldInputs";

type Block = { p: string } | { h: string } | { img: { src: string; w: number; h: number } | null } | { tags: string[] };

const KIND = (b: Block) => ("p" in b ? "ย่อหน้า" : "h" in b ? "หัวข้อย่อย" : "img" in b ? "ภาพ" : "แท็ก");

// ฟอร์มเขียน/แก้ข่าวของเว็บ FA Thailand: หัวข้อ · ภาพปก · เนื้อข่าวเรียงเป็นชิ้น (ย่อหน้า · หัวข้อย่อย · ภาพ) เลื่อนขึ้นลงได้
// ด้านขวา: หมวด วันที่ และการแสดงผล (เผยแพร่ · ปักเรื่องเด่นสูงสุด 3 ข่าว · ขึ้นสไลด์หน้าแรก) · ปุ่มบันทึก/ลบ
export function NewsEditor({
  initial,
  slug,
  counts,
}: {
  initial: NewsInput;
  slug: string | null;
  // จำนวนข่าว "อื่น" ที่ปักเรื่องเด่น / ขึ้นสไลด์อยู่ตอนนี้
  counts: { highlight: number; hero: number };
}) {
  const router = useRouter();
  const [v, setV] = useState<NewsInput>(initial);
  const [blocks, setBlocks] = useState<Block[]>(initial.blocks as Block[]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();

  const patch = (p: Partial<NewsInput>) => {
    setV((x) => ({ ...x, ...p }));
    setDirty(true);
    setMsg(null);
  };
  const setBlock = (i: number, b: Block) => {
    setBlocks((xs) => xs.map((x, k) => (k === i ? b : x)));
    setDirty(true);
    setMsg(null);
  };
  const move = (i: number, d: -1 | 1) => {
    setDirty(true);
    setBlocks((xs) => {
      const j = i + d;
      if (j < 0 || j >= xs.length) return xs;
      const n = [...xs];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  };
  const add = (b: Block) => {
    setBlocks((xs) => [...xs, b]);
    setDirty(true);
  };

  const save = () =>
    start(async () => {
      const res = await saveFaNews({ ...v, blocks: blocks.filter((b) => !("img" in b) || b.img) });
      if (!res.ok) return setMsg({ ok: false, text: res.error });
      setDirty(false);
      setMsg({ ok: true, text: "บันทึกแล้ว" });
      if (!v.id && res.id) router.replace(`/fa-admin/news/${res.id}?saved=1`);
      else router.refresh();
    });

  const hlFull = counts.highlight >= MAX_HIGHLIGHTS && !initial.highlight;
  const heroFull = counts.hero >= MAX_HERO && !initial.heroSlide;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      {/* เนื้อข่าว */}
      <div className="min-w-0 space-y-6">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-slate-700">
            หัวข้อข่าว <span className="text-red-500">*</span>
          </span>
          <textarea value={v.title} onChange={(e) => patch({ title: e.target.value.replace(/\n/g, " ") })} rows={2} className={`${textareaCls} text-base font-semibold`} placeholder="หัวข้อข่าว" />
        </label>

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-slate-700">ภาพปก</span>
          <ImageInput value={v.coverUrl} onChange={(src, size) => patch({ coverUrl: src, coverW: size?.w ?? v.coverW, coverH: size?.h ?? v.coverH })} hint="ภาพแนวนอน — ใช้เป็นภาพบนการ์ดข่าวและหัวข่าว" />
        </div>

        <section>
          <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-sm font-medium text-slate-700">เนื้อข่าว</h2>
            <p className="text-xs text-slate-500">วางข้อความทั้งข่าวในช่องเดียวได้ — เว้นบรรทัดว่างไว้ ระบบแยกย่อหน้าให้เอง</p>
          </div>
          <ol className="space-y-3">
            {blocks.map((b, i) => (
              <li key={i} className="rounded-xl border border-slate-200 bg-white">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-1.5">
                  <span className="text-xs font-medium text-slate-500">
                    {i + 1}. {KIND(b)}
                  </span>
                  <span className="flex items-center gap-1">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="เลื่อนขึ้น" className={btn.small}>
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === blocks.length - 1} aria-label="เลื่อนลง" className={btn.small}>
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBlocks((xs) => xs.filter((_, k) => k !== i));
                        setDirty(true);
                      }}
                      aria-label={`ลบ${KIND(b)}`}
                      className={btn.smallDanger}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </span>
                </div>
                <div className="p-3">
                  {"p" in b ? (
                    <textarea value={b.p} onChange={(e) => setBlock(i, { p: e.target.value })} rows={Math.min(14, Math.max(3, Math.ceil(b.p.length / 90)))} className={`${textareaCls} leading-relaxed`} />
                  ) : "h" in b ? (
                    <input value={b.h} onChange={(e) => setBlock(i, { h: e.target.value })} className={`${inputCls} font-semibold`} />
                  ) : "img" in b ? (
                    <ImageInput value={b.img?.src ?? null} onChange={(src, size) => setBlock(i, { img: src ? { src, w: size?.w ?? b.img?.w ?? 1600, h: size?.h ?? b.img?.h ?? 900 } : null })} />
                  ) : (
                    <input
                      value={b.tags.join(", ")}
                      onChange={(e) => setBlock(i, { tags: e.target.value.split(",").map((t) => t.trimStart()) })}
                      placeholder="ทีมชาติไทย, ฟุตบอลหญิง"
                      className={inputCls}
                    />
                  )}
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => add({ p: "" })} className={btn.small}>
              <Pilcrow className="h-3.5 w-3.5" />
              เพิ่มย่อหน้า
            </button>
            <button type="button" onClick={() => add({ h: "" })} className={btn.small}>
              <Heading2 className="h-3.5 w-3.5" />
              เพิ่มหัวข้อย่อย
            </button>
            <button type="button" onClick={() => add({ img: null })} className={btn.small}>
              <ImagePlus className="h-3.5 w-3.5" />
              เพิ่มภาพ
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-500">ภาพที่อยู่ติดกันหลายภาพจะถูกจัดเป็นตารางภาพบนหน้าเว็บ</p>
        </section>
      </div>

      {/* ตั้งค่า */}
      <aside className="space-y-5 lg:sticky lg:top-6 lg:self-start">
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-slate-700">หมวดข่าว</span>
            <select value={v.category} onChange={(e) => patch({ category: e.target.value })} className={inputCls}>
              {NEWS_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <span className="text-xs text-slate-500">หมวดฟุตบอลชาย/หญิง ขึ้นในหน้าฟุตบอลทีมชาติไทยด้วย</span>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-slate-700">วันที่ข่าว</span>
            <input type="date" value={v.date} onChange={(e) => patch({ date: e.target.value })} className={inputCls} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-slate-700">ลิงก์ที่เกี่ยวข้อง</span>
            <input value={v.linkUrl ?? ""} onChange={(e) => patch({ linkUrl: e.target.value || null })} placeholder="https://…" className={inputCls} />
            <span className="text-xs text-slate-500">เช่น โพสต์ต้นฉบับ — แสดงเป็นปุ่มท้ายข่าว</span>
          </label>
        </div>

        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">การแสดงผล</h2>
          <Check2 checked={v.published} onChange={(c) => patch({ published: c, ...(c ? {} : { highlight: false, heroSlide: false }) })} label="เผยแพร่" sub="ไม่ติ๊ก = ซ่อนไว้ (ฉบับร่าง) คนทั่วไปไม่เห็น" />
          <Check2
            checked={v.highlight}
            disabled={!v.published || (hlFull && !v.highlight)}
            onChange={(c) => patch({ highlight: c })}
            label={`ปักเป็นเรื่องเด่น (${counts.highlight + (v.highlight ? 1 : 0)}/${MAX_HIGHLIGHTS})`}
            sub={hlFull && !v.highlight ? "เรื่องเด่นครบ 3 ข่าวแล้ว — เอาข่าวอื่นออกก่อน" : "เรื่องเด่นของสมาคมฯ บนหน้าแรกและหน้าไฮไลต์ · ปักไม่ครบ 3 ช่องที่เหลือสุ่มจากข่าวอื่น"}
          />
          <Check2
            checked={v.heroSlide}
            disabled={!v.published || !v.coverUrl || (heroFull && !v.heroSlide)}
            onChange={(c) => patch({ heroSlide: c })}
            label={`ขึ้นสไลด์หน้าแรก (${counts.hero + (v.heroSlide ? 1 : 0)}/${MAX_HERO})`}
            sub={!v.coverUrl ? "ต้องมีภาพปกก่อน" : "ภาพใหญ่ส่วนบนสุดของหน้าแรก · ไม่ได้เลือกเลย = ใช้ข่าวล่าสุดที่มีภาพ"}
          />
        </div>

        <div className="space-y-3">
          <button type="button" onClick={save} disabled={pending} className={`${btn.primary} w-full`}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {v.id ? "บันทึก" : "บันทึกข่าว"}
          </button>
          {msg ? (
            <p role={msg.ok ? "status" : "alert"} className={`flex items-start gap-1.5 text-sm ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>
              {msg.ok ? <Check className="mt-0.5 h-4 w-4 flex-none" /> : <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />}
              {msg.text}
            </p>
          ) : dirty ? (
            <p className="text-sm text-amber-700">มีการแก้ไขที่ยังไม่บันทึก</p>
          ) : null}
          {slug && v.published && !dirty && (
            <a href={`/news/fa-${slug}`} target="_blank" rel="noreferrer" className={`${btn.secondary} w-full`}>
              ดูข่าวบนหน้าเว็บ
            </a>
          )}
          {v.id && (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                window.confirm(`ลบข่าว “${v.title}”? ลบแล้วกู้คืนไม่ได้ (ถ้าแค่ไม่อยากให้คนเห็น ให้เอาติ๊ก “เผยแพร่” ออกแทน)`) &&
                start(async () => {
                  const res = await deleteFaNews(v.id!);
                  if (!res.ok) return setMsg({ ok: false, text: res.error ?? "ลบไม่สำเร็จ" });
                  router.replace("/fa-admin/news");
                })
              }
              className={`${btn.ghostDanger} w-full`}
            >
              <Trash2 className="h-4 w-4" />
              ลบข่าวนี้
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}

function Check2({ checked, onChange, label, sub, disabled }: { checked: boolean; onChange: (c: boolean) => void; label: string; sub: string; disabled?: boolean }) {
  return (
    <label className={`flex gap-3 ${disabled ? "opacity-50" : "cursor-pointer"}`}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-4 w-4 flex-none rounded border-slate-300" />
      <span>
        <span className="block text-sm font-medium text-slate-800">{label}</span>
        <span className="block text-xs leading-relaxed text-slate-500">{sub}</span>
      </span>
    </label>
  );
}
