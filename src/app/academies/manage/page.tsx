import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { AUDIT_ACTIONS } from "@/lib/audit-actions";
import { ACADEMY_LEVELS, LEVEL_META, daysUntil, isLevel, showPublicly, thaiDate } from "@/lib/academy";
import { APPLICATION_KINDS } from "@/lib/academy-portal";
import { loadAcademies } from "@/lib/academy-data";
import { issueCounts } from "@/lib/academy-issues";
import { Card, Empty, LevelMark, PageBody, PageHeader, btn, input } from "@/components/academy/ManageUi";
import { MultiSeriesBarChart } from "@/components/DashboardCharts";
import { Coin, LEVEL_TEXT } from "@/components/academy/PortalUi";
import { CumulativeChart } from "@/components/academy/CumulativeChart";
import { academyPoster } from "@/components/typefaces/academy";
import { ProvinceMap, provinceCodeByName } from "@/components/ProvinceMap";
import { BarChart3, CheckCircle2, ChevronRight, Download, History, ListTodo, MapPin, Plus, Search, TrendingUp, TriangleAlert } from "lucide-react";

const LEGACY = ["q", "level", "state", "province", "issue", "page"];
const QUEUE_LIMIT = 12;
// สีแผนที่: จำนวนอคาเดมีต่อจังหวัด (ค่าขั้นต่ำของแต่ละช่วง)
const MAP_BINS = [1, 2, 4, 8, 15];
const MAP_COLORS = ["#c3cee4", "#8fa3cf", "#5a76b5", "#2c4a8f", "#0b1f44"];

// ประเภทงานในคิว (เขียนเต็มชื่อคลาสให้ Tailwind เห็น)
const KIND = {
  app: { label: "ใบสมัคร", tone: "bg-indigo-50 text-indigo-700 ring-indigo-200" },
  member: { label: "คำขอผู้ดูแล", tone: "bg-slate-100 text-slate-700 ring-slate-200" },
  expired: { label: "หมดอายุแล้ว", tone: "bg-red-50 text-red-700 ring-red-200" },
  expiring: { label: "ใกล้หมดอายุ", tone: "bg-amber-50 text-amber-800 ring-amber-200" },
} as const;

type QueueItem = {
  key: string;
  kind: keyof typeof KIND;
  academy: string;
  level: string | null;
  detail: string;
  when: string;
  urgent?: boolean;
  href: string;
  action: string;
};

