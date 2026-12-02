import { coachName } from "@/lib/coach/name";
import Link from "next/link";
import { Download } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { LicenseTierBars } from "@/components/admin/LicenseTierBars";
import { PrintButton } from "@/components/admin/PrintButton";
import { PageHeader, Panel, Stat, StatGrid, Tabs, btn } from "@/components/admin/ui";
import { LICENSE_TYPES, labelFor, CORE_LICENSE_PROGRESSION } from "@/lib/constants";
import { getHeroSummary } from "@/lib/coach/query";
import { DASHBOARD_TABS } from "./tabs";

type DashboardSearchParams = {
  window?: string;
};

const CORE_TIERS_TOP_DOWN = [...CORE_LICENSE_PROGRESSION].reverse();
const SIDE_LICENSE_TYPES = LICENSE_TYPES.map((t) => t.value).filter((v) => !CORE_LICENSE_PROGRESSION.includes(v));

const fmtDate = (d: Date) => d.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });

export default async function Home({ searchParams }: { searchParams: Promise<DashboardSearchParams> }) {
  const params = await searchParams;
  const alertWindowMonths = params.window === "6" ? 6 : 3;
  const user = await getCurrentUser();
  const isAdmin = user?.role === "ADMIN";

  const now = new Date();
  const alertWindowDate = new Date(now);
  alertWindowDate.setMonth(alertWindowDate.getMonth() + alertWindowMonths);
  const in90Days = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 90);

  const [recentCoaches, expiringLicenses, summary, expiring90, pendingRequests] = await Promise.all([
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
    isAdmin ? prisma.profileEditRequest.count({ where: { status: "PENDING" } }) : Promise.resolve(0),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <PageHeader
          title="แดชบอร์ด"
          description="ผู้ฝึกสอนที่มีใบอนุญาต AFC/FAT ทั้งระบบ (ไม่นับผู้ที่สมัครบัญชีอย่างเดียว)"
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

      <StatGrid cols={isAdmin ? 5 : 4}>
        <Stat label="ผู้ฝึกสอนที่มีใบอนุญาต" value={summary.total.toLocaleString()} hint={`มีเลข ID AFC ${summary.withAfc.toLocaleString()} คน`} href="/coaches" />
        <Stat
          label={summary.latestYear != null ? `จบอบรมในปี ${summary.latestYear}` : "จบอบรมปีล่าสุด"}
          value={summary.latestYear != null ? summary.trainedLatestYear.toLocaleString() : "–"}
          href="/reports"
        />
        <Stat label="สโมสรที่มีข้อมูลผู้ฝึกสอน" value={summary.clubsCovered.toLocaleString()} />
        <Stat label="ใบอนุญาตหมดอายุใน 90 วัน" value={expiring90.toLocaleString()} tone={expiring90 > 0 ? "warn" : "default"} href="#expiring" />
        {isAdmin && <Stat label="คำขอแก้ไขข้อมูลรอตรวจ" value={pendingRequests.toLocaleString()} tone={pendingRequests > 0 ? "danger" : "default"} href="/requests" />}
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
              <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-500">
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
                        <Link href={`/coaches/${record.coachId}`} className="font-medium text-slate-900 hover:text-[#073c5e] hover:underline">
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
                      <span className="block text-xs text-slate-500">{coach.afcId ?? "ยังไม่มี ID AFC"}</span>
                    </span>
                    <span className="flex-none text-xs text-slate-500">{coach._count.licenseRecords} ใบอนุญาต</span>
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
