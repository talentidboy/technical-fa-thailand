import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { minuteNow } from "@/lib/cached-db";

// ความเร็วจากผู้ใช้จริง (Core Web Vitals) — เก็บจากเบราว์เซอร์ของผู้เข้าชมทุกหน้า (components/WebVitals.tsx)
// แสดงค่า p75 (75% ของการเปิดหน้าเร็วกว่าค่านี้) ตามเกณฑ์ของ Google · ไม่มีข้อมูลส่วนตัว
const METRICS = [
  { key: "LCP", label: "LCP — เนื้อหาหลักขึ้นครบ", good: 2500, poor: 4000, unit: "ms" },
  { key: "INP", label: "INP — ตอบสนองเมื่อกด/แตะ", good: 200, poor: 500, unit: "ms" },
  { key: "CLS", label: "CLS — หน้ากระโดดระหว่างโหลด", good: 0.1, poor: 0.25, unit: "" },
  { key: "FCP", label: "FCP — เห็นอะไรครั้งแรก", good: 1800, poor: 3000, unit: "ms" },
  { key: "TTFB", label: "TTFB — เซิร์ฟเวอร์เริ่มตอบ", good: 800, poor: 1800, unit: "ms" },
] as const;
type MetricKey = (typeof METRICS)[number]["key"];
const META = Object.fromEntries(METRICS.map((m) => [m.key, m])) as Record<MetricKey, (typeof METRICS)[number]>;

const fmt = (k: MetricKey, v: number | null) => (v == null ? "—" : k === "CLS" ? v.toFixed(2) : `${Math.round(v).toLocaleString("en-US")} ms`);
const tone = (k: MetricKey, v: number | null) =>
  v == null ? "text-slate-400" : v <= META[k].good ? "text-emerald-700" : v <= META[k].poor ? "text-amber-700" : "text-red-700";

export default async function WebVitalsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN") redirect("/dashboard");
  const days = (await searchParams).days === "7" ? 7 : 28;
  const since = new Date(minuteNow().getTime() - days * 86_400_000);

  const [overall, byPath] = await Promise.all([
    prisma.$queryRaw<{ metric: MetricKey; device: string; n: number; p75: number }[]>`
      select metric, device, count(*)::int as n, percentile_cont(0.75) within group (order by value) as p75
      from web_vitals where created_at >= ${since} group by metric, device`,
    prisma.$queryRaw<{ path: string; n: number; lcp: number | null; inp: number | null; cls: number | null }[]>`
      select path,
        count(*) filter (where metric = 'LCP')::int as n,
        percentile_cont(0.75) within group (order by value) filter (where metric = 'LCP') as lcp,
        percentile_cont(0.75) within group (order by value) filter (where metric = 'INP') as inp,
        percentile_cont(0.75) within group (order by value) filter (where metric = 'CLS') as cls
      from web_vitals where created_at >= ${since}
      group by path order by n desc limit 25`,
  ]);
  const cell = (k: MetricKey, device: string) => overall.find((r) => r.metric === k && r.device === device);
  const total = overall.filter((r) => r.metric === "LCP").reduce((t, r) => t + r.n, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">ความเร็วจากผู้ใช้จริง</h1>
          <p className="mt-1 text-sm text-slate-500">
            วัดจากเบราว์เซอร์ของผู้เข้าชมจริง {days} วันล่าสุด ({total.toLocaleString("en-US")} ครั้งที่เปิดหน้า) — ค่า p75 คือ 75% ของการเปิดหน้าเร็วกว่าค่านี้ ·
            สีเขียว = ดี · เหลือง = ควรปรับ · แดง = ช้า (เกณฑ์ของ Google)
          </p>
        </div>
        <div className="flex overflow-hidden rounded-lg border border-slate-200 bg-white text-sm font-medium">
          {[7, 28].map((d) => (
            <Link key={d} href={`/dashboard/web-vitals?days=${d}`} className={`px-3.5 py-2 ${d === days ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-50"}`}>
              {d} วัน
            </Link>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-100 text-left text-xs font-semibold text-slate-500">
            <tr>
              <th className="px-5 py-3">ค่า (p75)</th>
              <th className="px-5 py-3 text-right">มือถือ</th>
              <th className="px-5 py-3 text-right">คอมพิวเตอร์</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {METRICS.map((m) => (
              <tr key={m.key}>
                <td className="px-5 py-3 text-slate-700">{m.label}</td>
                {["mobile", "desktop"].map((d) => {
                  const c = cell(m.key, d);
                  return (
                    <td key={d} className={`px-5 py-3 text-right font-semibold tabular-nums ${tone(m.key, c?.p75 ?? null)}`}>
                      {fmt(m.key, c?.p75 ?? null)}
                      <span className="ml-1.5 text-xs font-normal text-slate-400">{c ? `(${c.n.toLocaleString("en-US")})` : ""}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-3">
          <h2 className="font-semibold text-slate-900">แยกตามหน้า (25 หน้าที่เปิดมากที่สุด)</h2>
        </div>
        {byPath.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-slate-400">ยังไม่มีข้อมูล — ค่าจะเริ่มเข้ามาเมื่อมีผู้เปิดหน้าเว็บหลังอัปเดตนี้</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-slate-100 text-left text-xs font-semibold text-slate-500">
              <tr>
                <th className="px-5 py-3">หน้า</th>
                <th className="px-5 py-3 text-right">ครั้ง</th>
                <th className="px-5 py-3 text-right">LCP</th>
                <th className="px-5 py-3 text-right">INP</th>
                <th className="px-5 py-3 text-right">CLS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {byPath.map((r) => (
                <tr key={r.path}>
                  <td className="max-w-md truncate px-5 py-2.5 font-mono text-xs text-slate-700">{r.path}</td>
                  <td className="px-5 py-2.5 text-right tabular-nums text-slate-500">{r.n.toLocaleString("en-US")}</td>
                  <td className={`px-5 py-2.5 text-right font-semibold tabular-nums ${tone("LCP", r.lcp)}`}>{fmt("LCP", r.lcp)}</td>
                  <td className={`px-5 py-2.5 text-right font-semibold tabular-nums ${tone("INP", r.inp)}`}>{fmt("INP", r.inp)}</td>
                  <td className={`px-5 py-2.5 text-right font-semibold tabular-nums ${tone("CLS", r.cls)}`}>{fmt("CLS", r.cls)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
