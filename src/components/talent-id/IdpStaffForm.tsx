"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, Loader2, LockOpen, Save } from "lucide-react";
import { saveStaffIdp } from "@/app/talent-id/idp-actions";
import type { FormResult } from "@/components/ui/ResultForm";
import { ABOUT_QUESTIONS, IDP_FIELDS, KSS_AREAS, KSS_COLS, PILLARS, RATINGS, FIELD_BY_KEY, idpText, type IdpData, type IdpField, type IdpStatus } from "@/lib/talent-id/idp";
import { T, tf } from "./TidUi";

// หน้าทำงานของโค้ช/เจ้าหน้าที่ต่อ IDP 1 คน: 4 แท็บในฟอร์มเดียว (ทุกช่องส่งไปพร้อมกันเมื่อกดบันทึก)
// คำตอบของนักกีฬา (แก้แทนได้) · ประเมินของโค้ช · ข้อมูลในทีม ร่างกาย และการแข่งขัน · แผนพัฒนา

const TABS = ["คำตอบของนักกีฬา", "ประเมินของโค้ช", "ข้อมูลในทีมและร่างกาย", "แผนพัฒนา"] as const;
const RATING_ON: Record<string, string> = {
  โดดเด่นสม่ำเสมอ: "peer-checked:border-tid-green peer-checked:bg-tid-green-soft peer-checked:text-tid-green",
  อยู่ในเกณฑ์: "peer-checked:border-tid-gold-line peer-checked:bg-tid-gold-soft peer-checked:text-tid-gold-ink",
  ต้องเร่งพัฒนา: "peer-checked:border-tid-red peer-checked:bg-tid-red-soft peer-checked:text-tid-red",
};

