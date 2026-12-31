import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireArea } from "@/lib/auth";
import { parseId } from "@/lib/route-id";
import { getProvinceOptions } from "@/lib/geo/thai-address";
import { LEVEL_META, LICENCE_STATUS, currentLicence, daysUntil, isLevel, levelRank, licenceState, showPublicly, thaiDate } from "@/lib/academy";
import { APPLICATION_KINDS, APPLICATION_STATUS } from "@/lib/academy/portal";
import { StaffCertificate } from "@/components/academy/EvidenceBits";
import { ageList, groupPeople, LICENCE_LEVELS, POSITIONS, STAFF_ROLES, autoChecks, teamCheck } from "@/lib/academy/checks";
import { loadStaff, loadTeams } from "@/lib/academy/data";
import { ResultForm } from "@/components/ui/ResultForm";
import { ConfirmSubmit } from "@/components/ui/ConfirmSubmit";
import { GENDERS } from "@/components/academy/TeamFields";
import { ActionSwitch } from "@/components/academy/ActionSwitch";
import { IssueLicenceForm, RevokeLicenceForm } from "@/components/academy/LicenceForms";
import { Card, Empty, LevelMark, PageBody, RecordHeader, StateDot, TabLinks, btn, input } from "@/components/academy/ManageUi";
import { deleteAcademy, deleteLicence, reactivateLicence, toggleAcademyActive, updateAcademy, updateLicence } from "../actions";
import { AcademyFields, LicenceFields } from "../fields";
import { AcademyAccounts } from "@/components/academy/AcademyAccounts";
import { HISTORY_TYPES, HistoryMini, HistoryTimeline, historyType, type HistoryType } from "@/components/academy/HistoryTimeline";
import { certificateHref, certificateReady } from "@/lib/academy/certificate";
import { Award, BadgeCheck, Building2, CheckCircle2, ExternalLink, Eye, EyeOff, FileCheck2, Gavel, Globe, History, LayoutGrid, Phone, RotateCcw, Save, Shirt, Trash2, TriangleAlert, Users } from "lucide-react";

const TABS = ["overview", "info", "licences", "people", "applications", "accounts", "history"] as const;
type Tab = (typeof TABS)[number];

// ชื่อเกณฑ์ที่ระบบตรวจได้เองจากรายชื่อบุคลากร/ทีม (รหัสตามตารางเกณฑ์)
const CHECK_LABEL: Record<string, string> = { "1.1.3": "หัวหน้าอคาเดมี", "1.3.1": "ผู้ฝึกสอน", "1.6.1": "ทีม / ผู้เล่น", "1.6.2": "ผู้เล่นต่อทีม" };

