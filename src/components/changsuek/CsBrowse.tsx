"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { display } from "@/components/typefaces/federation";
import type { CsFixture } from "@/lib/changsuek";
import { FixtureRow } from "./CsUi";
import fx from "./cs.module.css";
import { NT_MEN_SHORT, NT_WOMEN_SHORT, ntTag } from "@/lib/nt-labels";

// ตัวเลือกดูโปรแกรม/ผล และข่าวของฟุตบอลทีมชาติไทย (ฝั่งเบราว์เซอร์): สลับมุมมอง กรองทีม แบ่งตามเดือน — เม็ดเลือกเลื่อนตาม เนื้อหาเข้ามาใหม่ทุกครั้งที่เปลี่ยน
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

export type CsNewsItem = { id: string; title: string; date: string; thumb: string | null; cover: string | null; tag: "men" | "women" };
// ข่าวเด่น: ภาพซ้าย ข้อความขวา (ไม่มีตัวหนังสือทับภาพ) · ข่าวอื่นเป็นตาราง 3 คอลัมน์ ภาพอยู่บน ป้าย/วันที่/หัวข่าวอยู่ใต้ภาพ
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
          { key: "men", label: NT_MEN_SHORT, count: items.filter((n) => n.tag === "men").length },
          { key: "women", label: NT_WOMEN_SHORT, count: items.filter((n) => n.tag === "women").length },
        ]}
      />
      <div key={tag} className={`mt-10 ${fx.panelIn}`}>
        {lead && (
          <Link href={`/thailand-national-team/news/${lead.id}`} className="group grid gap-6 lg:grid-cols-12 lg:items-center lg:gap-12">
            <span className="relative block aspect-16/10 overflow-hidden rounded-[1.75rem] bg-white/10 lg:col-span-7">
              {(lead.cover ?? lead.thumb) && <Image src={(lead.cover ?? lead.thumb)!} alt="" fill priority sizes="(min-width: 1024px) 46rem, 100vw" className={`object-cover transition-transform duration-700 ${fx.ease} group-hover:scale-[1.03]`} />}
            </span>
            <span className="block lg:col-span-5">
              <span className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                <span className="rounded-full bg-[#D21F3C] px-3 py-1">{ntTag(lead.tag === "women")}</span>
                <span className="text-[#CDBB7E]">{lead.date}</span>
              </span>
              <span className={`${h} mt-4 block text-2xl font-semibold leading-snug transition-colors group-hover:text-[#E3C46B] sm:text-[2rem] sm:leading-snug`}>{lead.title}</span>
              <span className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold">
                อ่านข่าว <ArrowRight className={`h-4 w-4 transition-transform duration-300 ${fx.ease} group-hover:translate-x-1.5`} />
              </span>
            </span>
          </Link>
        )}
        {rest.length > 0 && (
          <ul className="mt-16 grid gap-x-6 gap-y-12 border-t border-white/10 pt-12 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((n, i) => (
              <li key={n.id} className={fx.cardIn} style={{ animationDelay: `${Math.min(i, 9) * 40}ms` }}>
                <Link href={`/thailand-national-team/news/${n.id}`} className="group block">
                  <span className="relative block aspect-16/10 overflow-hidden rounded-2xl bg-white/10">
                    {n.thumb && <Image src={n.thumb} alt="" fill sizes="(min-width: 1024px) 26rem, (min-width: 640px) 50vw, 100vw" className={`object-cover transition-transform duration-700 ${fx.ease} group-hover:scale-[1.04]`} />}
                  </span>
                  <span className="mt-4 flex flex-wrap items-center gap-x-2 text-xs">
                    <span className="font-semibold text-[#E3C46B]">{n.tag === "women" ? NT_WOMEN_SHORT : NT_MEN_SHORT}</span>
                    <span aria-hidden className="text-white/30">·</span>
                    <span className="text-white/55">{n.date}</span>
                  </span>
                  <span className="mt-2 line-clamp-3 block text-[17px] font-semibold leading-snug transition-colors group-hover:text-[#E3C46B]">{n.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// ---------- เลือกทีม 2 ขั้น: เลือก "ชาย / หญิง" ก่อน แล้วค่อยเลือกชุด ----------
export type CsPickTeam = { slug: string; short: string; group: string; coach: string | null; players: number };
const isWomen = (t: CsPickTeam) => /หญิง/.test(t.group + t.short);
const pickLabel = (s: string) => s.replace(/ชุดใหญ่(ชาย|หญิง)/, "ชุดใหญ่").replace(/^หญิง\s*/, "").replace(/ฟุตซอล(ชาย|หญิง)/, "ฟุตซอล").replace("ฟุตบอลชายหาด", "ชายหาด");
const pickKind = (t: CsPickTeam) => (/ฟุตซอล/.test(t.group + t.short) ? "ฟุตซอล" : /ชายหาด/.test(t.group + t.short) ? "ฟุตบอลชายหาด" : "ฟุตบอล");

export function TeamPicker({ teams, images }: { teams: CsPickTeam[]; images: { men: string | null; women: string | null } }) {
  const [g, setG] = useState<"men" | "women">("men");
  const list = teams.filter((t) => (g === "women" ? isWomen(t) : !isWomen(t)));
  const step = (n: number, label: string) => (
    <p className="flex items-center gap-3 text-sm font-semibold text-white/80">
      <span className={`${h} flex h-8 w-8 items-center justify-center rounded-full bg-[#D21F3C] text-sm font-semibold`}>{n}</span>
      {label}
    </p>
  );
  return (
    <div className="space-y-12">
      <div>
        {step(1, "เลือกประเภททีม")}
        <div role="radiogroup" aria-label="ประเภททีม" className="mt-4 grid gap-3 sm:grid-cols-2 sm:gap-4">
          {(["men", "women"] as const).map((k) => {
            const on = g === k;
            const n = teams.filter((t) => (k === "women" ? isWomen(t) : !isWomen(t))).length;
            const img = images[k];
            return (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setG(k)}
                className={`group relative isolate flex min-h-40 items-end overflow-hidden rounded-[1.75rem] p-6 text-left transition-[box-shadow,opacity] duration-300 sm:min-h-52 sm:p-8 ${on ? "ring-2 ring-[#D21F3C] shadow-[0_30px_60px_-30px_rgb(210_31_60/0.7)]" : "opacity-75 ring-1 ring-white/10 hover:opacity-100"}`}
              >
                {img && <Image src={img} alt="" fill sizes="(min-width: 640px) 40rem, 100vw" className={`-z-20 object-cover transition-transform duration-700 ${fx.ease} ${on ? "scale-105" : ""}`} />}
                <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#050E1A] via-[#050E1A]/60 to-[#050E1A]/20" />
                <span className="flex w-full items-end justify-between gap-4">
                  <span>
                    <span className={`${h} block text-3xl font-semibold uppercase leading-snug sm:text-4xl`}>{k === "men" ? NT_MEN_SHORT : NT_WOMEN_SHORT}</span>
                    <span className="mt-1 block text-sm font-semibold text-[#CDBB7E]">ทีมชาติไทย</span>
                    <span className="mt-2 block text-sm text-white/70">{n} ชุด</span>
                  </span>
                  <span className={`flex h-10 w-10 flex-none items-center justify-center rounded-full transition-colors ${on ? "bg-[#D21F3C]" : "bg-white/10 ring-1 ring-white/20"}`}>
                    <ArrowRight className={`h-5 w-5 transition-transform duration-300 ${fx.ease} ${on ? "rotate-90" : ""}`} />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div>
        {step(2, `เลือกชุด · ${ntTag(g === "women")}`)}
        <ul key={g} className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {list.map((t, i) => (
            <li key={t.slug} className={fx.cardIn} style={{ animationDelay: `${i * 40}ms` }}>
              <Link href={`/thailand-national-team/${t.slug}`} className={`${fx.shine} group relative flex h-full min-h-40 flex-col justify-between gap-4 overflow-hidden rounded-[1.5rem] bg-linear-to-br from-[#12294A] to-[#0A1829] p-5 ring-1 ring-white/10 transition-[box-shadow] duration-300 hover:ring-[#D21F3C]/60`}>
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#CDBB7E]">{pickKind(t)}</span>
                <span>
                  <span className={`${h} block text-2xl font-semibold uppercase leading-snug`}>{pickLabel(t.short)}</span>
                  <span className="mt-2 block truncate text-xs text-white/55">{t.coach ?? (t.players ? `${t.players} นักเตะ` : "ข้อมูลทีม")}</span>
                </span>
                <ArrowRight className={`absolute right-4 top-4 h-5 w-5 text-white/40 transition-[transform,color] duration-300 ${fx.ease} group-hover:translate-x-1 group-hover:text-white`} />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
