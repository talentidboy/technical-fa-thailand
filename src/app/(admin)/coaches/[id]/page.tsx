import { EDUCATION_LEVELS, ENGLISH_LEVELS, addressLine } from "@/lib/coach/profile-fields";
import { can, canManage } from "@/lib/auth/permissions";
import { coachName, coachInitial } from "@/lib/coach/name";
import Link from "next/link";
import { parseId } from "@/lib/route-id";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireArea } from "@/lib/auth";
import { deleteCoach } from "../actions";
import {
  createLicenseRecord,
  confirmLicenseUpgrade,
  deleteLicenseRecord,
  createEmployment,
  deleteEmployment,
} from "./actions";
import { Field, SelectField, CheckboxField } from "@/components/ui/FormField";
import { CoachAccountPanel } from "@/components/coach/CoachAccountPanel";
import {
  LICENSE_TYPES,
  RECORD_TYPES,
  GENDER_OPTIONS,
  AFC_CERTIFICATE_LEVELS,
  labelFor,
} from "@/lib/constants";
import { getLicenseStatus, LICENSE_STATUS_STYLES, type LicenseStatus } from "@/lib/license/status";
import { getHighestCoreLevel, getNextCoreLevel } from "@/lib/license/rank";
import { currentLicenseRecords, formatThaiDate, RENEWAL_STATUS } from "@/lib/license/renewal";
import { RenewOneButton } from "@/components/renewal/RenewOneButton";
import { MergeCoachPanel } from "@/components/coach/MergeCoachPanel";
import { LicenseEditForm } from "@/components/coach/LicenseEditForm";
import { ResultForm } from "@/components/ui/ResultForm";
import { ConfirmSubmit } from "@/components/ui/ConfirmSubmit";
import { applicationCompleteness, missingSummary } from "@/lib/coach/profile-completeness";
import { AUDIT_ACTIONS } from "@/lib/audit-actions";
import { UndoRenewalButton } from "@/components/renewal/UndoRenewalButton";
import { getCountryByCode, getFlagEmoji } from "@/lib/geo/countries";
import { formatThaiAddress } from "@/lib/geo/thai-address";
import { ArrowLeft, Trash2, Plus, Pencil, IdCard, Download } from "lucide-react";
import { Callout, Chip, Panel, btn, type ChipTone } from "@/components/admin/ui";
import { LevelTile } from "@/components/coach/CoachUi";

const STATUS_CHIP: Record<LicenseStatus, ChipTone> = { active: "good", expiring: "warn", expired: "bad", unknown: "neutral" };

