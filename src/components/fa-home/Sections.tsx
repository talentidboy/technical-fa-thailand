"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, Megaphone, Send } from "lucide-react";
import { display, mono as condensed } from "@/components/typefaces/editorial";
import { COMMITTEE, CONTACT, DEPARTMENTS, DIRECTORY, NEWS_CATEGORIES } from "@/lib/fa-home";
import type { NewsItem } from "@/lib/news";

const h = display.className;
const c = condensed.className;

// ===== หน้าข่าวสาร: กรองตามหมวด (แท็กของข่าวในระบบ) =====
export function NewsHub({ items }: { items: NewsItem[] }) {
  const [cat, setCat] = useState<string | null>(null);
  const shown = cat ? items.filter((n) => (n.tag ?? "").trim().toLowerCase() === cat.toLowerCase()) : items;
  return (
    <>
      <div role="tablist" aria-label="หมวดข่าว" className="-mx-1 flex gap-1.5 overflow-x-auto pb-1">
        {[null, ...NEWS_CATEGORIES].map((k) => (
          <button
            key={k ?? "all"}
            type="button"
            role="tab"
            aria-selected={cat === k}
            onClick={() => setCat(k)}
            className={`flex-none rounded-full px-4 py-2 text-sm font-semibold transition-colors ${cat === k ? "bg-[#17130E] text-white" : "text-slate-600 ring-1 ring-slate-200 hover:ring-[#17130E]"}`}
          >
            {k ?? "ทั้งหมด"}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <div className="mt-8 flex items-center gap-3 border-2 border-dashed border-slate-200 px-6 py-10 text-sm text-slate-500">
          <Megaphone className="h-5 w-5 flex-none text-slate-300" />
          ยังไม่มีข่าวในหมวด {cat}
        </div>
      ) : (
        <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((n) => (
            <Link key={n.id} href={`/news/${n.id}`} className="group flex flex-col">
              <div className="relative aspect-16/10 overflow-hidden bg-[#14213D]">
                {n.imageUrl ? (
                  <Image src={n.imageUrl} alt="" fill sizes="(min-width: 1024px) 26rem, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                ) : (
                  <span className={`${c} absolute bottom-3 left-4 text-5xl font-extrabold uppercase text-white/15`}>FA Thailand</span>
                )}
              </div>
              <p className="mt-4 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
                {n.tag && <span className="bg-[#D9342B] px-2 py-0.5 text-white">{n.tag}</span>}
                {n.date}
              </p>
              <h3 className={`${h} mt-2 line-clamp-2 text-xl font-semibold leading-snug group-hover:underline group-hover:underline-offset-4`}>{n.title}</h3>
              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500">{n.excerpt}</p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

// ===== 03 การแข่งขัน · ทีมชาติ · การอบรม · ใบอนุญาต (แท็บ) =====
// เปิดแท็บตาม ?tab= ได้ (ลิงก์จากช่องค้นหา / แชร์ต่อ) · กดแท็บแล้วที่อยู่เปลี่ยนตาม
export function DirectoryTabs({ initial }: { initial?: string }) {
  const [key, setKeyState] = useState(DIRECTORY.some((t) => t.key === initial) ? initial! : DIRECTORY[0].key);
  const setKey = (k: string) => {
    setKeyState(k);
    window.history.replaceState(null, "", `?tab=${k}`);
  };
  const tab = DIRECTORY.find((t) => t.key === key) ?? DIRECTORY[0];
  return (
    <div className="grid gap-px bg-white/15 lg:grid-cols-[19rem_minmax(0,1fr)]">
      <div role="tablist" aria-label="หมวด" className="flex overflow-x-auto bg-[#17130E] lg:flex-col">
        {DIRECTORY.map((t, i) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={t.key === key}
            onClick={() => setKey(t.key)}
            className={`flex flex-none items-center gap-4 border-b-2 px-5 py-4 text-left transition-colors lg:border-b-0 lg:border-l-4 ${t.key === key ? "border-[#D9342B] bg-white/5 text-white" : "border-transparent text-white/55 hover:text-white"}`}
          >
            <span className={`${c} text-2xl font-extrabold`}>{String(i + 1).padStart(2, "0")}</span>
            <span className="whitespace-nowrap font-semibold">{t.label}</span>
          </button>
        ))}
      </div>
      <div role="tabpanel" className="bg-[#17130E] p-6 sm:p-8">
        <p className={`${c} text-sm font-bold uppercase tracking-[0.2em] text-[#D9342B]`}>{tab.eyebrow}</p>
        <h3 className={`${h} mt-1 text-2xl font-bold sm:text-3xl`}>{tab.title}</h3>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/60">{tab.desc}</p>
        <ul className="mt-6 divide-y divide-white/10 border-y border-white/10">
          {tab.rows.map((r) => {
            const body = (
              <>
                <span className="min-w-0">
                  <span className="block font-semibold">{r.title}</span>
                  <span className="mt-0.5 block text-sm text-white/55">{r.sub}</span>
                </span>
                <span className="flex flex-none items-center gap-3">
                  <span className={`px-2 py-0.5 text-xs font-semibold ${r.href ? "bg-white text-[#17130E]" : "bg-white/10 text-white/60"}`}>{r.badge}</span>
                  {r.href && (r.external ? <ArrowUpRight className="h-5 w-5" /> : <ArrowRight className="h-5 w-5" />)}
                </span>
              </>
            );
            const cls = "flex items-center justify-between gap-4 py-4";
            return (
              <li key={r.title}>
                {!r.href ? (
                  <div className={`${cls} text-white/75`}>{body}</div>
                ) : r.external ? (
                  <a href={r.href} target="_blank" rel="noopener noreferrer" className={`${cls} group hover:text-[#FFC9A8]`}>
                    {body}
                  </a>
                ) : (
                  <Link href={r.href} className={`${cls} group hover:text-[#FFC9A8]`}>
                    {body}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

// ===== 06 คณะกรรมการ / ฝ่ายงาน (แท็บ) =====
export function BoardTabs() {
  const [tab, setTab] = useState<"committee" | "departments">("committee");
  return (
    <div>
      <div role="tablist" aria-label="คณะกรรมการและฝ่ายงาน" className="flex gap-6 border-b-2 border-[#17130E]">
        {[
          { k: "committee" as const, th: "คณะกรรมการ", en: "Board" },
          { k: "departments" as const, th: "ฝ่ายงาน", en: "Departments" },
        ].map((t) => (
          <button
            key={t.k}
            type="button"
            role="tab"
            aria-selected={tab === t.k}
            onClick={() => setTab(t.k)}
            className={`-mb-0.5 border-b-4 pb-3 text-left ${tab === t.k ? "border-[#D9342B] text-[#17130E]" : "border-transparent text-slate-400 hover:text-slate-700"}`}
          >
            <span className={`${h} block text-xl font-bold`}>{t.th}</span>
            <span className={`${c} block text-xs font-bold uppercase tracking-[0.18em]`}>{t.en}</span>
          </button>
        ))}
      </div>
      {tab === "committee" ? (
        <ul className="grid gap-px bg-slate-200 sm:grid-cols-2">
          {COMMITTEE.map((p, i) => (
            <li key={p.name} className="bg-white p-6">
              <span className={`${c} text-3xl font-extrabold text-[#14213D]`}>{String(i + 1).padStart(2, "0")}</span>
              <p className={`${h} mt-2 text-xl font-bold`}>{p.name}</p>
              <p className="text-sm font-semibold text-[#D9342B]">{p.role}</p>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{p.bio}</p>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="divide-y divide-slate-200">
          {DEPARTMENTS.map((d) => {
            const inner = (
              <>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-baseline gap-x-3">
                    <span className={`${h} text-lg font-bold`}>{d.name}</span>
                    <span className={`${c} text-xs font-bold uppercase tracking-[0.18em] text-slate-400`}>{d.en}</span>
                  </span>
                  <span className="mt-1 block text-sm text-slate-600">{d.desc}</span>
                </span>
                {d.href && <ArrowRight className="h-5 w-5 flex-none" />}
              </>
            );
            return (
              <li key={d.name}>
                {d.href ? (
                  <Link href={d.href} className="flex items-center justify-between gap-4 py-5 hover:text-[#D9342B]">
                    {inner}
                  </Link>
                ) : (
                  <div className="flex items-center justify-between gap-4 py-5">{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ===== 09 แบบฟอร์มติดต่อ — ยังไม่มีระบบรับข้อความ: เปิดโปรแกรมอีเมลของผู้ส่งพร้อมข้อความที่กรอก ส่งถึงอีเมลสมาคมฯ =====
const TOPICS = ["สอบถามข้อมูลทั่วไป", "แคมเปญชุดแข่งขัน (Jersey Campaign)", "การอบรมและใบอนุญาตสโมสร", "ติดต่อฝ่ายประชาสัมพันธ์"];

export function ContactForm() {
  const [sent, setSent] = useState(false);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const subject = `[${f.get("topic")}] ${f.get("name")}`;
        const body = `${f.get("message")}\n\n— ${f.get("name")} (${f.get("email")})`;
        window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        setSent(true);
      }}
      className="rounded-[22px] bg-white p-6 ring-1 ring-[#17130E]/10 sm:p-8"
    >
      <p className={`${c} text-xs font-bold uppercase tracking-[0.2em] text-[#D9342B]`}>Online form</p>
      <p className={`${h} text-2xl font-bold`}>แบบฟอร์มติดต่อ</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Field label="ชื่อ – นามสกุล" name="name" required />
        <Field label="อีเมล" name="email" type="email" required />
      </div>
      <label className="mt-4 block">
        <span className="text-sm font-semibold">หัวข้อที่ติดต่อ</span>
        <select name="topic" className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-[#17130E]">
          {TOPICS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <label className="mt-4 block">
        <span className="text-sm font-semibold">
          ข้อความ <span className="text-[#D9342B]">*</span>
        </span>
        <textarea name="message" required rows={5} className="mt-1.5 w-full resize-y rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#17130E]" />
      </label>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button type="submit" className="inline-flex h-11 items-center gap-2 rounded-full bg-[#17130E] px-6 text-sm font-semibold text-white hover:bg-[#D9342B]">
          ส่งข้อความ <Send className="h-4 w-4" />
        </button>
        <p className="text-xs text-slate-500">{sent ? "เปิดโปรแกรมอีเมลแล้ว — กดส่งในโปรแกรมอีเมลของคุณ" : `ข้อความจะถูกส่งผ่านอีเมลถึง ${CONTACT.email}`}</p>
      </div>
    </form>
  );
}

function Field({ label, name, type = "text", required }: { label: string; name: string; type?: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold">
        {label} {required && <span className="text-[#D9342B]">*</span>}
      </span>
      <input name={name} type={type} required={required} className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#17130E]" />
    </label>
  );
}
