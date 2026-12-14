"use client";

import { useMemo, useState, useTransition } from "react";
import { Star } from "lucide-react";
import { talentFont } from "@/components/typefaces/talent";
import { saveEvaluation } from "@/app/talent-id/manage/actions";
import { ATTRIBUTE_GROUPS, GRADES, GRADE_TONE, posLabel } from "@/lib/talent-id/constants";

// กระดานประเมินของสเกาต์ (ข้อมูลภายใน · ไม่แสดงในหน้าของนักกีฬา): ค้นด้วยเลข 3 หลักที่จดจากสนาม · กดเกรด A–D / ติดดาวน่าจับตามอง ได้ทันที (บันทึกอัตโนมัติ)
// เปิดแถวเพื่อจดบันทึกและให้ค่าสเตตัส 1–20 (ไม่บังคับ) · เห็นเกรดเฉลี่ยของสเกาต์ทุกคน
export type ScoutRow = {
  entryId: number;
  bib: string | null;
  team: number | null;
  name: string;
  code: string;
  position: string | null;
  birthYear: number | null;
  club: string | null;
  checkedIn: boolean;
  mine: { grade: string | null; watch: boolean; note: string | null; attributes: Record<string, number> | null };
  scouts: number;
  avg: string | null;
  watchers: number;
};

