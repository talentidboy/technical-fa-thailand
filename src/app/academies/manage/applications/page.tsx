import { requireArea } from "@/lib/auth";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { APPLICATION_KINDS, APPLICATION_STATUS } from "@/lib/academy/portal";
import { thaiDate } from "@/lib/academy";
import { AcademyCrest } from "@/components/academy/AcademyCrest";
import { Card, Empty, LevelMark, PageBody, PageHeader, TabLinks, btn } from "@/components/academy/ManageUi";


const TABS = ["SUBMITTED", "NEEDS_FIX", "DRAFT", "APPROVED", "REJECTED"] as const;

// ข้อความเมื่อแท็บนั้นไม่มีรายการ
const EMPTY: Record<(typeof TABS)[number], string> = {
  SUBMITTED: "ไม่มีใบสมัครรอตรวจ",
  NEEDS_FIX: "ไม่มีใบสมัครที่รออคาเดมีแก้ไข",
  DRAFT: "ไม่มีใบสมัครที่กำลังกรอก",
  APPROVED: "ยังไม่มีใบสมัครที่อนุมัติ",
  REJECTED: "ไม่มีใบสมัครที่ไม่อนุมัติ",
};

// คิวใบสมัคร — ใบที่รอตรวจเรียงจากส่งก่อน
export default async function ManageApplicationsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireArea("academy");
  const sp = await searchParams;
  const status = TABS.includes(sp.status as (typeof TABS)[number]) ? sp.status! : "SUBMITTED";
  const [counts, apps] = await Promise.all([
    prisma.academyApplication.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.academyApplication.findMany({
      where: { status },
      include: { academy: { select: { nameEn: true, nameTh: true, province: true, logoUrl: true } }, evidence: { select: { status: true } } },
      orderBy: status === "SUBMITTED" ? { submittedAt: "asc" } : { updatedAt: "desc" },
    }),
  ]);
  const n = (s: string) => counts.find((c) => c.status === s)?._count._all ?? 0;

  return (
    <>
      <PageHeader title="ใบสมัคร" description="เอกสารที่อคาเดมีส่งมาขอใบอนุญาต เรียงจากที่ส่งก่อน">
        <TabLinks
          active={status}
          tabs={TABS.map((s) => ({ key: s, href: `/academies/manage/applications?status=${s}`, label: APPLICATION_STATUS[s].label, count: n(s), alert: s === "SUBMITTED" && n(s) > 0 }))}
        />
      </PageHeader>
      <PageBody>
        <Card flush>
          {apps.length === 0 ? (
            <Empty>{EMPTY[status as (typeof TABS)[number]]}</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-3xl text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">อคาเดมี</th>
                    <th className="px-3 py-2.5 font-medium">ระดับที่ขอ</th>
                    <th className="px-3 py-2.5 font-medium">ประเภท</th>
                    <th className="px-3 py-2.5 font-medium">{status === "DRAFT" ? "เริ่มกรอก" : "วันที่ส่ง"}</th>
                    <th className="w-44 px-3 py-2.5 font-medium">ความคืบหน้าการตรวจ</th>
                    <th className="px-5 py-2.5 font-medium">
                      <span className="sr-only">เปิด</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {apps.map((a) => {
                    const reviewed = a.evidence.filter((e) => e.status !== "PENDING").length;
                    const passed = a.evidence.filter((e) => e.status === "PASS").length;
                    const total = a.evidence.length;
                    return (
                      <tr key={a.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <AcademyCrest name={a.academy.nameEn} logoUrl={a.academy.logoUrl} level={a.level} size="xs" />
                            <div className="min-w-0">
                              <Link href={`/academies/manage/applications/${a.id}`} className="font-medium text-slate-900 hover:text-indigo-700 hover:underline">
                                {a.academy.nameEn}
                              </Link>
                              {a.academy.province && <p className="text-xs text-slate-500">{a.academy.province}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <LevelMark level={a.level} />
                        </td>
                        <td className="px-3 py-3 text-slate-600">{APPLICATION_KINDS[a.kind]}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-600">{thaiDate(a.submittedAt ?? a.createdAt)}</td>
                        <td className="px-3 py-3">
                          <div className="flex h-1.5 overflow-hidden rounded-full bg-slate-100" title={`ผ่าน ${passed} · ตรวจแล้ว ${reviewed} จาก ${total} ข้อ`}>
                            <span className="bg-emerald-500" style={{ width: `${total ? (passed / total) * 100 : 0}%` }} />
                            <span className="bg-amber-400" style={{ width: `${total ? ((reviewed - passed) / total) * 100 : 0}%` }} />
                          </div>
                          <p className="mt-1 text-xs tabular-nums text-slate-500">
                            ตรวจแล้ว {reviewed}/{total} · ผ่าน {passed}
                          </p>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Link href={`/academies/manage/applications/${a.id}`} className={`${status === "SUBMITTED" ? btn.primary : btn.secondary} h-8 px-3 text-xs`}>
                            {status === "SUBMITTED" ? "เปิดตรวจ" : "ดู"}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </PageBody>
    </>
  );
}
