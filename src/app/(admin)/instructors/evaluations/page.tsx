import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireArea } from "@/lib/auth";
import { saveStaffEvaluation } from "../actions";
import { ATTENDED_STATUSES } from "@/lib/course/workflow";
import { ASSIGNMENT_ROLE } from "@/lib/course/instructors";
import { fmtScore, summarize } from "@/lib/course/evaluation";
import { ModalTrigger } from "@/components/ui/Modal";
import { EvaluationForm } from "@/components/course/EvaluationForm";
import { Chip, EmptyBox, PageHeader, Stat, StatGrid, btn, inputCls } from "@/components/admin/ui";

export const metadata = { title: "ประเมินวิทยากร | ศูนย์อบรมผู้ฝึกสอน" };

const fmt = (d: Date | null) => (d ? d.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric" }) : "–");

// ประเมินวิทยากร 2 ทาง: ผู้เข้าอบรมประเมินในหน้าของตัวเองหลังจบรุ่น (ไม่ระบุชื่อ) · เจ้าหน้าที่ประเมินจากหน้านี้ (คนละ 1 แบบต่อวิทยากรต่อรุ่น)
export default async function EvaluationsPage({ searchParams }: { searchParams: Promise<{ instructor?: string; todo?: string }> }) {
  const user = await requireArea("coach");
  const sp = await searchParams;
  const instructorFilter = Number(sp.instructor) || null;
  const todoOnly = sp.todo === "1";
  const now = new Date();

  const [links, instructors] = await Promise.all([
    prisma.courseSessionInstructor.findMany({
      where: {
        status: "ASSIGNED",
        ...(instructorFilter ? { instructorId: instructorFilter } : {}),
        // ประเมินได้เมื่อรุ่นเริ่มอบรมแล้ว
        session: { OR: [{ startDate: { lte: now } }, { status: "COMPLETED" }] },
      },
      include: {
        instructor: { select: { id: true, name: true } },
        session: {
          include: {
            course: { select: { title: true } },
            _count: { select: { applications: { where: { status: { in: ATTENDED_STATUSES } } } } },
          },
        },
      },
    }),
    prisma.instructor.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  const evals = links.length
    ? await prisma.instructorEvaluation.findMany({
        where: { OR: links.map((l) => ({ sessionId: l.sessionId, instructorId: l.instructorId })) },
      })
    : [];

  const rows = links
    .map((l) => {
      const mine = evals.filter((e) => e.sessionId === l.sessionId && e.instructorId === l.instructorId);
      const p = summarize(mine.filter((e) => e.source === "PARTICIPANT"));
      const st = summarize(mine.filter((e) => e.source === "STAFF"));
      const myEval = mine.find((e) => e.source === "STAFF" && e.evaluator === user.email) ?? null;
      return { l, p, st, myEval };
    })
    .filter((r) => !todoOnly || !r.st)
    .sort((a, b) => (b.l.session.startDate?.getTime() ?? 0) - (a.l.session.startDate?.getTime() ?? 0) || a.l.instructor.name.localeCompare(b.l.instructor.name, "th"));

  const pAll = summarize(evals.filter((e) => e.source === "PARTICIPANT"));
  const sAll = summarize(evals.filter((e) => e.source === "STAFF"));
  const waitingStaff = links.filter((l) => !evals.some((e) => e.source === "STAFF" && e.sessionId === l.sessionId && e.instructorId === l.instructorId)).length;

  const q = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams();
    const merged = { instructor: instructorFilter ? String(instructorFilter) : null, todo: todoOnly ? "1" : null, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return `/instructors/evaluations${s ? `?${s}` : ""}`;
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="ประเมินวิทยากร"
        description="ผู้เข้าอบรมประเมินวิทยากรในหน้าของตัวเองหลังวันสุดท้ายของการอบรม (ไม่ระบุชื่อ) · เจ้าหน้าที่ประเมินได้จากหน้านี้ คนละ 1 แบบต่อวิทยากรต่อรุ่น"
      />

      <StatGrid cols={4}>
        <Stat label="คะแนนเฉลี่ยจากผู้เข้าอบรม" value={fmtScore(pAll?.average)} hint={`${pAll?.count ?? 0} แบบประเมิน`} />
        <Stat label="คะแนนเฉลี่ยจากเจ้าหน้าที่" value={fmtScore(sAll?.average)} hint={`${sAll?.count ?? 0} แบบประเมิน`} />
        <Stat label="วิทยากร × รุ่น ที่ประเมินได้" value={links.length} />
        <Stat label="รอเจ้าหน้าที่ประเมิน" value={waitingStaff} tone={waitingStaff ? "warn" : "default"} href={q({ todo: "1" })} active={todoOnly} />
      </StatGrid>

      <form action="/instructors/evaluations" className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-64 flex-col gap-1.5">
          <span className="text-sm font-medium text-slate-700">วิทยากร</span>
          <select name="instructor" defaultValue={instructorFilter ?? ""} className={inputCls}>
            <option value="">ทุกคน</option>
            {instructors.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
        </label>
        {todoOnly && <input type="hidden" name="todo" value="1" />}
        <button className={btn.secondary}>แสดง</button>
        {(instructorFilter || todoOnly) && (
          <Link href="/instructors/evaluations" className={btn.ghost}>
            ล้างตัวกรอง
          </Link>
        )}
      </form>

      {rows.length === 0 ? (
        <EmptyBox title="ยังไม่มีรายการให้ประเมิน">วิทยากรที่ได้รับมอบหมายในรุ่นที่เริ่มอบรมแล้วจะขึ้นที่นี่</EmptyBox>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-adm">
          <table className="w-full min-w-[52rem] text-sm">
            <thead className="border-b border-slate-200 text-left text-[13px] text-slate-500">
              <tr>
                <th className="px-6 py-3 font-medium">รุ่นอบรม</th>
                <th className="px-3 py-3 font-medium">วิทยากร</th>
                <th className="px-3 py-3 text-right font-medium">ผู้เข้าอบรมประเมิน</th>
                <th className="px-3 py-3 text-right font-medium">เจ้าหน้าที่ประเมิน</th>
                <th className="px-6 py-3 text-right font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map(({ l, p, st, myEval }) => (
                <tr key={l.id} className="align-middle">
                  <td className="px-6 py-3.5">
                    <p className="font-medium text-slate-900">
                      {l.session.course.title} · {l.session.name}
                    </p>
                    <p className="text-[13px] text-slate-500">
                      {fmt(l.session.startDate)} – {fmt(l.session.endDate)}
                    </p>
                  </td>
                  <td className="px-3 py-3.5">
                    <Link href={`/instructors/${l.instructorId}`} className="font-medium text-slate-900 hover:underline">
                      {l.instructor.name}
                    </Link>
                    <p className="text-[13px] text-slate-500">{ASSIGNMENT_ROLE[l.role]}</p>
                  </td>
                  <td className="px-3 py-3.5 text-right tabular-nums">
                    <span className="font-semibold text-slate-900">{fmtScore(p?.average)}</span>
                    <span className="ml-1 text-[13px] text-slate-400">
                      ({p?.count ?? 0}/{l.session._count.applications})
                    </span>
                  </td>
                  <td className="px-3 py-3.5 text-right tabular-nums">
                    {st ? (
                      <>
                        <span className="font-semibold text-slate-900">{fmtScore(st.average)}</span>
                        <span className="ml-1 text-[13px] text-slate-400">({st.count})</span>
                      </>
                    ) : (
                      <Chip tone="warn">ยังไม่ประเมิน</Chip>
                    )}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <ModalTrigger
                      label={`ประเมิน ${l.instructor.name} — ${l.session.course.title} ${l.session.name}`}
                      buttonClassName={myEval ? btn.small : btn.smallPrimary}
                      buttonContent={myEval ? "แก้การประเมินของฉัน" : "ประเมิน"}
                    >
                      <EvaluationForm
                        action={saveStaffEvaluation}
                        hidden={{ sessionId: l.sessionId, instructorId: l.instructorId }}
                        defaults={myEval}
                        submitLabel={myEval ? "บันทึกการแก้ไข" : "บันทึกผลประเมิน"}
                        note={`ประเมินในนาม ${user.email}`}
                      />
                    </ModalTrigger>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-[13px] text-slate-400">ตัวเลขในวงเล็บของผู้เข้าอบรม = จำนวนที่ประเมินแล้ว / จำนวนผู้เข้าอบรมของรุ่น · คะแนนเต็ม 5</p>
    </div>
  );
}
