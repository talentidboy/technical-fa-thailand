import type { HeroSummary } from "@/lib/coach/query";
import { LICENSE_TYPES } from "@/lib/constants";

const LICENSE_LABEL_MAP = Object.fromEntries(LICENSE_TYPES.map((t) => [t.value, t.label]));

// ไล่โทนกรมท่า (แบรนด์ FA Thailand) จากระดับต้นไประดับสูง ปิดท้ายด้วยทอง = ระดับสูงสุด
const TIER_COLORS: Record<string, string> = {
  G: "#5a7cbe",
  C: "#2f5799",
  B: "#1a3a6b",
  A: "#142f57",
  PRO: "#c9a227",
};

// จำนวนผู้ฝึกสอนตามระดับใบอนุญาตปัจจุบัน — แท่งแนวนอน เรียงจาก PRO ลงมา (ข้อมูลต่างกันมาก เช่น 68 กับ 5,794 แท่งอ่านง่ายกว่าพีระมิด)
export function LicenseTierBars({ summary }: { summary: HeroSummary }) {
  const total = summary.total;
  const rows = summary.pyramid.map((d) => ({ tier: d.tier, label: LICENSE_LABEL_MAP[d.tier] ?? d.tier, count: d.count }));
  const max = Math.max(...rows.map((d) => d.count), 1);
  const side = summary.sideCounts.map((d) => `${LICENSE_LABEL_MAP[d.tier] ?? d.tier.replace(/_/g, " ")} (${d.count})`);

  return (
    <div>
      <ul className="space-y-1.5">
        {rows.map((d) => {
          const pct = total > 0 ? (d.count / total) * 100 : 0;
          // ค่าน้อยมากยังเห็นเป็นขีดเล็ก ไม่หายไปเลย — ตัวเลขจริงอยู่ด้านขวาเสมอ
          const width = d.count === 0 ? 0 : Math.max(1.5, (d.count / max) * 100);
          const color = TIER_COLORS[d.tier] ?? "#94a3b8";
          return (
            <li
              key={d.tier}
              title={`${d.label}: ${d.count.toLocaleString()} คน (${pct.toFixed(1)}%)`}
              className="grid grid-cols-[4rem_minmax(0,1fr)_7.5rem] items-center gap-3 py-1 sm:grid-cols-[5rem_minmax(0,1fr)_8.5rem]"
            >
              <span className="text-sm font-medium text-slate-700">{d.label}</span>
              <span className="relative h-5 overflow-hidden rounded bg-slate-100">
                <span className="absolute inset-y-0 left-0 rounded" style={{ width: `${width}%`, backgroundColor: color }} />
              </span>
              <span className="text-right text-sm tabular-nums">
                <span className="font-semibold text-slate-900">{d.count.toLocaleString()}</span>
                <span className="ml-1.5 text-xs text-slate-400">{pct.toFixed(1)}%</span>
              </span>
            </li>
          );
        })}
      </ul>
      {side.length > 0 && (
        <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">ใบอนุญาตเฉพาะทาง (นอกลำดับหลัก): {side.join(" · ")}</p>
      )}
    </div>
  );
}
