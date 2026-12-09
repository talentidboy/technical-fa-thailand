"use client";

import { useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import { passMark, store, type Question } from "@/lib/data-centre/catalog";
import { Certificate } from "./Certificate";
import { useLocal, writeLocal } from "./local";
import s from "./dkc.module.css";

// แบบทดสอบท้ายหัวข้อ: ตอบครบแล้วส่ง → เฉลยทีละข้อ วงคะแนนวิ่งขึ้น · ผ่านเกณฑ์ (2 ใน 3) แล้วเปิดเกียรติบัตร
// ผลที่ผ่านจำไว้ในเบราว์เซอร์ กลับมาหน้านี้อีกครั้งยังดาวน์โหลดเกียรติบัตรได้

function ScoreRing({ score, total, pass }: { score: number; total: number; pass: boolean }) {
  const r = 34;
  const len = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 84 84" className="h-24 w-24 flex-none -rotate-90" aria-hidden>
      <circle cx={42} cy={42} r={r} fill="none" stroke="#2d302f" strokeOpacity={0.1} strokeWidth={9} />
      <circle
        cx={42}
        cy={42}
        r={r}
        fill="none"
        stroke={pass ? "#00e7c4" : "#2d302f"}
        strokeWidth={9}
        strokeLinecap="round"
        strokeDasharray={len}
        strokeDashoffset={len * (1 - score / total)}
        className={s.ring}
        style={{ ["--from" as string]: len }}
      />
    </svg>
  );
}

export function QuizBlock({ slug, topic, area, questions }: { slug: string; topic: string; area: string; questions: Question[] }) {
  const passedRaw = useLocal(store.passed(slug));
  const passedScore = passedRaw ? Number(passedRaw) : null;
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [graded, setGraded] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  const [warn, setWarn] = useState(false);
  const need = passMark(questions.length);

  function submit() {
    if (answers.some((a) => a === null)) {
      setWarn(true);
      return;
    }
    setWarn(false);
    const score = answers.reduce<number>((n, a, i) => n + (a === questions[i].answer ? 1 : 0), 0);
    setGraded(score);
    if (score >= need && score >= (passedScore ?? 0)) writeLocal(store.passed(slug), String(score));
    // ผ่านแล้วพาไปที่เกียรติบัตรเลย ไม่ต้องหาเอง
    if (score >= need) {
      const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setTimeout(() => {
        document.getElementById("cert-title")?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
        document.getElementById("cert-name")?.focus({ preventScroll: true });
      }, 900);
    }
  }

  function retry() {
    setAnswers(questions.map(() => null));
    setGraded(null);
    setWarn(false);
    setRound((r) => r + 1);
  }

  const certScore = graded !== null && graded >= need ? Math.max(graded, passedScore ?? 0) : passedScore;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-3xl font-bold text-dkc-ink sm:text-4xl">แบบทดสอบ</h2>
        <p className="text-sm text-dkc-ink/65">
          {questions.length} ข้อ · ตอบถูก {need} ข้อขึ้นไปรับเกียรติบัตร
        </p>
      </div>
      {passedScore !== null && graded === null && (
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-dkc-mint px-4 py-1.5 text-sm font-semibold text-dkc-ink">
          <Check className="h-4 w-4" />
          คุณผ่านหัวข้อนี้แล้ว ({passedScore}/{questions.length}) · ดาวน์โหลดเกียรติบัตรได้ด้านล่าง
        </p>
      )}

      <ol key={round} className="mt-6 space-y-5">
        {questions.map((q, i) => {
          const chosen = answers[i];
          return (
            <li key={i} className={`${s.reveal} rounded-[1.25rem] bg-dkc-soft p-5 sm:p-6`} style={{ animationDelay: `${i * 90}ms` }}>
              <fieldset>
                <legend className="flex gap-3 text-lg font-semibold text-dkc-ink">
                  <span className="face-display flex h-8 w-8 flex-none items-center justify-center rounded-full bg-dkc-ink text-sm text-dkc-mint">{i + 1}</span>
                  <span className="pt-0.5">{q.q}</span>
                </legend>
                <div className="mt-4 grid gap-2 sm:pl-11">
                  {q.options.map((o, j) => {
                    const isChosen = chosen === j;
                    const isRight = graded !== null && j === q.answer;
                    const isWrong = graded !== null && isChosen && j !== q.answer;
                    return (
                      <label
                        key={j}
                        className={`${s.option} ${isWrong ? s.wrong : ""} ${isRight ? s.right : ""} flex cursor-pointer items-center gap-3 rounded-xl border-2 bg-white px-4 py-3 text-base ${
                          isRight ? "border-dkc-mint bg-dkc-mint! font-semibold" : isWrong ? "border-[#d64545]" : isChosen ? "border-dkc-ink" : "border-transparent hover:border-dkc-ink/25"
                        } ${graded !== null ? "cursor-default" : ""}`}
                      >
                        <input
                          type="radio"
                          name={`q${i}`}
                          value={j}
                          checked={isChosen}
                          disabled={graded !== null}
                          onChange={() => setAnswers((a) => a.map((v, k) => (k === i ? j : v)))}
                          className="h-4 w-4 flex-none accent-[#2d302f]"
                        />
                        <span className="flex-1">{o}</span>
                        {isRight && <Check className="h-5 w-5 flex-none" />}
                        {isWrong && <X className="h-5 w-5 flex-none text-[#d64545]" />}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </li>
          );
        })}
      </ol>

      {warn && <p className="mt-4 text-sm font-semibold text-[#b42318]">กรุณาตอบให้ครบทุกข้อ</p>}

      {graded === null ? (
        <button type="button" onClick={submit} className={`${s.cta} mt-6 inline-flex h-12 items-center rounded-xl bg-dkc-ink px-8 font-semibold text-white`}>
          ส่งคำตอบ
        </button>
      ) : (
        <div className={`${s.reveal} mt-6 flex flex-wrap items-center gap-5 rounded-[1.25rem] border-2 border-dkc-ink/10 p-5`} aria-live="polite">
          <ScoreRing score={graded} total={questions.length} pass={graded >= need} />
          <div className="min-w-0 flex-1">
            <p className="face-display text-4xl font-bold text-dkc-ink">
              {graded}/{questions.length}
            </p>
            <p className="mt-1 text-dkc-ink/75">{graded >= need ? "ผ่านเกณฑ์! รับเกียรติบัตรได้ด้านล่าง" : `ยังไม่ผ่านเกณฑ์ (ต้องได้ ${need} ข้อ) ลองทบทวนแล้วทำใหม่อีกครั้ง`}</p>
          </div>
          <button type="button" onClick={retry} className="inline-flex h-11 items-center gap-2 rounded-xl border-2 border-dkc-ink/20 px-5 font-semibold text-dkc-ink hover:border-dkc-ink">
            <RotateCcw className="h-4 w-4" />
            ทำใหม่
          </button>
        </div>
      )}

      {certScore !== null && <Certificate slug={slug} topic={topic} area={area} score={certScore} total={questions.length} />}
    </div>
  );
}
