import { KIT_SIZES } from "@/lib/coach/profile-fields";
import { canManage } from "@/lib/auth/permissions";
import { coachName } from "@/lib/coach/name";
import Link from "next/link";
import { notFound } from "next/navigation";
import { parseId } from "@/lib/route-id";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireArea } from "@/lib/auth";
import { AFC_CERTIFICATE_LEVELS, CORE_LICENSE_PROGRESSION } from "@/lib/constants";
import { getHighestCoreLevel, getNextCoreLevel } from "@/lib/license/rank";
import { SESSION_STATUS, LIVE_APPLICATION_STATUSES, resitLabel, toDateInput } from "@/lib/course/workflow";
import { ASSIGNMENT_ROLE, sessionEnded, sessionInstructorData } from "@/lib/course/instructors";
import { EVAL_CRITERIA, fmtScore, formScore, summarize } from "@/lib/course/evaluation";
import { currentSigners, signerChoice, signerOptions } from "@/lib/license/signatures";
import { confirmPath, needsConfirm } from "@/lib/course/confirm";
import { hostsFor, sessionResits, waitingForResit } from "@/lib/course/resits";
import { ResitGrading, ResitPicker } from "@/components/course/ResitForms";
import { ResitGuests, ResitRequests } from "@/components/course/ResitPanels";
import { ResultForm } from "@/components/ui/ResultForm";
import { sendToSession } from "../resits/actions";
import { nextCertificateNo } from "@/lib/course/issue";
import { SignerPicker } from "@/components/course/SignerPicker";
import { CourseDetails, detailsInclude, hasCourseDetails } from "@/components/course/CourseDetails";
import { STEP_KEYS, sessionProgress, type StepKey } from "@/lib/course/progress";
import { saveStaffEvaluation } from "@/app/(admin)/instructors/actions";
import { setCourseSessionStatus, deleteCourseSession } from "../actions";
import { ModalTrigger } from "@/components/ui/Modal";
import { CopyLinkButton } from "@/components/course/CopyLinkButton";
import { ApplicantsBoard, type ApplicantRow } from "@/components/course/ApplicantsBoard";
import { AddParticipants } from "@/components/course/AddParticipants";
import { ResultsForm, type ResultRow } from "@/components/course/ResultsForm";
import { UndoResultButton } from "@/components/course/UndoResultButton";
import { SessionInstructors } from "@/components/course/SessionInstructors";
import { EvaluationForm } from "@/components/course/EvaluationForm";
import { Callout, Chip, EmptyBox, FieldLabel, Panel, ScoreBar, SectionTitle, StepBar, btn, inputCls, type Step } from "@/components/admin/ui";
import { ArrowLeft, ChevronDown, Download, ExternalLink, IdCard, Lock, Pencil, Trash2, Unlock, UserPlus } from "lucide-react";

const menuItem = "flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-[15px] font-medium text-adm-ink hover:bg-adm-bg";


function formatDate(date: Date | null) {
  if (!date) return null;
  return date.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", year: "numeric", month: "short", day: "numeric" });
}

