import Image from "next/image";
import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { fullName, posLabel } from "@/lib/talent-id/constants";
import type { TestFilter } from "@/lib/talent-id/test-data";
import type { Level } from "@/lib/talent-id/physical";
import { LEVEL_CELL, LevelBar, LevelLegend } from "./TestCharts";
import { Card, T, tf } from "./TidUi";

// ส่วนประกอบของหน้ารวมผลทดสอบฝั่งเจ้าหน้าที่ (ใช้ร่วมกัน: ร่างกาย · ความกดดัน)
export function TestFilterBar({ f, events }: { f: TestFilter; events: { id: number; name: string; ageGroup: string }[] }) {
  return (
    <form method="get" className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
      <label className="block">
        <span className={T.label}>ค้นหานักกีฬา</span>
        <input name="q" defaultValue={f.q} placeholder="ชื่อ ชื่อเล่น หรือ Player ID" className={T.input} />
      </label>
      <label className="block">
        <span className={T.label}>อีเวนต์</span>
        <select name="event" defaultValue={f.event ?? ""} className={T.input}>
          <option value="">ทุกคนที่มีผลทดสอบ</option>
          {events.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name} ({e.ageGroup})
            </option>
          ))}
        </select>
      </label>
      <button className={T.btn2}>แสดง</button>
    </form>
  );
}

type Cell = { text: string; level: Level | null; score: number | null };
export type OverviewRow = {
  id: number;
  code: string;
  firstName: string;
  lastName: string;
  position: string | null;
  photoUrl: string | null;
  href: string;
  empty: string;
  score: number | null;
  cells: Cell[];
  extra?: string;
};

export function TestCharts({ columns, rows, labels }: { columns: { key: string; name: string }[]; rows: OverviewRow[]; labels: Record<Level, string> }) {
  return (
    <Card title="ทั้งกลุ่มอยู่ระดับไหน" action={<LevelLegend labels={labels} />} className="mb-5">
      <p className="-mt-2 mb-4 text-sm text-tid-muted">ตัวเลขในแถบ = จำนวนคน</p>
      <ul className="space-y-2.5">
        {columns.map((c, i) => {
          const counts = { low: 0, average: 0, high: 0 };
          for (const r of rows) if (r.cells[i]?.level) counts[r.cells[i].level!]++;
          return (
            <li key={c.key} className="grid items-center gap-x-4 gap-y-1 sm:grid-cols-[11rem_minmax(0,1fr)]">
              <span className="text-sm font-medium">{c.name}</span>
              <LevelBar counts={counts} labels={labels} />
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

// ตารางรายคน: ช่องสีตามระดับ · กดหัวตารางเพื่อเรียงจากดีที่สุด (sort = "" เรียงตามค่าพลังเฉลี่ย)
export function TestTable({
  columns,
  rows,
  sort,
  f,
  base,
  extraHead,
}: {
  columns: { key: string; name: string; unit?: string }[];
  rows: OverviewRow[];
  sort: string;
  f: TestFilter;
  base: string;
  extraHead?: string;
}) {
  const col = columns.findIndex((c) => c.key === sort);
  const val = (r: OverviewRow) => (col < 0 ? r.score : (r.cells[col]?.score ?? null)) ?? -1;
  const sorted = [...rows].sort((a, b) => val(b) - val(a));
  const link = (key: string) => {
    const qs = new URLSearchParams();
    if (f.event) qs.set("event", String(f.event));
    if (f.q) qs.set("q", f.q);
    if (key) qs.set("sort", key);
    return `${base}?${qs}`;
  };
  const head = (key: string, name: string, unit?: string) => {
    const on = key ? sort === key : col < 0;
    return (
      <th key={key} aria-sort={on ? "descending" : undefined} className={`${T.th} !px-1.5 text-center`}>
        <Link href={link(key)} scroll={false} className={`inline-flex min-h-10 flex-col items-center justify-center hover:text-tid-text ${on ? "font-semibold text-tid-text" : ""}`}>
          <span className="inline-flex items-center gap-1">
            {name} {on && <ArrowDown aria-hidden className="h-3 w-3" />}
          </span>
          {unit && <span className="font-normal text-tid-dim">{unit}</span>}
        </Link>
      </th>
    );
  };
  return (
    <Card title={`รายคน (${rows.length})`} action={<span className="text-sm text-tid-muted">กดหัวตารางเพื่อเรียงจากดีที่สุด</span>}>
      <div className="-mx-5 overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse">
          <thead>
            <tr>
              <th className={`${T.th} pl-5`}>นักกีฬา</th>
              {head("", "ค่าพลังเฉลี่ย")}
              {columns.map((c) => head(c.key, c.name, c.unit))}
              {extraHead && <th className={`${T.th} pr-5 text-center`}>{extraHead}</th>}
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.id} className={T.tr}>
                <td className={`${T.td} pl-5`}>
                  <Link href={r.href} className="flex items-center gap-3">
                    <span className="relative grid h-11 w-9 flex-none place-items-center overflow-hidden rounded-md bg-tid-raised text-sm font-bold text-tid-dim">
                      {r.photoUrl ? <Image src={r.photoUrl} alt="" fill sizes="36px" className="object-cover object-top" /> : r.firstName.slice(0, 1)}
                    </span>
                    <span className="min-w-0">
                      <b className="block truncate font-semibold hover:text-tid-gold-ink">{fullName(r)}</b>
                      <span className="block text-xs text-tid-muted">
                        {r.code} · {posLabel(r.position)}
                      </span>
                    </span>
                  </Link>
                </td>
                {r.score == null ? (
                  <td colSpan={columns.length + 1 + (extraHead ? 1 : 0)} className={`${T.td} pr-5 text-tid-muted`}>
                    <Link href={r.href} className="font-semibold text-tid-gold-ink hover:underline">
                      {r.empty}
                    </Link>
                  </td>
                ) : (
                  <>
                    <td className={`${T.td} !px-1.5 text-center`}>
                      <b className={`${tf} text-lg`}>{r.score}</b>
                    </td>
                    {r.cells.map((c, i) => (
                      <td key={columns[i].key} className={`${T.td} !px-1 text-center`}>
                        <span
                          title={c.score != null ? `ค่าพลัง ${c.score} จาก 20` : "ยังไม่ได้ทดสอบ"}
                          className={`${tf} inline-grid h-9 w-full min-w-14 place-items-center rounded-md text-sm font-bold ${c.level ? LEVEL_CELL[c.level] : "text-tid-dim"}`}
                        >
                          {c.text}
                        </span>
                      </td>
                    ))}
                    {extraHead && <td className={`${T.td} pr-5 text-center text-tid-muted`}>{r.extra}</td>}
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

// ด้านที่กลุ่มทำได้ดีที่สุด / ควรพัฒนาก่อน (ค่าพลังเฉลี่ยของคนที่มีผล)
export function groupBest(columns: { name: string }[], rows: OverviewRow[]) {
  const avg = columns
    .map((c, i) => {
      const v = rows.flatMap((r) => (r.cells[i]?.score != null ? [r.cells[i].score!] : []));
      return { name: c.name, n: v.length, avg: v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : 0 };
    })
    .filter((x) => x.n)
    .sort((a, b) => b.avg - a.avg);
  const scored = rows.filter((r) => r.score != null);
  return {
    best: avg[0],
    weak: avg.length > 1 ? avg.at(-1) : undefined,
    score: scored.length ? Math.round((scored.reduce((a, r) => a + r.score!, 0) / scored.length) * 10) / 10 : null,
    tested: scored.length,
  };
}
