import { canManage } from "@/lib/auth/permissions";
import { coachName } from "@/lib/coach/name";
import Link from "next/link";
import { ChevronRight, Download } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireArea } from "@/lib/auth";
import { LicenseTierBars } from "@/components/admin/LicenseTierBars";
import { PrintButton } from "@/components/admin/PrintButton";
import { PageHeader, Panel, SectionTitle, Stat, StatGrid, Tabs, btn } from "@/components/admin/ui";
import { progressData, sessionProgress } from "@/lib/course/progress";
import { resitTodos } from "@/lib/course/resits";
import { sessionEnded } from "@/lib/course/instructors";
import { LICENSE_TYPES, labelFor, CORE_LICENSE_PROGRESSION } from "@/lib/constants";
import { getHeroSummary } from "@/lib/coach/query";
import { DASHBOARD_TABS } from "./tabs";

type DashboardSearchParams = {
  window?: string;
};

const CORE_TIERS_TOP_DOWN = [...CORE_LICENSE_PROGRESSION].reverse();
const SIDE_LICENSE_TYPES = LICENSE_TYPES.map((t) => t.value).filter((v) => !CORE_LICENSE_PROGRESSION.includes(v));

const fmtDate = (d: Date) => d.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric" });

type Todo = { key: string; title: string; detail?: string; href: string; tone: "warn" | "info" };

