"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { GAME_GENDERS, GAME_TEAMS, type GameRow } from "@/lib/academy-inputs";
import { fieldClass } from "@/components/academy/AcademyShell";

// ตารางโปรแกรมการแข่งขัน: 1 แถว = 1 ทีม 1 รายการ (ทีม · เพศ · ชื่อรายการ · จำนวนแมตช์) → ส่งเป็น JSON ในช่องซ่อน
export function GamesField({ name, id, initial }: { name: string; id: string; initial: GameRow[] }) {
  const blank = (): GameRow => ({ team: "", gender: "ชาย", event: "", matches: 0 });
  const [rows, setRows] = useState<GameRow[]>(initial.length ? initial : [blank()]);
  const set = (i: number, patch: Partial<GameRow>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const totals = new Map<string, number>();
  for (const r of rows) if (r.team && r.matches > 0) totals.set(`${r.team} ${r.gender}`, (totals.get(`${r.team} ${r.gender}`) ?? 0) + r.matches);
  const cell = `${fieldClass} !px-2.5 !py-2`;

  return (
    <div id={id} className="space-y-2">
      <input type="hidden" name={name} value={JSON.stringify(rows)} />
      <div className="hidden grid-cols-[6rem_5.5rem_minmax(0,1fr)_6rem_2.25rem] gap-2 px-1 text-[11px] font-semibold text-slate-500 sm:grid">
        <span>ทีม</span>
        <span>ประเภท</span>
        <span>รายการแข่งขัน</span>
        <span>จำนวนแมตช์</span>
      </div>
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2 sm:grid-cols-[6rem_5.5rem_minmax(0,1fr)_6rem_2.25rem] sm:bg-transparent sm:p-0">
          <select aria-label={`ทีม แถว ${i + 1}`} value={r.team} onChange={(e) => set(i, { team: e.target.value })} className={cell}>
            <option value="">ทีม</option>
            {GAME_TEAMS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <select aria-label={`ประเภท แถว ${i + 1}`} value={r.gender} onChange={(e) => set(i, { gender: e.target.value })} className={cell}>
            {GAME_GENDERS.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
          <input
            aria-label={`รายการแข่งขัน แถว ${i + 1}`}
            value={r.event}
            onChange={(e) => set(i, { event: e.target.value })}
            placeholder="เช่น ไทยลีก U15 ฤดูกาล 2569"
            className={`${cell} col-span-2 sm:col-span-1`}
          />
          <input
            aria-label={`จำนวนแมตช์ แถว ${i + 1}`}
            type="number"
            inputMode="numeric"
            min={1}
            max={200}
            value={r.matches || ""}
            onChange={(e) => set(i, { matches: Math.max(0, Math.round(Number(e.target.value) || 0)) })}
            placeholder="แมตช์"
            className={cell}
          />
          <button
            type="button"
            aria-label={`ลบแถว ${i + 1}`}
            onClick={() => setRows((x) => (x.length > 1 ? x.filter((_, j) => j !== i) : [blank()]))}
            className="flex items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button type="button" onClick={() => setRows((x) => [...x, blank()])} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#0b6cb0] ring-1 ring-[#9fd0f0] hover:bg-[#e6f3fc]">
          <Plus className="h-3.5 w-3.5" />
          เพิ่มรายการ
        </button>
        {[...totals].map(([k, n]) => (
          <span key={k} className="rounded-full bg-[#e6f3fc] px-2.5 py-1 text-xs font-semibold text-[#0b6cb0]">
            {k}: {n} แมตช์
          </span>
        ))}
      </div>
      <p className="text-xs text-slate-500">เกณฑ์: ทีมละอย่างน้อย 18 เกม (ฟุตบอล 11 คน) หรือ 14 เกม (ฟุตบอล 7 คน) ต่อฤดูกาล — รายการเดียวกันหลายทีมให้แยกแถว</p>
    </div>
  );
}
