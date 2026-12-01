import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";
import { areasFor } from "@/components/admin/areas";
import { AdminFrame } from "@/components/admin/AdminFrame";
import { ArrowRight, CalendarClock, CheckCircle2, FilePlus2, Megaphone, Plus, ShieldCheck, UserPlus } from "lucide-react";

export const metadata: Metadata = { title: "ศูนย์ควบคุม | FA Thailand Technical" };

const DAY = 86_400_000;

// ศูนย์ควบคุม: หน้าแรกของแอดมิน/เจ้าหน้าที่หลังเข้าสู่ระบบ — งานค้างของทุกหมวดในหน้าเดียว + ทางเข้าระบบจัดการทุกหมวด + ทางลัดงานที่ทำบ่อย
export default async function AdminHubPage() {
  const user = await requireStaff();
  const isAdmin = user.role === "ADMIN";
  const now = new Date();
  const zero = Promise.resolve(0);

  const [editRequests, renewals, applicants, errors, academyApps, academyMembers, academyExpiring, coachExpiring] = await Promise.all([
    isAdmin ? prisma.profileEditRequest.count({ where: { status: "PENDING" } }) : zero,
    isAdmin ? prisma.licenseRenewal.count({ where: { status: "PENDING" } }) : zero,
    isAdmin ? prisma.application.count({ where: { status: "PENDING" } }) : zero,
    isAdmin ? prisma.errorLog.count({ where: { resolved: false } }).catch(() => 0) : zero,
    prisma.academyApplication.count({ where: { status: "SUBMITTED" } }),
    prisma.academyMember.count({ where: { status: "PENDING" } }),
    prisma.academyLicence.count({ where: { status: "ACTIVE", expiresAt: { gte: now, lte: new Date(now.getTime() + 60 * DAY) }, academy: { active: true } } }),
    prisma.licenseRecord.count({ where: { expireDate: { gte: now, lte: new Date(now.getTime() + 30 * DAY) } } }),
  ]);

  // งานค้าง: ต้องตัดสินใจ (urgent) ขึ้นก่อน · ข้อมูลเพื่อทราบ (info) ตามหลัง
  const tasks = [
    { show: isAdmin, n: applicants, label: "ผู้สมัครอบรมรออนุมัติ", area: "ศูนย์อบรมผู้ฝึกสอน", href: "/course-sessions", urgent: true },
    { show: isAdmin, n: renewals, label: "คำขอต่ออายุใบอนุญาต", area: "ศูนย์อบรมผู้ฝึกสอน", href: "/renewals", urgent: true },
    { show: isAdmin, n: editRequests, label: "คำขอแก้ไขข้อมูลผู้ฝึกสอน", area: "ศูนย์อบรมผู้ฝึกสอน", href: "/requests", urgent: true },
    { show: true, n: academyApps, label: "ใบสมัคร Academy Licensing รอตรวจ", area: "Academy Licensing", href: "/academies/manage/applications", urgent: true },
    { show: true, n: academyMembers, label: "คำขอสิทธิ์ดูแลอคาเดมีรออนุมัติ", area: "Academy Licensing", href: "/academies/manage/accounts", urgent: true },
    { show: isAdmin, n: errors, label: "ข้อผิดพลาดของระบบที่ยังไม่แก้", area: "ระบบ", href: "/errors", urgent: true },
    { show: true, n: coachExpiring, label: "ใบอนุญาตผู้ฝึกสอนจะหมดอายุใน 30 วัน", area: "ศูนย์อบรมผู้ฝึกสอน", href: isAdmin ? "/renewals?tab=expiring" : "/coaches", urgent: false },
    { show: true, n: academyExpiring, label: "ใบอนุญาตอคาเดมีจะหมดอายุใน 60 วัน", area: "Academy Licensing", href: "/academies/manage/licences?tab=expiring", urgent: false },
  ].filter((t) => t.show);
  const pending = tasks.filter((t) => t.n > 0);
  const urgentTotal = pending.filter((t) => t.urgent).reduce((s, t) => s + t.n, 0);

  const quick = [
    { show: isAdmin, label: "เพิ่มผู้ฝึกสอน", href: "/coaches", icon: UserPlus },
    { show: isAdmin, label: "เปิดรับสมัครรุ่นอบรม", href: "/course-sessions", icon: Plus },
    { show: true, label: "เพิ่มอคาเดมี", href: "/academies/manage/academies/new", icon: ShieldCheck },
    { show: true, label: "เพิ่มข่าวประกาศ", href: "/announcements", icon: Megaphone },
    { show: true, label: "เพิ่มบทความ", href: "/training-centre/manage", icon: FilePlus2 },
    { show: true, label: "เพิ่มกิจกรรมในปฏิทิน", href: "/calendar", icon: CalendarClock },
  ].filter((q) => q.show);

  return (
    <AdminFrame area="hub" title="ศูนย์ควบคุม" user={user} items={[{ href: "/admin", label: "งานที่ต้องทำ", icon: "tasks" }]}>
    <div className="min-h-screen bg-slate-50">

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <p className="text-sm text-slate-500">{now.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">{urgentTotal > 0 ? `มีงานรอคุณ ${urgentTotal.toLocaleString()} รายการ` : pending.length > 0 ? "ไม่มีงานรออนุมัติ — มีเรื่องที่ควรดู" : "ไม่มีงานค้าง"}</h1>

        {/* ===== งานที่ต้องทำ ===== */}
        <section aria-label="งานที่ต้องทำ" className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <p className="border-b border-slate-200 px-5 py-3 text-sm font-semibold text-slate-900">งานที่ต้องทำ</p>
            {pending.length === 0 ? (
              <p className="flex items-center gap-3 px-5 py-10 text-sm text-slate-500">
                <CheckCircle2 className="h-6 w-6 flex-none text-emerald-500" />
                ทุกหมวดเคลียร์หมดแล้ว — ไม่มีรายการรออนุมัติหรือรอตรวจ
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {pending.map((t) => {
                  return (
                    <li key={t.label}>
                      <Link href={t.href} className="group flex items-center gap-4 px-5 py-3 hover:bg-slate-50">
                        <span className={`w-10 flex-none text-right text-lg font-semibold tabular-nums ${t.urgent ? "text-amber-700" : "text-slate-500"}`}>
                          {t.n.toLocaleString()}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-slate-900">{t.label}</span>
                          <span className="block text-xs text-slate-500">{t.area}</span>
                        </span>
                        <ArrowRight className="h-4 w-4 flex-none text-slate-300 group-hover:text-slate-600" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* ทางลัดงานที่ทำบ่อย */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <p className="border-b border-slate-200 px-5 py-3 text-sm font-semibold text-slate-900">ทางลัด</p>
            <ul className="divide-y divide-slate-100">
              {quick.map(({ label, href, icon: Icon }) => (
                <li key={label}>
                  <Link href={href} className="flex items-center gap-3 px-5 py-2.5 text-sm text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900">
                    <Icon className="h-4 w-4 flex-none text-slate-400" />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ===== ระบบจัดการแต่ละหมวด ===== */}
        <section aria-label="ระบบจัดการ" className="mt-10">
          <h2 className="text-base font-semibold text-slate-900">ระบบจัดการ</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {areasFor(isAdmin).map((a) => {
              const Icon = a.icon;
              const shortcuts = (a.shortcuts ?? []).filter((s) => isAdmin || !s.adminOnly);
              return (
                <li key={a.key} className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300">
                  <Link href={a.href} className="group flex flex-1 items-start gap-3 p-4">
                    <Icon className="mt-0.5 h-5 w-5 flex-none text-slate-400 group-hover:text-slate-700" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-slate-900 group-hover:underline">{a.label}</span>
                      <span className="mt-0.5 block text-sm text-slate-500">{a.desc}</span>
                    </span>
                  </Link>
                  {shortcuts.length > 0 && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-100 px-4 py-2.5 pl-12 text-xs">
                      {shortcuts.map((s) => (
                        <Link key={s.href} href={s.href} className="text-slate-600 hover:text-slate-900 hover:underline">
                          {s.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </main>
    </div>
    </AdminFrame>
  );
}
