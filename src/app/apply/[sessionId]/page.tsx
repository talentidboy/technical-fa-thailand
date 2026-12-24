import Link from "next/link";
import { parseId } from "@/lib/route-id";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getHighestCoreLevel, getNextCoreLevel } from "@/lib/license/rank";
import { LIVE_APPLICATION_STATUSES, APPLICATION_STATUS } from "@/lib/course/workflow";
import { applyToSession } from "@/app/me/courses/actions";
import { CoachHeader } from "@/components/coach/CoachHeader";
import { LevelTile, Notice } from "@/components/coach/CoachUi";
import { ResitJoin } from "@/components/coach/ResitJoin";
import { coachResits } from "@/lib/course/resits";
import { Panel, btn, cardCls } from "@/components/admin/ui";
import { CourseDetails, detailsInclude, hasCourseDetails } from "@/components/course/CourseDetails";
import { AccountForm } from "./ApplyForm";
import { ChoiceRow } from "@/components/coach/ProfileExtraFields";
import { KIT_SIZES } from "@/lib/coach/profile-fields";
import { applicationCompleteness, applicationSelect } from "@/lib/coach/profile-completeness";
import { ArrowLeft, Check } from "lucide-react";
import { pageMeta } from "@/lib/seo";

function formatDate(date: Date | null) {
  if (!date) return null;
  return date.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", year: "numeric", month: "short", day: "numeric" });
}

export async function generateMetadata({ params }: { params: Promise<{ sessionId: string }> }) {
  const id = parseId((await params).sessionId);
  const s = id ? await prisma.courseSession.findUnique({ where: { id }, select: { id: true, name: true, venue: true, course: { select: { title: true } } } }) : null;
  if (!s) return { title: "ไม่พบรุ่นอบรม" };
  return pageMeta({
    title: `สมัครอบรม ${s.course.title} — ${s.name}`,
    description: `เปิดรับสมัครหลักสูตร ${s.course.title} รุ่น ${s.name}${s.venue ? ` ณ ${s.venue}` : ""} — ศูนย์อบรมผู้ฝึกสอนฟุตบอล สมาคมกีฬาฟุตบอลแห่งประเทศไทย`,
    path: `/apply/${s.id}`,
  });
}

