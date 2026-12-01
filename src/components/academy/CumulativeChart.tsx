"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

// จำนวนสะสมรายปี (เส้นเดียว + พื้นจาง) — หน้าภาพรวม Academy Licensing
export function CumulativeChart({ data, name, color = "#1a3a6b" }: { data: { year: string; total: number }[]; name: string; color?: string }) {
  if (data.length === 0) return <div className="flex h-56 items-center justify-center text-sm text-slate-400">ยังไม่มีข้อมูล</div>;
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="cumulative-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.18} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#eef1f6" />
        <XAxis dataKey="year" tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={{ stroke: "#e2e8f0" }} tickLine={false} />
        <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <Tooltip
          cursor={{ stroke: "#cbd5e1" }}
          contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12, boxShadow: "0 4px 12px rgb(15 23 42 / 0.08)" }}
          formatter={(v) => [`${Number(v).toLocaleString()} แห่ง`, name]}
          labelFormatter={(l) => `ปี ${l}`}
        />
        <Area type="monotone" dataKey="total" name={name} stroke={color} strokeWidth={2} fill="url(#cumulative-fill)" dot={{ r: 3, fill: color }} activeDot={{ r: 5 }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
