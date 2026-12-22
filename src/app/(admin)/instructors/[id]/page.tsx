import { canManage } from "@/lib/auth/permissions";
import { Thumb } from "@/components/ui/Thumb";
import Link from "next/link";
import { notFound } from "next/navigation";
import { parseId } from "@/lib/route-id";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireArea } from "@/lib/auth";
import { getOrigin } from "@/lib/origin";
import { deleteInstructor, setInstructorActive } from "../actions";
import { ASSIGNMENT_ROLE, ASSIGNMENT_STATUS, instructorStats, pct, sessionEnded } from "@/lib/course/instructors";
import { EVAL_CRITERIA, fmtScore, formScore, summarize } from "@/lib/course/evaluation";
import { ResultForm } from "@/components/ui/ResultForm";
import { InstructorAccountPanel } from "@/components/course/InstructorAccountPanel";
import { Callout, Chip, PageHeader, Panel, ScoreBar, SectionTitle, Stat, StatGrid, btn } from "@/components/admin/ui";
import { Mail, Pencil, Phone, UserRound } from "lucide-react";

const fmt = (d: Date | null) => (d ? d.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric" }) : "–");

// หน้าวิทยากร 1 คน: ข้อมูล · บัญชี · สถิติการไปสอน · ประวัติการสอนรายรุ่น · ผลประเมิน (ผู้เข้าอบรม / เจ้าหน้าที่)
export default async function InstructorDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await requireArea("coach");
  const { id } = await params;
  const { created } = await searchParams;
  const instructorId = parseId(id);
  if (instructorId == null) notFound();

  const [instructor, user] = await Promise.all([
    prisma.instructor.findUnique({
      where: { id: instructorId },
      include: {
        user: { select: { email: true, isActive: true, lastLoginAt: true } },
        sessions: {
          include: {
            session: {
              include: {
                course: { select: { title: true, licenseType: true } },
                _count: { select: { applications: { where: { status: { in: ["PASSED", "FAILED"] } } } } },
              },
            },
          },
        },
        evaluations: { orderBy: { createdAt: "desc" } },
      },
    }),
    getCurrentUser(),
  ]);
  if (!instructor) notFound();
  const isAdmin = canManage(user, "coach");
  const s = (await instructorStats([instructor.id])).get(instructor.id);
  const now = new Date();
  const origin = await getOrigin();

  const links = [...instructor.sessions].sort((a, b) => (b.session.startDate?.getTime() ?? 0) - (a.session.startDate?.getTime() ?? 0));
  const evalBySession = new Map<number, typeof instructor.evaluations>();
  for (const e of instructor.evaluations) evalBySession.set(e.sessionId, [...(evalBySession.get(e.sessionId) ?? []), e]);
  const participant = instructor.evaluations.filter((e) => e.source === "PARTICIPANT");
  const staff = instructor.evaluations.filter((e) => e.source === "STAFF");
  const pSum = summarize(participant);
  const sSum = summarize(staff);
  const comments = instructor.evaluations.filter((e) => e.comment).slice(0, 30);
  const sessionName = new Map(links.map((l) => [l.sessionId, `${l.session.course.title} ${l.session.name}`]));
  const canDelete = isAdmin && s.assigned === 0 && instructor.evaluations.length === 0;

  const specialties = [instructor.teachesCore && "AFC Core", instructor.teachesGoalkeeper && "ผู้รักษาประตู", instructor.teachesFitness && "ฟิตเนส"].filter(Boolean) as string[];

  return (
    <div className="space-y-10">
      <PageHeader
        back={{ href: "/instructors", label: "วิทยากรทั้งหมด" }}
        title={instructor.name}
        description={[instructor.affiliation, instructor.maxLevel ? `สอนได้ถึงระดับ ${instructor.maxLevel}` : null, instructor.afcInstructorId ? `AFC ${instructor.afcInstructorId}` : null].filter(Boolean).join(" · ") || undefined}
        actions={
          isAdmin && (
            <>
              <Link href={`/instructors/${instructor.id}/edit`} className={btn.secondary}>
                <Pencil className="h-4 w-4" />
                แก้ไขข้อมูล
              </Link>
              <ResultForm action={setInstructorActive} quiet>
                <input type="hidden" name="id" value={instructor.id} />
                <input type="hidden" name="active" value={instructor.isActive ? "0" : "1"} />
                <button className={btn.secondary}>{instructor.isActive ? "พักงาน" : "กลับมาใช้งาน"}</button>
              </ResultForm>
              {canDelete && (
                <ResultForm action={deleteInstructor} quiet>
                  <input type="hidden" name="id" value={instructor.id} />
                  <button className={btn.danger}>ลบ</button>
                </ResultForm>
              )}
            </>
          )
        }
      />

      {created && isAdmin && !instructor.userId && (
        <Callout title="เพิ่มวิทยากรแล้ว — สร้างบัญชีให้วิทยากรได้ที่กล่อง “บัญชีเข้าสู่ระบบ” ด้านล่าง">วิทยากรใช้บัญชีลงชื่อรุ่นอบรมที่สนใจสอน แล้วแอดมินจัดสรรจากหน้า “จัดสรรวิทยากร”</Callout>
      )}
      {!instructor.isActive && <Callout tone="warn" title="วิทยากรคนนี้พักงานอยู่">ไม่อยู่ในตัวเลือกจัดสรร และเข้าพอร์ทัลวิทยากรไม่ได้ — ประวัติการสอนยังอยู่ครบ</Callout>}

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="flex flex-wrap items-start gap-6">
          {instructor.photoUrl ? (
            <Thumb width={112} height={112} src={instructor.photoUrl} alt="" className="h-28 w-28 flex-none rounded-xl object-cover" />
          ) : (
            <span className="flex h-28 w-28 flex-none items-center justify-center rounded-xl bg-slate-100 text-slate-400">
              <UserRound className="h-10 w-10" />
            </span>
          )}
          <div className="min-w-0 space-y-3 text-sm">
            <div className="flex flex-wrap gap-1.5">
              {specialties.length ? specialties.map((t) => <Chip key={t} tone="navy">{t}</Chip>) : <span className="text-slate-400">ยังไม่ระบุหลักสูตรที่สอน</span>}
            </div>
            {instructor.email && (
              <p className="flex items-center gap-2 text-slate-700">
                <Mail className="h-4 w-4 text-slate-400" />
                {instructor.email}
              </p>
            )}
            {instructor.telNo && (
              <p className="flex items-center gap-2 text-slate-700">
                <Phone className="h-4 w-4 text-slate-400" />
                {instructor.telNo}
              </p>
            )}
            {instructor.note && <p className="max-w-xl whitespace-pre-line text-slate-500">{instructor.note}</p>}
          </div>
        </div>
        {isAdmin && (
          <Panel title="บัญชีเข้าสู่ระบบ" description="พอร์ทัลวิทยากร — ลงชื่อรุ่นที่สนใจ ดูงานสอน">
            <InstructorAccountPanel
              instructorId={instructor.id}
              defaultEmail={instructor.email}
              loginUrl={`${origin}/instructor/login`}
              account={instructor.user ? { email: instructor.user.email, isActive: instructor.user.isActive, lastLoginAt: instructor.user.lastLoginAt ? fmt(instructor.user.lastLoginAt) : null } : null}
            />
          </Panel>
        )}
      </div>

      <StatGrid cols={5}>
        <Stat label="รุ่นที่สอนแล้ว" value={s.taught} hint={s.asLead ? `เป็นวิทยากรหลัก ${s.asLead} รุ่น` : undefined} />
        <Stat label="กำลังจะสอน" value={s.upcoming} hint={s.interested ? `ลงชื่อรอจัดสรร ${s.interested} รุ่น` : undefined} tone={s.interested ? "warn" : "default"} />
        <Stat label="ผู้เข้าอบรมที่สอน" value={s.participants.toLocaleString()} hint={`ผ่าน ${s.passed} · ไม่ผ่าน ${s.failed}`} />
        <Stat label="อัตราผ่าน" value={pct(s.passRate)} />
        <Stat label="คะแนนจากผู้เข้าอบรม" value={fmtScore(pSum?.average)} hint={pSum ? `${pSum.count} แบบประเมิน · เจ้าหน้าที่ ${fmtScore(sSum?.average)}` : "ยังไม่มีแบบประเมิน"} />
      </StatGrid>

      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <SectionTitle>สอนแยกตามระดับ</SectionTitle>
          {Object.keys(s.byLevel).length === 0 ? (
            <p className="text-sm text-slate-500">ยังไม่มีรุ่นที่สอนจบ</p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {Object.entries(s.byLevel)
                .sort((a, b) => b[1] - a[1])
                .map(([level, n]) => (
                  <li key={level} className="flex items-center gap-4 px-5 py-2.5 text-sm">
                    <span className="w-24 font-medium text-slate-800">{level}</span>
                    <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <span className="absolute inset-y-0 left-0 rounded-full bg-[#04223a]" style={{ width: `${(n / Math.max(...Object.values(s.byLevel))) * 100}%` }} />
                    </span>
                    <span className="w-14 text-right tabular-nums text-slate-600">{n} รุ่น</span>
                  </li>
                ))}
            </ul>
          )}
        </section>
        <section>
          <SectionTitle>สอนแยกตามปี</SectionTitle>
          {Object.keys(s.byYear).length === 0 ? (
            <p className="text-sm text-slate-500">ยังไม่มีรุ่นที่สอนจบ</p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {Object.entries(s.byYear)
                .sort((a, b) => Number(b[0]) - Number(a[0]))
                .map(([year, n]) => (
                  <li key={year} className="flex items-center gap-4 px-5 py-2.5 text-sm">
                    <span className="w-24 font-medium tabular-nums text-slate-800">{year}</span>
                    <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <span className="absolute inset-y-0 left-0 rounded-full bg-[#04223a]" style={{ width: `${(n / Math.max(...Object.values(s.byYear))) * 100}%` }} />
                    </span>
                    <span className="w-14 text-right tabular-nums text-slate-600">{n} รุ่น</span>
                  </li>
                ))}
            </ul>
          )}
        </section>
      </div>

      <section>
        <SectionTitle aside={`${links.length} รายการ`}>ประวัติการสอนรายรุ่น</SectionTitle>
        {links.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500">ยังไม่เคยลงชื่อหรือได้รับมอบหมายรุ่นใด</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {links.map((l) => {
              const ended = sessionEnded(l.session, now);
              const st = l.status === "ASSIGNED" ? (ended ? { label: "สอนแล้ว", tone: "good" as const } : { label: "ได้รับมอบหมาย", tone: "navy" as const }) : l.status === "INTERESTED" ? { label: ended ? "ลงชื่อไว้ (รุ่นจบแล้ว)" : "ลงชื่อ รอจัดสรร", tone: "warn" as const } : { label: ASSIGNMENT_STATUS.NOT_SELECTED.label, tone: "neutral" as const };
              const ev = evalBySession.get(l.sessionId) ?? [];
              const pe = ev.filter((e) => e.source === "PARTICIPANT");
              return (
                <li key={l.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3.5">
                  <div className="min-w-52 flex-1">
                    {isAdmin ? (
                      <Link href={`/course-sessions/${l.sessionId}`} className="text-sm font-semibold text-slate-900 hover:underline">
                        {l.session.course.title} · {l.session.name}
                      </Link>
                    ) : (
                      <p className="text-sm font-semibold text-slate-900">
                        {l.session.course.title} · {l.session.name}
                      </p>
                    )}
                    <p className="text-xs text-slate-500">
                      {fmt(l.session.startDate)} – {fmt(l.session.endDate)}
                      {l.session.venue ? ` · ${l.session.venue}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Chip tone={st.tone}>{st.label}</Chip>
                    {l.status === "ASSIGNED" && <Chip>{ASSIGNMENT_ROLE[l.role]}</Chip>}
                  </div>
                  {l.status === "ASSIGNED" && ended && (
                    <div className="w-full text-xs text-slate-500 sm:w-auto sm:text-right">
                      ผู้เข้าอบรม {l.session._count.applications} คน · คะแนน {fmtScore(pe.length ? pe.reduce((x, e) => x + formScore(e), 0) / pe.length : null)}
                      {pe.length ? ` (${pe.length})` : ""}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <SectionTitle aside={<Link href={`/instructors/evaluations?instructor=${instructor.id}`} className={btn.link}>ประเมินวิทยากรคนนี้</Link>}>ผลประเมินรายข้อ</SectionTitle>
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[34rem] text-sm">
            <thead className="border-b border-slate-200 text-left text-xs text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">เกณฑ์</th>
                <th className="px-5 py-3 font-medium">ผู้เข้าอบรม ({pSum?.count ?? 0})</th>
                <th className="px-5 py-3 font-medium">เจ้าหน้าที่ ({sSum?.count ?? 0})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {EVAL_CRITERIA.map((c) => (
                <tr key={c.key}>
                  <td className="px-5 py-3 text-slate-700">{c.label}</td>
                  <td className="px-5 py-3">
                    <ScoreBar value={pSum?.byKey[c.key] ?? null} />
                  </td>
                  <td className="px-5 py-3">
                    <ScoreBar value={sSum?.byKey[c.key] ?? null} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {comments.length > 0 && (
          <div className="mt-6">
            <h3 className="mb-3 text-sm font-semibold text-slate-900">ความคิดเห็น</h3>
            <ul className="space-y-3">
              {comments.map((e) => (
                <li key={e.id} className="rounded-xl border border-slate-200 bg-white px-5 py-4">
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800">{e.comment}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    {e.source === "STAFF" ? `เจ้าหน้าที่ · ${e.evaluator}` : "ผู้เข้าอบรม (ไม่ระบุชื่อ)"} · {sessionName.get(e.sessionId) ?? ""} · คะแนน {formScore(e).toFixed(1)}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
