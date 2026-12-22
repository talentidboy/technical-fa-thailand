import { requireArea } from "@/lib/auth";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { AUDIT_ACTIONS } from "@/lib/audit-actions";
import { PageBody, PageHeader, TabLinks, btn } from "@/components/academy/ManageUi";
import { HISTORY_TYPES, HistoryTimeline, historyType, type HistoryType } from "@/components/academy/HistoryTimeline";
import { ChevronLeft, ChevronRight } from "lucide-react";

const PAGE = 50;

// บันทึกการแก้ไขทั้งหมดของ Academy Licensing (ใครทำอะไร เมื่อไร) — ไทม์ไลน์แยกตามวัน กรองตามประเภท
export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ type?: string; page?: string }> }) {
  await requireArea("academy");
  const sp = await searchParams;
  const all = Object.keys(AUDIT_ACTIONS).filter((k) => k.startsWith("ACADEMY_"));
  const type = sp.type && sp.type in HISTORY_TYPES ? (sp.type as HistoryType) : null;
  const actionsOf = (t: HistoryType) => all.filter((a) => historyType(a) === t);
  const where = type ? { action: { in: actionsOf(type) } } : { action: { startsWith: "ACADEMY_" } };
  const [total, counts] = await Promise.all([
    prisma.auditLog.count({ where }),
    Promise.all((Object.keys(HISTORY_TYPES) as HistoryType[]).map(async (t) => [t, await prisma.auditLog.count({ where: { action: { in: actionsOf(t) } } })] as const)),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const page = Math.min(pages, Math.max(1, Number(sp.page) || 1));
  const logs = await prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE });
  // ชื่ออคาเดมีของแต่ละรายการ (อคาเดมีที่ถูกลบไปแล้วจะไม่มีชื่อ — สรุปของรายการลบมีชื่ออยู่แล้ว)
  const ids = [...new Set(logs.map((l) => (l.details as { academyId?: unknown } | null)?.academyId).filter((x): x is number => typeof x === "number"))];
  const academies = new Map((await prisma.academy.findMany({ where: { id: { in: ids } }, select: { id: true, nameEn: true } })).map((a) => [a.id, a.nameEn]));
  const href = (p: number, t: HistoryType | null = type) => `/academies/manage/activity?${new URLSearchParams({ ...(t ? { type: t } : {}), ...(p > 1 ? { page: String(p) } : {}) })}`;

  return (
    <>
      <PageHeader title="บันทึกการแก้ไข" description={`${total.toLocaleString()} รายการ · ใครทำอะไร เมื่อไร — กดชื่ออคาเดมีเพื่อดูประวัติของอคาเดมีนั้น`}>
        <TabLinks
          active={type ?? "all"}
          tabs={[
            { key: "all", href: href(1, null), label: "ทั้งหมด", count: counts.reduce((n, [, c]) => n + c, 0) },
            ...counts.map(([t, c]) => ({ key: t, href: href(1, t), label: HISTORY_TYPES[t].label, count: c })),
          ]}
        />
      </PageHeader>
      <PageBody>
        {logs.length === 0 ? (
          <p className="rounded-3xl bg-white px-5 py-12 text-center text-sm text-slate-400 ring-1 ring-slate-200">ยังไม่มีรายการ</p>
        ) : (
          <HistoryTimeline logs={logs} academies={academies} />
        )}
        {pages > 1 && (
          <nav aria-label="หน้า" className="flex items-center justify-between gap-2 text-sm">
            {page > 1 ? (
              <Link href={href(page - 1)} className={btn.secondary}>
                <ChevronLeft className="h-4 w-4" />
                ใหม่กว่า
              </Link>
            ) : (
              <span />
            )}
            <span className="text-slate-500">
              หน้า {page} / {pages}
            </span>
            {page < pages ? (
              <Link href={href(page + 1)} className={btn.secondary}>
                เก่ากว่า
                <ChevronRight className="h-4 w-4" />
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </PageBody>
    </>
  );
}
