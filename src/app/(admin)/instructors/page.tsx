import { canManage } from "@/lib/auth/permissions";
import { Thumb } from "@/components/ui/Thumb";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireArea } from "@/lib/auth";
import { createInstructor } from "./actions";
import { instructorStats, pct } from "@/lib/course/instructors";
import { fmtScore } from "@/lib/course/evaluation";
import { ModalTrigger } from "@/components/ui/Modal";
import { ResultForm } from "@/components/ui/ResultForm";
import { CoachInstructorPicker } from "@/components/course/CoachInstructorPicker";
import { InstructorFields } from "@/components/course/InstructorFields";
import { Chip, EmptyBox, PageHeader, Stat, StatGrid, btn } from "@/components/admin/ui";
import { Plus, UserRound, UserRoundPlus } from "lucide-react";

export const metadata = { title: "วิทยากร | ศูนย์อบรมผู้ฝึกสอน" };

type Sort = "taught" | "score" | "name";

// รายชื่อวิทยากร + สถิติการไปสอน (รุ่นที่สอน · ผู้เข้าอบรม · อัตราผ่าน · คะแนนประเมิน)
export default async function InstructorsPage({ searchParams }: { searchParams: Promise<{ sort?: string; show?: string }> }) {
  await requireArea("coach");
  const sp = await searchParams;
  const sort: Sort = sp.sort === "score" || sp.sort === "name" ? sp.sort : "taught";
  const showInactive = sp.show === "all";
  const [instructors, user] = await Promise.all([
    prisma.instructor.findMany({ orderBy: { name: "asc" }, include: { user: { select: { isActive: true } } } }),
    getCurrentUser(),
  ]);
  const isAdmin = canManage(user, "coach");
  const stats = await instructorStats();

  const rows = instructors
    .filter((i) => showInactive || i.isActive)
    .map((i) => ({ i, s: stats.get(i.id) }))
    .sort((a, b) =>
      sort === "name"
        ? a.i.name.localeCompare(b.i.name, "th")
        : sort === "score"
          ? (b.s.participantEval?.average ?? -1) - (a.s.participantEval?.average ?? -1)
          : b.s.taught - a.s.taught || b.s.upcoming - a.s.upcoming || a.i.name.localeCompare(b.i.name, "th"),
    );

  const active = instructors.filter((i) => i.isActive);
  const all = active.map((i) => stats.get(i.id));
  const thisYear = new Date().getFullYear() + 543;
  const taughtThisYear = all.reduce((s, x) => s + (x.byYear[thisYear] ?? 0), 0);
  const scored = all.filter((x) => x.participantEval);
  const avg = scored.length ? scored.reduce((s, x) => s + x.participantEval!.average, 0) / scored.length : null;
  const inactiveCount = instructors.length - active.length;

  const sortLink = (key: Sort, label: string) => (
    <Link
      href={`/instructors?sort=${key}${showInactive ? "&show=all" : ""}`}
      aria-current={sort === key ? "true" : undefined}
      className={`rounded-md px-2.5 py-1 ${sort === key ? "bg-slate-200/70 font-medium text-slate-900" : "text-slate-500 hover:text-slate-900"}`}
    >
      {label}
    </Link>
  );

  return (
    <div className="space-y-8">
      <PageHeader
        title="วิทยากร"
        description="กดชื่อเพื่อดูประวัติการสอน ผลประเมิน และบัญชีเข้าสู่ระบบ"
        actions={
          isAdmin && (
            <>
            <ModalTrigger
              label="ดึงจากรายชื่อผู้ฝึกสอน"
              buttonClassName={btn.primary}
              buttonContent={
                <>
                  <UserRoundPlus className="h-4 w-4" />
                  ดึงจากรายชื่อผู้ฝึกสอน
                </>
              }
            >
              <p className="mb-4 text-[15px] text-adm-soft">คนที่เลือกเข้าสู่ระบบด้วยบัญชีผู้ฝึกสอนเดิม แล้วจะเห็นเมนู “งานวิทยากร” เพิ่ม</p>
              <CoachInstructorPicker />
            </ModalTrigger>
            <ModalTrigger
              label="เพิ่มวิทยากรภายนอก"
              buttonClassName={btn.secondary}
              buttonContent={
                <>
                  <Plus className="h-4 w-4" />
                  เพิ่มวิทยากรภายนอก
                </>
              }
            >
              <ResultForm action={createInstructor} className="space-y-6">
                <InstructorFields />
                <button className={btn.primary}>บันทึกวิทยากร</button>
              </ResultForm>
            </ModalTrigger>
            </>
          )
        }
      />

      <StatGrid cols={4}>
        <Stat label="วิทยากรที่ใช้งานอยู่" value={active.length.toLocaleString()} hint={`มีบัญชีเข้าสู่ระบบ ${active.filter((i) => i.userId || i.coachId).length} คน`} />
        <Stat label={`รุ่นที่สอนในปี ${thisYear}`} value={taughtThisYear.toLocaleString()} hint="นับวิทยากรรายคน" />
        <Stat label="รอจัดสรร" value={all.reduce((s, x) => s + x.interested, 0).toLocaleString()} hint="ลงชื่อสนใจรุ่นที่ยังไม่เริ่ม" tone={all.some((x) => x.interested) ? "warn" : "default"} href={isAdmin ? "/instructors/allocation" : undefined} />
        <Stat label="คะแนนเฉลี่ยจากผู้เข้าอบรม" value={fmtScore(avg)} hint="เต็ม 5" href="/instructors/evaluations" />
      </StatGrid>

      {rows.length === 0 ? (
        <EmptyBox title="ยังไม่มีวิทยากร">{isAdmin ? "ดึงจากรายชื่อผู้ฝึกสอนในระบบได้เลย" : null}</EmptyBox>
      ) : (
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-1">
              <span className="mr-1 text-slate-500">เรียงตาม</span>
              {sortLink("taught", "จำนวนรุ่นที่สอน")}
              {sortLink("score", "คะแนนประเมิน")}
              {sortLink("name", "ชื่อ")}
            </div>
            {inactiveCount > 0 && (
              <Link href={showInactive ? `/instructors?sort=${sort}` : `/instructors?sort=${sort}&show=all`} className={btn.link}>
                {showInactive ? "ซ่อนวิทยากรที่พักงาน" : `แสดงวิทยากรที่พักงาน (${inactiveCount})`}
              </Link>
            )}
          </div>
          <div className="overflow-x-auto rounded-2xl bg-white shadow-adm">
            <table className="w-full min-w-[56rem] text-left text-sm">
              <thead className="border-b border-slate-200 text-[13px] text-slate-500">
                <tr>
                  <th className="px-6 py-3 font-medium">วิทยากร</th>
                  <th className="px-3 py-3 text-right font-medium">สอนแล้ว</th>
                  <th className="px-3 py-3 text-right font-medium">กำลังจะสอน</th>
                  <th className="px-3 py-3 text-right font-medium">ผู้เข้าอบรม</th>
                  <th className="px-3 py-3 text-right font-medium">อัตราผ่าน</th>
                  <th className="px-3 py-3 text-right font-medium">ผู้เข้าอบรมให้คะแนน</th>
                  <th className="px-3 py-3 text-right font-medium">เจ้าหน้าที่ให้คะแนน</th>
                  <th className="px-6 py-3 font-medium">ล่าสุด</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(({ i, s }) => (
                  <tr key={i.id} className={i.isActive ? "hover:bg-slate-50/70" : "bg-slate-50/60 text-slate-400"}>
                    <td className="px-6 py-3.5">
                      <Link href={`/instructors/${i.id}`} className="group flex items-center gap-3">
                        {i.photoUrl ? (
                          <Thumb width={40} height={40} loading="lazy" decoding="async" src={i.photoUrl} alt="" className="h-10 w-10 flex-none rounded-full object-cover" />
                        ) : (
                          <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-slate-100 text-slate-400">
                            <UserRound className="h-5 w-5" />
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-slate-900 group-hover:underline">{i.name}</span>
                            {!i.isActive && <Chip>พักงาน</Chip>}
                            {i.coachId && <Chip tone="navy">ผู้ฝึกสอนในระบบ</Chip>}
                            {s.interested > 0 && <Chip tone="warn">ลงชื่อรอจัดสรร {s.interested}</Chip>}
                          </span>
                          <span className="block text-[13px] text-slate-500">
                            {[i.maxLevel ? `สอนได้ถึง ${i.maxLevel}` : null, i.affiliation, i.userId ? (i.user?.isActive === false ? "บัญชีถูกระงับ" : "มีบัญชี") : "ยังไม่มีบัญชี"].filter(Boolean).join(" · ")}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-3 py-3.5 text-right font-semibold tabular-nums text-slate-900">{s.taught}</td>
                    <td className="px-3 py-3.5 text-right tabular-nums text-slate-600">{s.upcoming || "–"}</td>
                    <td className="px-3 py-3.5 text-right tabular-nums text-slate-600">{s.participants.toLocaleString()}</td>
                    <td className="px-3 py-3.5 text-right tabular-nums text-slate-600">{pct(s.passRate)}</td>
                    <td className="px-3 py-3.5 text-right tabular-nums">
                      <span className="font-semibold text-slate-900">{fmtScore(s.participantEval?.average)}</span>
                      {s.participantEval && <span className="ml-1 text-[13px] text-slate-400">({s.participantEval.count})</span>}
                    </td>
                    <td className="px-3 py-3.5 text-right tabular-nums">
                      <span className="font-semibold text-slate-900">{fmtScore(s.staffEval?.average)}</span>
                      {s.staffEval && <span className="ml-1 text-[13px] text-slate-400">({s.staffEval.count})</span>}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5 text-slate-500">
                      {s.lastTaught ? s.lastTaught.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", month: "short", year: "numeric" }) : "–"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[13px] text-slate-400">สอนแล้ว = รุ่นที่ได้รับมอบหมายและอบรมจบแล้ว · อัตราผ่านนับจากผู้เข้าอบรมที่ยืนยันผลแล้ว · ตัวเลขในวงเล็บ = จำนวนแบบประเมิน</p>
        </section>
      )}
    </div>
  );
}
