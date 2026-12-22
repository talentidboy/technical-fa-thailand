import { canManage } from "@/lib/auth/permissions";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { sessionEnded, sessionInstructorData } from "@/lib/course/instructors";
import { SessionInstructors } from "@/components/course/SessionInstructors";
import { Chip, EmptyBox, PageHeader, btn } from "@/components/admin/ui";
import { CalendarDays, MapPin, Users } from "lucide-react";

export const metadata = { title: "จัดสรรวิทยากร | ศูนย์อบรมผู้ฝึกสอน" };

const fmt = (d: Date | null) => (d ? d.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric" }) : "ไม่กำหนด");

type Filter = "all" | "waiting" | "short";

// จัดสรรวิทยากร: รุ่นที่ยังไม่จบทุกรุ่นในหน้าเดียว — ดูว่าใครลงชื่อสนใจรุ่นไหน แล้วมอบหมาย/ไม่เลือก/เพิ่มเอง
export default async function AllocationPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const user = await getCurrentUser();
  if (!user || !canManage(user, "coach")) redirect("/instructors");
  const { f } = await searchParams;
  const filter: Filter = f === "waiting" || f === "short" ? f : "all";
  const now = new Date();

  const sessions = (
    await prisma.courseSession.findMany({
      where: { status: { not: "COMPLETED" } },
      include: {
        course: { select: { title: true, licenseType: true } },
        _count: { select: { applications: { where: { status: { in: ["PENDING", "APPROVED"] } } } } },
      },
      orderBy: [{ startDate: "asc" }, { id: "asc" }],
    })
  ).filter((s) => !sessionEnded(s, now));

  const data = await sessionInstructorData(sessions.map((s) => s.id));
  const blocks = sessions.map((s) => {
    const links = data.bySession(s.id);
    const assigned = links.filter((l) => l.status === "ASSIGNED").length;
    const waiting = links.filter((l) => l.status === "INTERESTED").length;
    const short = assigned === 0 || (s.instructorsNeeded != null && assigned < s.instructorsNeeded);
    return { s, links, assigned, waiting, short };
  });
  const shown = blocks.filter((b) => (filter === "waiting" ? b.waiting > 0 : filter === "short" ? b.short : true));
  const count = { all: blocks.length, waiting: blocks.filter((b) => b.waiting > 0).length, short: blocks.filter((b) => b.short).length };

  const chip = (key: Filter, label: string) => (
    <Link
      href={key === "all" ? "/instructors/allocation" : `/instructors/allocation?f=${key}`}
      aria-current={filter === key ? "true" : undefined}
      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm ${filter === key ? "bg-[#04223a] text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:text-slate-900"}`}
    >
      {label}
      <span className="tabular-nums opacity-70">{count[key]}</span>
    </Link>
  );

  return (
    <div className="space-y-8">
      <PageHeader
        title="จัดสรรวิทยากร"
        description="วิทยากรลงชื่อรุ่นที่สนใจจากพอร์ทัลวิทยากร — เลือกมอบหมายเป็นวิทยากรหลักหรือวิทยากรร่วม หรือเพิ่มเองได้เลยโดยไม่ต้องรอลงชื่อ"
        actions={
          <Link href="/instructors" className={btn.secondary}>
            รายชื่อวิทยากร
          </Link>
        }
      />

      <div className="flex flex-wrap gap-2">
        {chip("all", "รุ่นที่ยังไม่จบ")}
        {chip("waiting", "มีคนลงชื่อรอ")}
        {chip("short", "วิทยากรยังไม่ครบ")}
      </div>

      {shown.length === 0 ? (
        <EmptyBox title={blocks.length === 0 ? "ไม่มีรุ่นอบรมที่ยังไม่จบ" : "ไม่มีรุ่นในกลุ่มนี้"}>
          {blocks.length === 0 ? (
            <Link href="/course-sessions" className={btn.link}>
              เปิดรุ่นอบรมใหม่
            </Link>
          ) : null}
        </EmptyBox>
      ) : (
        <div className="space-y-6">
          {shown.map(({ s, links, assigned, waiting, short }) => (
            <section key={s.id} className="rounded-xl border border-slate-200 bg-white">
              <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
                <div className="min-w-0">
                  <Link href={`/course-sessions/${s.id}?tab=instructors`} className="text-base font-semibold text-slate-900 hover:underline">
                    {s.course.title} · {s.name}
                  </Link>
                  <p className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-4 w-4 text-slate-400" />
                      {fmt(s.startDate)} – {fmt(s.endDate)}
                    </span>
                    {s.venue && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-slate-400" />
                        {s.venue}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-4 w-4 text-slate-400" />
                      ผู้เข้าอบรม {s._count.applications}
                      {s.capacity ? `/${s.capacity}` : ""} คน
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {waiting > 0 && <Chip tone="warn">ลงชื่อรอ {waiting}</Chip>}
                  <Chip tone={short ? "bad" : "good"}>
                    วิทยากร {assigned}
                    {s.instructorsNeeded ? `/${s.instructorsNeeded}` : ""} คน
                  </Chip>
                </div>
              </header>
              <div className="px-6 py-5">
                <SessionInstructors sessionId={s.id} needed={s.instructorsNeeded} links={links} pool={data.poolFor(s.id)} compact />
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