function Field({ f, data, label = f.label, rows = 3 }: { f: IdpField; data: IdpData; label?: React.ReactNode; rows?: number }) {
  const val = idpText(data, f.key);
  if (f.type === "rating")
    return (
      <fieldset>
        <legend className={T.label}>{label}</legend>
        <div className="flex flex-wrap gap-1.5">
          {["", ...RATINGS].map((r) => (
            <label key={r || "none"} className="cursor-pointer">
              <input type="radio" name={f.key} value={r} defaultChecked={val === r} className="peer sr-only" />
              <span
                className={`inline-flex min-h-9 items-center rounded-full border border-tid-line-strong px-3 text-sm text-tid-text-3 transition-colors peer-checked:font-semibold peer-focus-visible:ring-2 peer-focus-visible:ring-tid-gold-ink ${r ? RATING_ON[r] : "peer-checked:bg-tid-raised peer-checked:text-tid-text"}`}
              >
                {r || "ยังไม่ให้"}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    );
  if (f.type === "multi") {
    const on = new Set((data[f.key] as string[] | undefined) ?? []);
    return (
      <fieldset>
        <legend className={T.label}>{label}</legend>
        <input type="hidden" name={f.key} value="" />
        <div className="flex flex-wrap gap-1.5">
          {f.options?.map((o) => (
            <label key={o} className="cursor-pointer">
              <input type="checkbox" name={f.key} value={o} defaultChecked={on.has(o)} className="peer sr-only" />
              <span className="inline-flex min-h-8 items-center rounded-full border border-tid-line-strong px-2.5 text-xs text-tid-text-3 transition-colors peer-checked:border-tid-gold-line peer-checked:bg-tid-gold-soft peer-checked:font-semibold peer-checked:text-tid-text peer-focus-visible:ring-2 peer-focus-visible:ring-tid-gold-ink">
                {o}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    );
  }
  return (
    <label className="block">
      <span className={T.label}>{label}</span>
      {f.type === "textarea" ? (
        <textarea name={f.key} defaultValue={val} rows={rows} maxLength={3000} className={`${T.input} leading-relaxed`} />
      ) : f.type === "select" ? (
        <select name={f.key} defaultValue={val} className={T.input}>
          <option value="">—</option>
          {f.options?.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : (
        <input
          name={f.key}
          defaultValue={val}
          maxLength={300}
          type={f.type === "number" ? "number" : f.type === "url" ? "url" : "text"}
          step={f.type === "number" ? "any" : undefined}
          inputMode={f.type === "number" ? "decimal" : undefined}
          placeholder={f.hint ?? (f.type === "url" ? "https://" : "")}
          className={T.input}
        />
      )}
    </label>
  );
}

// คำตอบของนักกีฬา (อ่านอย่างเดียว) ไว้ข้างช่องประเมินของโค้ช
function Said({ label, text }: { label?: string; text: string }) {
  return (
    <div className="rounded-lg bg-tid-raised px-3 py-2 text-sm">
      {label && <p className="text-xs text-tid-muted">{label}</p>}
      <p className="whitespace-pre-line text-tid-text-2">{text || <span className="text-tid-faint">นักกีฬายังไม่ได้ตอบ</span>}</p>
    </div>
  );
}

export function IdpStaffForm({ code, season, data, status }: { code: string; season: number; data: IdpData; status: IdpStatus | null }) {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [tab, setTab] = useState(0);
  const [pending, start] = useTransition();
  const [result, setResult] = useState<(FormResult & { at: number }) | null>(null);
  const F = (k: string) => FIELD_BY_KEY.get(k)!;
  const v = (k: string) => idpText(data, k);
  const group = (g: string) => IDP_FIELDS.filter((f) => f.group === g);

  const save = (intent: "save" | "review" | "reopen") =>
    start(async () => {
      const fd = new FormData(ref.current!);
      fd.set("intent", intent);
      const res = await saveStaffIdp(fd);
      setResult({ ...res, at: Date.now() });
      if (res.ok) router.refresh();
    });

  const card = (title: string, children: React.ReactNode, desc?: string) => (
    <section className={`${T.card} p-5`}>
      <h3 className="text-base font-semibold">{title}</h3>
      {desc && <p className="mt-1 text-sm text-tid-muted">{desc}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );

  return (
    <form ref={ref} onSubmit={(e) => e.preventDefault()} aria-busy={pending}>
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="season" value={season} />

      <nav aria-label="ส่วนของ IDP" className="-mx-4 mb-6 overflow-x-auto border-b border-tid-line px-4 sm:mx-0 sm:px-0">
        <div className="flex gap-1">
          {TABS.map((t, i) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(i)}
              aria-current={i === tab ? "page" : undefined}
              className={`-mb-px min-h-11 whitespace-nowrap border-b-2 px-3 text-sm transition-colors ${i === tab ? "border-tid-gold-ink font-semibold text-tid-text" : "border-transparent text-tid-muted hover:text-tid-text"}`}
            >
              {t}
            </button>
          ))}
        </div>
      </nav>

      {/* 1 คำตอบของนักกีฬา */}
      <div hidden={tab !== 0} className="space-y-6">
        {card(
          "รู้จักตัวเอง",
          <div className="grid gap-4 md:grid-cols-2">
            {ABOUT_QUESTIONS.map((a) => (
              <Field key={a.key} f={F(a.key)} data={data} label={a.q} />
            ))}
          </div>,
        )}
        {card(
          "เป้าหมาย",
          <div className="grid gap-4 md:grid-cols-2">
            <Field f={F("goal_short")} data={data} rows={4} />
            <Field f={F("goal_long")} data={data} rows={4} />
          </div>,
        )}
        {card(
          "ประเมินตนเอง",
          <div className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3">{[1, 2, 3].map((n) => <Field key={n} f={F(`strength${n}`)} data={data} />)}</div>
              <div className="space-y-3">{[1, 2, 3].map((n) => <Field key={n} f={F(`improve${n}`)} data={data} />)}</div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {PILLARS.map((p) => (
                <Field key={p.key} f={F(`dev_${p.key}`)} data={data} />
              ))}
            </div>
            {KSS_AREAS.map((a) => (
              <div key={a.key} className="rounded-xl border border-tid-line p-4">
                <p className="font-semibold">{a.title}</p>
                <div className="mt-3 grid gap-3 md:grid-cols-3">
                  {KSS_COLS.map((c) => (
                    <Field key={c.key} f={F(`${a.key}_${c.key}`)} data={data} label={<b className={`${tf} text-xs`}>{c.label}</b>} />
                  ))}
                </div>
              </div>
            ))}
          </div>,
        )}
      </div>

      {/* 2 ประเมินของโค้ช */}
      <div hidden={tab !== 1} className="space-y-6">
        {card(
          "จุดแข็งและจุดที่ต้องพัฒนา",
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-3">
              <Said label="จุดแข็งที่นักกีฬาบอก" text={[1, 2, 3].map((n) => v(`strength${n}`)).filter(Boolean).map((s) => `• ${s}`).join("\n")} />
              <Field f={F("strength_comments")} data={data} label="ความเห็นโค้ช · จุดแข็ง" />
            </div>
            <div className="space-y-3">
              <Said label="จุดที่นักกีฬาอยากพัฒนา" text={[1, 2, 3].map((n) => v(`improve${n}`)).filter(Boolean).map((s) => `• ${s}`).join("\n")} />
              <Field f={F("improve_comments")} data={data} label="ความเห็นโค้ช · จุดที่ต้องพัฒนา" />
            </div>
          </div>,
        )}
        {card(
          "พัฒนา 4 ด้าน",
          <div className="grid gap-5 md:grid-cols-2">
            {PILLARS.map((p) => (
              <div key={p.key} className="space-y-2">
                <Said label={`นักกีฬา · ด้าน${p.label}`} text={v(`dev_${p.key}`)} />
                <Field f={F(`dev_${p.key}_comments`)} data={data} label={`ความเห็นโค้ช · ด้าน${p.label}`} rows={2} />
              </div>
            ))}
          </div>,
        )}
        {card(
          "KEEP / START / STOP และระดับในแต่ละสถานการณ์",
          <div className="space-y-4">
            {KSS_AREAS.map((a) => (
              <div key={a.key} className="rounded-xl border border-tid-line p-4">
                <p className="font-semibold">{a.title}</p>
                <div className="mt-2 grid gap-2 md:grid-cols-3">
                  {KSS_COLS.map((c) => (
                    <Said key={c.key} label={c.label} text={v(`${a.key}_${c.key}`)} />
                  ))}
                </div>
                <div className="mt-3 grid gap-3 md:grid-cols-[auto_minmax(0,1fr)] md:items-start">
                  <Field f={F(`eval_${a.rating}_rating`)} data={data} label="ระดับ" />
                  <Field f={F(`eval_${a.rating}_comments`)} data={data} label="ความเห็นโค้ช" rows={2} />
                </div>
              </div>
            ))}
          </div>,
          "ด้านบนคือคำตอบของนักกีฬา (แก้ได้ในแท็บคำตอบของนักกีฬา)",
        )}
        {card(
          "ภาพรวม",
          <div className="grid gap-4 md:grid-cols-2">
            <Field f={F("eval_overall_rating")} data={data} />
            <Field f={F("eval_xfactor")} data={data} />
            <div className="md:col-span-2">
              <Field f={F("eval_potential")} data={data} />
            </div>
          </div>,
        )}
        {card("บันทึกส่วนตัวของโค้ช", <Field f={F("coach_notes")} data={data} label="ไม่ออกในเอกสารพิมพ์ และนักกีฬาไม่เห็น" />)}
      </div>

      {/* 3 ข้อมูลในทีม ร่างกาย และการแข่งขัน */}
      <div hidden={tab !== 2} className="space-y-6">
        {card(
          "ข้อมูลเสริมในทีม",
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {group("ข้อมูลนักกีฬา")
              .filter((f) => f.type !== "textarea" && f.type !== "multi")
              .map((f) => (
                <Field key={f.key} f={f} data={data} />
              ))}
            <div className="sm:col-span-2 lg:col-span-3">
              <Field f={F("secondary_roles")} data={data} />
            </div>
            {group("ข้อมูลนักกีฬา")
              .filter((f) => f.type === "textarea")
              .map((f) => (
                <div key={f.key} className="sm:col-span-2 lg:col-span-3">
                  <Field f={f} data={data} rows={2} />
                </div>
              ))}
          </div>,
          "เจ้าหน้าที่กรอกเมื่อมีข้อมูล (ไม่บังคับ) — นักกีฬาไม่ต้องกรอกเอง · ชื่อ วันเกิด ส่วนสูง น้ำหนัก สโมสร และรูป ใช้จากแฟ้มนักกีฬา",
        )}
        {["ทดสอบร่างกาย", "สรุปการแข่งขัน", "สถิติ HUDL"].map((g) =>
          card(
            g,
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {group(g).map((f) => (
                <div key={f.key} className={f.type === "textarea" || f.type === "rating" ? "sm:col-span-2 lg:col-span-4" : f.type === "url" ? "sm:col-span-2" : ""}>
                  <Field f={f} data={data} rows={2} />
                </div>
              ))}
            </div>,
          ),
        )}
      </div>

      {/* 4 แผนพัฒนา */}
      <div hidden={tab !== 3} className="space-y-4">
        {[1, 2, 3, 4].map((n) => (
          <section key={n} className={`${T.card} border-l-4 border-l-tid-gold p-5`}>
            <h3 className="text-base font-semibold">
              <span className={`${tf} mr-2 text-tid-gold-ink`}>{n}</span>แผนข้อ {n}
              {n === 4 && <span className="ml-2 text-sm font-normal text-tid-muted">(ไม่บังคับ)</span>}
            </h3>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <Field f={F(`idp${n}_area`)} data={data} label="สถานการณ์" />
              <Field f={F(`idp${n}_focus`)} data={data} label="สิ่งที่มุ่งพัฒนา" />
              <div className="md:col-span-2">
                <Field f={F(`idp${n}_action`)} data={data} label="วิธีฝึก / สิ่งที่ต้องทำ" rows={2} />
              </div>
              <div className="md:col-span-2">
                <Field f={F(`idp${n}_kpi`)} data={data} label="วัดผลอย่างไร (KPI)" />
              </div>
            </div>
          </section>
        ))}
        <p className="text-sm text-tid-muted">นักกีฬาเห็นแผนพัฒนาในหน้าของตัวเองเมื่อโค้ชกด &quot;บันทึกและตรวจแล้ว&quot;</p>
      </div>

      {/* ปุ่ม */}
      <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+4.5rem)] z-10 mt-6 flex flex-wrap items-center gap-2 rounded-xl border border-tid-line bg-tid-card/95 p-3 backdrop-blur lg:bottom-4">
        <button type="button" onClick={() => save("save")} disabled={pending} className={T.btn2}>
          <Save className="h-4 w-4" /> บันทึก
        </button>
        <button type="button" onClick={() => save("review")} disabled={pending} className={T.btn}>
          <CheckCheck className="h-4 w-4" /> บันทึกและตรวจแล้ว
        </button>
        {status === "REVIEWED" && (
          <button type="button" onClick={() => save("reopen")} disabled={pending} className={T.btnGhost}>
            <LockOpen className="h-4 w-4" /> เปิดให้นักกีฬาแก้อีกครั้ง
          </button>
        )}
        {(pending || result) && (
          <p role={result && !result.ok ? "alert" : "status"} className={`text-xs font-medium ${pending ? "text-tid-muted" : result?.ok ? "text-tid-green" : "text-tid-red"}`}>
            {pending ? (
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> กำลังบันทึก…
              </span>
            ) : result?.ok ? (
              (result.message ?? "บันทึกแล้ว")
            ) : (
              result?.error
            )}
          </p>
        )}
      </div>
    </form>
  );
}
