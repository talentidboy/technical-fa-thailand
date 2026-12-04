"use client";

import { useState } from "react";
import { ArrowDown, ArrowLeftRight, ArrowUp, ChevronDown, CircleDot, CircleSlash, MonitorPlay } from "lucide-react";
import type { SheetPlayer, TeamSheet, TimelineItem } from "@/lib/match-center/transform";
import type { MatchDetailView } from "@/lib/match-center/view";

const KIND: Record<TimelineItem["kind"], string> = {
  goal: "ประตู", penalty: "ประตูจากจุดโทษ", own: "ทำเข้าประตูตัวเอง", missed: "ยิงจุดโทษพลาด",
  yellow: "ใบเหลือง", red: "ใบแดง", yellowred: "ใบเหลืองที่สอง (ใบแดง)", sub: "เปลี่ยนตัว", var: "VAR",
};

function Icon({ kind }: { kind: TimelineItem["kind"] }) {
  const c = "h-4 w-4 flex-none";
  if (kind === "goal" || kind === "penalty") return <CircleDot aria-hidden className={`${c} text-emerald-400`} />;
  if (kind === "own") return <CircleDot aria-hidden className={`${c} text-[#FF6B7D]`} />;
  if (kind === "missed") return <CircleSlash aria-hidden className={`${c} text-[#FF6B7D]`} />;
  if (kind === "sub") return <ArrowLeftRight aria-hidden className={`${c} text-white/60`} />;
  if (kind === "var") return <MonitorPlay aria-hidden className={`${c} text-white/60`} />;
  return (
    <span aria-hidden className="flex h-4 w-4 flex-none items-center justify-center">
      <span className={`h-3.5 w-2.5 rounded-[2px] ${kind === "yellow" ? "bg-yellow-400" : kind === "red" ? "bg-red-500" : "bg-linear-to-br from-yellow-400 from-50% to-red-500 to-50%"}`} />
    </span>
  );
}

function Event({ t }: { t: TimelineItem }) {
  const right = t.side === "away";
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_3.5rem_minmax(0,1fr)] items-center gap-2">
      <div className={`flex min-w-0 items-start gap-2.5 ${right ? "col-start-3" : "col-start-1 row-start-1 flex-row-reverse text-right"}`}>
        <span className="mt-1">
          <Icon kind={t.kind} />
        </span>
        <span className="min-w-0">
          {t.kind === "sub" ? (
            <>
              <span className={`flex items-center gap-1 text-sm font-semibold ${right ? "" : "flex-row-reverse"}`}>
                <ArrowUp aria-label="เข้า" className="h-3.5 w-3.5 flex-none text-emerald-400" />
                <span className="break-words">{t.player}</span>
              </span>
              {t.other && (
                <span className={`flex items-center gap-1 text-xs text-white/55 ${right ? "" : "flex-row-reverse"}`}>
                  <ArrowDown aria-label="ออก" className="h-3.5 w-3.5 flex-none text-[#FF6B7D]" />
                  <span className="break-words">{t.other}</span>
                </span>
              )}
            </>
          ) : (
            <>
              <span className="block break-words text-sm font-semibold">{t.player}</span>
              <span className="block text-xs text-white/55">
                {t.kind === "var" ? t.other : KIND[t.kind]}
                {(t.kind === "goal" || t.kind === "penalty") && t.other ? ` · จ่าย ${t.other}` : ""}
              </span>
            </>
          )}
        </span>
      </div>
      <span className="col-start-2 row-start-1 justify-self-center rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold tabular-nums">{t.minute}</span>
    </li>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <p className="py-8 text-center text-sm text-white/55">{children}</p>;
const panel = "rounded-2xl bg-[#1E1E1E] p-4 sm:p-6";

function Timeline({ view }: { view: MatchDetailView }) {
  const play = view.timeline.filter((t) => !t.shootout);
  const shootout = view.timeline.filter((t) => t.shootout);
  if (!view.timeline.length) return <div className={panel}><Empty>ยังไม่มีข้อมูลเหตุการณ์ของนัดนี้</Empty></div>;
  return (
    <div className={panel}>
      <div className="mb-5 grid grid-cols-2 gap-4 text-xs font-semibold text-white/55">
        <span className="truncate">{view.card.home.name}</span>
        <span className="truncate text-right">{view.card.away.name}</span>
      </div>
      <ol className="space-y-5">
        {play.map((t, i) => (
          <Event key={i} t={t} />
        ))}
      </ol>
      {shootout.length > 0 && (
        <>
          <h3 className="mb-4 mt-8 border-t border-white/10 pt-6 text-center text-sm font-semibold">ดวลจุดโทษ</h3>
          <ol className="space-y-4">
            {shootout.map((t, i) => (
              <Event key={i} t={t} />
            ))}
          </ol>
        </>
      )}
    </div>
  );
}

