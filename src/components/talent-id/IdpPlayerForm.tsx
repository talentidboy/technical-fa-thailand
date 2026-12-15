"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, ArrowRight, Check, FileDown, Loader2, Send } from "lucide-react";
import { savePlayerIdp } from "@/app/talent-id/idp-actions";
import type { FormResult } from "@/components/ui/ResultForm";
import { ABOUT_QUESTIONS, AGE_GROUPS, IDP_ROLES, KSS_AREAS, KSS_COLS, PILLARS, idpText, type IdpData } from "@/lib/talent-id/idp";
import { T, tf } from "./TidUi";

// แบบฟอร์ม IDP ของนักกีฬา 5 ขั้น (ตามแบบฟอร์มเดิม: ข้อมูล · รู้จักตัวเอง · เป้าหมาย · ประเมินตนเอง · ตรวจและส่ง)
// ทุกช่องอยู่ในฟอร์มเดียว (ขั้นที่ไม่ได้เปิดแค่ซ่อนไว้) · กดถัดไป/ย้อนกลับ/เลือกขั้น = บันทึกร่างให้เอง · ส่งให้โค้ชที่ขั้นสุดท้าย

const STEPS = ["ข้อมูลนักกีฬา", "รู้จักตัวเอง", "เป้าหมาย", "ประเมินตนเอง", "ตรวจและส่ง"];

type Profile = {
  firstName: string;
  gender: string;
  heightCm: number | null;
  weightKg: number | null;
  club: string | null;
  school: string | null;
};