export function ScoutBoard({ rows, teams }: { rows: ScoutRow[]; teams: number }) {
  const [q, setQ] = useState("");
  const [team, setTeam] = useState(0);
  const [state, setState] = useState(() => Object.fromEntries(rows.map((r) => [r.entryId, r.mine])));
  const [openId, setOpenId] = useState<number | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [, start] = useTransition();

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows.filter((r) => (!team || r.team === team) && (!t || r.bib?.includes(t) || r.name.toLowerCase().includes(t) || r.code.toLowerCase().includes(t)));
  }, [rows, q, team]);

  const save = (entryId: number, patch: Partial<ScoutRow["mine"]>) => {
    const next = { ...state[entryId], ...patch };
    setState((s) => ({ ...s, [entryId]: next }));
    setSavingId(entryId);
    start(async () => {
      const fd = new FormData();
      fd.set("entryId", String(entryId));
      if (next.grade) fd.set("grade", next.grade);
      if (next.watch) fd.set("watch", "on");
      if (next.note) fd.set("note", next.note);
      for (const [k, v] of Object.entries(next.attributes ?? {})) fd.set(`attr_${k}`, String(v));
      await saveEvaluation(fd);
      setSavingId(null);
    });
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          inputMode="search"
          placeholder="เลข 3 หลัก / ชื่อ / Player ID"
          className="min-w-0 flex-1 rounded-lg border border-tid-line-strong bg-tid-field px-3 py-2.5 text-sm text-tid-text outline-none placeholder:text-tid-faint focus:border-tid-gold-ink sm:max-w-xs"
        />
        <div className="flex flex-wrap gap-1">
          {[0, ...Array.from({ length: teams }, (_, i) => i + 1)].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTeam(t)}
              className={`rounded-lg px-3 py-2 text-xs font-bold ${team === t ? "bg-tid-gold text-tid-on-gold" : "border border-tid-line-mid bg-tid-card text-tid-text-3 hover:text-tid-text"}`}
            >
              {t ? `ทีม ${t}` : "ทุกทีม"}
            </button>
          ))}
        </div>
      </div>
      <ul className="space-y-2">
        {list.map((r) => {
          const m = state[r.entryId];
          return (
            <li key={r.entryId} className={`rounded-xl border bg-tid-card ${m.watch ? "border-tid-gold-line" : "border-tid-line-mid"}`}>
              <div className="flex flex-wrap items-center gap-3 p-3">
                <span
                  className={`${talentFont.className} w-14 flex-none text-center text-2xl font-bold ${r.checkedIn ? "text-tid-gold-ink" : "text-tid-faint"}`}
                  title={r.checkedIn ? "มาถึงแล้ว" : "ยังไม่ลงทะเบียน"}
                >
                  {r.bib ?? "—"}
                </span>
                <button type="button" onClick={() => setOpenId(openId === r.entryId ? null : r.entryId)} className="min-w-0 flex-1 text-left">
                  <span className="block truncate font-bold">{r.name}</span>
                  <span className="block truncate text-xs text-tid-muted">
                    {r.code} · {posLabel(r.position)} · เกิด {r.birthYear ? r.birthYear + 543 : "—"} {r.team ? `· ทีม ${r.team}` : ""}
                    {r.scouts > 0 && ` · สเกาต์ ${r.scouts} คน เฉลี่ย ${r.avg ?? "—"}`}
                  </span>
                </button>
                <div className="flex items-center gap-1" role="radiogroup" aria-label={`เกรด ${r.name}`}>
                  {GRADES.map((g) => (
                    <button
                      key={g}
                      type="button"
                      role="radio"
                      aria-checked={m.grade === g}
                      onClick={() => save(r.entryId, { grade: m.grade === g ? null : g })}
                      className={`${talentFont.className} h-10 w-10 rounded-lg text-base font-bold transition-transform active:scale-90 ${m.grade === g ? GRADE_TONE[g] : "bg-tid-raised text-tid-muted hover:text-tid-text"}`}
                    >
                      {g}
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-pressed={m.watch}
                    aria-label="น่าจับตามอง"
                    onClick={() => save(r.entryId, { watch: !m.watch })}
                    className={`ml-1 flex h-10 w-10 items-center justify-center rounded-lg transition-transform active:scale-90 ${m.watch ? "bg-tid-gold text-tid-on-gold" : "bg-tid-raised text-tid-muted hover:text-tid-gold-ink"}`}
                  >
                    <Star className={`h-5 w-5 ${m.watch ? "fill-current" : ""}`} />
                  </button>
                </div>
                {savingId === r.entryId && <span className="text-[10px] text-tid-muted">กำลังบันทึก…</span>}
              </div>
              {openId === r.entryId && (
                <div className="border-t border-tid-line-mid p-3">
                  <label className="block text-xs text-tid-muted">
                    บันทึกของสเกาต์
                    <textarea
                      defaultValue={m.note ?? ""}
                      rows={3}
                      onBlur={(e) => e.target.value !== (m.note ?? "") && save(r.entryId, { note: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-tid-line-strong bg-tid-field px-3 py-2 text-sm text-tid-text outline-none focus:border-tid-gold-ink"
                    />
                  </label>
                  <div className="mt-3 grid gap-3 md:grid-cols-3">
                    {ATTRIBUTE_GROUPS.map((g) => (
                      <fieldset key={g.key} className="rounded-lg border border-tid-line-mid bg-tid-card p-3">
                        <legend className="px-1 text-[11px] font-bold tracking-wide text-tid-gold-ink">{g.label}</legend>
                        {g.items.map(([k, en, th]) => (
                          <label key={k} className="flex items-center justify-between gap-2 py-1 text-xs">
                            <span title={th}>{en}</span>
                            <input
                              type="number"
                              min={1}
                              max={20}
                              defaultValue={m.attributes?.[k] ?? ""}
                              onBlur={(e) => {
                                const v = e.target.value ? Math.max(1, Math.min(20, Number(e.target.value))) : null;
                                const attrs = { ...(m.attributes ?? {}) };
                                if (v == null) delete attrs[k];
                                else attrs[k] = v;
                                if (JSON.stringify(attrs) !== JSON.stringify(m.attributes ?? {})) save(r.entryId, { attributes: attrs });
                              }}
                              className="w-14 rounded-md border border-tid-line-strong bg-tid-field px-2 py-1 text-right text-tid-text outline-none focus:border-tid-gold-ink"
                            />
                          </label>
                        ))}
                      </fieldset>
                    ))}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {!list.length && <p className="py-10 text-center text-sm text-tid-muted">ไม่พบรายชื่อ</p>}
    </div>
  );
}
