import Link from "next/link";
import { requireCoach } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MarkNotificationsRead } from "@/components/coach/MarkNotificationsRead";
import { Callout, Chip, EmptyBox, PageHeader, btn, cardCls } from "@/components/admin/ui";
import { ChevronRight } from "lucide-react";

export const metadata = { title: "การแจ้งเตือน — ศูนย์อบรมผู้ฝึกสอน" };

const TONE: Record<string, string> = {
  COURSE_PASSED: "bg-emerald-500",
  LICENSE_ISSUED: "bg-emerald-500",
  RENEWAL_APPROVED: "bg-emerald-500",
  APPLICATION_APPROVED: "bg-sky-500",
  PROFILE_APPROVED: "bg-sky-500",
  LICENSE_EXPIRING_90: "bg-amber-400",
  LICENSE_EXPIRING_30: "bg-orange-500",
  LICENSE_EXPIRED: "bg-red-500",
  CONFIRM_REQUEST: "bg-amber-400",
  COURSE_RESIT: "bg-amber-400",
  INSTRUCTOR_ASSIGNED: "bg-sky-500",
  COURSE_FAILED: "bg-red-500",
  APPLICATION_REJECTED: "bg-red-500",
  RENEWAL_REJECTED: "bg-red-500",
  PROFILE_REJECTED: "bg-red-500",
};

export default async function NotificationsPage() {
  const user = await requireCoach();
  const [items, coach] = await Promise.all([
    prisma.notification.findMany({ where: { coachId: user.coachId! }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.coach.findUnique({ where: { id: user.coachId! }, select: { email: true } }),
  ]);
  const hasUnread = items.some((n) => !n.readAt);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <MarkNotificationsRead hasUnread={hasUnread} />
      <PageHeader title="การแจ้งเตือน" description="ผลการสมัครและการอบรม การต่ออายุ และใบอนุญาตที่ใกล้หมดอายุ" />
      {!coach?.email && (
        <Callout
          tone="warn"
          title="เพิ่มอีเมลเพื่อรับแจ้งเตือนทางอีเมลด้วย"
          action={
            <Link href="/me/settings#profile" className={btn.secondary}>
              เพิ่มอีเมล
            </Link>
          }
        />
      )}
      {items.length === 0 ? (
        <EmptyBox title="ยังไม่มีการแจ้งเตือน" />
      ) : (
        <ul className={`divide-y divide-adm-line overflow-hidden ${cardCls}`}>
          {items.map((n) => {
            const body = (
              <div className="flex gap-4 px-5 py-5 sm:px-6">
                <span className={`mt-2 h-2.5 w-2.5 flex-none rounded-full ${TONE[n.type] ?? "bg-slate-400"}`} />
                <div className="min-w-0 flex-1">
                  <p className={n.readAt ? "font-medium" : "font-semibold"}>
                    {n.title} {!n.readAt && <Chip tone="navy">ใหม่</Chip>}
                  </p>
                  {n.body && <p className="mt-1 text-[15px] leading-relaxed text-adm-soft">{n.body}</p>}
                  <p className="mt-1.5 text-sm text-adm-faint">
                    {n.createdAt.toLocaleString("th-TH", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" })}
                  </p>
                </div>
                {n.href && <ChevronRight className="mt-1 h-5 w-5 flex-none text-adm-faint" />}
              </div>
            );
            return (
              <li key={n.id}>
                {n.href ? (
                  <Link href={n.href} className="block transition-colors hover:bg-adm-bg">
                    {body}
                  </Link>
                ) : (
                  body
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
