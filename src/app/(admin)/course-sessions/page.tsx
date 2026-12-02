import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { SESSION_STATUS } from "@/lib/course/workflow";
import { ModalTrigger } from "@/components/ui/Modal";
import { SessionForm } from "@/components/course/SessionForm";
import { CopyLinkButton } from "@/components/course/CopyLinkButton";
import { Plus } from "lucide-react";
import { PageHeader, btn } from "@/components/admin/ui";

function formatDate(date: Date | null) {
  if (!date) return null;
  return date.toLocaleDateString("th-TH", { year: "numeric", month: "short", day: "numeric" });
}

export default async function AdminCoursesPage() {
  const [sessions, counts, generalCourses] = await Promise.all([
    prisma.courseSession.findMany({
      include: { course: true },
      orderBy: [{ createdAt: "desc" }],
    }),
    prisma.application.groupBy({ by: ["courseSessionId", "status"], _count: true }),
    prisma.course.findMany({ where: { courseType: "GENERAL" }, orderBy: { title: "asc" }, select: { id: true, title: true } }),
  ]);

  const countOf = (sessionId: number, status: string) =>
    counts.find((c) => c.courseSessionId === sessionId && c.status === status)?._count ?? 0;

  const now = new Date();
  const buddhistYear = now.getFullYear() + 543;
  const active = sessions.filter((s) => s.status !== "COMPLETED");
  const done = sessions.filter((s) => s.status === "COMPLETED");

  // แถวละหนึ่งรุ่น (กดทั้งแถวเพื่อจัดการรุ่น) · บอกงานถัดไปที่ต้องทำใต้ชื่อรุ่น
  const row = (s: (typeof sessions)[number]) => {
    const pending = countOf(s.id, "PENDING");
    const approved = countOf(s.id, "APPROVED");
    const passed = countOf(s.id, "PASSED");
    const ended = s.endDate != null && s.endDate < now;
    const status = SESSION_STATUS[s.status] ?? SESSION_STATUS.CLOSED;
    const hint = pending > 0 ? `มีผู้สมัครรออนุมัติ ${pending} คน` : approved > 0 && ended ? `อบรมจบแล้ว — รอยืนยันผล ${approved} คน` : null;
    const num = (n: number, tone: string) => <span className={`tabular-nums ${n ? tone : "text-slate-300"}`}>{n}</span>;

    return (
      <li key={s.id}>
        <Link
          href={`/course-sessions/${s.id}`}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-3 text-sm transition-colors hover:bg-slate-50 md:grid-cols-[minmax(0,1fr)_11rem_repeat(3,4.5rem)]"
        >
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-slate-900">{s.course.title}</span>
              <span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ring-1 ${status.className}`}>{status.label}</span>
            </span>
            <span className="block text-slate-500">
              {s.name}
              {s.venue ? ` · ${s.venue}` : ""}
            </span>
            {hint && <span className="mt-0.5 block text-xs font-medium text-amber-700">{hint}</span>}
          </span>
          <span className="hidden text-slate-600 md:block">
            {s.startDate || s.endDate ? `${formatDate(s.startDate) ?? ""} – ${formatDate(s.endDate) ?? ""}` : "–"}
          </span>
          <span className="text-right md:hidden">
            {num(pending, "font-medium text-amber-700")} / {num(approved, "text-slate-900")} / {num(passed, "text-emerald-700")}
          </span>
          <span className="hidden text-right md:block">{num(pending, "font-medium text-amber-700")}</span>
          <span className="hidden text-right md:block">{num(approved, "text-slate-900")}</span>
          <span className="hidden text-right md:block">{num(passed, "text-emerald-700")}</span>
        </Link>
      </li>
    );
  };

  const table = (title: string, list: typeof sessions) => (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-b border-slate-200 bg-slate-50 px-5 py-2.5 text-xs text-slate-500 md:grid-cols-[minmax(0,1fr)_11rem_repeat(3,4.5rem)]">
        <span className="font-medium text-slate-700">
          {title} ({list.length})
        </span>
        <span className="hidden md:block">วันที่อบรม</span>
        <span className="text-right md:hidden">รออนุมัติ / เข้าอบรม / ผ่าน</span>
        <span className="hidden text-right md:block">รออนุมัติ</span>
        <span className="hidden text-right md:block">เข้าอบรม</span>
        <span className="hidden text-right md:block">ผ่าน</span>
      </div>
      <ul className="divide-y divide-slate-100">{list.map(row)}</ul>
    </section>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="หลักสูตรอบรม"
        description="เปิดรุ่น → อนุมัติผู้เข้าอบรม → ยืนยันผล แล้วระบบออกใบอนุญาตให้ทั้งรุ่น"
        actions={
          <>
            {active.some((s) => s.status === "OPEN") && <CopyLinkButton path="/coach-center" label="คัดลอกลิงก์รับสมัคร" className={btn.secondary} />}
            <ModalTrigger
              label="เปิดรุ่นอบรมใหม่"
              buttonClassName={btn.primary}
              buttonContent={
                <>
                  <Plus className="h-4 w-4" />
                  เปิดรุ่นอบรมใหม่
                </>
              }
            >
              <SessionForm generalCourses={generalCourses} suggestedName={`รุ่นที่ 1/${buddhistYear}`} />
            </ModalTrigger>
          </>
        }
      />

      {active.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
          ยังไม่มีรุ่นที่กำลังเปิด — กด &ldquo;เปิดรุ่นอบรมใหม่&rdquo; เพื่อเริ่มรับสมัคร
        </div>
      ) : (
        table("กำลังดำเนินการ", active)
      )}

      {done.length > 0 && table("จบรุ่นแล้ว", done)}
    </div>
  );
}
