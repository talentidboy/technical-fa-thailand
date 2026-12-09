"use client";

import Link from "next/link";
import { ArrowRight, Check, Lock } from "lucide-react";
import { store } from "@/lib/data-centre/catalog";
import { parseList, useLocal, useLocalMany } from "./local";
import s from "./dkc.module.css";

// ความคืบหน้าของผู้เรียน (จากเบราว์เซอร์นี้) ที่แสดงตามจุดต่างๆ ให้รู้ว่าเรียนถึงไหนแล้ว ทำอะไรต่อ

/** ป้าย "ผ่านแล้ว" บนการ์ดหัวข้อ · หัวข้อที่แยกเป็นหลักสูตร (Coach Education) ดูจากหลักสูตรในหัวข้อนั้น */
export function TopicStatus({ slugs }: { slugs: string[] }) {
  const passed = useLocalMany(slugs.map(store.passed)).some(Boolean);
  if (!passed) return null;
  return (
    <span className="inline-flex flex-none items-center gap-1 rounded-full bg-dkc-mint px-2.5 py-1 text-xs font-bold text-dkc-ink">
      <Check className="h-3.5 w-3.5" />
      ผ่านแล้ว
    </span>
  );
}

export type ResumeItem = { slug: string; href: string; name: string; th: string; lessons?: number };

/** "เรียนต่อจากที่ค้างไว้" — แสดงเฉพาะเมื่อเคยเริ่มเรียนในเบราว์เซอร์นี้ */
export function ResumeStrip({ items }: { items: ResumeItem[] }) {
  const values = useLocalMany(items.flatMap((it) => [store.passed(it.slug), store.watched(it.slug)]));
  const rows = items
    .map((it, n) => {
      const passed = values[n * 2];
      const watched = Math.min(parseList(values[n * 2 + 1]).length, it.lessons ?? 0);
      if (passed) return { ...it, state: "passed" as const, note: "ผ่านแล้ว · ดาวน์โหลดเกียรติบัตรได้", cta: "เปิดเกียรติบัตร" };
      if (watched > 0) return { ...it, state: "doing" as const, note: `ดูแล้ว ${watched}/${it.lessons} คลิป`, cta: "เรียนต่อ", ratio: watched / (it.lessons ?? 1) };
      return null;
    })
    .filter((r) => r !== null)
    .sort((a, b) => (a.state === b.state ? 0 : a.state === "doing" ? -1 : 1))
    .slice(0, 4);
  if (rows.length === 0) return null;

  return (
    <section aria-labelledby="resume-title" className={`${s.reveal} mt-12`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="resume-title" className="text-2xl font-bold normal-case">
          เรียนต่อจากที่ค้างไว้
        </h2>
        <p className="text-sm text-dkc-ink/55">บันทึกไว้ในเบราว์เซอร์นี้</p>
      </div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {rows.map((r) => (
          <li key={r.slug}>
            <Link href={r.href} className={`${s.story} group flex h-full flex-col rounded-2xl p-5 transition-colors ${r.state === "doing" ? "bg-dkc-ink text-white hover:bg-black" : "bg-dkc-soft text-dkc-ink hover:bg-dkc-mint/40"}`}>
              <span className="face-display text-lg font-bold uppercase leading-tight">{r.name}</span>
              <span className={`text-sm ${r.state === "doing" ? "text-white/70" : "text-dkc-ink/70"}`}>{r.th}</span>
              <span className={`mt-3 text-sm font-semibold ${r.state === "doing" ? "text-dkc-mint" : "text-dkc-deep"}`}>{r.note}</span>
              {r.state === "doing" && (
                <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white/15">
                  <span className={`${s.fill} block h-full rounded-full bg-dkc-mint`} style={{ width: `${(r.ratio ?? 0) * 100}%` }} />
                </span>
              )}
              <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold">
                {r.cta}
                <ArrowRight className={`${s.nudge} h-4 w-4`} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

type Step = { title: string; note: string; state: "done" | "now" | "wait" | "locked" };

/** แถบขั้นตอนบนหน้าหัวข้อ: ดูคลิป → ทำแบบทดสอบ → รับเกียรติบัตร พร้อมสถานะของผู้เรียน */
export function TopicSteps({ slug, mode, lessons = 0 }: { slug: string; mode: "course" | "video" | "novideo"; lessons?: number }) {
  const passed = !!useLocal(store.passed(slug));
  const watched = Math.min(parseList(useLocal(store.watched(slug))).length, lessons);
  const allWatched = mode !== "course" || watched >= lessons;

  const steps: Step[] = [
    mode === "course"
      ? { title: "ดูคลิปให้ครบ", note: `ดูแล้ว ${watched}/${lessons} คลิป`, state: allWatched ? "done" : "now" }
      : mode === "video"
        ? { title: "ดูคลิป", note: "คลิปอยู่ด้านล่าง", state: passed ? "done" : "now" }
        : { title: "ดูคลิป", note: "คลิปหัวข้อนี้เร็วๆ นี้ ข้ามไปทำแบบทดสอบได้", state: "wait" },
    { title: "ทำแบบทดสอบ", note: passed ? "ผ่านแล้ว" : allWatched ? "ตอบถูก 2 ใน 3 ข้อขึ้นไป" : "ปลดล็อกเมื่อดูคลิปครบ", state: passed ? "done" : allWatched ? (mode === "course" || mode === "novideo" ? "now" : "wait") : "locked" },
    { title: "รับเกียรติบัตร", note: passed ? "พิมพ์ชื่อแล้วดาวน์โหลดได้" : "เปิดให้เมื่อผ่านแบบทดสอบ", state: passed ? "now" : "locked" },
  ];

  return (
    <ol className="grid gap-2 sm:grid-cols-3 sm:gap-0" aria-label="ขั้นตอนการเรียน">
      {steps.map((st, i) => (
        <li
          key={st.title}
          aria-current={st.state === "now" ? "step" : undefined}
          className={`${s.up} flex items-start gap-3 rounded-2xl px-4 py-3.5 sm:rounded-none ${i === 0 ? "sm:rounded-l-2xl" : ""} ${i === 2 ? "sm:rounded-r-2xl" : ""} ${
            st.state === "now" ? "bg-dkc-ink text-white" : st.state === "done" ? "bg-dkc-mint text-dkc-ink" : "bg-dkc-soft text-dkc-ink"
          }`}
          style={{ animationDelay: `${0.5 + i * 0.08}s` }}
        >
          <span
            className={`face-display flex h-8 w-8 flex-none items-center justify-center rounded-full text-sm font-bold ${
              st.state === "now" ? "bg-dkc-mint text-dkc-ink" : st.state === "done" ? "bg-dkc-ink text-dkc-mint" : "bg-white text-dkc-ink/60"
            }`}
          >
            {st.state === "done" ? <Check className="h-4 w-4" /> : st.state === "locked" ? <Lock className="h-3.5 w-3.5" /> : i + 1}
          </span>
          <span className="min-w-0">
            <span className="block font-bold leading-tight">{st.title}</span>
            <span className={`mt-0.5 block text-sm ${st.state === "now" ? "text-white/70" : "text-dkc-ink/65"}`}>{st.note}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
