"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { display } from "@/components/typefaces/federation";
import type { CsFixture } from "@/lib/changsuek";
import { FixtureRow } from "./CsUi";
import fx from "./cs.module.css";

// ตัวเลือกดูโปรแกรม/ผล และข่าวของช้างศึก (ฝั่งเบราว์เซอร์): สลับมุมมอง กรองทีม แบ่งตามเดือน — เม็ดเลือกเลื่อนตาม เนื้อหาเข้ามาใหม่ทุกครั้งที่เปลี่ยน
const h = display.className;

function Pills({ options, value, onChange, label }: { options: { key: string; label: string; count?: number }[]; value: string; onChange: (k: string) => void; label: string }) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const pill = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const b = refs.current[value];
    if (!b || !pill.current) return;
    pill.current.style.transform = `translateX(${b.offsetLeft}px)`;
    pill.current.style.width = `${b.offsetWidth}px`;
  }, [value, options.length]);
  return (
    <div role="tablist" aria-label={label} className="relative inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-white/5 p-1 ring-1 ring-white/10 [scrollbar-width:none]">
      <span ref={pill} aria-hidden className={`absolute bottom-1 left-0 top-1 rounded-full bg-[#D21F3C] transition-[transform,width] duration-300 ${fx.ease}`} />
      {options.map((o) => (
        <button
          key={o.key}
          ref={(el) => {
            refs.current[o.key] = el;
          }}
          type="button"
          role="tab"
          aria-selected={o.key === value}
          onClick={() => onChange(o.key)}
          className={`relative flex min-h-10 flex-none items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors duration-150 ${o.key === value ? "text-white" : "text-white/55 hover:text-white"}`}
        >
          {o.label}
          {o.count != null && <span className={`rounded-full px-1.5 text-[11px] ${o.key === value ? "bg-white/20" : "bg-white/10"}`}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

const monthKey = (iso: string | null) => (iso ? iso.slice(0, 7) : "tbd");
const monthLabel = (k: string) => (k === "tbd" ? "รอกำหนดวัน" : new Date(`${k}-01T12:00:00+07:00`).toLocaleDateString("th-TH", { month: "long", year: "numeric" }));

export function MatchesBrowser({ items, today }: { items: { slug: string; team: string; f: CsFixture }[]; today: string }) {
  const [mode, setMode] = useState<"next" | "results">("results");
  const [team, setTeam] = useState("all");
  const teams = useMemo(() => {
    const m = new Map<string, { key: string; label: string; count: number }>();
    for (const it of items) {
      const e = m.get(it.slug) ?? { key: it.slug, label: it.team, count: 0 };
      e.count++;
      m.set(it.slug, e);
    }
    return [{ key: "all", label: "ทุกทีม", count: items.length }, ...m.values()];
  }, [items]);
  const isNext = (f: CsFixture) => !f.score && (!f.date || f.date >= today);
  const list = items
    .filter((it) => (team === "all" || it.slug === team) && (mode === "next" ? isNext(it.f) : !!it.f.score))
    .sort((a, b) => (mode === "next" ? (a.f.date ?? "9999").localeCompare(b.f.date ?? "9999") : (b.f.date ?? "").localeCompare(a.f.date ?? "")));
  const groups: [string, typeof list][] = [];
  for (const it of list) {
    const k = monthKey(it.f.date);
    const g = groups.find((x) => x[0] === k);
    if (g) g[1].push(it);
    else groups.push([k, [it]]);
  }
  const res = list.filter((it) => it.f.result);
  const w = res.filter((it) => it.f.result === "W").length;
  const d = res.filter((it) => it.f.result === "D").length;
  const l = res.filter((it) => it.f.result === "L").length;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <Pills
          label="มุมมอง"
          value={mode}
          onChange={(k) => setMode(k as "next" | "results")}
          options={[
            { key: "results", label: "ผลการแข่งขัน", count: items.filter((it) => it.f.score && (team === "all" || it.slug === team)).length },
            { key: "next", label: "โปรแกรม", count: items.filter((it) => isNext(it.f) && (team === "all" || it.slug === team)).length },
          ]}
        />
        {mode === "results" && res.length > 0 && (
          <p key={team} className={`${fx.panelIn} flex items-center gap-2 text-sm`}>
            <span className={`${h} rounded-lg bg-emerald-500 px-2.5 py-1 font-semibold`}>ชนะ {w}</span>
            <span className={`${h} rounded-lg bg-slate-500 px-2.5 py-1 font-semibold`}>เสมอ {d}</span>
            <span className={`${h} rounded-lg bg-[#D21F3C] px-2.5 py-1 font-semibold`}>แพ้ {l}</span>
          </p>
        )}
      </div>
      <div className="mt-4">
        <Pills label="เลือกทีม" value={team} onChange={setTeam} options={teams} />
      </div>
      <div key={`${mode}-${team}`} className={`mt-10 space-y-10 ${fx.panelIn}`}>
        {groups.length === 0 ? (
          <p className="rounded-2xl bg-white/[0.04] p-6 text-sm text-white/60 ring-1 ring-white/[0.07]">{mode === "next" ? "ยังไม่มีโปรแกรมที่ประกาศของทีมนี้" : "ยังไม่มีผลการแข่งขันของทีมนี้"}</p>
        ) : (
          groups.map(([k, g]) => (
            <section key={k}>
              <h2 className={`${h} sticky top-24 z-10 inline-flex items-center gap-3 rounded-full bg-[#050E1A]/85 px-4 py-1.5 text-lg font-semibold uppercase ring-1 ring-white/10 backdrop-blur-md`}>
                <span className="h-4 w-1 rounded-full bg-[#D21F3C]" />
                {monthLabel(k)}
                <span className="text-sm font-medium text-white/50">{g.length} นัด</span>
              </h2>
              <ul className="mt-4 space-y-3">
                {g.map((it, i) => (
                  <FixtureRow key={i} f={it.f} team={team === "all" ? it.team : undefined} />
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </div>
  );
}

export type CsNewsItem = { id: string; title: string; date: string; thumb: string | null; tag: "men" | "women" };
export function NewsBrowser({ items }: { items: CsNewsItem[] }) {
  const [tag, setTag] = useState("all");
  const list = items.filter((n) => tag === "all" || n.tag === tag);
  const [lead, ...rest] = list;
  return (
    <div>
      <Pills
        label="หมวดข่าว"
        value={tag}
        onChange={setTag}
        options={[
          { key: "all", label: "ทั้งหมด", count: items.length },
          { key: "men", label: "ทีมชาติชาย", count: items.filter((n) => n.tag === "men").length },
          { key: "women", label: "ทีมชาติหญิง", count: items.filter((n) => n.tag === "women").length },
        ]}
      />
      <div key={tag} className={`mt-10 ${fx.panelIn}`}>
        {lead && (
          <Link href={`/chang-suek/news/${lead.id}`} className="group grid overflow-hidden rounded-[2rem] bg-linear-to-br from-[#122c52] to-[#0A1829] ring-1 ring-white/10 transition-[box-shadow] duration-500 hover:shadow-[0_40px_70px_-34px_rgb(210_31_60/0.85)] hover:ring-[#D21F3C]/70 lg:grid-cols-[3fr_2fr]">
            <span className="relative block aspect-16/10 overflow-hidden lg:aspect-auto lg:min-h-[28rem]">
              {lead.thumb && <Image src={lead.thumb} alt="" fill priority sizes="(min-width: 1024px) 48rem, 100vw" className={`object-cover transition-transform duration-1000 ${fx.ease} group-hover:scale-105`} />}
            </span>
            <span className="flex flex-col justify-center p-6 sm:p-10">
              <span className="flex items-center gap-2 text-xs font-semibold">
                <span className="rounded-full bg-[#D21F3C] px-3 py-1">{lead.tag === "women" ? "ทีมชาติหญิง" : "ทีมชาติชาย"}</span>
                <span className="text-[#CDBB7E]">{lead.date}</span>
              </span>
              <span className={`${h} mt-5 block text-xl font-semibold normal-case leading-relaxed sm:text-2xl`}>{lead.title}</span>
              <span className="mt-7 inline-flex items-center gap-2 text-sm font-semibold">
                อ่านข่าว <ArrowRight className={`h-4 w-4 transition-transform duration-300 ${fx.ease} group-hover:translate-x-1.5`} />
              </span>
            </span>
          </Link>
        )}
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((n, i) => (
            <li key={n.id} className={fx.cardIn} style={{ animationDelay: `${Math.min(i, 9) * 40}ms` }}>
              <Link href={`/chang-suek/news/${n.id}`} className="group block h-full overflow-hidden rounded-[1.5rem] bg-white/[0.04] ring-1 ring-white/[0.08] transition-colors hover:bg-white/[0.08]">
                <span className="relative block aspect-16/10 overflow-hidden bg-white/10">
                  {n.thumb && <Image src={n.thumb} alt="" fill sizes="(min-width: 1024px) 26rem, 50vw" className={`object-cover transition-transform duration-700 ${fx.ease} group-hover:scale-105`} />}
                  <span className="absolute left-3 top-3 rounded-full bg-[#050E1A]/75 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md">{n.tag === "women" ? "ทีมชาติหญิง" : "ทีมชาติชาย"}</span>
                </span>
                <span className="block p-5">
                  <span className="text-xs text-[#CDBB7E]">{n.date}</span>
                  <span className="mt-1 line-clamp-3 block font-semibold leading-snug">{n.title}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
