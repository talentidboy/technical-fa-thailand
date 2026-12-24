import Link from "next/link";
import { ChevronRight, Download } from "lucide-react";
import { requireCoach } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { coachName, coachInitial } from "@/lib/coach/name";
import { applicationCompleteness, missingSummary } from "@/lib/coach/profile-completeness";
import { coreProgramSteps } from "@/lib/coach/program";
import { LICENSE_TYPES, CORE_LICENSE_PROGRESSION, AFC_CERTIFICATE_LEVELS, labelFor } from "@/lib/constants";
import { getLicenseStatus, LICENSE_STATUS_STYLES, type LicenseStatus } from "@/lib/license/status";
import { getHighestCoreLevel, getNextCoreLevel } from "@/lib/license/rank";
import { canRequestRenewal, currentLicenseRecords, daysUntil } from "@/lib/license/renewal";
import { ATTENDED_STATUSES, LIVE_APPLICATION_STATUSES, examName } from "@/lib/course/workflow";
import { coachResits, sessionDates } from "@/lib/course/resits";
import { sessionEnded } from "@/lib/course/instructors";
import { confirmPath } from "@/lib/course/confirm";
import { Thumb } from "@/components/ui/Thumb";
import { Chip, EmptyBox, SectionTitle, btn, cardCls, type ChipTone } from "@/components/admin/ui";
import { LevelTile, LicenceCard, LicencePath, Notice } from "@/components/coach/CoachUi";
import { RenewalRequestForm } from "@/components/renewal/RenewalRequestForm";
import { cancelRenewalRequest } from "./renewal-actions";

function formatDate(date: Date | null) {
  if (!date) return "-";
  return date.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", year: "numeric", month: "short", day: "numeric" });
}

type Todo = { key: string; title: string; text: string; href: string; cta: string };

const STATUS_CHIP: Record<LicenseStatus, ChipTone> = { active: "good", expiring: "warn", expired: "bad", unknown: "neutral" };