function Overview({ view }: { view: MatchDetailView }) {
  const key = view.timeline.filter((t) => !t.shootout && ["goal", "penalty", "own", "missed", "red", "yellowred"].includes(t.kind));
  const info = [
    ["รายการ", [view.card.league, view.card.round].filter(Boolean).join(" · ")],
    ["วันแข่ง", `${view.card.date} · ${view.card.time}`],
    ["สนาม", view.venue ?? "ไม่มีข้อมูล"],
    ["ผู้ตัดสิน", view.referee ?? "ไม่มีข้อมูล"],
  ];
  return (
    <div className="space-y-3">
      <section className={panel}>
        <h2 className="text-sm font-semibold">เหตุการณ์สำคัญ</h2>
        {key.length ? (
          <ol className="mt-5 space-y-4">
            {key.map((t, i) => (
              <Event key={i} t={t} />
            ))}
          </ol>
        ) : (
          <Empty>{view.card.upcoming ? "การแข่งขันยังไม่เริ่ม" : "ไม่มีประตูหรือใบแดงในข้อมูลของนัดนี้"}</Empty>
        )}
      </section>
      <section className={panel}>
        <h2 className="text-sm font-semibold">ข้อมูลการแข่งขัน</h2>
        <dl className="mt-3 divide-y divide-white/10 text-sm">
          {info.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-6 py-3">
              <dt className="flex-none text-white/55">{k}</dt>
              <dd className="text-right">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}

function Player({ p }: { p: SheetPlayer }) {
  return (
    <li>
      <details className="group">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 py-2 [&::-webkit-details-marker]:hidden">
          <span className="w-7 flex-none text-center text-sm font-semibold tabular-nums text-white/60">{p.number ?? "-"}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm">{p.name}</span>
            {p.position && <span className="block text-xs text-white/45">{p.position}</span>}
          </span>
          <ChevronDown aria-hidden className="h-4 w-4 flex-none text-white/40 group-open:rotate-180" />
        </summary>
        {p.stats.length ? (
          <dl className="mb-3 ml-10 grid grid-cols-1 gap-x-6 rounded-xl bg-black/25 px-4 py-2 text-xs">
            {p.stats.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 py-1.5">
                <dt className="text-white/55">{k}</dt>
                <dd className="font-semibold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mb-3 ml-10 text-xs text-white/45">ไม่มีข้อมูลสถิติรายบุคคล</p>
        )}
      </details>
    </li>
  );
}

function Sheet({ name, sheet }: { name: string; sheet: TeamSheet | null }) {
  return (
    <section className={panel}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="truncate font-semibold">{name}</h2>
        {sheet?.formation && <span className="flex-none text-sm font-semibold text-white/70">{sheet.formation}</span>}
      </div>
      {!sheet ? (
        <Empty>ยังไม่มีรายชื่อผู้เล่น</Empty>
      ) : (
        <>
          {sheet.coach && <p className="mt-1 text-xs text-white/55">หัวหน้าผู้ฝึกสอน · {sheet.coach}</p>}
          {[
            { title: "11 ตัวจริง", list: sheet.starters },
            { title: "ตัวสำรอง", list: sheet.substitutes },
          ].map(
            (g) =>
              g.list.length > 0 && (
                <div key={g.title} className="mt-5">
                  <h3 className="text-xs font-semibold text-white/55">{g.title}</h3>
                  <ul className="mt-1 divide-y divide-white/5">
                    {g.list.map((p, i) => (
                      <Player key={p.id ?? i} p={p} />
                    ))}
                  </ul>
                </div>
              ),
          )}
        </>
      )}
    </section>
  );
}

function Stats({ view }: { view: MatchDetailView }) {
  const mark = (on: boolean) => `inline-flex h-9 min-w-9 items-center justify-center rounded-full px-2.5 text-sm font-semibold tabular-nums ${on ? "bg-[#D21F3C] text-white" : "text-white/85"}`;
  return (
    <div className={panel}>
      <div className="mb-3 grid grid-cols-2 gap-4 text-xs font-semibold text-white/55">
        <span className="truncate">{view.card.home.name}</span>
        <span className="truncate text-right">{view.card.away.name}</span>
      </div>
      <table className="w-full">
        <caption className="sr-only">สถิติเปรียบเทียบสองทีม</caption>
        <tbody>
          {view.stats.map((s) => (
            <tr key={s.label} className="border-t border-white/10">
              <td className="w-20 py-3">
                <span className={mark(s.better === "home")}>{s.home}</span>
              </td>
              <th scope="row" className="py-3 text-center text-sm font-normal text-white/70">
                {s.label}
              </th>
              <td className="w-20 py-3 text-right">
                <span className={mark(s.better === "away")}>{s.away}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function MatchTabs({ view }: { view: MatchDetailView }) {
  const tabs = [
    { key: "overview", label: "ภาพรวม" },
    { key: "timeline", label: "ไทม์ไลน์" },
    { key: "lineups", label: "รายชื่อผู้เล่น" },
    ...(view.stats.length ? [{ key: "stats", label: "สถิติ" }] : []),
  ];
  const [tab, setTab] = useState("overview");
  return (
    <div>
      <div role="tablist" aria-label="ข้อมูลการแข่งขัน" className="flex gap-2 overflow-x-auto pb-1 sm:justify-center">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            id={`tab-${t.key}`}
            aria-selected={tab === t.key}
            aria-controls="match-panel"
            onClick={() => setTab(t.key)}
            className={`min-h-11 flex-none whitespace-nowrap rounded-full px-4 text-sm font-semibold sm:px-6 ${tab === t.key ? "bg-[#D21F3C] text-white" : "bg-[#1E1E1E] text-white/65 hover:text-white"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div id="match-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-4">
        {tab === "overview" && <Overview view={view} />}
        {tab === "timeline" && <Timeline view={view} />}
        {tab === "lineups" && (
          <div className="grid items-start gap-3 sm:grid-cols-2">
            <Sheet name={view.card.home.name} sheet={view.sheets.home} />
            <Sheet name={view.card.away.name} sheet={view.sheets.away} />
          </div>
        )}
        {tab === "stats" && view.stats.length > 0 && <Stats view={view} />}
      </div>
    </div>
  );
}