// งานที่รอทำของศูนย์อบรม (แอดมินเห็นครบ · เจ้าหน้าที่เห็นเฉพาะงานประเมินวิทยากร)
async function loadTodos(isAdmin: boolean, now: Date): Promise<{ todos: Todo[]; upcoming: { id: number; title: string; when: string; applicants: number; instructors: string; short: boolean }[] }> {
  const sessions = await prisma.courseSession.findMany({ include: { course: { select: { title: true, licenseType: true } } }, orderBy: { startDate: "asc" } });
  const data = await progressData(sessions.map((s) => s.id));
  const rows = sessions.map((s) => {
    const d = data(s.id);
    return { s, d, ...sessionProgress({ status: s.status, endDate: s.endDate, instructorsNeeded: s.instructorsNeeded, licenseType: s.course.licenseType, ...d }, now) };
  });
  const label = (s: (typeof sessions)[number]) => `${s.course.title} ${s.name}`;
  const todos: Todo[] = [];
  const in30 = new Date(now.getTime() + 30 * 86_400_000);

  if (isAdmin) {
    for (const r of rows.filter((r) => r.d.counts.pending > 0))
      todos.push({ key: `p${r.s.id}`, title: `ผู้สมัครรออนุมัติ ${r.d.counts.pending} คน`, detail: label(r.s), href: `/course-sessions/${r.s.id}?tab=applicants`, tone: "warn" });
    for (const r of rows.filter((r) => r.ended && r.d.counts.approved > 0))
      todos.push({ key: `r${r.s.id}`, title: `อบรมจบแล้ว รอบันทึกผล ${r.d.counts.approved} คน`, detail: label(r.s), href: `/course-sessions/${r.s.id}?tab=results`, tone: "warn" });
    const resit = await resitTodos(now);
    if (resit.requests) todos.push({ key: "resitask", title: `ขอสอบซ่อมร่วมรุ่น รออนุมัติ ${resit.requests} คน`, href: "/course-sessions/resits", tone: "warn" });
    if (resit.toGrade) todos.push({ key: "regrade", title: `สอบซ่อมเสร็จแล้ว รอบันทึกผล ${resit.toGrade} คน`, href: "/course-sessions/resits", tone: "warn" });
    if (resit.placeable) todos.push({ key: "resit", title: `ติดสอบซ่อม ${resit.placeable} คน ไปสอบกับรุ่นถัดไปได้แล้ว`, href: "/course-sessions/resits", tone: "info" });
    const interested = rows.filter((r) => !r.ended && r.s.status !== "COMPLETED" && r.d.interested > 0);
    if (interested.length)
      todos.push({
        key: "alloc",
        title: `วิทยากรลงชื่อรอจัดสรร ${interested.reduce((t, r) => t + r.d.interested, 0)} คน`,
        detail: `${interested.length} รุ่น`,
        href: "/instructors/allocation?f=waiting",
        tone: "warn",
      });
    for (const r of rows.filter((r) => r.s.status !== "COMPLETED" && r.d.assigned === 0 && r.d.interested === 0 && r.s.startDate && r.s.startDate > now && r.s.startDate <= in30))
      todos.push({ key: `n${r.s.id}`, title: "ใกล้วันอบรมแต่ยังไม่มีวิทยากร", detail: `${label(r.s)} · เริ่ม ${fmtDate(r.s.startDate!)}`, href: `/course-sessions/${r.s.id}?tab=instructors`, tone: "warn" });
  }
  const evalWaiting = rows.filter((r) => r.ended && r.d.assigned > r.d.staffEvaluated);
  if (evalWaiting.length)
    todos.push({
      key: "eval",
      title: `รอเจ้าหน้าที่ประเมินวิทยากร ${evalWaiting.reduce((t, r) => t + r.d.assigned - r.d.staffEvaluated, 0)} คน`,
      detail: `${evalWaiting.length} รุ่นที่อบรมจบแล้ว`,
      href: "/instructors/evaluations?todo=1",
      tone: "info",
    });
  if (isAdmin) {
    const [renewals, edits, unsigned] = await Promise.all([
      prisma.licenseRenewal.count({ where: { status: "PENDING" } }),
      prisma.profileEditRequest.count({ where: { status: "PENDING" } }),
      prisma.certificateSignature.count({ where: { imageData: null, signToken: { not: null }, signTokenExpiresAt: { gt: now } } }),
    ]);
    if (renewals) todos.push({ key: "renew", title: `คำขอต่ออายุใบอนุญาตรอตรวจ ${renewals} รายการ`, href: "/renewals", tone: "warn" });
    if (edits) todos.push({ key: "edit", title: `คำขอแก้ไขข้อมูลรอตรวจ ${edits} รายการ`, href: "/requests", tone: "warn" });
    if (unsigned) todos.push({ key: "sign", title: `ลายเซ็นใบประกาศรอเจ้าของเซ็น ${unsigned} รายการ`, detail: "ส่งลิงก์ไปแล้ว ยังไม่ได้เซ็น", href: "/signatures", tone: "info" });
  }

  const upcoming = rows
    .filter((r) => r.s.status !== "COMPLETED" && !sessionEnded(r.s, now) && r.s.startDate && r.s.startDate.getTime() - now.getTime() < 60 * 86_400_000)
    .slice(0, 6)
    .map((r) => ({
      id: r.s.id,
      title: label(r.s),
      when: `${fmtDate(r.s.startDate!)}${r.s.endDate ? ` – ${fmtDate(r.s.endDate)}` : ""}`,
      applicants: r.d.counts.pending + r.d.counts.approved,
      instructors: `${r.d.assigned}${r.s.instructorsNeeded ? `/${r.s.instructorsNeeded}` : ""}`,
      short: r.d.assigned === 0 || (r.s.instructorsNeeded != null && r.d.assigned < r.s.instructorsNeeded),
    }));
  return { todos, upcoming };
}

