"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { saveMyMental } from "@/app/talent-id/test-actions";
import { OPTIONS, QUESTIONS } from "@/lib/talent-id/mental";
import { Card, T, tf } from "./TidUi";

// แบบทดสอบความกดดัน 28 ข้อ ทีละข้อ: กดคำตอบ → ไปข้อถัดไปเอง · ย้อนแก้ได้ · ครบแล้วกดดูผลและบันทึก
export function MentalQuiz() {
  const router = useRouter();
  const [at, setAt] = useState(-1); // -1 = หน้าเริ่ม · 28 = ตอบครบ
  const [answers, setAnswers] = useState<(number | null)[]>(() => QUESTIONS.map(() => null));
  const [error, setError] = useState("");
  const [saving, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const heading = useRef<HTMLHeadingElement>(null);
  const total = QUESTIONS.length;
  const filled = answers.filter((a) => a != null).length;

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (at >= 0) heading.current?.focus({ preventScroll: true });
  }, [at]);

  const move = (to: number) => {
    clearTimeout(timer.current);
    setAt(to);
  };
  const pick = (v: number) => {
    setAnswers((a) => a.map((x, i) => (i === at ? v : x)));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAt(at + 1), 250);
  };
  const save = () =>
    start(async () => {
      setError("");
      try {
        const res = await saveMyMental(answers as number[]);
        if (res.ok) router.push(`/talent-id/me/mental/${res.id}`);
        else setError(res.error);
      } catch {
        setError("บันทึกไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วกดอีกครั้ง คำตอบยังอยู่ครบ");
      }
    });

  if (at < 0)
    return (
      <Card title="ก่อนเริ่มทำ">
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-tid-text-2">
          <li>28 ข้อ ใช้เวลาประมาณ 3–5 นาที</li>
          <li>เลือกว่าเรื่องในแต่ละข้อเกิดขึ้นกับคุณบ่อยแค่ไหน ทั้งตอนซ้อมและตอนแข่ง</li>
          <li>ไม่มีคำตอบถูกหรือผิด ตอบตามที่เป็นจริงจะได้คำแนะนำที่ตรงกับตัวเอง</li>
          <li>ผลจะแสดงในโปรไฟล์ของคุณ คุณและเจ้าหน้าที่ Talent ID เห็นได้</li>
        </ul>
        <button type="button" onClick={() => move(0)} className={`${T.btn} mt-5 min-h-12 w-full sm:w-auto sm:px-8`}>
          เริ่มทำแบบทดสอบ <ArrowRight className="h-4 w-4" />
        </button>
      </Card>
    );

  const last = at >= total;
  return (
    <section className={`${T.card} mx-auto max-w-2xl p-5 sm:p-8`}>
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold">{last ? "ตอบครบแล้ว" : `ข้อ ${at + 1} จาก ${total}`}</span>
        <span className={`${tf} text-tid-muted`}>{Math.round((filled / total) * 100)}%</span>
      </div>
      <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-tid-raised">
        <div className="h-full rounded-full bg-tid-gold transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${(filled / total) * 100}%` }} />
      </div>
      <h3 ref={heading} tabIndex={-1} className="mt-6 flex min-h-24 items-center text-xl font-semibold leading-relaxed outline-none">
        {last ? "กดปุ่มด้านล่างเพื่อบันทึกและดูผล ถ้าอยากแก้คำตอบ กดย้อนกลับได้" : QUESTIONS[at].text}
      </h3>
      {last ? (
        <button type="button" onClick={save} disabled={saving} className={`${T.btn} mt-4 min-h-14 w-full !text-base`}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} บันทึกและดูผล
        </button>
      ) : (
        <div key={at} role="radiogroup" aria-label={QUESTIONS[at].text} className="mt-4 grid gap-2.5">
          {OPTIONS.map((o, v) => (
            <button
              key={o}
              type="button"
              role="radio"
              aria-checked={answers[at] === v}
              onClick={() => pick(v)}
              className={`min-h-14 rounded-xl px-5 text-left text-base font-medium transition-colors ${answers[at] === v ? "bg-tid-gold text-tid-on-gold" : "bg-tid-raised hover:bg-tid-raised-hover"}`}
            >
              {o}
            </button>
          ))}
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-tid-red">
          {error}
        </p>
      )}
      <div className="mt-5 flex justify-between gap-2">
        <button type="button" onClick={() => move(at - 1)} className={T.btn2}>
          <ArrowLeft className="h-4 w-4" /> ย้อนกลับ
        </button>
        {!last && answers[at] != null && (
          <button type="button" onClick={() => move(at + 1)} className={T.btn2}>
            ข้อถัดไป <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </section>
  );
}