// หน้าทำงานของรุ่นอบรม 1 รุ่น — 5 ขั้นเรียงตามลำดับงานจริง:
// 1 ผู้สมัคร (อนุมัติ) → 2 วิทยากร (จัดสรร) → 3 ผลการอบรม (ผ่าน/ไม่ผ่านรายคน) → 4 ใบประกาศ (ลายเซ็น + พิมพ์) → 5 ประเมินวิทยากร
// แถบ "ขั้นต่อไป" ด้านบนบอกงานที่ต้องทำตอนนี้ พร้อมปุ่มไปทำทันที
export default async function CourseSessionPage({
  params,
  searchParams,
}: {
  params: Promise<{ sessionId: string }>;
  searchParams: Promise<{ tab?: string; created?: string; saved?: string; done?: string; error?: string }>;
}) {
  await requireArea("coach");
  const { sessionId } = await params;
  const sp = await searchParams;
  const id = parseId(sessionId);
  if (id == null) notFound();
  const user = await getCurrentUser();
  const manager = canManage(user, "coach");

  const session = await prisma.courseSession.findUnique({
    where: { id },
    include: {
      ...detailsInclude,
      applications: {
        orderBy: { appliedAt: "asc" },
        include: {
          coach: { include: { licenseRecords: { select: { licenseType: true, certificateNo: true }, orderBy: { issueDate: "desc" } } } },
          licenseRecord: { select: { id: true, certificateNo: true, issueDate: true, expireDate: true } },
        },
      },
    },
  });
  if (!session) notFound();

  const now = new Date();
  const ended = sessionEnded(session, now);
  const apps = session.applications;
  const licenseType = session.course.licenseType;
  const isAfc = licenseType != null && AFC_CERTIFICATE_LEVELS.includes(licenseType);
  const n = (status: string) => apps.filter((a) => a.status === status).length;
  const counts = { pending: n("PENDING"), approved: n("APPROVED"), passed: n("PASSED"), failed: n("FAILED"), resit: n("RESIT") };
  const unconfirmed = apps.filter((a) => a.status === "APPROVED" && a.confirmStatus === "PENDING").length;
  const live = apps.filter((a) => LIVE_APPLICATION_STATUSES.includes(a.status)).length;

  const [resits, instData, evals] = await Promise.all([sessionResits(session.id), sessionInstructorData([session.id]), prisma.instructorEvaluation.findMany({ where: { sessionId: session.id } })]);
  const links = instData.bySession(session.id);
  const assigned = links.filter((l) => l.status === "ASSIGNED");
  const interested = links.filter((l) => l.status === "INTERESTED");
  const lead = assigned.find((l) => l.role === "LEAD") ?? assigned[0] ?? null;
  const needStaffEval = assigned.filter((l) => !evals.some((e) => e.source === "STAFF" && e.instructorId === l.instructorId));
  const participantEvals = evals.filter((e) => e.source === "PARTICIPANT");
  const attended = counts.approved + counts.passed + counts.failed + counts.resit;

  // ---------- คนจากรุ่นก่อนที่มาสอบซ่อมร่วมกับรุ่นนี้ (ไม่นับที่นั่ง) ----------
  const openResits = resits.filter((e) => e.result === "PENDING" && e.confirmStatus !== "DECLINED");
  const resitRequests = openResits.filter((e) => e.approval === "REQUESTED");
  const resitGuests = openResits.filter((e) => e.approval === "APPROVED");
  const resitGraded = resits.filter((e) => e.result !== "PENDING");

  // ---------- ความคืบหน้า 5 ขั้น + ขั้นต่อไป ----------
  const { steps: progress, next } = sessionProgress(
    {
      status: session.status,
      endDate: session.endDate,
      instructorsNeeded: session.instructorsNeeded,
      licenseType,
      counts,
      unconfirmed,
      assigned: assigned.length,
      interested: interested.length,
      staffEvaluated: assigned.length - needStaffEval.length,
      participantEvals: participantEvals.length,
      participantRespondents: new Set(participantEvals.map((e) => e.applicationId)).size,
      resitRequests: resitRequests.length,
      resitGuests: resitGuests.length,
    },
    now,
  );
  const requested = STEP_KEYS.find((t) => t === sp.tab);
  const tab: StepKey = requested ?? next?.tab ?? (counts.passed > 0 ? "certificates" : "applicants");
  const steps: Step[] = progress.map((st) => ({ ...st, href: `/course-sessions/${session.id}?tab=${st.key}` }));

  const nameEn = (c: { nameEn: string | null; familyNameEn: string | null }) => [c.nameEn, c.familyNameEn].filter(Boolean).join(" ") || null;
  const printWarnings = (c: { photoUrl: string | null; nameEn: string | null }) => [
    ...(isAfc && !c.photoUrl ? ["ไม่มีรูปถ่าย (บัตรใบอนุญาตจะเป็นกรอบเทา)"] : []),
    ...(licenseType && !c.nameEn ? ["ไม่มีชื่ออังกฤษ (ใบประกาศจะใช้ชื่อไทย)"] : []),
  ];
  const levelBefore = licenseType ? CORE_LICENSE_PROGRESSION[CORE_LICENSE_PROGRESSION.indexOf(licenseType) - 1] : undefined;
  const byThaiName = <T extends { coach: { nameTh: string; surnameTh: string; nameEn: string | null; familyNameEn: string | null } }>(list: T[]) =>
    [...list].sort((x, y) => coachName(x.coach).localeCompare(coachName(y.coach), "th"));

  // คนรอสอบซ่อมหลักสูตรนี้ที่ยังไม่มีรุ่น — เพิ่มเข้ารุ่นนี้ได้จนกว่าจะอบรมจบ
  const resitWaiting = tab === "applicants" && manager && !ended ? (await waitingForResit(session.courseId)).filter((a) => hostsFor(a, [session]).length > 0) : [];

  // ---------- 1 ผู้สมัคร ----------
  // สรุปขนาดเสื้อ/กางเกงของคนที่ได้เข้าอบรม ไว้สั่งชุด
  const accepted = apps.filter((a) => a.status === "APPROVED");
  const noSize = accepted.filter((a) => !a.shirtSize || !a.pantsSize).length;
  const kit = (
    [
      ["เสื้อ", "shirtSize"],
      ["กางเกง", "pantsSize"],
    ] as const
  )
    .map(([label, key]) => [label, KIT_SIZES.map((x) => [x, accepted.filter((a) => a[key] === x).length] as const).filter(([, n]) => n).map(([x, n]) => `${x} ${n} ตัว`).join(" · ")] as const)
    .filter(([, text]) => text);
  let applicantRows: ApplicantRow[] = [];
  if (tab === "applicants") {
    // ผู้สมัครที่ยังไม่มีใบอนุญาตในระบบเลย อาจเป็นคนที่มีประวัติเก่าแต่ไม่มีเลขบัตร → หาชื่อ-นามสกุลเดียวกันให้แอดมินรวมได้
    const fresh = apps.filter((a) => a.coach.licenseRecords.length === 0 && ["PENDING", "APPROVED"].includes(a.status));
    const candidates = fresh.length
      ? await prisma.coach.findMany({
          where: { OR: fresh.map((a) => ({ nameTh: a.coach.nameTh.trim(), surnameTh: a.coach.surnameTh.trim() })), licenseRecords: { some: {} }, systemUser: null },
          include: { licenseRecords: { select: { licenseType: true, certificateNo: true }, orderBy: { issueDate: "desc" } } },
          take: 200,
        })
      : [];
    const digits = (s: string | null) => (s ? s.replace(/\D/g, "") : null);
    applicantRows = apps.map((a) => {
      const c = a.coach;
      const level = getHighestCoreLevel(c.licenseRecords);
      const open = ["PENDING", "APPROVED"].includes(a.status);
      const warnings = open ? printWarnings(c) : [];
      if (open && licenseType && getNextCoreLevel(level) !== licenseType) {
        warnings.unshift(level ? `ระดับปัจจุบัน ${level} — ไม่ตรงลำดับขั้น` : `ไม่พบใบอนุญาตระดับ ${levelBefore ?? "ก่อนหน้า"} ในระบบ`);
      }
      const matches = candidates
        .filter(
          (m) =>
            m.id !== c.id &&
            m.nameTh.trim() === c.nameTh.trim() &&
            m.surnameTh.trim() === c.surnameTh.trim() &&
            c.licenseRecords.length === 0 &&
            !(digits(m.idNumber) && digits(c.idNumber) && digits(m.idNumber) !== digits(c.idNumber)),
        )
        .map((m) => ({
          coachId: m.id,
          name: coachName(m),
          level: getHighestCoreLevel(m.licenseRecords),
          certificateNo: m.licenseRecords.find((r) => r.certificateNo)?.certificateNo ?? null,
          idTail: digits(m.idNumber)?.slice(-4) ?? null,
        }));
      return {
        id: a.id,
        coachId: c.id,
        status: a.status,
        name: coachName(c),
        nameEn: nameEn(c),
        photoUrl: c.photoUrl,
        idTail: digits(c.idNumber)?.slice(-4) ?? null,
        telNo: c.telNo,
        sizes: a.shirtSize && a.pantsSize ? `เสื้อ ${a.shirtSize} · กางเกง ${a.pantsSize}` : null,
        email: c.email,
        level,
        appliedAt: formatDate(a.appliedAt) ?? "",
        confirm: a.confirmStatus
          ? {
              status: a.confirmStatus,
              path: a.confirmToken ? confirmPath(a.confirmToken) : null,
              overdue: a.confirmStatus === "PENDING" && a.confirmDeadline != null && a.confirmDeadline < now,
              deadline: formatDate(a.confirmDeadline),
            }
          : null,
        addedByStaff: a.note === "เพิ่มโดยเจ้าหน้าที่",
        warnings,
        matches,
      };
    });
  }

  // ---------- 3 ผลการอบรม ----------
  let resultRows: ResultRow[] = [];
  let defaultStartNo = "";
  const issueDefault = session.endDate ?? new Date();
  if (tab === "results") {
    resultRows = byThaiName(apps.filter((a) => a.status === "APPROVED")).map((a) => ({
      id: a.id,
      name: coachName(a.coach),
      nameEn: nameEn(a.coach),
      photoUrl: a.coach.photoUrl,
      warnings: printWarnings(a.coach),
    }));
    if (licenseType && (resultRows.length > 0 || resitGuests.length > 0)) {
      defaultStartNo = await nextCertificateNo(licenseType, issueDefault);
    }
  }
  const ORDER = ["PASSED", "RESIT", "FAILED"];
  const decided = apps
    .filter((a) => ["PASSED", "RESIT", "FAILED"].includes(a.status))
    .sort((x, y) => (x.status === y.status ? (x.licenseRecord?.certificateNo ?? coachName(x.coach)).localeCompare(y.licenseRecord?.certificateNo ?? coachName(y.coach), "th", { numeric: true }) : ORDER.indexOf(x.status) - ORDER.indexOf(y.status)));
  const passedApps = decided.filter((a) => a.status === "PASSED");

  // ---------- 4 ใบประกาศ: ลายเซ็นที่จะพิมพ์ (ตามวันที่ออกใบของรุ่น) ----------
  const issueOfBatch = passedApps.find((a) => a.licenseRecord?.issueDate)?.licenseRecord?.issueDate ?? issueDefault;
  const signers = tab === "certificates" && licenseType ? await currentSigners(issueOfBatch, signerChoice(session.signers)) : [];
  const options = tab === "certificates" && licenseType && manager ? await signerOptions() : [];

  const status = SESSION_STATUS[session.status] ?? SESSION_STATUS.CLOSED;
  const issuedCount = apps.filter((a) => a.licenseRecordId != null).length;

  return (
    <div className="space-y-8">
      <div>
        <Link href="/course-sessions" className="-ml-1 mb-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-adm-soft hover:text-adm-ink">
          <ArrowLeft className="h-4 w-4" />
          รุ่นอบรมทั้งหมด
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="normal-case text-[1.75rem] font-semibold leading-tight text-adm-ink">{session.course.title}</h1>
              <span className={`rounded-md px-2 py-0.5 text-[13px] font-medium ring-1 ${status.className}`}>{status.label}</span>
            </div>
            <p className="mt-1.5 text-[15px] text-adm-soft">
              {[
                session.name,
                session.startDate || session.endDate ? `อบรม ${formatDate(session.startDate) ?? "?"} – ${formatDate(session.endDate) ?? "?"}` : null,
                session.venue,
                session.status === "OPEN" ? (session.applicationDeadline ? `รับสมัครถึง ${formatDate(session.applicationDeadline)}` : "ไม่กำหนดวันปิดรับ") : null,
                `${live}${session.capacity != null ? ` จาก ${session.capacity}` : ""} คน`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <CopyLinkButton path={`/apply/${session.id}`} className={btn.secondary} />
            <details className="group relative">
              <summary className={`${btn.secondary} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
                จัดการรุ่น
                <ChevronDown className="h-4 w-4" />
              </summary>
              <div className="absolute right-0 z-20 mt-2 w-60 rounded-xl bg-white p-1.5 shadow-lg ring-1 ring-adm-line max-sm:left-0 max-sm:right-auto">
                {manager && (
                  <Link href={`/course-sessions/${session.id}/edit`} className={menuItem}>
                    <Pencil className="h-4 w-4" />
                    แก้ไขรายละเอียด
                  </Link>
                )}
                <a href={`/apply/${session.id}`} target="_blank" rel="noreferrer" className={menuItem}>
                  <ExternalLink className="h-4 w-4" />
                  เปิดหน้าสมัคร
                </a>
                {session.status !== "COMPLETED" && (
              <form action={setCourseSessionStatus}>
                <input type="hidden" name="id" value={session.id} />
                <input type="hidden" name="status" value={session.status === "OPEN" ? "CLOSED" : "OPEN"} />
                <button className={menuItem}>
                  {session.status === "OPEN" ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                  {session.status === "OPEN" ? "ปิดรับสมัคร" : "เปิดรับสมัคร"}
                </button>
              </form>
                )}
                {issuedCount === 0 && (
              <ModalTrigger
                label="ลบรุ่นอบรมนี้"
                buttonClassName={`${menuItem} text-red-600!`}
                buttonContent={
                  <>
                    <Trash2 className="h-4 w-4" />
                    ลบรุ่น
                  </>
                }
              >
                <form action={deleteCourseSession} className="space-y-4">
                  <input type="hidden" name="id" value={session.id} />
                  <p className="text-sm text-slate-600">ลบ &ldquo;{session.name}&rdquo; พร้อมใบสมัครทั้งหมด {apps.length} รายการ และรายชื่อวิทยากรของรุ่น — ประวัติผู้ฝึกสอนและบัญชีของผู้สมัครยังอยู่ครบ</p>
                  <button className={btn.dangerSolid}>
                    <Trash2 className="h-4 w-4" />
                    ยืนยันลบรุ่น
                  </button>
                </form>
              </ModalTrigger>
                )}
              </div>
            </details>
          </div>
        </div>
      </div>

      {sp.created && (
        <Callout tone="good" title="เปิดรับสมัครแล้ว" action={<CopyLinkButton path={`/apply/${session.id}`} className={btn.secondary} />}>
          คัดลอกลิงก์ไปประกาศใน Facebook / LINE ได้เลย คนที่ยังไม่มีบัญชีก็สมัครได้ · ต่อไปจัดสรรวิทยากรในขั้นที่ 2
        </Callout>
      )}
      {sp.saved && <Callout tone="good" title="บันทึกรายละเอียดรุ่นแล้ว" />}
      {sp.error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">{sp.error}</p>}
      <StepBar steps={steps} active={tab} />

      {!sp.created && next && next.tab !== tab && (
        <Callout
          tone={next.tone}
          title={`ขั้นต่อไป: ${next.title}`}
          action={
            <Link href={`/course-sessions/${session.id}?tab=${next.tab}`} className={btn.primary}>
              ไปทำต่อ
            </Link>
          }
        >
          {next.text}
        </Callout>
      )}

      {/* ---------- 1 ผู้สมัคร ---------- */}
      {tab === "applicants" && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-500">เลือกคนที่ได้เข้าอบรมแล้วกดอนุมัติ ระบบส่งอีเมลให้ยืนยันว่ามาได้ · คนที่ตอบว่ามาไม่ได้ ที่นั่งจะว่างให้คนอื่น</p>
            <ModalTrigger
              label="เพิ่มผู้เข้าอบรมจากรายชื่อในระบบ"
              buttonClassName={btn.secondary}
              buttonContent={
                <>
                  <UserPlus className="h-4 w-4" />
                  เพิ่มผู้เข้าอบรมเอง
                </>
              }
            >
              <AddParticipants sessionId={session.id} />
            </ModalTrigger>
          </div>
          {kit.length > 0 && (
            <Panel title="ขนาดชุดที่ต้องเตรียม" description={`เฉพาะคนที่ได้เข้าอบรม ${accepted.length} คน${noSize ? ` · ยังไม่ระบุขนาด ${noSize} คน` : ""}`}>
              <dl className="grid gap-4 sm:grid-cols-2">
                {kit.map(([k, text]) => (
                  <div key={k}>
                    <dt className="text-sm text-adm-soft">{k}</dt>
                    <dd className="mt-0.5 text-[15px] font-semibold">{text}</dd>
                  </div>
                ))}
              </dl>
            </Panel>
          )}
          {apps.length === 0 ? <EmptyBox title="ยังไม่มีผู้สมัคร">คัดลอกลิงก์สมัครด้านบนไปประกาศ หรือกด “เพิ่มผู้เข้าอบรมเอง”</EmptyBox> : <ApplicantsBoard sessionId={session.id} rows={applicantRows} />}

          {manager && resitRequests.length > 0 && (
            <Panel title={`ขอมาสอบซ่อมร่วมรุ่นนี้ รออนุมัติ ${resitRequests.length} คน`} description="คนจากรุ่นก่อนที่ติดโปรหรือเฟรม มาสอบเฉพาะส่วนที่ไม่ผ่าน ไม่นับที่นั่งของรุ่น" flush>
              <ResitRequests entries={resitRequests} />
            </Panel>
          )}
          {manager && resitGuests.length > 0 && (
            <Panel title={`มาสอบซ่อมร่วมรุ่นนี้ ${resitGuests.length} คน`} description="คนที่มาไม่ได้จะกลับไปรอรุ่นถัดไป" flush>
              <ResitGuests entries={resitGuests} asking={needsConfirm(session, now)} />
            </Panel>
          )}
          {resitWaiting.length > 0 && (
            <Panel title={`ให้คนที่ติดซ่อมมาสอบร่วมรุ่นนี้ (รออยู่ ${resitWaiting.length} คน)`} description="เลือกคน แล้วระบบส่งอีเมลให้ยืนยันว่ามาได้">
              <ResultForm key={resitWaiting.map((a) => a.id).join()} action={sendToSession} className="space-y-5">
                <input type="hidden" name="sessionId" value={session.id} />
                <ResitPicker people={resitWaiting.map((a) => ({ id: a.id, name: coachName(a.coach), course: `จาก ${a.courseSession.name}`, part: a.resitPart, tries: a.resits.filter((e) => e.result === "FAILED").length }))} />
                <FieldLabel label="ข้อความถึงผู้สอบ">
                  <input name="message" maxLength={1000} placeholder="เช่น สอบวันที่ 3 เวลา 09.00 น. นำชุดฝึกมาด้วย" className={inputCls} />
                </FieldLabel>
                <button className={btn.secondary}>ให้มาสอบร่วมรุ่นนี้</button>
              </ResultForm>
            </Panel>
          )}
        </section>
      )}

      {/* ---------- 2 วิทยากร ---------- */}
      {tab === "instructors" && (
        <section className="rounded-2xl bg-white shadow-adm px-6 py-6">
          <SessionInstructors sessionId={session.id} needed={session.instructorsNeeded} links={links} pool={instData.poolFor(session.id)} locked={session.status === "COMPLETED"} />
        </section>
      )}

      {/* ---------- 3 ผลการอบรม ---------- */}
      {tab === "results" && (
        <section className="space-y-8">
          {sp.done && <Callout tone="good" title={sp.done} action={counts.passed > 0 && licenseType ? <Link href={`/course-sessions/${session.id}?tab=certificates`} className={btn.secondary}>ไปที่ใบประกาศ</Link> : undefined} />}
          {resultRows.length > 0 ? (
            <div className="space-y-4">
              {!ended && <Callout tone="info" title={`ยังอบรมไม่จบ${session.endDate ? ` (วันสุดท้าย ${formatDate(session.endDate)})` : ""}`}>บันทึกผลก่อนได้ถ้าจำเป็น — ปกติบันทึกหลังวันสุดท้ายของการอบรม</Callout>}
              <ResultsForm sessionId={session.id} licenseType={licenseType} rows={resultRows} defaultIssueDate={toDateInput(issueDefault)} defaultStartNo={defaultStartNo} leadInstructor={lead?.name ?? null} />
            </div>
          ) : decided.length === 0 && resitGuests.length === 0 ? (
            <EmptyBox title="ยังไม่มีผู้เข้าอบรมที่รอผล">อนุมัติผู้สมัครในขั้นที่ 1 ก่อน แล้วกลับมาบันทึกผลเมื่ออบรมจบ</EmptyBox>
          ) : null}

          {manager && resitGuests.length > 0 && (
            <Panel title={`ผลสอบซ่อม ${resitGuests.length} คน`} description="คนจากรุ่นก่อนที่มาสอบร่วม · ผ่าน = ออกใบอนุญาตทันที · ซ่อมอีก = รอรุ่นถัดไป · ตก = เรียนใหม่" flush>
              <ResitGrading
                key={resitGuests.map((e) => e.id).join()}
                sessionId={session.id}
                startNos={licenseType ? { [licenseType]: defaultStartNo } : {}}
                defaultIssueDate={toDateInput(issueDefault)}
                rows={resitGuests.map((e) => ({ id: e.id, name: coachName(e.application.coach), course: `จาก ${e.application.courseSession.name}`, level: licenseType, part: e.part }))}
              />
            </Panel>
          )}
          {resitGraded.length > 0 && (
            <Panel title="ผลสอบซ่อมที่บันทึกแล้ว" flush>
              <ul className="divide-y divide-adm-line">
                {resitGraded.map((e) => (
                  <li key={e.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-6 py-4">
                    <div className="min-w-52 flex-1">
                      <p className="text-[15px] font-medium text-adm-ink">{coachName(e.application.coach)}</p>
                      <p className="text-sm text-adm-soft">
                        {[`จาก ${e.application.courseSession.name}`, resitLabel(e.part), e.result === "PASSED" ? e.application.licenseRecord?.certificateNo : null, e.note].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <Chip tone={e.result === "PASSED" ? "good" : "bad"}>{e.result === "PASSED" ? "ผ่าน" : "ไม่ผ่าน"}</Chip>
                    <Link href={`/course-sessions/${e.application.courseSessionId}?tab=${e.result === "PASSED" ? "certificates" : "results"}`} className={btn.small}>
                      ไปที่รุ่นเดิม
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {counts.resit > 0 && (
            <Callout
              tone="warn"
              title={`รอสอบซ่อม ${counts.resit} คน`}
              action={
                <Link href="/course-sessions/resits" className={btn.secondary}>
                  ดูคนที่ติดซ่อม
                </Link>
              }
            >
              ไปสอบร่วมกับรุ่นถัดไปของหลักสูตรนี้ ผ่านแล้วได้ใบอนุญาตทันที
            </Callout>
          )}
          {decided.length > 0 && (
            <div>
              <SectionTitle aside={`ผ่าน ${counts.passed} · สอบซ่อม ${counts.resit} · ตก ${counts.failed}`}>บันทึกผลแล้ว</SectionTitle>
              <ul className="divide-y divide-slate-100 rounded-2xl bg-white shadow-adm">
                {decided.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-6 py-3.5">
                    <Chip tone={a.status === "PASSED" ? "good" : a.status === "RESIT" ? "warn" : "bad"} className="min-w-16 justify-center">
                      {a.status === "PASSED" ? "ผ่าน" : a.status === "RESIT" ? resitLabel(a.resitPart) : "ตก"}
                    </Chip>
                    <div className="min-w-44 flex-1">
                      <Link href={`/coaches/${a.coachId}`} className="text-sm font-semibold text-slate-900 hover:underline">
                        {coachName(a.coach)}
                      </Link>
                      {a.resultNote && <p className="text-[13px] text-slate-500">{a.resultNote}</p>}
                    </div>
                    {a.licenseRecord?.certificateNo && <span className="font-mono text-[13px] text-slate-600">{a.licenseRecord.certificateNo}</span>}
                    <UndoResultButton sessionId={session.id} applicationId={a.id} name={coachName(a.coach)} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* ---------- 4 ใบประกาศ ---------- */}
      {tab === "certificates" && (
        <section className="space-y-8">
          {licenseType && (
            <div className="rounded-2xl bg-white shadow-adm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
                <div>
                  <h2 className="normal-case text-[15px] font-semibold text-slate-900">ลายเซ็นบนใบประกาศของรุ่นนี้</h2>
                  <p className="text-[13px] text-slate-500">เลือกได้ว่าใช้ลายเซ็นใครในแต่ละช่อง · มีผลกับใบประกาศทุกใบของรุ่นนี้</p>
                </div>
                {manager && (
                  <Link href="/signatures" className={btn.small}>
                    จัดการลายเซ็น
                  </Link>
                )}
              </div>
              <div className="grid divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                {signers.map((s) => (
                  <div key={s.slot} className="flex flex-col items-center px-6 py-5 text-center">
                    <div className="flex h-14 w-full items-end justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img loading="lazy" decoding="async" src={s.image} alt="" className="max-h-full max-w-[80%] object-contain" />
                    </div>
                    <span className="mt-1 h-px w-32 bg-slate-300" />
                    <p className="mt-2 text-sm font-semibold text-slate-900">{s.name}</p>
                    <p className="text-[13px] text-slate-500">{s.title}</p>
                  </div>
                ))}
              </div>
              {manager && (
                <div className="border-t border-adm-line px-6 py-5">
                  <SignerPicker sessionId={session.id} options={options} current={signerChoice(session.signers)} />
                </div>
              )}
            </div>
          )}

          {licenseType && passedApps.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <p className="mr-auto text-sm text-slate-600">พิมพ์ทั้งรุ่น ({passedApps.length} คน) เป็นไฟล์เดียว</p>
              <a href={`/course-sessions/${session.id}/certificates`} target="_blank" rel="noreferrer" className={btn.primary}>
                <Download className="h-4 w-4" />
                Diploma ทั้งรุ่น
              </a>
              {isAfc && (
                <a href={`/course-sessions/${session.id}/certificates?type=licence`} target="_blank" rel="noreferrer" className={btn.secondary}>
                  <IdCard className="h-4 w-4" />
                  Licence ทั้งรุ่น
                </a>
              )}
            </div>
          )}

          {passedApps.length === 0 ? (
            <EmptyBox title="ยังไม่มีผู้ผ่านการอบรม">บันทึกผลในขั้นที่ 3 ก่อน ระบบจะออกใบอนุญาตให้คนที่ผ่านทันที</EmptyBox>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-2xl bg-white shadow-adm">
              {passedApps.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-6 py-3.5">
                  <span className="min-w-24 font-mono text-[13px] font-semibold text-emerald-700">{a.licenseRecord?.certificateNo ?? "ผ่าน"}</span>
                  <div className="min-w-44 flex-1">
                    <Link href={`/coaches/${a.coachId}`} className="text-sm font-semibold text-slate-900 hover:underline">
                      {coachName(a.coach)}
                    </Link>
                    {a.licenseRecord && (
                      <p className="text-[13px] text-slate-500">
                        ออก {formatDate(a.licenseRecord.issueDate)}
                        {a.licenseRecord.expireDate && ` · หมดอายุ ${formatDate(a.licenseRecord.expireDate)}`}
                      </p>
                    )}
                  </div>
                  {a.licenseRecord && (
                    <div className="flex items-center gap-2">
                      <a href={`/coaches/${a.coachId}/certificate/${a.licenseRecord.id}`} target="_blank" rel="noreferrer" className={btn.small}>
                        <Download className="h-3.5 w-3.5" />
                        Diploma
                      </a>
                      {isAfc && (
                        <a href={`/coaches/${a.coachId}/certificate/${a.licenseRecord.id}?type=licence`} target="_blank" rel="noreferrer" className={btn.small}>
                          <IdCard className="h-3.5 w-3.5" />
                          Licence
                        </a>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* ---------- 5 ประเมินวิทยากร ---------- */}
      {tab === "evaluation" && (
        <section className="space-y-6">
          <p className="max-w-3xl text-sm leading-relaxed text-slate-500">
            ผู้เข้าอบรมประเมินวิทยากรได้ในหน้า “สมัครอบรม” ของตัวเองหลังวันสุดท้ายของการอบรม{session.endDate ? ` (${formatDate(session.endDate)})` : ""} โดยไม่ระบุชื่อ · เจ้าหน้าที่ประเมินได้จากปุ่มด้านล่าง คนละ 1 แบบต่อวิทยากร
          </p>
          {assigned.length === 0 ? (
            <EmptyBox title="ยังไม่มีวิทยากรของรุ่นนี้">
              <Link href={`/course-sessions/${session.id}?tab=instructors`} className={btn.link}>
                จัดสรรวิทยากรในขั้นที่ 2
              </Link>
            </EmptyBox>
          ) : (
            assigned.map((l) => {
              const mine = evals.filter((e) => e.instructorId === l.instructorId);
              const p = summarize(mine.filter((e) => e.source === "PARTICIPANT"));
              const staff = mine.filter((e) => e.source === "STAFF");
              const myEval = staff.find((e) => e.evaluator === user?.email) ?? null;
              const comments = mine.filter((e) => e.comment);
              return (
                <article key={l.instructorId} className="rounded-2xl bg-white shadow-adm">
                  <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
                    <div>
                      <Link href={`/instructors/${l.instructorId}`} className="text-base font-semibold text-slate-900 hover:underline">
                        {l.name}
                      </Link>
                      <p className="text-[13px] text-slate-500">{ASSIGNMENT_ROLE[l.role]}</p>
                    </div>
                    <ModalTrigger
                      label={`ประเมิน ${l.name}`}
                      buttonClassName={myEval ? btn.secondary : btn.primary}
                      buttonContent={myEval ? "แก้การประเมินของฉัน" : "ประเมิน (เจ้าหน้าที่)"}
                    >
                      <EvaluationForm action={saveStaffEvaluation} hidden={{ sessionId: session.id, instructorId: l.instructorId }} defaults={myEval} note={`ประเมินในนาม ${user?.email ?? ""}`} />
                    </ModalTrigger>
                  </header>
                  <div className="grid gap-8 px-6 py-5 lg:grid-cols-[1fr_16rem]">
                    <table className="w-full text-sm">
                      <thead className="text-left text-[13px] text-slate-500">
                        <tr>
                          <th className="pb-2 font-medium">เกณฑ์</th>
                          <th className="pb-2 font-medium">
                            ผู้เข้าอบรม ({p?.count ?? 0}/{attended})
                          </th>
                          <th className="pb-2 font-medium">เจ้าหน้าที่ ({staff.length})</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {EVAL_CRITERIA.map((c) => (
                          <tr key={c.key}>
                            <td className="py-2 pr-4 text-slate-700">{c.label}</td>
                            <td className="py-2 pr-4">
                              <ScoreBar value={p?.byKey[c.key] ?? null} />
                            </td>
                            <td className="py-2">
                              <ScoreBar value={summarize(staff)?.byKey[c.key] ?? null} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="space-y-3 text-sm">
                      <p className="text-slate-500">
                        เฉลี่ยผู้เข้าอบรม <b className="text-lg text-slate-900">{fmtScore(p?.average)}</b>
                      </p>
                      {staff.map((e) => (
                        <p key={e.id} className="text-slate-500">
                          {e.evaluator} <b className="text-slate-900">{formScore(e).toFixed(2)}</b>
                        </p>
                      ))}
                    </div>
                  </div>
                  {comments.length > 0 && (
                    <ul className="space-y-2 border-t border-slate-100 px-6 py-4">
                      {comments.map((e) => (
                        <li key={e.id} className="text-sm text-slate-700">
                          “{e.comment}” <span className="text-[13px] text-slate-400">— {e.source === "STAFF" ? e.evaluator : "ผู้เข้าอบรม"}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              );
            })
          )}
        </section>
      )}

      {hasCourseDetails(session) && (
        <details className="rounded-2xl bg-white px-6 py-4 shadow-adm">
          <summary className="cursor-pointer text-[15px] font-medium text-adm-ink">รายละเอียดที่ผู้สมัครเห็น</summary>
          <div className="mt-3">
            <CourseDetails s={session} />
          </div>
        </details>
      )}
    </div>
  );
}