export function IdpPlayerForm({ data, profile, submitted }: { data: IdpData; profile: Profile; submitted: boolean }) {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<(FormResult & { at: number }) | null>(null);
  const [pending, start] = useTransition();
  const [snap, setSnap] = useState<Record<string, string>>({});
  const [parents, setParents] = useState({
    f: idpText(data, "father_height"),
    m: idpText(data, "mother_height"),
  });
  const v = (k: string) => idpText(data, k);

  const read = () => {
    const fd = new FormData(ref.current!);
    const o: Record<string, string> = {};
    for (const [k, val] of fd.entries()) o[k] = o[k] ? `${o[k]}, ${val}` : String(val);
    return o;
  };
  const go = (to: number, intent: "save" | "submit" = "save") =>
    start(async () => {
      const fd = new FormData(ref.current!);
      fd.set("intent", intent);
      const res = await savePlayerIdp(fd);
      setResult({ ...res, at: Date.now() });
      if (!res.ok) return;
      if (to !== step) {
        if (to === STEPS.length - 1) setSnap(read());
        setStep(to);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      router.refresh();
    });

  const proj = Number(parents.f) > 0 && Number(parents.m) > 0 ? Math.round(((Number(parents.f) + Number(parents.m)) / 2 + (profile.gender === "F" ? -6.5 : 6.5)) * 10) / 10 : null;
  const input = (name: string, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}, def = v(name)) => (
    <label className="block">
      <span className={T.label}>{label}</span>
      <input name={name} defaultValue={def} maxLength={300} className={T.input} {...extra} />
    </label>
  );
  const area = (name: string, label: React.ReactNode, placeholder = "", rows = 3) => (
    <label className="block">
      <span className={T.label}>{label}</span>
      <textarea name={name} defaultValue={v(name)} rows={rows} maxLength={3000} placeholder={placeholder} className={`${T.input} leading-relaxed`} />
    </label>
  );
  const sec2 = new Set((data.secondary_roles as string[] | undefined) ?? []);
  const missing = [
    ["age_group", "รุ่น"],
    ["club", "สโมสร / ทีมที่สังกัด"],
    ["primary_role", "ตำแหน่งหลัก"],
    ["goal_short", "เป้าหมายระยะสั้น"],
    ["strength1", "จุดแข็งข้อ 1"],
    ["improve1", "จุดที่ต้องพัฒนาข้อ 1"],
  ].filter(([k]) => !(snap[k] ?? "").trim());

  return (
    <form ref={ref} onSubmit={(e) => e.preventDefault()} aria-busy={pending}>
      {/* ขั้นตอน */}
      <ol className="mb-6 flex gap-1.5 overflow-x-auto pb-1">
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1">
            <button
              type="button"
              onClick={() => i !== step && go(i)}
              disabled={pending}
              aria-current={i === step ? "step" : undefined}
              className={`flex w-full min-w-[7.5rem] items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${i === step ? "border-tid-gold-line bg-tid-gold-soft font-semibold text-tid-text" : "border-tid-line bg-tid-card text-tid-muted hover:text-tid-text"}`}
            >
              <span
                className={`${tf} grid h-6 w-6 flex-none place-items-center rounded-full text-xs font-bold ${i < step ? "bg-tid-green text-white" : i === step ? "bg-tid-gold text-tid-on-gold" : "bg-tid-raised text-tid-dim"}`}
              >
                {i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span className="truncate">{s}</span>
            </button>
          </li>
        ))}
      </ol>

      {/* 1 ข้อมูลนักกีฬา */}
      <div hidden={step !== 0} className="space-y-6">
        <section className={`${T.card} p-5`}>
          <h3 className="text-base font-semibold">ข้อมูลในทีม</h3>
          <p className="mt-1 text-sm text-tid-muted">
            ชื่อ วันเกิด และรูปใช้จากโปรไฟล์ — แก้ได้ที่{" "}
            <Link href="/talent-id/me/edit" className="font-semibold text-tid-gold-ink underline underline-offset-2">
              แก้ไขข้อมูลส่วนตัว
            </Link>
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block">
              <span className={T.label}>รุ่น *</span>
              <select name="age_group" defaultValue={v("age_group")} className={T.input}>
                <option value="">— เลือกรุ่น —</option>
                {AGE_GROUPS.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
            {input("club", "สโมสร / ทีมที่สังกัด *", { placeholder: "เช่น บุรีรัมย์ ยูไนเต็ด" }, profile.club ?? "")}
            {input("squad_number", "หมายเลขเสื้อ", {
              type: "number",
              min: 1,
              max: 99,
              inputMode: "numeric",
            })}
            <label className="block sm:col-span-2 lg:col-span-1">
              <span className={T.label}>ตำแหน่งหลัก *</span>
              <select name="primary_role" defaultValue={v("primary_role")} className={T.input}>
                <option value="">— เลือกตำแหน่ง —</option>
                {IDP_ROLES.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            {input("height_cm", "ส่วนสูง (ซม.)", { type: "number", min: 80, max: 230, inputMode: "numeric" }, profile.heightCm ? String(profile.heightCm) : "")}
            {input("weight_kg", "น้ำหนัก (กก.)", { type: "number", min: 15, max: 200, inputMode: "numeric" }, profile.weightKg ? String(profile.weightKg) : "")}
          </div>
          <fieldset className="mt-4">
            <legend className={T.label}>ตำแหน่งรอง (เลือกได้หลายตำแหน่ง)</legend>
            <input type="hidden" name="secondary_roles" value="" />
            <div className="flex flex-wrap gap-1.5">
              {IDP_ROLES.map((r) => (
                <label key={r} className="cursor-pointer">
                  <input type="checkbox" name="secondary_roles" value={r} defaultChecked={sec2.has(r)} className="peer sr-only" />
                  <span className="inline-flex min-h-9 items-center rounded-full border border-tid-line-strong px-3 text-sm text-tid-text-3 transition-colors peer-checked:border-tid-gold-line peer-checked:bg-tid-gold-soft peer-checked:font-semibold peer-checked:text-tid-text peer-focus-visible:ring-2 peer-focus-visible:ring-tid-gold-ink">
                    {r}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        <section className={`${T.card} p-5`}>
          <h3 className="text-base font-semibold">ประวัติและครอบครัว</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {input("education", "การศึกษา (ชั้น / โรงเรียน)", { placeholder: "เช่น ม.3 โรงเรียน…" }, v("education") || profile.school || "")}
            {input("mentor", "โค้ช / ผู้ดูแล", { placeholder: "ชื่อโค้ชของคุณ" })}
            {input("last_club", "สโมสรก่อนหน้า", {
              placeholder: "เช่น อคาเดมีเดิม หรือทีมโรงเรียน",
            })}
            {input("joined_year", "ปีที่เข้าทีมชาติ / แคมป์ครั้งแรก", {
              placeholder: "เช่น 2025",
            })}
            {input("international_caps", "จำนวนนัดที่ลงเล่นให้ทีมชาติ", {
              type: "number",
              min: 0,
              inputMode: "numeric",
              placeholder: "0",
            })}
            {input("parents_siblings", "พ่อแม่ / พี่น้อง (ไม่บังคับ)", {
              placeholder: "เช่น พ่อ แม่ น้องสาว 1 คน",
            })}
            {input("father_height", "ส่วนสูงพ่อ (ซม.)", {
              type: "number",
              min: 100,
              max: 230,
              step: 0.1,
              inputMode: "decimal",
              onChange: (e) => {
                const val = e.currentTarget.value;
                setParents((s) => ({ ...s, f: val }));
              },
            })}
            {input("mother_height", "ส่วนสูงแม่ (ซม.)", {
              type: "number",
              min: 100,
              max: 230,
              step: 0.1,
              inputMode: "decimal",
              onChange: (e) => {
                const val = e.currentTarget.value;
                setParents((s) => ({ ...s, m: val }));
              },
            })}
          </div>
          {proj && (
            <p className="mt-3 rounded-lg bg-tid-raised px-3 py-2 text-sm text-tid-text-2">
              ส่วนสูงเมื่อโตเต็มที่โดยประมาณ <b className={tf}>~{proj} ซม.</b> <span className="text-tid-muted">(คิดจากส่วนสูงพ่อแม่)</span>
            </p>
          )}
          <div className="mt-4 grid gap-4">
            {area("football_achievements", "ผลงานและรางวัล", "เช่น ชนะเลิศรายการ… ปี 2025 · ดาวซัลโว 8 ประตู")}
            {area("injury_history", "ประวัติการบาดเจ็บ (ไม่มี พิมพ์ว่า ไม่มี)", "เช่น เอ็นข้อเท้าขวาอักเสบ พัก 3 สัปดาห์ ปี 2025", 2)}
          </div>
        </section>
      </div>

      {/* 2 รู้จักตัวเอง */}
      <section hidden={step !== 1} className={`${T.card} space-y-5 p-5`}>
        <p className="rounded-lg bg-tid-raised px-4 py-3 text-sm leading-relaxed text-tid-text-2">ตอบจากใจและเป็นตัวเอง ไม่มีคำตอบผิดหรือถูก โค้ชอยากรู้จักตัวตน ความฝัน และแรงบันดาลใจของคุณ</p>
        {ABOUT_QUESTIONS.map((a, i) =>
          area(
            a.key,
            <>
              <b className="text-sm text-tid-text">
                {i + 1}. {a.q}
              </b>
              <span className="mt-0.5 block">{a.hint}</span>
            </>,
            "",
            i === 0 ? 4 : 3,
          ),
        )}
      </section>

      {/* 3 เป้าหมาย */}
      <section hidden={step !== 2} className={`${T.card} p-5`}>
        <p className="rounded-lg bg-tid-raised px-4 py-3 text-sm leading-relaxed text-tid-text-2">เป้าหมายที่ดีควรชัดเจน วัดผลได้ ท้าทายแต่ทำได้จริง</p>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          {area("goal_short", <b className="text-sm text-tid-text">เป้าหมายระยะสั้น · ภายใน 3–6 เดือน *</b>, "เช่น ตัดสินใจในแดนบุกให้เร็วขึ้น · เพิ่มความเร็ว 10 เมตร", 6)}
          {area("goal_long", <b className="text-sm text-tid-text">เป้าหมายระยะยาว · 1 ปีขึ้นไป</b>, "เช่น ติดทีมชาติชุดใหญ่ · ไปเล่นต่างประเทศ", 6)}
        </div>
      </section>

      {/* 4 ประเมินตนเอง */}
      <div hidden={step !== 3} className="space-y-6">
        <section className={`${T.card} p-5`}>
          <h3 className="text-base font-semibold">จุดแข็งและจุดที่ต้องพัฒนา</h3>
          <p className="mt-1 text-sm text-tid-muted">บอก 3 สิ่งที่ทำได้ดี และ 3 สิ่งที่อยากพัฒนา</p>
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <p className="text-sm font-semibold text-tid-green">สิ่งที่ฉันทำได้ดี</p>
              {[1, 2, 3].map((n) =>
                input(`strength${n}`, `จุดแข็ง ${n}${n === 1 ? " *" : ""}`, {
                  placeholder: ["เช่น ความเร็วระเบิด", "เช่น คุมบอลในที่แคบ", "เช่น ทัศนคติและความขยัน"][n - 1],
                }),
              )}
            </div>
            <div className="space-y-3">
              <p className="text-sm font-semibold text-tid-red">สิ่งที่ต้องพัฒนาเพิ่ม</p>
              {[1, 2, 3].map((n) =>
                input(`improve${n}`, `จุดที่ต้องพัฒนา ${n}${n === 1 ? " *" : ""}`, {
                  placeholder: ["เช่น ตัดสินใจภายใต้แรงกดดัน", "เช่น ความแข็งแรงของกล้ามเนื้อ", "เช่น ความแม่นในการยิง"][n - 1],
                }),
              )}
            </div>
          </div>
        </section>
        <section className={`${T.card} p-5`}>
          <h3 className="text-base font-semibold">อยากพัฒนาอะไรใน 4 ด้าน</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {PILLARS.map((p) =>
              input(`dev_${p.key}`, `ด้าน${p.label}`, {
                placeholder: {
                  technical: "เช่น ยิงด้วยเท้าที่ไม่ถนัด ส่งบอลยาว",
                  tactical: "เช่น อ่านเกมรับ การวิ่งหาพื้นที่",
                  physical: "เช่น ความแข็งแรงของขา ความอึด",
                  mental: "เช่น ความมั่นใจเมื่อถูกกดดัน สมาธิ",
                }[p.key],
              }),
            )}
          </div>
        </section>
        <section className={`${T.card} p-5`}>
          <h3 className="text-base font-semibold">KEEP / START / STOP — มุมมองของฉันในสนาม</h3>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-tid-muted">
            {KSS_COLS.map((c) => (
              <span key={c.key}>
                <b className={`${tf} ${c.key === "keep" ? "text-tid-green" : c.key === "start" ? "text-tid-gold-ink" : "text-tid-red"}`}>{c.label}</b> {c.desc}
              </span>
            ))}
          </div>
          <div className="mt-4 space-y-4">
            {KSS_AREAS.map((a) => (
              <div key={a.key} className="rounded-xl border border-tid-line p-4">
                <p className="font-semibold">{a.title}</p>
                <p className="text-xs text-tid-muted">{a.sub}</p>
                <div className="mt-3 grid gap-3 md:grid-cols-3">
                  {KSS_COLS.map((c) => (
                    <label key={c.key} className="block">
                      <span className={`${tf} mb-1 block text-xs font-bold ${c.key === "keep" ? "text-tid-green" : c.key === "start" ? "text-tid-gold-ink" : "text-tid-red"}`}>{c.label}</span>
                      <textarea name={`${a.key}_${c.key}`} defaultValue={v(`${a.key}_${c.key}`)} rows={3} maxLength={3000} className={`${T.input} leading-relaxed`} />
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 5 ตรวจและส่ง */}
      <section hidden={step !== 4} className={`${T.card} p-5`}>
        <h3 className="text-base font-semibold">ตรวจคำตอบก่อนส่งให้โค้ช</h3>
        {missing.length ? (
          <p className="mt-3 flex items-start gap-2 rounded-lg bg-tid-red-soft px-4 py-3 text-sm text-tid-red">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-none" /> ยังขาด: {missing.map(([, l]) => l).join(" · ")}
          </p>
        ) : (
          <p className="mt-3 flex items-center gap-2 rounded-lg bg-tid-green-soft px-4 py-3 text-sm text-tid-green">
            <Check className="h-4 w-4" /> ช่องที่ต้องกรอกครบแล้ว
          </p>
        )}
        <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          {[
            ["รุ่น · ตำแหน่ง", [snap.age_group, snap.primary_role].filter(Boolean).join(" · ")],
            ["สโมสร", snap.club],
            ["เป้าหมายระยะสั้น", snap.goal_short],
            ["เป้าหมายระยะยาว", snap.goal_long],
            ["จุดแข็ง", [snap.strength1, snap.strength2, snap.strength3].filter(Boolean).join(" · ")],
            ["จุดที่ต้องพัฒนา", [snap.improve1, snap.improve2, snap.improve3].filter(Boolean).join(" · ")],
          ].map(([k, val]) => (
            <div key={k} className="border-b border-tid-line-soft pb-2">
              <dt className="text-xs text-tid-muted">{k}</dt>
              <dd className="mt-0.5 whitespace-pre-line">{val || "—"}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-tid-muted">
          ส่งแล้วยังแก้ได้จนกว่าโค้ชจะตรวจ · ดูหน้าตาเอกสารก่อนได้ที่{" "}
          <Link href="/talent-id/me/idp/print" className="inline-flex items-center gap-1 font-semibold text-tid-gold-ink underline underline-offset-2">
            <FileDown className="h-3.5 w-3.5" /> ดูเอกสาร / บันทึกเป็น PDF
          </Link>
        </p>
      </section>

      {/* ปุ่ม */}
      <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+4.5rem)] z-10 mt-6 flex flex-wrap items-center gap-2 rounded-xl border border-tid-line bg-tid-card/95 p-3 backdrop-blur lg:bottom-4">
        {step > 0 && (
          <button type="button" onClick={() => go(step - 1)} disabled={pending} className={T.btn2}>
            <ArrowLeft className="h-4 w-4" /> ย้อนกลับ
          </button>
        )}
        <button type="button" onClick={() => go(step)} disabled={pending} className={T.btn2}>
          บันทึกร่าง
        </button>
        <span className="flex-1" />
        {step < STEPS.length - 1 ? (
          <button type="button" onClick={() => go(step + 1)} disabled={pending} className={T.btn}>
            ถัดไป · {STEPS[step + 1]} <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button type="button" onClick={() => go(step, "submit")} disabled={pending} className={T.btn}>
            <Send className="h-4 w-4" /> {submitted ? "ส่งให้โค้ชอีกครั้ง" : "ส่งให้โค้ช"}
          </button>
        )}
        {(pending || result) && (
          <p role={result && !result.ok ? "alert" : "status"} className={`basis-full text-xs font-medium ${pending ? "text-tid-muted" : result?.ok ? "text-tid-green" : "text-tid-red"}`}>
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