// หน้าแรกของระบบจัดการ Academy Licensing
// ตัวเลขสำคัญ 4 ช่อง → คิวงานที่รอทำ (รายการจริง พร้อมปุ่มทำต่อ เรียงตามความเร่งด่วน) → ด้านขวา: ระดับบนทำเนียบ / ข้อมูลที่ควรตรวจ / กิจกรรมล่าสุด
// → สถิติ (โครงเดียวกับแดชบอร์ดระบบเดิม): แผนที่ตามจังหวัด · อคาเดมีที่ได้รับการรับรองใหม่ต่อปีแยกระดับ · จำนวนสะสม
export default async function ManageDashboard({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  // ลิงก์เดิม /academies/manage?state=... (ตอนหน้านี้เป็นทะเบียน) → ส่งต่อไปหน้าทะเบียน
  const sp = await searchParams;
  const legacy = new URLSearchParams(Object.entries(sp).filter((e): e is [string, string] => LEGACY.includes(e[0]) && !!e[1]));
  if (legacy.size) redirect(`/academies/manage/academies?${legacy}`);

  const now = new Date();
  const [rows, apps, members, logs] = await Promise.all([
    loadAcademies(now),
    prisma.academyApplication.findMany({
      where: { status: "SUBMITTED" },
      include: { academy: { select: { nameEn: true } }, evidence: { select: { status: true } } },
      orderBy: { submittedAt: "asc" },
    }),
    prisma.academyMember.findMany({
      where: { status: "PENDING" },
      include: { academy: { select: { nameEn: true } }, user: { select: { email: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.auditLog.findMany({ where: { action: { startsWith: "ACADEMY_" } }, orderBy: { createdAt: "desc" }, take: 6 }),
  ]);

  const listed = rows.filter((a) => showPublicly(a.active, a.state));
  const live = rows.filter((a) => a.active);
  const expired = live.filter((a) => a.state === "expired").sort((a, b) => a.current!.expiresAt!.getTime() - b.current!.expiresAt!.getTime());
  const expiring = live.filter((a) => a.state === "expiring").sort((a, b) => a.current!.expiresAt!.getTime() - b.current!.expiresAt!.getTime());
  const unrated = rows.filter((a) => a.active && a.state === "pending").length;
  const issues = issueCounts(rows).sort((a, b) => b.n - a.n);
  const issueTotal = issues.reduce((n, i) => n + i.n, 0);

  // คิวงาน: ใบสมัคร (ส่งก่อนตรวจก่อน) → คำขอผู้ดูแล → ใบหมดอายุแล้ว → ใบใกล้หมดอายุ (ใกล้สุดก่อน)
  const queue: QueueItem[] = [
    ...apps.map((a) => ({
      key: `app-${a.id}`,
      kind: "app" as const,
      academy: a.academy.nameEn,
      level: a.level,
      detail: `${APPLICATION_KINDS[a.kind] ?? a.kind} · ตรวจแล้ว ${a.evidence.filter((e) => e.status !== "PENDING").length}/${a.evidence.length} ข้อ`,
      when: a.submittedAt ? `ส่ง ${thaiDate(a.submittedAt)}` : "",
      href: `/academies/manage/applications/${a.id}`,
      action: "ตรวจ",
      urgent: true,
    })),
    ...members.map((m) => ({
      key: `member-${m.id}`,
      kind: "member" as const,
      academy: m.academy.nameEn,
      level: null,
      detail: `${m.name} (${m.user.email}) ขอเป็นผู้ดูแล`,
      when: `ขอ ${thaiDate(m.createdAt)}`,
      href: "/academies/manage/accounts",
      action: "ตรวจคำขอ",
      urgent: true,
    })),
    ...[...expired, ...expiring].map((a) => {
      const d = daysUntil(a.current!.expiresAt!, now);
      return {
        key: `lic-${a.id}`,
        kind: (d < 0 ? "expired" : "expiring") as "expired" | "expiring",
        academy: a.nameEn,
        level: a.level,
        detail: `ใบอนุญาต${a.current!.licenceNo ? ` ${a.current!.licenceNo}` : ""} หมดอายุ ${thaiDate(a.current!.expiresAt)}`,
        when: d < 0 ? `เกินมา ${-d} วัน` : `อีก ${d} วัน`,
        href: `/academies/manage/${a.id}?tab=licences&do=renew`,
        action: "ต่ออายุ",
        urgent: d < 0 || d <= 14,
      };
    }),
  ];

  const levelCount = (l: (typeof ACADEMY_LEVELS)[number]) => listed.filter((a) => a.level === l).length;
  const levels = [...ACADEMY_LEVELS].reverse();
  const ratedTotal = levels.reduce((n, l) => n + levelCount(l), 0);

  // แผนที่: อคาเดมีบนทำเนียบต่อจังหวัด
  const provinceCounts = new Map<string, number>();
  for (const a of listed) if (a.province) provinceCounts.set(a.province, (provinceCounts.get(a.province) ?? 0) + 1);
  const mapValues: Record<number, number> = {};
  for (const [name, n] of provinceCounts) {
    const code = provinceCodeByName(name);
    if (code != null) mapValues[code] = n;
  }
  const topProvinces = [...provinceCounts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "th")).slice(0, 5);

  // ปีที่อคาเดมีได้รับการรับรองครั้งแรก (ใบแรกที่มีวันที่อนุมัติ) + ระดับของใบนั้น
  const firsts = rows.flatMap((a) => {
    const first = a.licences.filter((l) => l.approvedAt && isLevel(l.level)).sort((x, y) => x.approvedAt!.getTime() - y.approvedAt!.getTime())[0];
    return first ? [{ year: first.approvedAt!.getFullYear(), level: first.level! }] : [];
  });
  const firstYear = Math.min(now.getFullYear(), ...firsts.map((x) => x.year));
  const years = Array.from({ length: now.getFullYear() - firstYear + 1 }, (_, i) => firstYear + i);
  const perYear = years.map((y) => ({
    year: String(y + 543),
    ...Object.fromEntries(levels.map((l) => [l, firsts.filter((x) => x.year === y && x.level === l).length])),
  }));
  let running = 0;
  const cumulative = years.map((y) => {
    running += firsts.filter((x) => x.year === y).length;
    return { year: String(y + 543), total: running };
  });

  const kpis = [
    { label: "อคาเดมีบนทำเนียบ", value: listed.length, sub: `ในทะเบียนทั้งหมด ${rows.length.toLocaleString()} แห่ง`, href: "/academies/manage/academies", alert: false },
    { label: "ใบสมัครรอตรวจ", value: apps.length, sub: apps.length ? `เก่าสุดส่งเมื่อ ${thaiDate(apps[0].submittedAt)}` : "ไม่มีค้าง", href: "/academies/manage/applications", alert: apps.length > 0 },
    { label: "คำขอผู้ดูแลรออนุมัติ", value: members.length, sub: members.length ? "ตรวจตัวตนก่อนอนุมัติ" : "ไม่มีค้าง", href: "/academies/manage/accounts", alert: members.length > 0 },
    {
      label: "ใบอนุญาตต้องต่ออายุ",
      value: expired.length + expiring.length,
      sub: `หมดแล้ว ${expired.length} · ภายใน 60 วัน ${expiring.length}`,
      href: `/academies/manage/licences?tab=${expired.length ? "expired" : "expiring"}`,
      alert: expired.length + expiring.length > 0,
    },
  ];

  return (
    <>
      <PageHeader
        title="Academy Licensing"
        description={`ภาพรวมระบบรับรองมาตรฐานอคาเดมี · ข้อมูล ณ ${thaiDate(now, "long")}`}
        actions={
          <>
            <form action="/academies/manage/academies" className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input name="q" aria-label="ค้นหาอคาเดมี" placeholder="ค้นหาอคาเดมี" className={`${input} h-9 w-56 py-0 pl-9`} />
            </form>
            {/* ลิงก์ดาวน์โหลดไฟล์ (route handler) — ใช้ <a> ธรรมดา ไม่ให้ <Link> prefetch สร้างไฟล์ล่วงหน้า */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/academies/manage/export" className={btn.secondary}>
              <Download className="h-4 w-4" />
              ส่งออก Excel
            </a>
            <Link href="/academies/manage/academies/new" className={btn.primary}>
              <Plus className="h-4 w-4" />
              เพิ่มอคาเดมี
            </Link>
          </>
        }
      />
      <PageBody>
        {/* สรุปทำเนียบ: จำนวนทั้งหมด + เหรียญแต่ละระดับ · ขวา: งานที่ต้องดู */}
        <section aria-label="สรุป" className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 sm:px-6">
              <h2 className="font-bold text-[#0b1220]">อคาเดมีบนทำเนียบ</h2>
              <Link href="/academies/manage/academies" className={`${btn.link} text-xs`}>
                ดูทะเบียนทั้งหมด
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4">
              <div className="border-b border-slate-100 px-5 py-4 sm:border-b-0 sm:border-r">
                <p className={`${academyPoster.className} text-4xl font-bold tabular-nums text-[#0b1220]`}>{listed.length.toLocaleString()}</p>
                <p className="mt-1 text-xs text-slate-500">แห่ง · ในทะเบียน {rows.length.toLocaleString()}</p>
                {unrated > 0 && (
                  <Link href="/academies/manage/academies?level=PENDING" className="mt-1 inline-block text-xs text-sky-700 hover:underline">
                    ยังไม่ระบุระดับ {unrated}
                  </Link>
                )}
              </div>
              {levels.map((l, i) => (
                <Link
                  key={l}
                  href={`/academies/manage/academies?level=${l}`}
                  className={`group flex items-center gap-3 px-5 py-4 transition-colors hover:bg-[#f4f8fc] ${i < levels.length - 1 ? "sm:border-r sm:border-slate-100" : ""} ${i === 0 ? "border-b border-slate-100 sm:border-b-0" : ""}`}
                >
                  <Coin level={l} className="h-8 w-11 flex-none" />
                  <span>
                    <span className={`${academyPoster.className} block text-2xl font-bold tabular-nums leading-tight text-[#0b1220]`}>{levelCount(l)}</span>
                    <span className="block text-xs font-medium" style={{ color: LEVEL_TEXT[l] }}>
                      {LEVEL_META[l].label}
                      <span className="font-normal text-slate-400"> · {ratedTotal ? Math.round((levelCount(l) / ratedTotal) * 100) : 0}%</span>
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <ul className="divide-y divide-slate-100 overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200">
            {kpis.slice(1).map((k) => (
              <li key={k.label}>
                <Link href={k.href} className="group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-[#f4f8fc]">
                  <span className={`h-2 w-2 flex-none rounded-full ${k.alert ? "bg-[#ffd426] ring-2 ring-[#ffd426]/30" : "bg-slate-200"}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-slate-700">{k.label}</span>
                    <span className="block truncate text-xs text-slate-500">{k.sub}</span>
                  </span>
                  <span className={`${academyPoster.className} text-2xl font-bold tabular-nums ${k.alert ? "text-[#0b1220]" : "text-slate-300"}`}>{k.value.toLocaleString()}</span>
                  <ChevronRight className="h-4 w-4 flex-none text-slate-300 group-hover:text-slate-500" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          {/* คิวงานที่รอทำ */}
          <Card
            flush
            icon={ListTodo}
            title={`งานที่รอดำเนินการ (${queue.length})`}
            actions={queue.length > QUEUE_LIMIT ? <span className="text-xs text-slate-500">แสดง {QUEUE_LIMIT} รายการแรก</span> : null}
          >
            {queue.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-14 text-center">
                <CheckCircle2 className="h-10 w-10 text-emerald-500" />
                <p className="mt-3 font-medium text-slate-900">ไม่มีงานค้าง</p>
                <p className="mt-1 text-sm text-slate-500">ไม่มีใบสมัคร คำขอผู้ดูแล หรือใบอนุญาตที่ต้องต่ออายุ</p>
              </div>
            ) : (
              <>
                <ul className="divide-y divide-slate-100">
                  {queue.slice(0, QUEUE_LIMIT).map((q) => (
                    <li key={q.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 sm:flex-nowrap">
                      <span className={`w-24 flex-none rounded-md px-2 py-0.5 text-center text-[11px] font-medium ring-1 ${KIND[q.kind].tone}`}>{KIND[q.kind].label}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="truncate font-medium text-slate-900">{q.academy}</span>
                          {isLevel(q.level) && <LevelMark level={q.level} />}
                        </span>
                        <span className="block truncate text-xs text-slate-500">{q.detail}</span>
                      </span>
                      <span className={`hidden w-28 flex-none text-right text-xs tabular-nums sm:block ${q.kind === "expired" ? "font-medium text-red-600" : q.urgent && q.kind === "expiring" ? "font-medium text-amber-700" : "text-slate-500"}`}>
                        {q.when}
                      </span>
                      <Link href={q.href} className={`${q.kind === "app" ? btn.primary : btn.secondary} h-8 w-24 flex-none px-3 text-xs`}>
                        {q.action}
                      </Link>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-slate-100 px-5 py-2.5 text-xs">
                  <Link href="/academies/manage/applications" className={btn.link}>
                    ใบสมัครทั้งหมด
                  </Link>
                  <Link href="/academies/manage/accounts" className={btn.link}>
                    บัญชีอคาเดมี
                  </Link>
                  <Link href="/academies/manage/licences" className={btn.link}>
                    ใบอนุญาตทั้งหมด
                  </Link>
                </div>
              </>
            )}
          </Card>

          <div className="space-y-6">
            {/* ข้อมูลไม่ครบ: ไม่เร่งด่วน */}
            <Card title={issueTotal ? `ข้อมูลที่ควรตรวจสอบ (${issueTotal})` : "ข้อมูลที่ควรตรวจสอบ"} icon={TriangleAlert} flush>
              {issues.length === 0 ? (
                <p className="flex items-center gap-2 px-5 py-4 text-sm text-slate-600">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ข้อมูลครบถ้วน
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {issues.map((i) => (
                    <li key={i.key}>
                      <Link href={`/academies/manage/academies?issue=${i.key}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-slate-50">
                        <span className="min-w-0 flex-1 text-slate-700">{i.label}</span>
                        <span className="font-semibold tabular-nums text-slate-900">{i.n}</span>
                        <ChevronRight className="h-4 w-4 flex-none text-slate-300" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            {/* กิจกรรมล่าสุด */}
            <Card title="กิจกรรมล่าสุด" icon={History} flush actions={<Link href="/academies/manage/activity" className={`${btn.link} text-xs`}>ทั้งหมด</Link>}>
              {logs.length === 0 ? (
                <Empty>ยังไม่มีกิจกรรม</Empty>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {logs.map((log) => {
                    const meta = AUDIT_ACTIONS[log.action] ?? { label: log.action, tone: "bg-slate-100 text-slate-600" };
                    return (
                      <li key={log.id} className="px-5 py-2.5">
                        <span className="flex items-center justify-between gap-2">
                          <span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${meta.tone}`}>{meta.label}</span>
                          <span className="text-[11px] text-slate-400">{log.createdAt.toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Bangkok" })}</span>
                        </span>
                        <span className="mt-1 line-clamp-2 block text-xs text-slate-600">{log.summary}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>
        </div>

        {/* สถิติ */}
        <section aria-labelledby="stats" className="space-y-4">
          <h2 id="stats" className="flex items-center gap-2.5 text-lg font-bold text-[#0b1220]">
            <span aria-hidden className="h-6 w-1.5 rounded-full bg-[#1e96dc]" />
            สถิติอคาเดมี
          </h2>
          <div className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
            <Card title="อคาเดมีบนทำเนียบตามจังหวัด" icon={MapPin}>
              <ProvinceMap values={mapValues} bins={MAP_BINS} colors={MAP_COLORS} unit="แห่ง" title={`แผนที่จำนวนอคาเดมีตามจังหวัด ${listed.length} แห่ง`} className="mx-auto max-w-72" />
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                {[{ l: "0", c: "#e6e8ee" }, ...MAP_BINS.map((b, i) => ({ l: i === MAP_BINS.length - 1 ? `${b}+` : String(b), c: MAP_COLORS[i] }))].map((b) => (
                  <span key={b.l} className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ background: b.c }} />
                    {b.l}
                  </span>
                ))}
              </div>
              {topProvinces.length > 0 && (
                <ol className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-sm">
                  {topProvinces.map(([name, n], i) => (
                    <li key={name}>
                      <Link href={`/academies/manage/academies?province=${encodeURIComponent(name)}`} className="-mx-2 flex items-center gap-2 rounded-md px-2 py-1 hover:bg-slate-50">
                        <span className="w-4 text-xs tabular-nums text-slate-400">{i + 1}</span>
                        <span className="flex-1 text-slate-700">{name}</span>
                        <span className="font-semibold tabular-nums text-slate-900">{n}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
            </Card>

            <div className="min-w-0 space-y-6">
              <Card title="อคาเดมีที่ได้รับการรับรองใหม่ในแต่ละปี (แยกตามระดับที่ได้รับครั้งแรก)" icon={BarChart3}>
                <MultiSeriesBarChart
                  data={perYear}
                  xKey="year"
                  stacked
                  emptyMessage="ยังไม่มีข้อมูลวันที่อนุมัติใบอนุญาต"
                  series={[...levels].reverse().map((l) => ({ key: l, name: LEVEL_META[l].label, color: LEVEL_META[l].hex }))}
                />
              </Card>
              <Card title="จำนวนอคาเดมีที่เคยได้รับการรับรอง (สะสม)" icon={TrendingUp}>
                <CumulativeChart data={cumulative} name="อคาเดมีสะสม" />
              </Card>
            </div>
          </div>
        </section>
      </PageBody>
    </>
  );
}
