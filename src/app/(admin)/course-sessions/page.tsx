import { requireArea } from "@/lib/auth";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { SESSION_STATUS } from "@/lib/course/workflow";
import { progressData, sessionProgress } from "@/lib/course/progress";
import { ModalTrigger } from "@/components/ui/Modal";
import { SessionForm } from "@/components/course/SessionForm";
import { CopyLinkButton } from "@/components/course/CopyLinkButton";
import { ChevronRight, Plus } from "lucide-react";
import { EmptyBox, PageHeader, SectionTitle, StepDots, btn } from "@/components/admin/ui";

export const metadata = { title: "รุ่นอบรม | ศูนย์อบรมผู้ฝึกสอน" };

function formatDate(date: Date | null) {
  if (!date) return null;
  return date.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", year: "numeric", month: "short", day: "numeric" });
}

// รายการรุ่นอบรม: รุ่นที่มีงานรอทำขึ้นก่อน พร้อมบอกงานถัดไปของแต่ละรุ่น · กดแถวเพื่อเข้าไปทำงานของรุ่นนั้น
export default async function CourseSessionsPage() {
  await requireArea("coach");
  const [sessions, generalCourses] = await Promise.all([
    prisma.courseSession.findMany({ include: { course: true }, orderBy: [{ startDate: "desc" }, { createdAt: "desc" }] }),
    prisma.course.findMany({ where: { courseType: "GENERAL" }, orderBy: { title: "asc" }, select: { id: true, title: true } }),
  ]);
  const data = await progressData(sessions.map((s) => s.id));
  const now = new Date();
  const buddhistYear = now.getFullYear() + 543;

  const rows = sessions.map((s) => {
    const d = data(s.id);
    const pr = sessionProgress({ status: s.status, endDate: s.endDate, instructorsNeeded: s.instructorsNeeded, licenseType: s.course.licenseType, ...d }, now);
    return { s, d, ...pr };
  });
  const byStart = (a: (typeof rows)[number], b: (typeof rows)[number]) => (a.s.startDate?.getTime() ?? Infinity) - (b.s.startDate?.getTime() ?? Infinity);
  const todo = rows.filter((r) => r.s.status !== "COMPLETED" && r.next).sort((a, b) => (a.next!.tone === b.next!.tone ? byStart(a, b) : a.next!.tone === "warn" ? -1 : 1));
  const running = rows.filter((r) => r.s.status !== "COMPLETED" && !r.next).sort(byStart);
  const done = rows.filter((r) => r.s.status === "COMPLETED");

  const row = ({ s, d, steps, next }: (typeof rows)[number]) => {
    const status = SESSION_STATUS[s.status] ?? SESSION_STATUS.CLOSED;
    const live = d.counts.pending + d.counts.approved + d.counts.passed + d.counts.failed;
    const short = s.status !== "COMPLETED" && (d.assigned === 0 || (s.instructorsNeeded != null && d.assigned < s.instructorsNeeded));
    return (
      <li key={s.id}>
        <Link
          href={`/course-sessions/${s.id}${next ? `?tab=${next.tab}` : ""}`}
          className="group grid gap-x-6 gap-y-3 px-6 py-4 transition-colors hover:bg-slate-50 md:grid-cols-[minmax(0,1fr)_15rem_repeat(3,4.5rem)_1rem] md:items-center"
        >
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-900">{s.course.title}</span>
              <span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ring-1 ${status.className}`}>{status.label}</span>
            </span>
            <span className="mt-0.5 block text-sm text-slate-500">
              {s.name}
              {s.startDate || s.endDate ? ` · ${formatDate(s.startDate) ?? ""} – ${formatDate(s.endDate) ?? ""}` : ""}
              {s.venue ? ` · ${s.venue}` : ""}
            </span>
          </span>
          <span className="flex flex-col gap-1.5">
            <StepDots steps={steps} />
            <span className={`text-xs ${next ? (next.tone === "warn" ? "font-medium text-amber-700" : "text-slate-600") : "text-slate-400"}`}>
              {next ? next.title : s.status === "COMPLETED" ? "จบรุ่นแล้ว" : "ไม่มีงานค้าง"}
            </span>
          </span>
          <span className="flex gap-6 text-sm md:contents">
            <span className="md:text-right">
              <span className="block tabular-nums text-slate-900">{live}</span>
              <span className="block text-[11px] text-slate-400 md:hidden">ผู้สมัคร</span>
            </span>
            <span className="md:text-right">
              <span className={`block tabular-nums ${short ? "text-red-600" : "text-slate-900"}`}>
                {d.assigned}
                {s.instructorsNeeded ? `/${s.instructorsNeeded}` : ""}
              </span>
              <span className="block text-[11px] text-slate-400 md:hidden">วิทยากร</span>
            </span>
            <span className="md:text-right">
              <span className={`block tabular-nums ${d.counts.passed ? "text-emerald-700" : "text-slate-300"}`}>{d.counts.passed}</span>
              <span className="block text-[11px] text-slate-400 md:hidden">ผ่าน</span>
            </span>
          </span>
          <ChevronRight className="hidden h-4 w-4 text-slate-300 group-hover:text-slate-500 md:block" />
        </Link>
      </li>
    );
  };

  const list = (title: string, items: typeof rows, aside?: string) => (
    <section>
      <SectionTitle aside={aside ?? `${items.length} รุ่น`}>{title}</SectionTitle>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="hidden grid-cols-[minmax(0,1fr)_15rem_repeat(3,4.5rem)_1rem] gap-x-6 border-b border-slate-200 px-6 py-2.5 text-xs text-slate-500 md:grid">
          <span>รุ่นอบรม</span>
          <span>ความคืบหน้า</span>
          <span className="text-right">ผู้สมัคร</span>
          <span className="text-right">วิทยากร</span>
          <span className="text-right">ผ่าน</span>
          <span />
        </div>
        <ul className="divide-y divide-slate-100">{items.map(row)}</ul>
      </div>
    </section>
  );

  return (
    <div className="space-y-10">
      <PageHeader
        title="รุ่นอบรม"
        description="ทุกรุ่นทำงานเป็น 5 ขั้น: ผู้สมัคร → วิทยากร → ผลการอบรม (ผ่าน/ไม่ผ่าน) → ใบประกาศ → ประเมินวิทยากร"
        actions={
          <>
            {rows.some((r) => r.s.status === "OPEN") && <CopyLinkButton path="/coach-center" label="คัดลอกลิงก์รับสมัคร" className={btn.secondary} />}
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

      {todo.length === 0 && running.length === 0 ? (
        <EmptyBox title="ยังไม่มีรุ่นที่กำลังดำเนินการ">กด “เปิดรุ่นอบรมใหม่” เพื่อเริ่มรับสมัคร</EmptyBox>
      ) : (
        <>
          {todo.length > 0 && list("มีงานต้องทำ", todo)}
          {running.length > 0 && list("กำลังดำเนินการ", running)}
        </>
      )}
      {done.length > 0 && list("จบรุ่นแล้ว", done)}
    </div>
  );
}
