import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AUDIT_ACTIONS, AUDIT_AREAS, auditActionsIn } from "@/lib/audit-actions";
import { parseId } from "@/lib/route-id";
import { EmptyBox, PageHeader, Tabs, btn, cardCls, inputCls } from "@/components/admin/ui";

export const metadata = { title: "บันทึกการแก้ไข | ผู้ดูแลระบบ" };

const PAGE_SIZE = 50;
const DAYS = [
  { value: "7", label: "7 วันล่าสุด" },
  { value: "30", label: "30 วันล่าสุด" },
  { value: "365", label: "1 ปีล่าสุด" },
];
const day = (d: Date) => d.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", weekday: "long", day: "numeric", month: "long", year: "numeric" });
const time = (d: Date) => d.toLocaleTimeString("th-TH", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit" });

// บันทึกการแก้ไข: ดูทีละหมวดงาน (ไม่รวมกัน) เรียงตามวัน · กรองตามสิ่งที่ทำ / ช่วงเวลา / ผู้ฝึกสอน
export default async function AuditPage({ searchParams }: { searchParams: Promise<{ area?: string; action?: string; coach?: string; days?: string; page?: string }> }) {
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN") redirect("/admin");
  const sp = await searchParams;
  const area = AUDIT_AREAS.find((a) => a.key === sp.area) ?? AUDIT_AREAS[0];
  const actions = auditActionsIn(area.key);
  const action = actions.find((a) => a === sp.action);
  const coachId = area.key === "coach" ? parseId(sp.coach) : null;
  const days = DAYS.find((d) => d.value === sp.days)?.value;
  const page = Math.max(1, parseId(sp.page) ?? 1);
  const where = {
    action: action ?? { in: actions },
    ...(coachId ? { coachId } : {}),
    ...(days ? { createdAt: { gte: new Date(new Date().getTime() - Number(days) * 86_400_000) } } : {}),
  };
  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    prisma.auditLog.count({ where }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = Boolean(action || days || coachId);
  const href = (p: number) =>
    `/audit?${new URLSearchParams({ area: area.key, ...(action ? { action } : {}), ...(days ? { days } : {}), ...(coachId ? { coach: String(coachId) } : {}), ...(p > 1 ? { page: String(p) } : {}) })}`;

  const byDay = new Map<string, typeof logs>();
  for (const l of logs) byDay.set(day(l.createdAt), [...(byDay.get(day(l.createdAt)) ?? []), l]);

  return (
    <div className="space-y-6">
      <PageHeader title="บันทึกการแก้ไข" description="ใครทำอะไร เมื่อไร — เลือกดูทีละหมวดงาน" />
      <Tabs tabs={AUDIT_AREAS.map((a) => ({ key: a.key, href: `/audit?area=${a.key}`, label: a.label }))} active={area.key} />

      <form key={href(1)} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="area" value={area.key} />
        {coachId && <input type="hidden" name="coach" value={coachId} />}
        <div className="w-full sm:w-64">
          <select name="action" aria-label="สิ่งที่ทำ" defaultValue={action ?? ""} className={inputCls}>
            <option value="">ทุกรายการ</option>
            {actions.map((a) => (
              <option key={a} value={a}>
                {AUDIT_ACTIONS[a].label}
              </option>
            ))}
          </select>
        </div>
        <div className="w-full sm:w-44">
          <select name="days" aria-label="ช่วงเวลา" defaultValue={days ?? ""} className={inputCls}>
            <option value="">ทุกช่วงเวลา</option>
            {DAYS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
        </div>
        <button className={btn.secondary}>แสดง</button>
        {filtered && (
          <Link href={`/audit?area=${area.key}`} className={btn.ghost}>
            ล้างตัวกรอง
          </Link>
        )}
        <span className="ml-auto text-sm text-adm-soft">
          {coachId ? `ผู้ฝึกสอน #${coachId} · ` : ""}
          {total.toLocaleString()} รายการ
        </span>
      </form>

      {logs.length === 0 ? (
        <EmptyBox title="ยังไม่มีบันทึกการแก้ไข">{filtered ? "ลองล้างตัวกรอง" : `เมื่อมีการแก้ไขข้อมูลใน “${area.label}” จะขึ้นที่นี่`}</EmptyBox>
      ) : (
        [...byDay].map(([label, items]) => (
          <section key={label}>
            <h2 className="mb-2 normal-case text-sm font-medium text-adm-soft">{label}</h2>
            <ul className={`divide-y divide-adm-line ${cardCls}`}>
              {items.map((a) => (
                <li key={a.id} className="flex gap-5 px-6 py-4">
                  <time className="w-12 flex-none pt-0.5 text-sm tabular-nums text-adm-faint">{time(a.createdAt)}</time>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] text-adm-ink">{a.summary}</p>
                    <p className="mt-0.5 text-sm text-adm-soft">
                      {AUDIT_ACTIONS[a.action]?.label ?? a.action} · โดย {a.actorEmail}
                      {a.coachId && (
                        <>
                          {" · "}
                          <Link href={`/coaches/${a.coachId}`} className={btn.link}>
                            เปิดประวัติผู้ฝึกสอน
                          </Link>
                        </>
                      )}
                    </p>
                    {a.details != null && (
                      <details className="mt-1.5">
                        <summary className="cursor-pointer text-sm text-adm-faint hover:text-adm-ink">รายละเอียด</summary>
                        <pre className="mt-2 max-h-64 overflow-auto rounded-xl bg-adm-bg p-4 text-[13px] leading-relaxed text-adm-soft">{JSON.stringify(a.details, null, 2)}</pre>
                      </details>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      {pages > 1 && (
        <nav aria-label="หน้า" className="flex items-center justify-between gap-2 text-sm text-adm-soft">
          {page > 1 ? (
            <Link href={href(page - 1)} className={btn.small}>
              ใหม่กว่า
            </Link>
          ) : (
            <span />
          )}
          หน้า {page} / {pages}
          {page < pages ? (
            <Link href={href(page + 1)} className={btn.small}>
              เก่ากว่า
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