// หน้าของผู้ฝึกสอน — ชื่อ + ใบอนุญาตปัจจุบัน → สิ่งที่ต้องทำ → เส้นทางใบอนุญาต → รุ่นที่สมัครได้ → ใบอนุญาตทั้งหมด
// ข้อมูลส่วนตัวและประวัติการทำงานอยู่หน้าตั้งค่า (ไม่แสดงซ้ำที่นี่)
export default async function CoachHomePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; applied?: string; welcome?: string; error?: string }>;
}) {
  const user = await requireCoach();
  const coachId = user.coachId!;
  const { saved, applied, welcome, error } = await searchParams;

  const [resits, coach, sessions, myApplications, newNotifications, teaching] = await Promise.all([
    coachResits(coachId),
    prisma.coach.findUnique({
      where: { id: coachId },
      include: {
        licenseRecords: {
          orderBy: { issueDate: "desc" },
          include: { renewals: { orderBy: { requestedAt: "desc" }, take: 3 } },
        },
        employments: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    }),
    prisma.courseSession.findMany({
      where: { status: "OPEN" },
      include: {
        course: true,
        _count: { select: { applications: { where: { status: { in: LIVE_APPLICATION_STATUSES } } } } },
      },
      orderBy: [{ startDate: "asc" }, { id: "asc" }],
    }),
    prisma.application.findMany({
      where: { coachId },
      include: {
        courseSession: { include: { course: true, instructors: { where: { status: "ASSIGNED" }, select: { instructorId: true } } } },
        evaluations: { select: { instructorId: true } },
      },
      orderBy: { appliedAt: "desc" },
    }),
    prisma.notification.findMany({ where: { coachId, readAt: null }, orderBy: { createdAt: "desc" }, take: 3 }),
    prisma.instructor.findFirst({ where: { coachId, isActive: true }, select: { _count: { select: { sessions: { where: { status: "ASSIGNED", session: { status: { not: "COMPLETED" } } } } } } } }),
  ]);

  if (!coach) {
    return <p className="text-sm text-red-600">ไม่พบข้อมูลผู้ฝึกสอนของคุณ</p>;
  }

  const currentLevel = getHighestCoreLevel(coach.licenseRecords);
  const nextLevel = getNextCoreLevel(currentLevel);
  const currentIdx = currentLevel ? CORE_LICENSE_PROGRESSION.indexOf(currentLevel) : -1;
  const appliedIds = new Set(
    myApplications.filter((a) => LIVE_APPLICATION_STATUSES.includes(a.status)).map((a) => a.courseSessionId),
  );
  const now = new Date();

  // รุ่นที่สมัครได้ขึ้นก่อน (อบรมทั่วไป หรือหลักสูตรระดับถัดไปของฉัน)
  const sessionRows = sessions
    .map((s) => {
      const isGeneral = s.course.courseType === "GENERAL";
      const eligible = isGeneral || s.course.licenseType === nextLevel;
      const full = s.capacity != null && s._count.applications >= s.capacity;
      const deadlinePassed = s.applicationDeadline != null && s.applicationDeadline < now;
      const notYetOpen = s.applicationOpenDate != null && s.applicationOpenDate > now;
      const applied = appliedIds.has(s.id);
      const waitingResit = resits.some((r) => r.courseId === s.courseId);
      const canApply = eligible && !waitingResit && !applied && !full && !deadlinePassed && !notYetOpen;
      // หลักสูตรระดับที่ผ่านมาแล้ว (หรือต่ำกว่าระดับปัจจุบัน)
      const levelIdx = s.course.licenseType ? CORE_LICENSE_PROGRESSION.indexOf(s.course.licenseType) : -1;
      const passed = !isGeneral && levelIdx !== -1 && levelIdx <= currentIdx;
      const reason = passed
        ? "ผ่านระดับนี้แล้ว"
        : waitingResit
          ? "คุณรอสอบซ่อมหลักสูตรนี้"
        : !eligible
          ? `ต้องผ่านระดับก่อนหน้าก่อน`
        : full
          ? "เต็มแล้ว"
          : notYetOpen
            ? `เปิดรับ ${formatDate(s.applicationOpenDate)}`
            : deadlinePassed
              ? "หมดเขตสมัคร"
              : null;
      return { s, isGeneral, eligible, applied, canApply, reason, passed };
    })
    .sort(
      (a, b) =>
        Number(b.canApply) - Number(a.canApply) || Number(b.eligible) - Number(a.eligible) || Number(a.passed) - Number(b.passed),
    );
  // หน้านี้แสดงเฉพาะรุ่นที่เป็นระดับของฉัน (ระดับถัดไป / อบรมทั่วไป) — เดิมรุ่นที่ยังสมัครไม่ได้ (ติดล็อก) ขึ้นเป็นใบแรก
  // รุ่นระดับอื่นดูได้ที่ "ดูทั้งหมด" (/me/courses)
  const myRows = sessionRows.filter((r) => r.eligible && !r.passed);
  const otherCount = sessionRows.length - myRows.length;

  // ใบระดับสูงสุดของแต่ละสาย = ใบที่ใช้อยู่ · ใบที่อัปเกรดไปแล้ว (เช่น B เมื่อมี A) แยกไว้ท้ายรายการ ไม่นับว่า "หมดอายุ"
  const current = currentLicenseRecords(coach.licenseRecords);
  const currentIds = new Set(current.map((r) => r.id));
  const older = coach.licenseRecords.filter((r) => !currentIds.has(r.id));
  const renewDue = current.filter((r) => canRequestRenewal(r.expireDate, now) && !r.renewals.some((x) => x.status === "PENDING"));
  const fullNameEn = [coach.nameEn, coach.familyNameEn].filter(Boolean).join(" ");
  const job = coach.employments[0];
  const completeness = applicationCompleteness(coach);
  const coreCard = current.find((r) => CORE_LICENSE_PROGRESSION.includes(r.licenseType)) ?? null;
  const nextStep = coreProgramSteps.find((c) => c.level === nextLevel) ?? null;

  // สิ่งที่ต้องทำ — เรื่องที่มีกำหนดขึ้นก่อน
  const todos: Todo[] = [];
  for (const a of myApplications) {
    const name = `${a.courseSession.course.title} ${a.courseSession.name}`;
    const resit = a.status === "RESIT" ? resits.find((r) => r.id === a.id) : undefined;
    if (a.status === "APPROVED" && a.confirmStatus === "PENDING" && a.confirmToken)
      todos.push({ key: `c${a.id}`, title: `ยืนยันเข้าอบรม ${name}`, text: a.confirmDeadline ? `คุณได้รับคัดเลือกแล้ว ตอบภายใน ${formatDate(a.confirmDeadline)}` : "คุณได้รับคัดเลือกแล้ว แจ้งว่ามาได้หรือไม่", href: confirmPath(a.confirmToken), cta: "ตอบยืนยัน" });
    const exam = resit?.open;
    if (exam?.approval === "APPROVED")
      todos.push({
        key: `r${a.id}`,
        title: `สอบซ่อมร่วมกับ ${a.courseSession.course.title} ${exam.courseSession.name}`,
        text: [examName(exam.part), sessionDates(exam.courseSession), exam.courseSession.venue, exam.message].filter(Boolean).join(" · "),
        href: exam.confirmStatus === "PENDING" ? confirmPath(exam.confirmToken) : "/me/courses",
        cta: exam.confirmStatus === "PENDING" ? "ตอบยืนยัน" : "ดูรายละเอียด",
      });
    else if (resit && !exam && resit.hosts.length > 0)
      todos.push({ key: `r${a.id}`, title: `เลือกรุ่นที่จะไปสอบซ่อม ${a.courseSession.course.title}`, text: "ไม่ต้องเรียนใหม่ ไปสอบเฉพาะส่วนที่ไม่ผ่านร่วมกับรุ่นถัดไป", href: "/me/courses", cta: "เลือกรุ่น" });
    if (ATTENDED_STATUSES.includes(a.status) && sessionEnded(a.courseSession) && a.courseSession.instructors.some((l) => !a.evaluations.some((e) => e.instructorId === l.instructorId)))
      todos.push({ key: `e${a.id}`, title: `ประเมินวิทยากร ${name}`, text: "ใช้เวลาไม่กี่นาที ไม่แสดงชื่อผู้ประเมินให้วิทยากรเห็น", href: "/me/courses#evaluate", cta: "ประเมิน" });
  }
  for (const r of renewDue) {
    const d = daysUntil(r.expireDate!, now);
    todos.push({ key: `l${r.id}`, title: `ใบอนุญาต ${labelFor(LICENSE_TYPES, r.licenseType)} ${d < 0 ? "หมดอายุแล้ว" : `จะหมดอายุในอีก ${d} วัน`}`, text: "ส่งคำขอต่ออายุพร้อมกิจกรรมที่เข้าร่วม", href: "#licences", cta: "ไปต่ออายุ" });
  }
  if (completeness.percent < 100)
    todos.push({
      key: "profile",
      title: `ข้อมูลของคุณครบ ${completeness.percent}%`,
      text: `ต้องกรอกให้ครบก่อนสมัครอบรม ยังขาด${missingSummary(completeness.missing)}`,
      href: "/me/settings",
      cta: "กรอกข้อมูล",
    });

  return (
    <div className="space-y-12">
      {/* ===== ชื่อ + ใบอนุญาตที่ใช้อยู่ ===== */}
      <header className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="flex items-center gap-5 sm:gap-7">
          {coach.photoUrl ? (
            <Thumb width={144} height={144} src={coach.photoUrl} alt="" className="h-24 w-24 flex-none rounded-2xl object-cover sm:h-36 sm:w-36" />
          ) : (
            <span className="flex h-24 w-24 flex-none items-center justify-center rounded-2xl bg-adm-tint text-4xl font-semibold text-adm-blue sm:h-36 sm:w-36">{coachInitial(coach)}</span>
          )}
          <div className="min-w-0">
            <h1 className="normal-case text-2xl font-semibold leading-snug sm:text-4xl">{coachName(coach)}</h1>
            {fullNameEn && <p className="mt-1 text-[15px] text-adm-soft">{fullNameEn}</p>}
            <p className="mt-3 text-[15px] text-adm-soft">
              {coach.afcId ? `AFC ID ${coach.afcId}` : "ยังไม่มี AFC ID"}
              {job && (
                <>
                  <br />
                  {[job.clubName, job.position].filter(Boolean).join(" · ")}
                </>
              )}
            </p>
          </div>
        </div>
        {coreCard ? (
          <LicenceCard
            level={coreCard.licenseType}
            name={fullNameEn || coachName(coach)}
            certificateNo={coreCard.certificateNo}
            expire={coreCard.expireDate ? formatDate(coreCard.expireDate) : null}
            statusLabel={LICENSE_STATUS_STYLES[getLicenseStatus(coreCard.expireDate)].label}
          />
        ) : (
          <div className={`p-6 ${cardCls}`}>
            <p className="font-semibold">ยังไม่มีใบอนุญาต</p>
            <p className="mt-1 text-[15px] text-adm-soft">เริ่มจากหลักสูตรระดับ G เมื่อผ่านการอบรม ใบอนุญาตจะแสดงที่นี่</p>
          </div>
        )}
      </header>

      {welcome && !error && <Notice tone="good">สมัครบัญชีเรียบร้อยแล้ว ถ้าเคยอบรมมาก่อนแต่ไม่เห็นใบอนุญาตเดิมที่นี่ กรุณาแจ้งเจ้าหน้าที่ให้รวมประวัติให้</Notice>}
      {(saved || applied || error) && (
        <Notice tone={error ? "bad" : "good"}>{error ?? (saved ? "บันทึกข้อมูลเรียบร้อยแล้ว" : "ส่งใบสมัครแล้ว รอเจ้าหน้าที่ตรวจสอบ")}</Notice>
      )}

      {/* ===== สิ่งที่ต้องทำ ===== */}
      {todos.length > 0 && (
        <section>
          <SectionTitle aside={`${todos.length} เรื่อง`}>สิ่งที่ต้องทำ</SectionTitle>
          <ul className={`divide-y divide-adm-line overflow-hidden ${cardCls}`}>
            {todos.map((t, i) => (
              <li key={t.key} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-6 sm:px-6">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{t.title}</p>
                  <p className="mt-0.5 text-[15px] text-adm-soft">{t.text}</p>
                </div>
                <Link href={t.href} className={i === 0 ? btn.primary : btn.secondary}>
                  {t.cta}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* แอดมินดึงมาเป็นวิทยากร + แจ้งเตือนที่ยังไม่อ่าน */}
      {(teaching || newNotifications.length > 0) && (
        <div className={`grid gap-6 ${teaching && newNotifications.length > 0 ? "lg:grid-cols-2" : ""}`}>
          {teaching && (
            <Link href="/me/teaching" className={`flex items-center gap-4 p-6 transition-colors hover:bg-adm-tint ${cardCls}`}>
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] font-semibold">งานวิทยากร</span>
                <span className="mt-0.5 block text-[15px] text-adm-soft">{teaching._count.sessions ? `ได้รับมอบหมาย ${teaching._count.sessions} รุ่น ดูวัน สถานที่ และทีมวิทยากร` : "ลงชื่อรุ่นที่สนใจสอนได้"}</span>
              </span>
              <ChevronRight className="h-5 w-5 flex-none text-adm-faint" />
            </Link>
          )}
          {newNotifications.length > 0 && (
            <Link href="/me/notifications" className={`block p-6 transition-colors hover:bg-adm-tint ${cardCls}`}>
              <span className="flex items-center justify-between gap-3 text-[17px] font-semibold">
                การแจ้งเตือนใหม่
                <ChevronRight className="h-5 w-5 flex-none text-adm-faint" />
              </span>
              {newNotifications.map((n) => (
                <span key={n.id} className="mt-2 block text-[15px] text-adm-soft">
                  {n.title}
                </span>
              ))}
            </Link>
          )}
        </div>
      )}

      {/* ===== เส้นทางใบอนุญาต ===== */}
      <section>
        <SectionTitle>เส้นทางใบอนุญาตของฉัน</SectionTitle>
        <div className={`p-5 sm:p-7 ${cardCls}`}>
          <LicencePath current={currentLevel} next={nextLevel} />
          {nextStep ? (
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[15px] text-adm-soft">
                <b className="font-semibold text-adm-ink">ระดับถัดไป: {nextStep.title}</b>
                <br />
                {nextStep.ageGroup} · {nextStep.totalHours} ชั่วโมง · {nextStep.days} วัน
              </p>
              <Link href={`/coach-center#level-${nextStep.level}`} className={btn.secondary}>
                ดูรายละเอียดหลักสูตร
              </Link>
            </div>
          ) : (
            <p className="mt-6 text-[15px] text-adm-soft">คุณผ่านระดับสูงสุดแล้ว ยังสมัครอบรมทั่วไปได้เสมอ</p>
          )}
        </div>
      </section>

      {/* ===== รุ่นที่สมัครได้ ===== */}
      <section>
        <SectionTitle
          aside={
            <Link href="/me/courses" className={btn.link}>
              การอบรมทั้งหมด{otherCount > 0 && ` และรุ่นระดับอื่น (${otherCount})`}
            </Link>
          }
        >
          รุ่นที่เปิดรับสำหรับคุณ
        </SectionTitle>
        {myRows.length === 0 ? (
          <EmptyBox title={nextLevel ? `ยังไม่มีรุ่นระดับ ${nextLevel} หรืออบรมทั่วไปที่เปิดรับตอนนี้` : "ยังไม่มีรุ่นอบรมทั่วไปที่เปิดรับตอนนี้"}>เมื่อเปิดรับ รุ่นจะขึ้นที่นี่ทันที</EmptyBox>
        ) : (
          <ul className={`divide-y divide-adm-line overflow-hidden ${cardCls}`}>
            {myRows.map(({ s, isGeneral, applied: done, canApply, reason }) => (
              <li key={s.id} className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:gap-6 sm:px-6">
                <div className="flex min-w-0 flex-1 gap-4">
                  <LevelTile level={isGeneral ? null : s.course.licenseType} />
                  <div className="min-w-0">
                    <p className="font-semibold leading-snug">
                      {s.course.title} <span className="font-normal text-adm-soft">{s.name}</span>
                    </p>
                    <p className="mt-1 text-[15px] text-adm-soft">{[[formatDate(s.startDate), formatDate(s.endDate)].filter((x) => x !== "-").join(" – "), s.venue].filter(Boolean).join(" · ") || "รอกำหนดวันและสถานที่"}</p>
                    <p className="mt-0.5 text-sm text-adm-faint">
                      {s.applicationDeadline ? `สมัครได้ถึง ${formatDate(s.applicationDeadline)}` : "ไม่กำหนดวันปิดรับ"}
                      {s.capacity != null && ` · สมัครแล้ว ${s._count.applications} จาก ${s.capacity} คน`}
                    </p>
                  </div>
                </div>
                {done ? (
                  <Chip tone="good">สมัครแล้ว</Chip>
                ) : canApply ? (
                  <Link href={`/apply/${s.id}`} className={`${btn.primary} w-full sm:w-auto`}>
                    สมัครรุ่นนี้
                  </Link>
                ) : (
                  <Chip>{reason ?? "สมัครไม่ได้"}</Chip>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ===== ใบอนุญาตของฉัน ===== */}
      <section id="licences" className="scroll-mt-24">
        <SectionTitle aside={coach.licenseRecords.length > 0 ? `${coach.licenseRecords.length} ใบ` : undefined}>ใบอนุญาตของฉัน</SectionTitle>
        {coach.licenseRecords.length === 0 ? (
          <EmptyBox title="ยังไม่มีใบอนุญาตในระบบ">เมื่อผ่านการอบรม ดาวน์โหลดใบประกาศได้จากที่นี่</EmptyBox>
        ) : (
          <ul className={`divide-y divide-adm-line overflow-hidden ${cardCls}`}>
            {[...current, ...older].map((record) => {
              const isCurrent = currentIds.has(record.id);
              const status = getLicenseStatus(record.expireDate);
              const pendingRenewal = record.renewals.find((x) => x.status === "PENDING");
              const lastRenewal = record.renewals[0];
              const label = labelFor(LICENSE_TYPES, record.licenseType) ?? record.licenseType;
              return (
                <li key={record.id} className="px-5 py-5 sm:px-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
                    <div className="flex min-w-0 flex-1 gap-4">
                      <LevelTile level={record.licenseType} muted={!isCurrent} />
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-semibold">
                          ใบอนุญาตระดับ {label}
                          {isCurrent ? <Chip tone={STATUS_CHIP[status]}>{LICENSE_STATUS_STYLES[status].label}</Chip> : <Chip>มีระดับสูงกว่าแล้ว</Chip>}
                        </p>
                        <p className="mt-1 text-[15px] text-adm-soft">
                          เลขที่ {record.certificateNo ?? "-"} · ออก {formatDate(record.issueDate)} · หมดอายุ {formatDate(record.expireDate)}
                        </p>
                        {isCurrent && lastRenewal?.status === "APPROVED" && !pendingRenewal && <p className="mt-0.5 text-sm text-emerald-700">ต่ออายุล่าสุดเมื่อ {formatDate(lastRenewal.reviewedAt)}</p>}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a href={`/me/certificate/${record.id}`} className={btn.small}>
                        <Download className="h-4 w-4" />
                        ใบประกาศ
                      </a>
                      {AFC_CERTIFICATE_LEVELS.includes(record.licenseType) && (
                        <a href={`/me/certificate/${record.id}?type=licence`} className={btn.small}>
                          <Download className="h-4 w-4" />
                          บัตรใบอนุญาต
                        </a>
                      )}
                    </div>
                  </div>
                  {isCurrent && pendingRenewal ? (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-amber-50 px-4 py-3 text-[15px] text-amber-950 sm:ml-16">
                      ส่งคำขอต่ออายุแล้วเมื่อ {formatDate(pendingRenewal.requestedAt)} — รอเจ้าหน้าที่ตรวจสอบ
                      <form action={cancelRenewalRequest}>
                        <input type="hidden" name="id" value={pendingRenewal.id} />
                        <button type="submit" className="min-h-9 font-semibold underline underline-offset-4">
                          ยกเลิกคำขอ
                        </button>
                      </form>
                    </div>
                  ) : isCurrent && canRequestRenewal(record.expireDate, now) ? (
                    <div className="mt-4 sm:ml-16">
                      {lastRenewal?.status === "REJECTED" && <p className="mb-3 text-[15px] font-medium text-red-700">คำขอครั้งก่อนไม่อนุมัติ: {lastRenewal.reviewNote}</p>}
                      <RenewalRequestForm recordId={record.id} licenseLabel={label} />
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