// หน้ารายละเอียดอคาเดมี (หลังบ้าน) — แยกเป็นแท็บ: ภาพรวม / ข้อมูล / ใบอนุญาต / บุคลากรและทีม / ใบสมัคร / บัญชีผู้ดูแล / ประวัติ
export default async function AcademyManagePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; do?: string; delete?: string; type?: string }> }) {
  await requireArea("academy");
  const id = parseId((await params).id);
  if (!id) notFound();
  const sp = await searchParams;
  const tab: Tab = TABS.includes(sp.tab as Tab) ? (sp.tab as Tab) : "overview";
  const user = await getCurrentUser();
  const [academy, logs, staff, teams] = await Promise.all([
    prisma.academy.findUnique({
      where: { id },
      include: {
        licences: true,
        members: { include: { user: { select: { email: true, isActive: true, lastLoginAt: true } } }, orderBy: { id: "asc" } },
        applications: { include: { evidence: { select: { status: true } } }, orderBy: { createdAt: "desc" } },
      },
    }),
    prisma.auditLog.findMany({
      where: { action: { startsWith: "ACADEMY_" }, details: { path: ["academyId"], equals: id } },
      orderBy: { createdAt: "desc" },
      take: tab === "history" ? 200 : 5,
    }),
    loadStaff(id),
    loadTeams(id),
  ]);
  if (!academy) notFound();
  const headcount = groupPeople(staff).length; // คนเดียวกันหลายหน้าที่ = 1 คน

  const now = new Date();
  const current = currentLicence(academy.licences);
  const state = licenceState(current, now);
  const licences = [...academy.licences].sort(
    (a, b) => (b.approvedAt?.getTime() ?? 0) - (a.approvedAt?.getTime() ?? 0) || levelRank(b.level) - levelRank(a.level) || b.id - a.id,
  );
  const active = current?.status === "ACTIVE" ? current : null;
  // มีใบอนุญาตแต่ไม่มีใบที่มีผลเลย (ทุกใบถูกแทนที่) → อคาเดมีหลุดจากทะเบียนสาธารณะ ต้องให้แอดมินเห็นและแก้ได้ทันที
  const orphaned = !current && licences.find((l) => l.status === "SUPERSEDED");
  const players = teams.reduce((n, t) => n + t.players.length, 0);
  const pendingMembers = academy.members.filter((m) => m.status === "PENDING").length;
  const submittedApps = academy.applications.filter((a) => a.status === "SUBMITTED").length;
  const portalData = academy.members.length > 0 || academy.applications.length > 0;
  const base = `/academies/manage/${academy.id}`;
  // แท็บประวัติ: กรองตามประเภท
  const historyFilter = sp.type && sp.type in HISTORY_TYPES ? (sp.type as HistoryType) : null;
  const shownLogs = historyFilter ? logs.filter((l) => historyType(l.action) === historyFilter) : logs;
  const tabHref = (t: Tab) => (t === "overview" ? base : `${base}?tab=${t}`);
  const days = active?.expiresAt ? daysUntil(active.expiresAt, now) : null;
  const firstSubmitted = academy.applications.find((a) => a.status === "SUBMITTED");
  const checkLevel = isLevel(current?.level) ? current!.level : null;
  const checks = checkLevel
    ? Object.entries(
        autoChecks(
          checkLevel,
          staff.map((s) => ({ name: s.name, coachId: s.coachId, role: s.role, licence: s.licence, verifiedLicence: s.verifiedLicence })),
          teams.map((t) => ({ name: t.name, ageGroup: t.ageGroup, players: t.players })),
        ),
      )
    : [];
  const checksOk = checks.filter(([, c]) => c.ok).length;

  // สิ่งที่ควรทำต่อกับอคาเดมีนี้ เรียงตามความเร่งด่วน (ใบที่ถูกแทนที่แล้วมีแถบ orphanBanner ของตัวเอง)
  const nextSteps: { text: string; href: string; action: string; urgent?: boolean }[] = [
    ...(firstSubmitted ? [{ text: "มีใบสมัครรอตรวจ", href: `/academies/manage/applications/${firstSubmitted.id}`, action: "เปิดตรวจ", urgent: true }] : []),
    ...(pendingMembers ? [{ text: `มีคนขอเป็นผู้ดูแล ${pendingMembers} คน`, href: "/academies/manage/accounts", action: "ตรวจคำขอ", urgent: true }] : []),
    ...(active && days !== null && days < 0 ? [{ text: `ใบอนุญาตหมดอายุแล้ว ${-days} วัน`, href: `${tabHref("licences")}&do=renew`, action: "ต่ออายุ", urgent: true }] : []),
    ...(active && days !== null && days >= 0 && days <= 60 ? [{ text: `ใบอนุญาตจะหมดอายุในอีก ${days} วัน`, href: `${tabHref("licences")}&do=renew`, action: "ต่ออายุ", urgent: true }] : []),
    ...(current?.status === "REVOKED" ? [{ text: "ใบอนุญาตถูกพักใช้อยู่", href: tabHref("licences"), action: "จัดการ" }] : []),
    ...(!current && !orphaned ? [{ text: "ยังไม่มีใบอนุญาต", href: tabHref("licences"), action: "ออกใบอนุญาต" }] : []),
    ...(state === "pending" ? [{ text: "ใบอนุญาตยังไม่ระบุระดับ", href: tabHref("licences"), action: "แก้ไข" }] : []),
    ...(!academy.province ? [{ text: "ยังไม่มีจังหวัด", href: tabHref("info"), action: "เติมข้อมูล" }] : []),
    ...(!academy.phone && !academy.email ? [{ text: "ยังไม่มีเบอร์โทรหรืออีเมล", href: tabHref("info"), action: "เติมข้อมูล" }] : []),
  ];

  const orphanBanner = orphaned && (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <TriangleAlert className="h-5 w-5 flex-none text-amber-600" />
      <p className="min-w-0 flex-1 text-sm text-amber-900">
        อคาเดมีนี้ไม่มีใบอนุญาตที่มีผล — ใบ {isLevel(orphaned.level) ? LEVEL_META[orphaned.level].label : "ยังไม่ระบุระดับ"} (อนุมัติ {thaiDate(orphaned.approvedAt)}) ถูกตั้งเป็น “เลื่อนระดับ / ต่ออายุแล้ว”
        แต่ไม่มีใบใหม่มาแทน จึงไม่แสดงบนหน้าสาธารณะ
      </p>
      <ResultForm action={reactivateLicence} quiet>
        <input type="hidden" name="id" value={orphaned.id} />
        <button type="submit" className={btn.primary}>
          <RotateCcw className="h-4 w-4" />
          คืนสถานะใบนี้เป็นมีผล
        </button>
      </ResultForm>
    </div>
  );

  return (
    <>
      <RecordHeader
        crumbs={[{ href: "/academies/manage/academies", label: "อคาเดมี" }]}
        academy={{ name: academy.nameEn, logoUrl: academy.logoUrl, level: current?.level ?? null }}
        title={academy.nameEn}
        subtitle={academy.nameTh}
        meta={
          <>
            <LevelMark level={current?.level ?? null} tier={current?.tier} />
            <StateDot state={state} />
            {academy.province && <span>{academy.province}</span>}
            {!academy.active && <span className="text-xs font-medium text-slate-500">ปิดการแสดงบนหน้าสาธารณะ</span>}
          </>
        }
        facts={
          current
            ? [
                { label: "เลขที่ใบอนุญาต", value: current.licenceNo ?? "-" },
                { label: "วันที่อนุมัติ", value: thaiDate(current.approvedAt) },
                {
                  label: "วันหมดอายุ",
                  value: current.expiresAt ? thaiDate(current.expiresAt) : "ไม่ระบุ",
                  sub:
                    days !== null ? (
                      <span className={days < 0 ? "font-medium text-red-600" : days <= 60 ? "font-medium text-amber-700" : "text-slate-500"}>{days < 0 ? `หมดอายุแล้ว ${-days} วัน` : `อีก ${days} วัน`}</span>
                    ) : undefined,
                },
                { label: "ผู้ประสานงาน", value: academy.contactName ?? "-", sub: academy.phone ? <span className="text-slate-500">{academy.phone}</span> : undefined },
              ]
            : undefined
        }
        actions={
          <>
            {showPublicly(academy.active, state) && (
              <Link href={`/academies/${academy.id}`} className={btn.secondary}>
                <ExternalLink className="h-4 w-4" />
                หน้าสาธารณะ
              </Link>
            )}
            <Link href={active ? `${tabHref("licences")}&do=renew` : tabHref("licences")} className={btn.primary}>
              <BadgeCheck className="h-4 w-4" />
              {active ? "ต่ออายุใบอนุญาต" : "ออกใบอนุญาต"}
            </Link>
          </>
        }
      >
        <TabLinks
          active={tab}
          tabs={[
            { key: "overview", href: tabHref("overview"), label: "ภาพรวม" },
            { key: "info", href: tabHref("info"), label: "ข้อมูลอคาเดมี" },
            { key: "licences", href: tabHref("licences"), label: "ใบอนุญาต", count: licences.length, alert: !!orphaned },
            { key: "people", href: tabHref("people"), label: "บุคลากรและทีม", count: headcount + teams.length },
            { key: "applications", href: tabHref("applications"), label: "ใบสมัคร", count: academy.applications.length, alert: submittedApps > 0 },
            { key: "accounts", href: tabHref("accounts"), label: "บัญชีผู้ดูแล", count: academy.members.length, alert: pendingMembers > 0 },
            { key: "history", href: tabHref("history"), label: "ประวัติการแก้ไข" },
          ]}
        />
      </RecordHeader>

      <PageBody>
        {(tab === "overview" || tab === "licences") && orphanBanner}

        {tab === "overview" && nextSteps.length > 0 && (
          <section aria-label="สิ่งที่ควรทำต่อ" className="overflow-hidden rounded-3xl bg-white ring-1 ring-amber-200">
            <h2 className="border-b border-amber-100 bg-amber-50 px-5 py-2.5 text-sm font-semibold text-amber-900">สิ่งที่ควรทำต่อ ({nextSteps.length})</h2>
            <ul className="divide-y divide-slate-100">
              {nextSteps.map((s) => (
                <li key={s.text} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-5 py-2.5 text-sm">
                  <span className="flex min-w-0 items-center gap-2 text-slate-800">
                    <span className={`h-2 w-2 flex-none rounded-full ${s.urgent ? "bg-red-500" : "bg-amber-400"}`} />
                    {s.text}
                  </span>
                  <Link href={s.href} className={`${s.urgent ? btn.primary : btn.secondary} h-8 px-3 text-xs`}>
                    {s.action}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {tab === "overview" && (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0 space-y-6">
              {!current && (
                <Card title="ใบอนุญาต" icon={BadgeCheck}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-slate-500">ยังไม่มีใบอนุญาตที่มีผล</p>
                    <Link href={tabHref("licences")} className={btn.primary}>
                      ออกใบอนุญาต
                    </Link>
                  </div>
                </Card>
              )}

              {checkLevel && (
                <Card
                  title={
                    <>
                      ตรวจตามเกณฑ์ระดับ {LEVEL_META[checkLevel].label}
                      <span className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${checksOk === checks.length ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
                        ผ่าน {checksOk}/{checks.length}
                      </span>
                    </>
                  }
                  icon={CheckCircle2}
                  flush
                  actions={<Link href={tabHref("people")} className={`${btn.link} text-xs`}>ดูบุคลากรและทีม</Link>}
                >
                  <ul className="divide-y divide-slate-100">
                    {checks.map(([code, c]) => (
                      <li key={code} className="flex items-start gap-3 px-5 py-3 text-sm">
                        {c.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-emerald-600" /> : <TriangleAlert className="mt-0.5 h-4 w-4 flex-none text-amber-500" />}
                        <span className="w-28 flex-none font-medium text-slate-900">{CHECK_LABEL[code] ?? code}</span>
                        <span className="min-w-0 flex-1 text-slate-600">{c.detail}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="border-t border-slate-100 px-5 py-2.5 text-xs text-slate-500">ตรวจจากรายชื่อบุคลากรและทีมที่อคาเดมีกรอกในระบบ ใช้ประกอบการพิจารณาเท่านั้น</p>
                </Card>
              )}

              <Card title="แก้ไขล่าสุด" icon={History} flush actions={<Link href={tabHref("history")} className={`${btn.link} text-xs`}>ทั้งหมด</Link>}>
                {logs.length === 0 ? <Empty>ยังไม่มีการแก้ไข</Empty> : <HistoryMini logs={logs} />}
              </Card>
            </div>

            <div className="space-y-6">
              <Card title="ติดต่อ" icon={Phone} actions={<Link href={tabHref("info")} className={`${btn.link} text-xs`}>แก้ไข</Link>}>
                <dl className="space-y-2.5 text-sm">
                  {[
                    ["ผู้ประสานงาน", academy.contactName],
                    ["เบอร์โทร", academy.phone],
                    ["อีเมล", academy.email],
                    ["สโมสรต้นสังกัด", academy.parentClub],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-xs text-slate-500">{k}</dt>
                      <dd className="truncate font-medium text-slate-900">{v || "-"}</dd>
                    </div>
                  ))}
                </dl>
              </Card>

              <Card title="หน้าสาธารณะ" icon={Globe}>
                <p className="flex items-center gap-2 text-sm text-slate-700">
                  <span className={`h-2 w-2 flex-none rounded-full ${showPublicly(academy.active, state) ? "bg-emerald-500" : "bg-slate-300"}`} />
                  {showPublicly(academy.active, state) ? "แสดงอยู่บนแผนที่และทำเนียบ" : academy.active ? "ไม่แสดง (ไม่มีใบอนุญาตที่มีผล)" : "ปิดการแสดงไว้"}
                </p>
                <ResultForm action={toggleAcademyActive} quiet className="mt-3">
                  <input type="hidden" name="id" value={academy.id} />
                  <button type="submit" className={`${btn.secondary} w-full`}>
                    {academy.active ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    {academy.active ? "ปิดการแสดงบนหน้าสาธารณะ" : "เปิดการแสดงบนหน้าสาธารณะ"}
                  </button>
                </ResultForm>
              </Card>

              <Card title="ข้อมูลที่อคาเดมีกรอกเอง" icon={LayoutGrid} flush>
                <ul className="divide-y divide-slate-100 text-sm">
                  {[
                    { k: "บัญชีผู้ดูแล", v: academy.members.length, sub: pendingMembers ? `รออนุมัติ ${pendingMembers}` : null, t: "accounts" as const },
                    { k: "บุคลากร", v: headcount, sub: null, t: "people" as const },
                    { k: "ทีม / ผู้เล่น", v: `${teams.length} / ${players}`, sub: null, t: "people" as const },
                    { k: "ใบสมัคร", v: academy.applications.length, sub: academy.applications[0] ? APPLICATION_STATUS[academy.applications[0].status]?.label : null, t: "applications" as const },
                  ].map((d) => (
                    <li key={d.k}>
                      <Link href={tabHref(d.t)} className="flex items-center justify-between gap-3 px-5 py-2.5 hover:bg-slate-50">
                        <span className="text-slate-600">
                          {d.k}
                          {d.sub && <span className="block text-xs text-amber-700">{d.sub}</span>}
                        </span>
                        <span className="font-semibold tabular-nums text-slate-900">{d.v}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>

              <Link href={`${tabHref("info")}&delete=1#delete`} className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-red-600">
                <Trash2 className="h-3.5 w-3.5" />
                ลบอคาเดมีนี้
              </Link>
            </div>
          </div>
        )}

        {tab === "info" && (
          <>
            <Card title="ข้อมูลอคาเดมี" icon={Building2}>
              <ResultForm action={updateAcademy}>
                <input type="hidden" name="id" value={academy.id} />
                <AcademyFields academy={academy} provinces={getProvinceOptions().map((p) => p.nameTh)} />
                <button type="submit" className={`${btn.primary} mt-5`}>
                  <Save className="h-4 w-4" />
                  บันทึกข้อมูล
                </button>
              </ResultForm>
            </Card>
            {/* ลบถาวร: พับไว้ ไม่ให้กดโดยไม่ตั้งใจ */}
            <details id="delete" open={sp.delete === "1"} className="scroll-mt-24 overflow-hidden rounded-3xl bg-white ring-1 ring-red-200">
              <summary className="flex cursor-pointer items-center gap-2 px-5 py-3.5 text-sm font-semibold text-red-600 hover:bg-red-50">
                <Trash2 className="h-4 w-4" />
                ต้องการลบอคาเดมีนี้
              </summary>
              <div className="border-t border-red-100 p-5">
                {portalData ? (
                  <>
                    <p className="text-sm text-slate-600">อคาเดมีนี้มีข้อมูลในพอร์ทัลแล้ว — ลบแล้วสิ่งเหล่านี้หายถาวร กู้คืนไม่ได้:</p>
                    <ul className="mt-2 grid gap-1.5 text-sm sm:grid-cols-2">
                      {[
                        `ใบอนุญาต ${licences.length} ใบ (เก็บสำเนาในบันทึกการแก้ไข)`,
                        `บัญชีผู้ดูแล ${academy.members.length} บัญชี (เข้าสู่ระบบไม่ได้อีก)`,
                        `ใบสมัคร ${academy.applications.length} ใบ พร้อมเอกสารแนบ`,
                        `บุคลากร ${headcount} คน · ทีม ${teams.length} ทีม · ผู้เล่น ${players} คน`,
                      ].map((t) => (
                        <li key={t} className="flex items-start gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-red-800">
                          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 flex-none" />
                          {t}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 text-xs text-slate-500">ถ้าแค่ไม่อยากให้แสดง ใช้ “ปิดการแสดงบนหน้าสาธารณะ” แทนได้ · ลบได้เฉพาะผู้ดูแลระบบ</p>
                  </>
                ) : (
                  <p className="text-sm text-slate-600">ลบออกจากทะเบียนพร้อมใบอนุญาตทั้งหมด {licences.length} ใบ (เก็บสำเนาไว้ในบันทึกการแก้ไข)</p>
                )}
                <ResultForm action={deleteAcademy} quiet className="mt-3 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="id" value={academy.id} />
                  {portalData && (
                    <label className="flex min-w-60 flex-1 flex-col gap-1 text-xs font-semibold text-slate-600">
                      พิมพ์ชื่ออคาเดมี “{academy.nameEn}” เพื่อยืนยัน
                      <input name="confirmName" autoComplete="off" placeholder={academy.nameEn} className={input} />
                    </label>
                  )}
                  <ConfirmSubmit message={`ลบ “${academy.nameEn}” ถาวรใช่ไหม? ย้อนกลับไม่ได้`} className={btn.dangerSolid}>
                    <Trash2 className="h-4 w-4" />
                    ลบอคาเดมี
                  </ConfirmSubmit>
                </ResultForm>
              </div>
            </details>
          </>
        )}

        {tab === "licences" && (
          <>
            <Card title="จัดการใบอนุญาต" icon={Gavel}>
              {active ? (
                <>
                  <p className="text-sm text-slate-600">
                    ใบปัจจุบัน: <LevelMark level={active.level} tier={active.tier} /> {active.licenceNo && <span className="font-semibold">· {active.licenceNo}</span>} · หมดอายุ {active.expiresAt ? thaiDate(active.expiresAt) : "ไม่ระบุ"}
                  </p>
                  <ul className="mb-4 mt-2 space-y-0.5 text-xs text-slate-500">
                    <li><span className="font-semibold text-slate-700">ต่ออายุ</span> = ระดับเดิม ออกใบใหม่พร้อมวันหมดอายุใหม่</li>
                    <li><span className="font-semibold text-slate-700">เปลี่ยนระดับ</span> = เลื่อนหรือลดระดับ เช่น Bronze เป็น Silver</li>
                    <li><span className="font-semibold text-slate-700">พักใช้ / เพิกถอน</span> = หยุดใบนี้ อคาเดมีจะไม่แสดงบนหน้าสาธารณะ</li>
                  </ul>
                  <ActionSwitch
                    initial={sp.do === "renew" ? "renew" : undefined}
                    items={[
                      { key: "renew", label: "ต่ออายุ", content: <IssueLicenceForm academyId={academy.id} kind="RENEW" current={active} /> },
                      { key: "change", label: "เปลี่ยนระดับ", content: <IssueLicenceForm academyId={academy.id} kind="CHANGE" current={active} /> },
                      { key: "revoke", label: "พักใช้ / เพิกถอน", danger: true, content: <RevokeLicenceForm licenceId={active.id} /> },
                    ]}
                  />
                </>
              ) : (
                <>
                  <p className="mb-4 text-sm text-slate-600">
                    {current?.status === "REVOKED" ? "ใบอนุญาตล่าสุดถูกพักใช้ — คืนสถานะใบเดิม หรือออกใบอนุญาตใหม่" : "ยังไม่มีใบอนุญาตที่มีผล"}
                  </p>
                  {current?.status === "REVOKED" && (
                    <ResultForm action={reactivateLicence} quiet className="mb-4">
                      <input type="hidden" name="id" value={current.id} />
                      <button type="submit" className={btn.secondary}>
                        <RotateCcw className="h-4 w-4" />
                        คืนสถานะใบที่ถูกพักใช้
                      </button>
                    </ResultForm>
                  )}
                  <ActionSwitch items={[{ key: "new", label: "ออกใบอนุญาตใหม่", content: <IssueLicenceForm academyId={academy.id} kind="NEW" /> }]} />
                </>
              )}
            </Card>
            <Card title={`ประวัติใบอนุญาต (${licences.length})`} icon={History} flush>
              {licences.length === 0 ? (
                <Empty>ยังไม่มีใบอนุญาต</Empty>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {licences.map((l) => (
                    <li key={l.id} className={l.id === current?.id ? "bg-slate-50" : ""}>
                      <div className="flex flex-wrap items-center gap-3 px-5 py-3">
                        <LevelMark level={l.level} tier={l.tier} />
                        <span className={`text-xs font-semibold ${l.status === "ACTIVE" ? "text-emerald-700" : l.status === "REVOKED" ? "text-red-600" : "text-slate-500"}`}>
                          {LICENCE_STATUS[l.status] ?? l.status}
                        </span>
                        <span className="min-w-0 flex-1 text-xs text-slate-500">
                          {l.licenceNo && <span className="font-semibold text-slate-700">{l.licenceNo} · </span>}
                          อนุมัติ {thaiDate(l.approvedAt)} · หมดอายุ {thaiDate(l.expiresAt)}
                          {l.note && <span className="block text-amber-700">{l.note}</span>}
                        </span>
                        {certificateReady(l) ? (
                          <a href={certificateHref(l.id)} target="_blank" rel="noopener" className={btn.secondary}>
                            <Award className="h-4 w-4" />
                            ใบประกาศ (PDF)
                          </a>
                        ) : (
                          l.status !== "REVOKED" && <span className="text-xs text-slate-500">ใส่ระดับและวันหมดอายุให้ครบเพื่อออกใบประกาศ</span>
                        )}
                        <ResultForm action={deleteLicence} quiet>
                          <input type="hidden" name="id" value={l.id} />
                          <ConfirmSubmit
                            message="ลบใบอนุญาตนี้ใช่ไหม? (ใช้กับใบที่บันทึกผิดเท่านั้น — ถ้าต้องการหยุดใบอนุญาต ให้ใช้ “พักใช้”)"
                            ariaLabel="ลบใบอนุญาต"
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            ลบ
                          </ConfirmSubmit>
                        </ResultForm>
                      </div>
                      <details className="border-t border-slate-100">
                        <summary className="cursor-pointer px-5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">แก้ไขรายละเอียด (เมื่อบันทึกผิด หรือยังไม่ได้ระบุระดับ)</summary>
                        <ResultForm action={updateLicence} className="border-t border-slate-100 p-5">
                          <input type="hidden" name="id" value={l.id} />
                          <LicenceFields licence={l} />
                          <button type="submit" className={`${btn.primary} mt-4`}>
                            <Save className="h-4 w-4" />
                            บันทึกใบอนุญาต
                          </button>
                        </ResultForm>
                      </details>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </>
        )}

        {tab === "people" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card title={`บุคลากร (${headcount} คน${headcount < staff.length ? ` · ${staff.length} หน้าที่` : ""})`} icon={Users} flush>
              {staff.length === 0 ? (
                <Empty>อคาเดมียังไม่ได้กรอกรายชื่อบุคลากร</Empty>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {staff.map((s) => (
                    <li key={s.id} className="flex items-center gap-3 px-5 py-2.5">
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-slate-900">{s.name}</span>
                        <span className="block text-xs text-slate-500">
                          {STAFF_ROLES[s.role] ?? s.role}
                          {s.ageGroups && ` · ${ageList(s.ageGroups).map((n) => `U${n}`).join(", ")}`}
                          {s.coach && (
                            <>
                              {" · "}
                              <Link href={`/coaches/${s.coach.id}`} className="hover:underline">
                                ประวัติผู้ฝึกสอน
                              </Link>
                            </>
                          )}
                        </span>
                        <StaffCertificate staff={s} />
                      </span>
                      {s.verifiedLicence ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700" title="ยืนยันจากฐานข้อมูลผู้ฝึกสอน">
                          <BadgeCheck className="h-3.5 w-3.5" />
                          {LICENCE_LEVELS[s.verifiedLicence]}
                        </span>
                      ) : (
                        s.licence && <span className="text-xs text-slate-500">แจ้ง {LICENCE_LEVELS[s.licence] ?? s.licence}</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title={`ทีมและผู้เล่น (${teams.length} ทีม · ${players} คน)`} icon={Shirt} flush>
              {academy.playerConsentAt && (
                <p className="border-b border-slate-100 px-5 py-2 text-xs text-slate-500">
                  ยืนยันความยินยอม PDPA โดย {academy.playerConsentBy} · {thaiDate(academy.playerConsentAt)}
                </p>
              )}
              {teams.length === 0 ? (
                <Empty>อคาเดมียังไม่ได้กรอกทีม</Empty>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {teams.map((t) => {
                    const r = teamCheck(t);
                    return (
                      <li key={t.id}>
                        <details>
                          <summary className="flex cursor-pointer items-center gap-2 px-5 py-3 text-sm hover:bg-slate-50">
                            {r.ok ? <CheckCircle2 className="h-4 w-4 flex-none text-emerald-500" /> : <TriangleAlert className="h-4 w-4 flex-none text-amber-500" />}
                            <span className="font-medium text-slate-900">{t.name}</span>
                            <span className="text-xs text-slate-500">
                              U{t.ageGroup} · {GENDERS[t.gender] ?? t.gender} · {t.players.length} คน
                            </span>
                          </summary>
                          {t.players.length > 0 && (
                            <div className="overflow-x-auto px-5 pb-3">
                              <table className="w-full text-xs">
                                <thead className="text-left text-slate-400">
                                  <tr>
                                    <th className="py-1 pr-2 font-medium">เบอร์</th>
                                    <th className="py-1 pr-2 font-medium">ชื่อ-นามสกุล</th>
                                    <th className="py-1 pr-2 font-medium">ตำแหน่ง</th>
                                    <th className="py-1 font-medium">วันเกิด</th>
                                  </tr>
                                </thead>
                                <tbody className="text-slate-700">
                                  {t.players.map((p) => (
                                    <tr key={p.id} className="border-t border-slate-100">
                                      <td className="py-1 pr-2 tabular-nums">{p.shirtNo ?? "-"}</td>
                                      <td className="py-1 pr-2">
                                        {p.firstName} {p.lastName}
                                        {p.nickname && <span className="text-slate-400"> ({p.nickname})</span>}
                                      </td>
                                      <td className="py-1 pr-2">{POSITIONS[p.position] ?? p.position}</td>
                                      <td className="py-1">{thaiDate(p.birthDate)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </details>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>
        )}

        {tab === "applications" && (
          <Card title={`ใบสมัคร (${academy.applications.length})`} icon={FileCheck2} flush>
            {academy.applications.length === 0 ? (
              <Empty>ยังไม่มีใบสมัครผ่านระบบ</Empty>
            ) : (
              <ul className="divide-y divide-slate-100 text-sm">
                {academy.applications.map((a) => {
                  const s = APPLICATION_STATUS[a.status];
                  return (
                    <li key={a.id}>
                      <Link href={`/academies/manage/applications/${a.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium text-slate-900">
                            FAT {isLevel(a.level) ? LEVEL_META[a.level].label : a.level} · {APPLICATION_KINDS[a.kind]}
                          </span>
                          <span className="block text-xs text-slate-500">
                            {a.submittedAt ? `ส่ง ${thaiDate(a.submittedAt)}` : `เริ่ม ${thaiDate(a.createdAt)}`} · ผ่าน {a.evidence.filter((e) => e.status === "PASS").length}/{a.evidence.length}
                          </span>
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${s.tone}`}>{s.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        )}

        {tab === "accounts" && (
          <AcademyAccounts
            academy={{ id: academy.id, nameEn: academy.nameEn, contactName: academy.contactName, phone: academy.phone, email: academy.email }}
            members={academy.members}
            isAdmin={user?.role === "ADMIN"}
          />
        )}

        {tab === "history" && (
          <section aria-label="ประวัติการแก้ไข" className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2.5 text-lg font-bold text-[color:var(--ac-ink,#0b1220)]">
                  <span aria-hidden className="h-6 w-1.5 rounded-full bg-[var(--ac-blue,#1e96dc)]" />
                  ประวัติการแก้ไข
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">ใครแก้อะไร เมื่อไร — ล่าสุดอยู่บนสุด</p>
              </div>
              <TabLinks
                active={historyFilter ?? "all"}
                tabs={[
                  { key: "all", href: tabHref("history"), label: "ทั้งหมด", count: logs.length },
                  ...(Object.keys(HISTORY_TYPES) as HistoryType[]).map((t) => ({
                    key: t,
                    href: `${tabHref("history")}&type=${t}`,
                    label: HISTORY_TYPES[t].label,
                    count: logs.filter((l) => historyType(l.action) === t).length,
                  })),
                ]}
              />
            </div>
            {shownLogs.length === 0 ? (
              <p className="rounded-2xl bg-white px-5 py-12 text-center text-sm text-slate-400 shadow-adm">ยังไม่มีการแก้ไข{historyFilter ? "ในหมวดนี้" : ""}</p>
            ) : (
              <HistoryTimeline logs={shownLogs} />
            )}
          </section>
        )}
      </PageBody>
    </>
  );
}