function formatDate(date: Date | null) {
  if (!date) return "-";
  return date.toLocaleDateString("th-TH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default async function CoachDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mergeWith?: string }>;
}) {
  await requireArea("coach");
  const { id } = await params;
  const coachId = parseId(id) ?? 0;
  const mergeWith = parseId((await searchParams).mergeWith);

  const [coach, user, instructors, auditLogs] = await Promise.all([
    prisma.coach.findUnique({
      where: { id: coachId },
      include: {
        licenseRecords: {
          orderBy: { issueDate: "desc" },
          include: { instructor: true, renewals: { orderBy: { requestedAt: "desc" } } },
        },
        employments: { orderBy: { createdAt: "desc" } },
        systemUser: { select: { email: true, isActive: true, lastLoginAt: true } },
      },
    }),
    getCurrentUser(),
    prisma.instructor.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.auditLog.findMany({ where: { coachId }, orderBy: { createdAt: "desc" }, take: 30 }),
  ]);

  if (!coach) notFound();
  const completeness = applicationCompleteness(coach);
  const isAdmin = canManage(user, "coach");
  const canConfirmUpgrade = can(user, "coach");

  // ชื่อผู้ใช้ที่เสนอให้ตอนสร้างบัญชี: อีเมลของโค้ช (ถ้ายังไม่มีใครใช้) → เลขบัตรประชาชน → เบอร์โทร
  let suggestedUsername = "";
  if (isAdmin && !coach.systemUser) {
    const candidates = [
      coach.email?.trim().toLowerCase(),
      coach.idNumber?.replace(/\D/g, ""),
      coach.telNo?.replace(/\D/g, ""),
    ].filter((v): v is string => Boolean(v && v.length >= 4));
    const taken = new Set(
      (await prisma.systemUser.findMany({ where: { email: { in: candidates } }, select: { email: true } })).map((u) => u.email),
    );
    suggestedUsername = candidates.find((c) => !taken.has(c)) ?? "";
  }

  const currentCoreLevel = getHighestCoreLevel(coach.licenseRecords);
  // ใบระดับสูงสุดของแต่ละสาย = ใบที่ต้องดูวันหมดอายุ/ต่ออายุ (ใบที่อัปเกรดไปแล้วไม่ต้องต่อ)
  const currentIds = new Set(currentLicenseRecords(coach.licenseRecords).map((r) => r.id));
  const renewals = coach.licenseRecords
    .flatMap((r) => r.renewals.map((x) => ({ ...x, licenseType: r.licenseType, recordExpire: r.expireDate })))
    .sort((a, b) => b.requestedAt.getTime() - a.requestedAt.getTime());
  const nowIso = new Date().toISOString();
  const nextCoreLevel = getNextCoreLevel(currentCoreLevel);
  const instructorOptions = instructors.map((inst) => ({
    value: String(inst.id),
    label: inst.name,
  }));

  const contact: [string, React.ReactNode][] = [
    ["โทรศัพท์", coach.telNo ?? "-"],
    ["อีเมล", coach.email ?? "-"],
    ["ที่อยู่", [addressLine(coach), formatThaiAddress(coach) ?? coach.residence].filter(Boolean).join(" ") || "-"],
    ["วันเกิด", formatDate(coach.dob)],
    [
      "สัญชาติ / เพศ",
      `${coach.nationalityCode ? `${getFlagEmoji(coach.nationalityCode) ?? ""} ${getCountryByCode(coach.nationalityCode)?.nameTh ?? coach.nationalityCode}`.trim() : (coach.nationality ?? "-")} · ${labelFor(GENDER_OPTIONS, coach.gender) ?? "-"}`,
    ],
    ["เลขบัตร / พาสปอร์ต", coach.idNumber ?? coach.passportNumber ?? "-"],
  ];
  const english = ([["พูด", coach.englishSpeaking], ["อ่าน", coach.englishReading], ["เขียน", coach.englishWriting]] as const).filter(([, x]) => x).map(([k, x]) => `${k} ${labelFor(ENGLISH_LEVELS, x)}`);
  const application = (
    [
      ["โรคประจำตัว / ปัญหาสุขภาพ", coach.medicalNotes],
      ["ผู้ติดต่อฉุกเฉิน", [coach.emergencyName, coach.emergencyRelation && `(${coach.emergencyRelation})`, coach.emergencyTel].filter(Boolean).join(" ")],
      ["การศึกษา", [labelFor(EDUCATION_LEVELS, coach.educationLevel), coach.educationField].filter(Boolean).join(" · ")],
      ["งานปัจจุบัน", [coach.occupation, coach.currentClub].filter(Boolean).join(" · ")],
      ["ภาษาอังกฤษ", english.join(" · ")],
      ["เชื้อชาติ / ศาสนา", [coach.race, coach.religion].filter(Boolean).join(" · ")],
    ] as [string, string | null][]
  ).filter(([, x]) => x);
  const merge = <MergeCoachPanel key={mergeWith ?? 0} coachId={coach.id} initialOtherId={mergeWith} />;

  return (
    <div className="space-y-8">
      <div>
        <Link href="/coaches" className="-ml-1 inline-flex min-h-9 items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-adm-soft hover:text-adm-ink">
          <ArrowLeft className="h-4 w-4" />
          รายชื่อผู้ฝึกสอน
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-5">
          {coach.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={coach.photoUrl} alt="" className="h-24 w-24 flex-none rounded-2xl object-cover" />
          ) : (
            <span className="flex h-24 w-24 flex-none items-center justify-center rounded-2xl bg-adm-tint text-4xl font-semibold text-adm-blue">{coachInitial(coach)}</span>
          )}
          <div className="min-w-0 flex-1 basis-64">
            <h1 className="normal-case text-[1.75rem] font-semibold leading-tight">{coachName(coach)}</h1>
            <p className="mt-1.5 text-[15px] text-adm-soft">{[[coach.nameEn, coach.familyNameEn].filter(Boolean).join(" "), coach.afcId ? `AFC ID ${coach.afcId}` : "ไม่มี AFC ID"].filter(Boolean).join(" · ")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isAdmin && (
              <Link href={`/coaches/${coach.id}/edit`} className={btn.secondary}>
                <Pencil className="h-4 w-4" />
                แก้ไขข้อมูล
              </Link>
            )}
            <Link href={`/coaches/${coach.id}/card`} className={btn.secondary}>
              <IdCard className="h-4 w-4" />
              บัตรประจำตัว
            </Link>
          </div>
        </div>
      </div>

      {/* มาจากหน้า "ตรวจข้อมูล" เพื่อรวมประวัติ → ขึ้นก่อนเรื่องอื่น */}
      {isAdmin && mergeWith && merge}

      {completeness.missing.length > 0 && (
        <Callout
          tone="warn"
          title={`ข้อมูลครบ ${completeness.done} จาก ${completeness.total} เรื่อง`}
          action={
            isAdmin && (
              <Link href={`/coaches/${coach.id}/edit`} className={btn.secondary}>
                กรอกให้ครบ
              </Link>
            )
          }
        >
          ยังสมัครอบรมไม่ได้จนกว่าจะครบ ขาด{missingSummary(completeness.missing)}
        </Callout>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 space-y-6">
          <Panel title="ใบอนุญาต" description={currentCoreLevel ? `ระดับปัจจุบัน ${labelFor(LICENSE_TYPES, currentCoreLevel)}` : "ยังไม่มีใบอนุญาตหลัก"} flush>
            {coach.licenseRecords.length === 0 ? (
              <p className="px-6 pb-6 pt-1 text-[15px] text-adm-soft">ยังไม่มีประวัติใบอนุญาต</p>
            ) : (
              <ul className="divide-y divide-adm-line border-t border-adm-line">
                {coach.licenseRecords.map((record) => {
                  const isCurrent = currentIds.has(record.id);
                  const status = getLicenseStatus(record.expireDate);
                  return (
                    <li key={record.id} className="px-6 py-5">
                      <div className="flex gap-4">
                        <LevelTile level={record.licenseType} muted={!isCurrent} />
                        <div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-semibold">
                            {labelFor(LICENSE_TYPES, record.licenseType)}
                            <span className="font-normal text-adm-soft">เลขที่ {record.certificateNo ?? "-"}</span>
                            {isCurrent ? <Chip tone={STATUS_CHIP[status]}>{LICENSE_STATUS_STYLES[status].label}</Chip> : <Chip>มีระดับสูงกว่าแล้ว</Chip>}
                          </p>
                          <p className="mt-1 text-[15px] text-adm-soft">
                            ออก {formatDate(record.issueDate)} · หมดอายุ {formatDate(record.expireDate)}
                          </p>
                          <p className="mt-0.5 text-sm text-adm-faint">
                            {[labelFor(RECORD_TYPES, record.recordType), record.isLevelUp ? "อัปเกรด" : null, record.instructor ? `วิทยากร ${record.instructor.name}` : null, record.confirmedBy ? `ยืนยันโดย ${record.confirmedBy}` : null].filter(Boolean).join(" · ")}
                          </p>
                          <div className="mt-3 flex flex-wrap items-start gap-2">
                            <a href={`/coaches/${coach.id}/certificate/${record.id}`} className={btn.small}>
                              <Download className="h-4 w-4" />
                              ใบประกาศ
                            </a>
                            {AFC_CERTIFICATE_LEVELS.includes(record.licenseType) && (
                              <a href={`/coaches/${coach.id}/certificate/${record.id}?type=licence`} className={btn.small}>
                                <Download className="h-4 w-4" />
                                บัตรใบอนุญาต
                              </a>
                            )}
                            {isAdmin && isCurrent && record.expireDate && <RenewOneButton recordId={record.id} expireIso={record.expireDate.toISOString()} nowIso={nowIso} />}
                            {isAdmin && <LicenseEditForm record={record} />}
                            {isAdmin && (
                              <form action={deleteLicenseRecord}>
                                <input type="hidden" name="id" value={record.id} />
                                <input type="hidden" name="coachId" value={coach.id} />
                                <ConfirmSubmit ariaLabel="ลบใบอนุญาต" message={`ลบใบอนุญาต ${record.licenseType} ${record.certificateNo ?? ""}? ย้อนกลับไม่ได้`} className={btn.smallDanger}>
                                  ลบ
                                </ConfirmSubmit>
                              </form>
                            )}
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {canConfirmUpgrade && (
              <Fold title={nextCoreLevel ? `เลื่อนเป็นระดับ ${labelFor(LICENSE_TYPES, nextCoreLevel)}` : "ได้ระดับสูงสุด (PRO) แล้ว"} disabled={!nextCoreLevel}>
                {nextCoreLevel && (
            <form
              action={confirmLicenseUpgrade}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <input type="hidden" name="coachId" value={coach.id} />
              <input type="hidden" name="licenseType" value={nextCoreLevel} />


              <SelectField
                label="ประเภทการได้มา"
                name="recordType"
                required
                options={RECORD_TYPES}
                defaultValue="TRAINING"
              />
              <SelectField
                label="วิทยากรผู้สอน"
                name="instructorId"
                options={instructorOptions}
              />
              <Field label="หมายเลขใบประกาศ" name="certificateNo" />
              <Field label="วันที่ออกใบ" name="issueDate" type="date" />
              <Field label="วันหมดอายุ" name="expireDate" type="date" />

              <div className="rounded-xl bg-adm-bg px-4 py-3 sm:col-span-2">
                <CheckboxField
                  label="ยืนยันว่าผู้ฝึกสอนผ่านการอบรม/ประเมินระดับนี้แล้ว"
                  name="confirmedPass"
                  required
                />
                <p className="mt-1 pl-6 text-sm text-adm-soft">
                  ระบบจะบันทึกชื่อผู้ยืนยัน ({user?.email}) ไว้กับใบอนุญาตนี้
                </p>
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className={btn.primary}
                >
                  ยืนยันอัปเกรดเป็นระดับ {labelFor(LICENSE_TYPES, nextCoreLevel)}
                </button>
              </div>
            </form>
                )}
              </Fold>
            )}
            {isAdmin && (
              <Fold title="เพิ่มใบที่มีอยู่แล้ว">
          <ResultForm
            action={createLicenseRecord}
            resetOnSuccess
            successText="เพิ่มใบอนุญาตแล้ว"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <input type="hidden" name="coachId" value={coach.id} />
            <SelectField
              label="ระดับใบอนุญาต"
              name="licenseType"
              required
              options={LICENSE_TYPES}
            />
            <SelectField
              label="ประเภทการได้มา"
              name="recordType"
              required
              options={RECORD_TYPES}
            />
            <SelectField
              label="วิทยากรผู้สอน"
              name="instructorId"
              options={instructorOptions}
            />
            <Field label="หมายเลขใบประกาศ" name="certificateNo" />
            <Field label="วันที่ออกใบ" name="issueDate" type="date" />
            <Field label="วันหมดอายุ" name="expireDate" type="date" />
            <div className="flex items-center">
              <CheckboxField label="เป็นการอัปเกรดระดับ" name="isLevelUp" />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className={btn.primary}
              >
                เพิ่มใบอนุญาต
              </button>
            </div>
          </ResultForm>
              </Fold>
            )}
          </Panel>

          {renewals.length > 0 && (
            <Panel title="ประวัติการต่ออายุ">
              <ul className="space-y-3">
              {renewals.map((r) => {
                const st = RENEWAL_STATUS[r.status] ?? RENEWAL_STATUS.PENDING;
                return (
                  <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="rounded-md bg-adm-blue px-1.5 py-0.5 text-[13px] font-bold text-white">{r.licenseType}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[13px] font-semibold ring-1 ${st.className}`}>{st.label}</span>
                    <span className="text-adm-ink">
                      {r.status === "APPROVED"
                        ? `${formatThaiDate(r.previousExpireDate)} → ${formatThaiDate(r.newExpireDate)}`
                        : r.status === "REJECTED"
                          ? `เหตุผล: ${r.reviewNote}`
                          : `ยื่นคำขอ ${formatThaiDate(r.requestedAt)}`}
                    </span>
                    {r.note && <span className="text-[13px] text-adm-soft">“{r.note}”</span>}
                    {r.reviewedBy && (
                      <span className="text-[13px] text-adm-soft">
                        {formatThaiDate(r.reviewedAt)} · {r.reviewedBy}
                      </span>
                    )}
                    {isAdmin && r.status === "PENDING" && (
                      <Link href="/renewals?tab=requests" className="text-[13px] font-semibold text-adm-blue hover:underline">
                        ตรวจคำขอ →
                      </Link>
                    )}
                    {isAdmin && r.status === "APPROVED" && r.recordExpire?.getTime() === r.newExpireDate?.getTime() && (
                      <UndoRenewalButton id={r.id} />
                    )}
                  </li>
                );
              })}
              </ul>
            </Panel>
          )}

          <Panel title="ประวัติการทำงาน" flush>
            {coach.employments.length === 0 ? (
              <p className="px-6 pb-6 pt-1 text-[15px] text-adm-soft">ยังไม่มีประวัติการทำงาน</p>
            ) : (
              <ul className="divide-y divide-adm-line border-t border-adm-line">
                {coach.employments.map((job) => (
                  <li key={job.id} className="flex items-center justify-between gap-4 px-6 py-4">
                    <div className="min-w-0">
                      <p className="font-medium">{job.clubName}</p>
                      <p className="text-[15px] text-adm-soft">{[job.division, job.position].filter(Boolean).join(" · ") || "-"}</p>
                    </div>
                    {isAdmin && (
                      <form action={deleteEmployment}>
                        <input type="hidden" name="id" value={job.id} />
                        <input type="hidden" name="coachId" value={coach.id} />
                        <button type="submit" aria-label="ลบประวัติการทำงาน" className={btn.smallDanger}>
                          ลบ
                        </button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {isAdmin && (
              <Fold title="เพิ่มประวัติการทำงาน">
          <form
            action={createEmployment}
            className="grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            <input type="hidden" name="coachId" value={coach.id} />
            <Field label="สโมสร" name="clubName" required placeholder="..." />
            <Field label="ดิวิชัน" name="division" placeholder="..." />
            <Field label="ตำแหน่ง" name="position" placeholder="Head Coach" />
            <div className="sm:col-span-3">
              <button
                type="submit"
                className={btn.primary}
              >
                เพิ่มประวัติการทำงาน
              </button>
            </div>
          </form>
              </Fold>
            )}
          </Panel>

          {isAdmin && auditLogs.length > 0 && (
            <Panel
              title="ประวัติการแก้ไข"
              actions={
                <Link href={`/audit?coach=${coach.id}`} className={btn.link}>
                  ดูทั้งหมด
                </Link>
              }
            >
              <ul className="divide-y divide-adm-line">
            {auditLogs.map((a) => {
              const meta = AUDIT_ACTIONS[a.action] ?? { label: a.action, tone: "bg-slate-100 text-slate-600" };
              return (
                <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-[15px]">
                  <span className={`rounded-full px-2 py-0.5 text-[13px] font-semibold ${meta.tone}`}>{meta.label}</span>
                  <span className="min-w-0 flex-1 text-adm-ink">{a.summary}</span>
                  <span className="text-sm text-adm-soft">
                    {a.createdAt.toLocaleString("th-TH", { day: "numeric", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" })} · {a.actorEmail}
                  </span>
                </li>
              );
            })}
              </ul>
            </Panel>
          )}
        </div>

        <aside className="space-y-6">
          <Panel title="ข้อมูลติดต่อ">
            <dl className="space-y-3.5">
              {contact.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-sm text-adm-soft">{k}</dt>
                  <dd className="break-words text-[15px] font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </Panel>

          {isAdmin && application.length > 0 && (
            <Panel title="ข้อมูลสำหรับการอบรม">
              <dl className="space-y-3.5">
                {application.map(([k, val]) => (
                  <div key={k}>
                    <dt className="text-sm text-adm-soft">{k}</dt>
                    <dd className="whitespace-pre-line break-words text-[15px] font-medium">{val}</dd>
                  </div>
                ))}
              </dl>
            </Panel>
          )}

          {isAdmin && (
        <CoachAccountPanel
          coachId={coach.id}
          coachName={coachName(coach)}
          suggestedUsername={suggestedUsername}
          account={
            coach.systemUser
              ? {
                  username: coach.systemUser.email,
                  isActive: coach.systemUser.isActive,
                  lastLogin: coach.systemUser.lastLoginAt
                    ? coach.systemUser.lastLoginAt.toLocaleString("th-TH", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : null,
                }
              : null
          }
        />
          )}
        </aside>
      </div>

      {isAdmin && (
        <section className="flex flex-wrap items-start gap-3 border-t border-adm-line pt-6">
          {!mergeWith && merge}
          <form action={deleteCoach}>
            <input type="hidden" name="id" value={coach.id} />
            <ConfirmSubmit
              message={`ลบ ${coachName(coach)} และใบอนุญาตทั้งหมด ${coach.licenseRecords.length} ใบ? ย้อนกลับไม่ได้ (ถ้าเป็นประวัติซ้ำ ให้ใช้ "รวมประวัติซ้ำ" แทน)`}
              className={btn.ghostDanger}
            >
              <Trash2 className="h-4 w-4" />
              ลบผู้ฝึกสอน
            </ConfirmSubmit>
          </form>
        </section>
      )}
    </div>
  );
}

// ฟอร์มที่ใช้นานๆ ครั้ง พับไว้ท้ายกล่อง
function Fold({ title, disabled = false, children }: { title: string; disabled?: boolean; children?: React.ReactNode }) {
  if (disabled) return <p className="border-t border-adm-line px-6 py-4 text-[15px] text-adm-soft">{title}</p>;
  return (
    <details className="group border-t border-adm-line">
      <summary className="flex min-h-13 cursor-pointer list-none items-center gap-2 px-6 text-[15px] font-medium text-adm-blue hover:bg-adm-bg [&::-webkit-details-marker]:hidden">
        <Plus className="h-4 w-4 transition-transform group-open:rotate-45" />
        {title}
      </summary>
      <div className="px-6 pb-6 pt-3">{children}</div>
    </details>
  );
}
