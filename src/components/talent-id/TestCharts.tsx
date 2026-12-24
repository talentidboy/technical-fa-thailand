import type { Level } from "@/lib/talent-id/physical";
import { tf } from "./TidUi";

// กราฟของผลทดสอบ (ใช้ได้ทั้งฝั่งเซิร์ฟเวอร์และในเบราว์เซอร์) · สีบอกระดับ และมีคำ/ตัวเลขกำกับเสมอ
export const LEVEL_FILL: Record<Level, string> = { low: "bg-tid-gold", average: "bg-tid-blue", high: "bg-tid-green" };
export const LEVEL_CELL: Record<Level, string> = { low: "bg-tid-gold-soft text-tid-gold-ink", average: "bg-tid-blue-soft text-tid-blue", high: "bg-tid-green-soft text-tid-green" };

// กราฟใยแมงมุม 1–20 (ต้องมีอย่างน้อย 3 ค่า)
export function Radar({ items, label }: { items: { name: string; score: number | null }[]; label: string }) {
  const known = items.filter((i): i is { name: string; score: number } => i.score != null);
  if (known.length < 3) return null;
  const at = (i: number, r: number) => {
    const a = (Math.PI * 2 * i) / known.length - Math.PI / 2;
    return [210 + Math.cos(a) * r, 120 + Math.sin(a) * r] as const;
  };
  const ring = (r: number) =>
    known
      .map((_, i) =>
        at(i, r)
          .map((n) => n.toFixed(1))
          .join(","),
      )
      .join(" ");
  return (
    <svg viewBox="0 0 420 240" role="img" aria-label={`${label}: ${known.map((k) => `${k.name} ${k.score}`).join(", ")}`} className="mx-auto w-full max-w-[440px]">
      {[21, 42, 63, 84].map((r) => (
        <polygon key={r} points={ring(r)} className="fill-none stroke-tid-line" strokeWidth={1} />
      ))}
      {known.map((k, i) => {
        const [x, y] = at(i, 84);
        return <line key={k.name} x1={210} y1={120} x2={x} y2={y} className="stroke-tid-line" strokeWidth={1} />;
      })}
      <polygon
        points={known
          .map((k, i) =>
            at(i, (k.score / 20) * 84)
              .map((n) => n.toFixed(1))
              .join(","),
          )
          .join(" ")}
        className="fill-tid-blue/15 stroke-tid-blue"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {known.map((k, i) => {
        const [x, y] = at(i, (k.score / 20) * 84);
        const [lx, ly] = at(i, 99);
        return (
          <g key={k.name}>
            <circle cx={x} cy={y} r={4} className="fill-tid-blue stroke-tid-card" strokeWidth={2} />
            <text x={lx} y={ly + 4} textAnchor={Math.abs(lx - 210) < 12 ? "middle" : lx > 210 ? "start" : "end"} className="fill-tid-text-2 text-[13px]">
              {k.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// แถวค่าพลังแบบเกมผู้จัดการทีม: ชื่อ · แถบ · ตัวเลข 1–20
export function AttributeRow({ name, score, level, title }: { name: string; score: number | null; level: Level | null; title?: string }) {
  return (
    <li title={title} className="flex items-center gap-3 border-b border-tid-line-soft py-1.5 last:border-0">
      <span className="min-w-0 flex-1 truncate text-sm">{name}</span>
      <span aria-hidden className="h-1.5 w-16 flex-none overflow-hidden rounded-full bg-tid-raised sm:w-24">
        {level && <span className={`block h-full rounded-full ${LEVEL_FILL[level]}`} style={{ width: `${(score! / 20) * 100}%` }} />}
      </span>
      <b className={`${tf} grid h-7 w-9 flex-none place-items-center rounded-md text-sm ${level ? LEVEL_CELL[level] : "text-tid-dim"}`}>{score ?? "–"}</b>
    </li>
  );
}

// สัดส่วนคนในแต่ละระดับ (แถบเดียวยาวเต็ม แบ่งตามจำนวนคน)
export function LevelBar({ counts, labels }: { counts: Record<Level, number>; labels: Record<Level, string> }) {
  const all = counts.low + counts.average + counts.high;
  if (!all) return <p className="text-sm text-tid-dim">ยังไม่มีผล</p>;
  return (
    <div className="flex h-7 gap-0.5 overflow-hidden rounded-md">
      {(["high", "average", "low"] as const).map(
        (k) =>
          counts[k] > 0 && (
            <span
              key={k}
              title={`${labels[k]} ${counts[k]} คน (${Math.round((counts[k] / all) * 100)}%)`}
              className={`grid min-w-6 place-items-center text-xs font-bold ${LEVEL_FILL[k]} ${k === "low" ? "text-tid-on-gold" : "text-white"}`}
              style={{ flexGrow: counts[k], flexBasis: 0 }}
            >
              {counts[k]}
            </span>
          ),
      )}
    </div>
  );
}

export function LevelLegend({ labels }: { labels: Record<Level, string> }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-tid-muted">
      {(["high", "average", "low"] as const).map((k) => (
        <li key={k} className="flex items-center gap-1.5">
          <span aria-hidden className={`h-2.5 w-2.5 rounded-sm ${LEVEL_FILL[k]}`} /> {labels[k]}
        </li>
      ))}
    </ul>
  );
}