// หน้าสมัครอบรมสาธารณะของแต่ละรุ่น — ลิงก์นี้แอดมินคัดลอกไปประกาศได้เลย (Facebook / LINE)
export default async function ApplyPage({ params, searchParams }: { params: Promise<{ sessionId: string }>; searchParams: Promise<{ error?: string; ready?: string }> }) {
  const [{ sessionId }, { error, ready }] = await Promise.all([params, searchParams]);
  const id = parseId(sessionId);
  if (id == null) notFound();

  const [session, user] = await Promise.all([
    prisma.courseSession.findUnique({
      where: { id },
      include: {
        ...detailsInclude,
        _count: { select: { applications: { where: { status: { in: LIVE_APPLICATION_STATUSES } } } } },
      },
    }),
    getCurrentUser(),
  ]);
  if (!session) notFound();

  const now = new Date();
  const isGeneral = session.course.courseType === "GENERAL";
  const full = session.capacity != null && session._count.applications >= session.capacity;
  const closedReason =
    session.status !== "OPEN"
      ? "รุ่นนี้ปิดรับสมัครแล้ว"
      : session.applicationOpenDate && session.applicationOpenDate > now
        ? `เปิดรับสมัครวันที่ ${formatDate(session.applicationOpenDate)}`
        : session.applicationDeadline && session.applicationDeadline < now
          ? "หมดเขตรับสมัครแล้ว"
          : full
            ? "รุ่นนี้รับสมัครเต็มแล้ว"
            : null;

  // ผู้ฝึกสอนที่ล็อกอินอยู่แล้ว: ข้อมูลส่วนตัวครบ → เลือกแค่ขนาดเสื้อ/กางเกงแล้วส่ง
  let coachBlock: React.ReactNode = null;
  let resitBlock: React.ReactNode = null; // ติดซ่อมหลักสูตรนี้อยู่ → ขอไปสอบร่วมกับรุ่นนี้ ไม่ต้องสมัครเรียนใหม่
  let step = user ? 0 : 1;
  if (user?.role === "COACH" && user.coachId) {
    const [resits, records, mine, coach, last] = await Promise.all([
      coachResits(user.coachId, now),
      prisma.licenseRecord.findMany({ where: { coachId: user.coachId }, select: { licenseType: true } }),
      prisma.application.findUnique({
        where: { coachId_courseSessionId: { coachId: user.coachId, courseSessionId: id } },
      }),
      prisma.coach.findUniqueOrThrow({ where: { id: user.coachId }, select: applicationSelect }),
      // ขนาดที่เลือกครั้งล่าสุด ใส่มาให้ก่อน
      prisma.application.findFirst({ where: { coachId: user.coachId, shirtSize: { not: null } }, orderBy: { appliedAt: "desc" }, select: { shirtSize: true, pantsSize: true } }),
    ]);
    const { missing } = applicationCompleteness(coach);
    const next = getNextCoreLevel(getHighestCoreLevel(records));
    const eligible = isGeneral || session.course.licenseType === next;
    coachBlock =
      mine && LIVE_APPLICATION_STATUSES.includes(mine.status) ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[15px]">
            คุณสมัครรุ่นนี้แล้ว สถานะ <b>{APPLICATION_STATUS[mine.status]?.label}</b>
          </p>
          <Link href="/me/courses" className={btn.secondary}>
            ดูใบสมัครของฉัน
          </Link>
        </div>
      ) : !eligible ? (
        <p className="text-[15px] text-adm-soft">{next ? `ตามประวัติของคุณ สมัครได้ที่ระดับ ${next} — หลักสูตรนี้ต้องผ่านระดับก่อนหน้าก่อน` : "คุณผ่านระดับสูงสุดแล้ว"}</p>
      ) : missing.length > 0 ? (
        <div>
          <p className="text-[15px]">
            กรอกข้อมูลส่วนตัวให้ครบก่อน จึงจะสมัครได้ (กรอกครั้งเดียว ใช้ได้ทุกรุ่น) ยังขาด <b>{missing.length} เรื่อง</b>
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {missing.map((m) => (
              <li key={m.key} className="rounded-lg bg-adm-bg px-3 py-1.5 text-[15px]">
                {m.label}
              </li>
            ))}
          </ul>
          <Link href={`/me/settings?apply=${id}`} className={`${btn.primary} mt-6 w-full sm:w-auto`}>
            กรอกข้อมูลส่วนตัว
          </Link>
        </div>
      ) : (
        <form action={applyToSession} className="space-y-6">
          <input type="hidden" name="courseSessionId" value={id} />
          {(
            [
              ["shirtSize", "ขนาดเสื้อ", last?.shirtSize],
              ["pantsSize", "ขนาดกางเกง", last?.pantsSize],
            ] as const
          ).map(([name, label, value]) => (
            <fieldset key={name}>
              <legend className="mb-2 text-[15px] font-medium">{label}</legend>
              <ChoiceRow name={name} options={KIT_SIZES.map((x) => ({ value: x, label: x }))} value={value} required />
            </fieldset>
          ))}
          <div>
            <button className={`${btn.primary} w-full sm:w-auto`}>ส่งใบสมัคร</button>
            <p className="mt-3 text-sm text-adm-soft">
              ข้อมูลอื่นใช้จาก{" "}
              <Link href={`/me/settings?apply=${id}`} className="font-medium text-adm-blue underline-offset-4 hover:underline">
                ข้อมูลส่วนตัว
              </Link>{" "}
              ของคุณ การส่งใบสมัครเป็นการรับรองว่าข้อมูลทั้งหมดถูกต้องเป็นความจริง
            </p>
          </div>
        </form>
      );
    // ขั้นที่กำลังทำ: 2 = กรอกข้อมูลส่วนตัว · 3 = ส่งใบสมัคร (แสดงเฉพาะตอนที่ยังสมัครได้)
    if (!(mine && LIVE_APPLICATION_STATUSES.includes(mine.status)) && eligible) step = missing.length > 0 ? 2 : 3;
    const resit = resits.find((r) => r.courseId === session.courseId);
    if (resit && !(mine && LIVE_APPLICATION_STATUSES.includes(mine.status))) {
      step = 0;
      resitBlock = <ResitJoin app={resit} hosts={resit.hosts.filter((h) => h.id === id)} />;
    }
  }

  const seatsLeft = session.capacity != null ? Math.max(0, session.capacity - session._count.applications) : null;
  const facts: [string, React.ReactNode][] = [
    ["วันอบรม", [formatDate(session.startDate), formatDate(session.endDate)].filter(Boolean).join(" – ") || "รอกำหนด"],
    ["สถานที่", session.venue ?? "รอกำหนด"],
    ["สมัครได้ถึง", formatDate(session.applicationDeadline) ?? "ไม่กำหนดวันปิดรับ"],
    ...(session.capacity != null ? [["จำนวนรับ", `${session.capacity} คน เหลือ ${seatsLeft} ที่`] as [string, string]] : []),
  ];

  return (
    <div className="min-h-svh bg-adm-bg text-adm-ink">
      <CoachHeader />
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-10">
        <Link href="/coach-center#open" className="inline-flex min-h-10 items-center gap-1.5 text-[15px] font-medium text-adm-soft hover:text-adm-ink">
          <ArrowLeft className="h-4 w-4" />
          รุ่นที่เปิดรับทั้งหมด
        </Link>
        <div className="mt-3 flex items-center gap-5">
          <LevelTile level={isGeneral ? null : session.course.licenseType} size="lg" />
          <div className="min-w-0">
            <h1 className="normal-case text-2xl font-semibold leading-snug sm:text-4xl">{session.course.title}</h1>
            <p className="mt-1 text-base text-adm-soft sm:text-lg">{session.name}</p>
          </div>
        </div>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <div className="space-y-6 lg:sticky lg:top-24">
            <dl className={`space-y-4 p-6 ${cardCls}`}>
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-sm text-adm-soft">{k}</dt>
                  <dd className="mt-0.5 text-[17px] font-semibold leading-snug">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="space-y-6">
            {hasCourseDetails(session) && (
              <Panel title="รายละเอียด">
                <CourseDetails s={session} />
              </Panel>
            )}
            <Panel title={resitBlock ? "สอบซ่อมร่วมกับรุ่นนี้" : "สมัครรุ่นนี้"}>
              {!closedReason && step > 0 && <ApplySteps step={step} />}
              {ready && step === 3 && !closedReason && (
                <div className="mb-6">
                  <Notice tone="good">ข้อมูลส่วนตัวครบแล้ว เลือกขนาดชุดแล้วส่งใบสมัครได้เลย</Notice>
                </div>
              )}
              {error && (
                <div className="mb-6">
                  <Notice tone="bad">{error}</Notice>
                </div>
              )}
              {resitBlock ? (
                resitBlock
              ) : closedReason ? (
                <p className="text-[15px] font-medium text-adm-soft">{closedReason}</p>
              ) : coachBlock ? (
                coachBlock
              ) : user ? (
                <p className="rounded-xl bg-amber-50 px-4 py-3.5 text-[15px] text-amber-950">คุณเข้าสู่ระบบด้วยบัญชีเจ้าหน้าที่ — ผู้สมัครจะเห็นฟอร์มสมัครที่หน้านี้</p>
              ) : (
                <>
                  <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-adm-tint px-4 py-3 text-[15px]">
                    <span>มีบัญชีผู้ฝึกสอนแล้ว</span>
                    <Link href={`/coach-center/login?next=/apply/${session.id}`} className={btn.small}>
                      เข้าสู่ระบบ
                    </Link>
                  </div>
                  <AccountForm sessionId={session.id} />
                </>
              )}
            </Panel>
          </div>
        </div>
      </main>
    </div>
  );
}

// 3 ขั้นของการสมัคร: คนที่เคยกรอกข้อมูลครบแล้วเริ่มที่ขั้น 3 ทันที
function ApplySteps({ step }: { step: number }) {
  return (
    <ol className="mb-7 grid grid-cols-3 gap-2" aria-label="ขั้นตอนการสมัคร">
      {["สร้างบัญชี", "ข้อมูลส่วนตัว", "ส่งใบสมัคร"].map((label, i) => {
        const done = i + 1 < step;
        const now = i + 1 === step;
        return (
          <li key={label} aria-current={now ? "step" : undefined}>
            <span className={`block h-1.5 rounded-full ${done ? "bg-emerald-600" : now ? "bg-adm-blue" : "bg-[#dfe4eb]"}`} />
            <span className={`mt-2 flex items-center gap-1 text-sm ${done ? "text-emerald-800" : now ? "font-semibold text-adm-blue" : "text-adm-faint"}`}>
              {done ? <Check className="h-4 w-4 flex-none" strokeWidth={3} aria-label="เสร็จแล้ว" /> : `${i + 1}.`} {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