export default async function Home({ searchParams }: { searchParams: Promise<DashboardSearchParams> }) {
  await requireArea("coach");
  const params = await searchParams;
  const alertWindowMonths = params.window === "6" ? 6 : 3;
  const user = await getCurrentUser();
  const isAdmin = canManage(user, "coach");

  const now = new Date();
  const alertWindowDate = new Date(now);
  alertWindowDate.setMonth(alertWindowDate.getMonth() + alertWindowMonths);
  const in90Days = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 90);

  const [recentCoaches, expiringLicenses, summary, expiring90, activeInstructors, { todos, upcoming }] = await Promise.all([
    prisma.coach.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { _count: { select: { licenseRecords: true } } },
    }),
    prisma.licenseRecord.findMany({
      where: { expireDate: { gte: now, lte: alertWindowDate } },
      orderBy: { expireDate: "asc" },
      include: { coach: true },
      take: 20,
    }),
    getHeroSummary(CORE_TIERS_TOP_DOWN, SIDE_LICENSE_TYPES),
    prisma.licenseRecord.count({ where: { expireDate: { gte: now, lte: in90Days } } }),
    prisma.instructor.count({ where: { isActive: true } }),
    loadTodos(isAdmin, now),
  ]);

  return (
    <div className="space-y-10">
      <div>
        <PageHeader
          title="ภาพรวม"
          description="งานที่รอทำของศูนย์อบรม และตัวเลขผู้ฝึกสอนที่มีใบอนุญาต AFC/FAT ทั้งระบบ"
          actions={
            <>
              <PrintButton />
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- file download endpoint, not a page route */}
              <a href="/coaches/export" className={btn.secondary}>
                <Download className="h-4 w-4" />
                ส่งออก Excel
              </a>
            </>
          }
        />
        <Tabs tabs={DASHBOARD_TABS} active="overview" />
      </div>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section>
          <SectionTitle aside={todos.length ? `${todos.length} เรื่อง` : undefined}>งานที่รอทำ</SectionTitle>
          {todos.length === 0 ? (
            <p className="rounded-2xl bg-white shadow-adm px-6 py-8 text-sm text-slate-500">ไม่มีงานค้าง — ทุกรุ่นเรียบร้อย</p>
          ) : (
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-adm">
              {todos.map((t) => (
                <li key={t.key}>
                  <Link href={t.href} className="group flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-slate-50">
                    <span aria-hidden className={`h-9 w-1 flex-none rounded-full ${t.tone === "warn" ? "bg-amber-400" : "bg-slate-300"}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-900">{t.title}</span>
                      {t.detail && <span className="block truncate text-[13px] text-slate-500">{t.detail}</span>}
                    </span>
                    <ChevronRight className="h-4 w-4 flex-none text-slate-300 group-hover:text-slate-600" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <SectionTitle aside={isAdmin ? <Link href="/course-sessions" className={btn.link}>รุ่นทั้งหมด</Link> : undefined}>รุ่นที่จะเริ่มใน 60 วัน</SectionTitle>
          {upcoming.length === 0 ? (
            <p className="rounded-2xl bg-white shadow-adm px-6 py-8 text-sm text-slate-500">ยังไม่มีรุ่นที่จะเริ่มเร็วๆ นี้</p>
          ) : (
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-adm">
              {upcoming.map((u) => {
                const body = (
                  <>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-900">{u.title}</span>
                      <span className="block text-[13px] text-slate-500">{u.when}</span>
                    </span>
                    <span className="flex-none text-right text-[13px] text-slate-500">
                      ผู้เข้าอบรม <b className="tabular-nums text-slate-900">{u.applicants}</b>
                      <br />
                      วิทยากร <b className={`tabular-nums ${u.short ? "text-red-600" : "text-slate-900"}`}>{u.instructors}</b>
                    </span>
                  </>
                );
                return (
                  <li key={u.id}>
                    {isAdmin ? (
                      <Link href={`/course-sessions/${u.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50">
                        {body}
                      </Link>
                    ) : (
                      <div className="flex items-center gap-4 px-5 py-3.5">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <StatGrid cols={4}>
        <Stat label="ผู้ฝึกสอนที่มีใบอนุญาต" value={summary.total.toLocaleString()} hint={`มีเลข ID AFC ${summary.withAfc.toLocaleString()} คน`} href="/coaches" />
        <Stat
          label={summary.latestYear != null ? `จบอบรมในปี ${summary.latestYear}` : "จบอบรมปีล่าสุด"}
          value={summary.latestYear != null ? summary.trainedLatestYear.toLocaleString() : "–"}
          href="/reports"
        />
        <Stat label="ใบอนุญาตหมดอายุใน 90 วัน" value={expiring90.toLocaleString()} tone={expiring90 > 0 ? "warn" : "default"} href={isAdmin ? "/renewals?tab=expiring" : "#expiring"} />
        <Stat label="วิทยากรที่ใช้งานอยู่" value={activeInstructors.toLocaleString()} hint={`สโมสรที่มีข้อมูลผู้ฝึกสอน ${summary.clubsCovered.toLocaleString()}`} href="/instructors" />
      </StatGrid>

      <Panel title="ผู้ฝึกสอนตามระดับใบอนุญาต" description="นับจากใบอนุญาตปัจจุบันของแต่ละคน" actions={<span className="text-sm text-slate-500">รวม <b className="font-semibold text-slate-900">{summary.total.toLocaleString()}</b> คน</span>}>
        <LicenseTierBars summary={summary} />
      </Panel>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Panel
          id="expiring"
          className="scroll-mt-24 xl:col-span-3"
          flush
          title="ใบอนุญาตใกล้หมดอายุ"
          description={`${expiringLicenses.length} รายการ ภายใน ${alertWindowMonths} เดือน`}
          actions={
            <div className="flex rounded-lg border border-slate-200 p-0.5 text-sm">
              {[3, 6].map((m) => (
                <Link
                  key={m}
                  href={`/dashboard?window=${m}`}
                  aria-current={alertWindowMonths === m ? "true" : undefined}
                  className={`rounded-md px-2.5 py-1 font-medium ${alertWindowMonths === m ? "bg-slate-100 text-slate-900" : "text-slate-500 hover:text-slate-900"}`}
                >
                  {m} เดือน
                </Link>
              ))}
            </div>
          }
        >
          {expiringLicenses.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">ไม่มีใบอนุญาตที่หมดอายุภายใน {alertWindowMonths} เดือนนี้</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-left text-[13px] text-slate-500">
                <tr>
                  <th className="px-5 py-2 font-medium">ผู้ฝึกสอน</th>
                  <th className="px-3 py-2 font-medium">ระดับ</th>
                  <th className="px-3 py-2 font-medium">หมดอายุ</th>
                  <th className="px-5 py-2 text-right font-medium">เหลือ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expiringLicenses.map((record) => {
                  const daysLeft = Math.ceil((record.expireDate!.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                  return (
                    <tr key={record.id} className="hover:bg-slate-50">
                      <td className="max-w-0 truncate px-5 py-2.5">
                        <Link href={`/coaches/${record.coachId}`} className="font-medium text-slate-900 hover:text-adm-blue hover:underline">
                          {coachName(record.coach)}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">{labelFor(LICENSE_TYPES, record.licenseType)}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">{fmtDate(record.expireDate!)}</td>
                      <td className={`whitespace-nowrap px-5 py-2.5 text-right tabular-nums ${daysLeft <= 30 ? "font-medium text-red-600" : "text-slate-600"}`}>{daysLeft} วัน</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Panel>

        <Panel
          className="xl:col-span-2"
          flush
          title="ผู้ฝึกสอนที่เพิ่มล่าสุด"
          actions={
            <Link href="/coaches" className={`${btn.link} text-sm`}>
              ดูทั้งหมด
            </Link>
          }
        >
          {recentCoaches.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">ยังไม่มีข้อมูลผู้ฝึกสอน</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentCoaches.map((coach) => (
                <li key={coach.id}>
                  <Link href={`/coaches/${coach.id}`} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm hover:bg-slate-50">
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-slate-900">{coachName(coach)}</span>
                      <span className="block text-[13px] text-slate-500">{coach.afcId ?? "ยังไม่มี ID AFC"}</span>
                    </span>
                    <span className="flex-none text-[13px] text-slate-500">{coach._count.licenseRecords} ใบอนุญาต</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
