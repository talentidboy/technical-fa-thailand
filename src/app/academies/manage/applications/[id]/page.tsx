import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { parseId } from "@/lib/route-id";
import { APPLICATION_KINDS, APPLICATION_STATUS } from "@/lib/academy-portal";
import { LEVEL_META, isLevel, thaiDate, bangkokDay } from "@/lib/academy";
import { criteriaList } from "@/lib/academy-criteria";
import { autoChecks, LICENCE_LEVELS, STAFF_ROLES, teamCheck } from "@/lib/academy-checks";
import { loadStaff, loadTeams } from "@/lib/academy-data";
import { ResultForm } from "@/components/ResultForm";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { Card, LevelMark, PageBody, RecordHeader, btn } from "@/components/academy/ManageUi";
import { CategorySection, TopicTile, type TopicTone } from "@/components/academy/ApplicationTopics";
import { AutoCheckBox, DocumentLink, EvidenceStatusChip } from "@/components/academy/EvidenceBits";
import { EvidenceReview } from "@/components/academy/EvidenceReview";
import { AnswerList, ModeBadge } from "@/components/academy/EvidenceFields";
import { inputSpec, itemState } from "@/lib/academy-inputs";
import { docsEnabled } from "@/lib/academy-docs";
import { Progress } from "@/components/academy/PortalUi";
import { fieldClass } from "@/components/academy/AcademyShell";
import { approveApplication, passAllPending, rejectApplication, reopenApplication, requestFix } from "../../review-actions";
import { BadgeCheck, CheckCheck, CheckCircle2, ChevronLeft, ChevronRight, Gavel, Info, RotateCcw, Send, ShieldCheck, Shirt, TriangleAlert, Users, XCircle } from "lucide-react";


// สถานะรวมของแต่ละหัวข้อเกณฑ์ (สีจุดในรายการหัวข้อ)
type Tone = "pass" | "fix" | "fail" | "pending";
const DOT: Record<Tone, string> = { pass: "bg-emerald-500", fix: "bg-amber-500", fail: "bg-red-500", pending: "bg-slate-300" };

const BORDER: Record<string, string> = { PENDING: "border-l-slate-300", PASS: "border-l-emerald-500", FIX: "border-l-amber-500", FAIL: "border-l-red-500" };

// คำอธิบายสถานะใบสมัครที่ตรวจไม่ได้แล้ว / ยังตรวจไม่ได้
const STATE_HELP: Record<string, string> = {
  DRAFT: "อคาเดมียังไม่ได้ส่งใบสมัครนี้ — ตรวจได้เมื่ออคาเดมีกดส่งแล้ว",
  NEEDS_FIX: "ส่งกลับให้อคาเดมีแก้ไขแล้ว — รออคาเดมีส่งฉบับแก้ไขกลับมา ใบสมัครจะกลับมาอยู่ในคิว “รอตรวจ” เอง",
  APPROVED: "อนุมัติและออกใบอนุญาตแล้ว — แก้ไขหรือระงับใบอนุญาตได้ที่หน้าอคาเดมี แท็บใบอนุญาต",
  REJECTED: "ไม่อนุมัติแล้ว — อคาเดมีต้องเริ่มใบสมัครใหม่ ถ้าตัดสินผิดกด “เปิดตรวจใหม่” ได้",
};

export default async function ReviewApplicationPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ topic?: string }> }) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "STAFF")) redirect("/academies");
  const id = parseId((await params).id);
  if (!id) notFound();
  const sp = await searchParams;
  const app = await prisma.academyApplication.findUnique({
    where: { id },
    include: { academy: true, evidence: { include: { documents: { orderBy: { id: "asc" } } } } },
  });
  if (!app || !isLevel(app.level)) notFound();
  const level = app.level;

  const [staff, teams] = await Promise.all([loadStaff(app.academyId), loadTeams(app.academyId)]);
  const auto = autoChecks(
    app.level,
    staff.map((s) => ({ name: s.name, role: s.role, licence: s.licence, verifiedLicence: s.verifiedLicence })),
    teams.map((t) => ({ name: t.name, ageGroup: t.ageGroup, players: t.players })),
  );
  const byCode = new Map(app.evidence.map((e) => [e.criterion, e]));
  const items = criteriaList(app.level).filter((c) => byCode.has(c.code));
  const reviewing = app.status === "SUBMITTED";
  const tally = (s: string) => app.evidence.filter((e) => e.status === s).length;
  const total = app.evidence.length;
  const reviewed = total - tally("PENDING");
  const allPass = tally("PASS") === total;
  const toFix = items.filter((c) => ["FIX", "FAIL"].includes(byCode.get(c.code)!.status));
  const notPassed = items.filter((c) => byCode.get(c.code)!.status !== "PASS");
  const status = APPLICATION_STATUS[app.status];
  // เปิดกล่องผลการพิจารณาที่น่าจะใช้ไว้ก่อน
  const suggest = allPass ? "approve" : toFix.length ? "fix" : null;
  // จัดกลุ่ม หมวด → หัวข้อ พร้อมสถานะรวมของแต่ละหัวข้อ
  const groups = [...new Set(items.map((c) => c.catNo))].map((no) => {
    const inCat = items.filter((c) => c.catNo === no);
    const subs = [...new Set(inCat.map((c) => c.subCode))].map((code) => {
      const list = inCat.filter((c) => c.subCode === code);
      const st = list.map((c) => byCode.get(c.code)!.status);
      const pass = st.filter((x) => x === "PASS").length;
      const tone: Tone = st.includes("FAIL") ? "fail" : st.includes("FIX") ? "fix" : pass === st.length ? "pass" : "pending";
      const reviewedN = st.filter((x) => x !== "PENDING").length;
      return { code, th: list[0].subTh, en: list[0].subEn, pass, reviewed: reviewedN, total: list.length, tone, first: list[0].code };
    });
    return { no, th: inCat[0].catTh, subs };
  });
  const topics = groups.flatMap((g) => g.subs.map((t) => ({ ...t, catNo: g.no, catTh: g.th })));
  const firstOpen = topics.find((t) => t.tone === "pending") ?? topics.find((t) => t.tone === "fix" || t.tone === "fail") ?? topics[0];
  // ไม่ระบุ topic = หน้ารวม (หมวด + ไทล์หัวข้อ) · topic=รหัสหัวข้อ = ตรวจหัวข้อนั้น · topic=all = ทุกข้อในหน้าเดียว
  const overview = !sp.topic;
  const topic = sp.topic === "all" ? "all" : (topics.find((t) => t.code === sp.topic) ?? firstOpen)?.code ?? "all";
  const current = topics.find((t) => t.code === topic) ?? null;
  const shown = topic === "all" ? items : items.filter((c) => c.subCode === topic);
  const at = current ? topics.indexOf(current) : -1;
  const prev = at > 0 ? topics[at - 1] : null;
  const next = at >= 0 && at < topics.length - 1 ? topics[at + 1] : null;
  const overviewHref = `/academies/manage/applications/${app.id}`;
  const topicHref = (code: string) => `${overviewHref}?topic=${code}`;
  // ไทล์: สถานะการตรวจของหัวข้อ
  const tileTone = (t: { tone: Tone; reviewed: number }): { tone: TopicTone; label: string } =>
    t.tone === "pass" ? { tone: "pass", label: "ผ่านครบ" } : t.tone === "fail" ? { tone: "fail", label: "มีข้อไม่ผ่าน" } : t.tone === "fix" ? { tone: "fix", label: "มีข้อต้องแก้" } : t.reviewed > 0 ? { tone: "partial", label: "ตรวจแล้วบางส่วน" } : { tone: "review", label: "รอตรวจ" };

  const sidePanel = (
    <>
            {reviewing ? (
              <Card title="ผลการพิจารณา" icon={Gavel} tone="ink">
                <div className="space-y-3">
                  {tally("PENDING") > 0 && (
                    <ResultForm action={passAllPending} quiet>
                      <input type="hidden" name="id" value={app.id} />
                      <ConfirmSubmit
                        message={`ให้ผ่านทั้ง ${tally("PENDING")} ข้อที่ยังรอตรวจใช่ไหม? (ข้อที่ตรวจแล้วไม่เปลี่ยน)`}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100"
                      >
                        <CheckCheck className="h-4 w-4" />
                        ผ่านทุกข้อที่ยังรอตรวจ ({tally("PENDING")})
                      </ConfirmSubmit>
                    </ResultForm>
                  )}

                  <details name="decision" open={suggest === "approve"} className="rounded-xl ring-1 ring-emerald-200 open:bg-emerald-50">
                    <summary className="flex cursor-pointer items-center gap-2 px-3 py-2.5 text-sm font-bold text-emerald-800">
                      <ShieldCheck className="h-4 w-4" />
                      อนุมัติและออกใบอนุญาต
                    </summary>
                    <div className="space-y-2 px-3 pb-3">
                      <p className="text-xs text-emerald-900/80">ใช้เมื่อทุกข้อผ่าน — ระบบออกใบอนุญาต FAT {LEVEL_META[app.level].label} ให้ทันที อคาเดมีขึ้นทำเนียบสาธารณะและได้รับแจ้งเตือน</p>
                      {!allPass && (
                        <p className="rounded-lg bg-white px-2.5 py-2 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                          ยังผ่านไม่ครบ {notPassed.length} ข้อ: {notPassed.map((c) => c.code).join(", ")}
                        </p>
                      )}
                      <ResultForm action={approveApplication} className="space-y-2">
                        <input type="hidden" name="id" value={app.id} />
                        <label className="block text-xs font-semibold text-slate-600">
                          วันหมดอายุ (ไม่บังคับ)
                          <input name="expiresAt" type="date" min={bangkokDay(new Date())} className={`${fieldClass} mt-1 py-2`} />
                        </label>
                        <label className="block text-xs font-semibold text-slate-600">
                          เลขที่ใบอนุญาต (เว้นว่าง = ออกเลขให้อัตโนมัติ)
                          <input name="licenceNo" className={`${fieldClass} mt-1 py-2`} />
                        </label>
                        {app.level === "GOLD" && (
                          <label className="block text-xs font-semibold text-slate-600">
                            ลีกของสโมสร (T1 / T2 / T3)
                            <input name="tier" placeholder="เช่น T1" className={`${fieldClass} mt-1 py-2`} />
                          </label>
                        )}
                        <textarea name="note" rows={2} placeholder="ข้อความแสดงความยินดีถึงอคาเดมี (ไม่บังคับ)" className={`${fieldClass} py-2`} />
                        <ConfirmSubmit
                          message={`อนุมัติและออกใบอนุญาต FAT ${LEVEL_META[app.level].label} ให้ ${app.academy.nameEn} ใช่ไหม?`}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                        >
                          <ShieldCheck className="h-4 w-4" />
                          อนุมัติ
                        </ConfirmSubmit>
                      </ResultForm>
                    </div>
                  </details>

                  <details name="decision" open={suggest === "fix"} className="rounded-xl ring-1 ring-amber-200 open:bg-amber-50">
                    <summary className="flex cursor-pointer items-center gap-2 px-3 py-2.5 text-sm font-bold text-amber-800">
                      <Send className="h-4 w-4" />
                      ส่งกลับให้แก้ไข ({toFix.length} ข้อ)
                    </summary>
                    <div className="space-y-2 px-3 pb-3">
                      <p className="text-xs text-amber-900/80">ใช้เมื่อมีข้อที่ต้องแก้ — อคาเดมีแก้เฉพาะข้อที่ทำเครื่องหมายไว้ แล้วส่งกลับมาให้ตรวจอีกครั้ง</p>
                      {toFix.length === 0 ? (
                        <p className="rounded-lg bg-white px-2.5 py-2 text-xs text-slate-600 ring-1 ring-amber-200">ยังไม่มีข้อที่ต้องแก้ — เลือก “ต้องแก้ไข” หรือ “ไม่ผ่าน” ที่ข้อนั้นแล้วกดบันทึกผลก่อน</p>
                      ) : (
                        <div className="rounded-lg bg-white p-2.5 ring-1 ring-amber-200">
                          <p className="text-[11px] font-bold text-slate-500">อคาเดมีจะได้รับรายการนี้</p>
                          <ul className="mt-1 space-y-1 text-xs text-slate-700">
                            {toFix.map((c) => (
                              <li key={c.code}>
                                <a href={`#c-${c.code}`} className="font-bold text-amber-800 hover:underline">
                                  ข้อ {c.code}
                                </a>
                                : {byCode.get(c.code)!.reviewNote ?? <span className="text-red-600">ยังไม่ได้เขียนสิ่งที่ต้องแก้</span>}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <ResultForm action={requestFix} className="space-y-2">
                        <input type="hidden" name="id" value={app.id} />
                        <textarea name="note" rows={2} placeholder="ข้อความรวมถึงอคาเดมี (ไม่บังคับ) เช่น กำหนดส่งกลับ" className={`${fieldClass} py-2`} />
                        <button type="submit" className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2.5 text-sm font-semibold text-white hover:bg-amber-600">
                          <Send className="h-4 w-4" />
                          ส่งกลับให้แก้ไข
                        </button>
                      </ResultForm>
                    </div>
                  </details>

                  <details name="decision" className="rounded-xl ring-1 ring-red-200 open:bg-red-50">
                    <summary className="flex cursor-pointer items-center gap-2 px-3 py-2.5 text-sm font-bold text-red-700">
                      <XCircle className="h-4 w-4" />
                      ไม่อนุมัติ
                    </summary>
                    <div className="space-y-2 px-3 pb-3">
                      <p className="text-xs text-red-900/80">ใช้เมื่อไม่ผ่านเกณฑ์และไม่ควรแก้ต่อ — ปิดใบสมัครนี้ อคาเดมีต้องเริ่มใบสมัครใหม่</p>
                      <ResultForm action={rejectApplication} className="space-y-2">
                        <input type="hidden" name="id" value={app.id} />
                        <textarea name="note" rows={3} required placeholder="เหตุผล (แจ้งให้อคาเดมีทราบ)" className={`${fieldClass} py-2`} />
                        <ConfirmSubmit message="ยืนยันไม่อนุมัติใบสมัครนี้?" className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-red-700">
                          <XCircle className="h-4 w-4" />
                          ไม่อนุมัติ
                        </ConfirmSubmit>
                      </ResultForm>
                    </div>
                  </details>
                </div>
              </Card>
            ) : (
              <Card title="สถานะใบสมัคร" icon={Gavel} tone="ink">
                <p className={`inline-flex rounded-full px-3 py-1 text-sm font-semibold ring-1 ${status.tone}`}>{status.label}</p>
                <p className="mt-2 text-sm text-slate-600">{STATE_HELP[app.status]}</p>
                {app.decidedAt && (
                  <p className="mt-2 text-xs text-slate-500">
                    ตัดสินเมื่อ {thaiDate(app.decidedAt)}
                    {app.decidedBy && ` โดย ${app.decidedBy}`}
                  </p>
                )}
                {app.decisionNote && <p className="mt-3 whitespace-pre-line rounded-xl bg-slate-50 p-3 text-sm text-slate-700">ข้อความถึงอคาเดมี: {app.decisionNote}</p>}
                {(app.status === "NEEDS_FIX" || app.status === "REJECTED") && (
                  <ResultForm action={reopenApplication} className="mt-3">
                    <input type="hidden" name="id" value={app.id} />
                    <ConfirmSubmit
                      message="เปิดตรวจใบสมัครนี้อีกครั้งใช่ไหม? อคาเดมีจะแก้ไขไม่ได้ระหว่างตรวจ"
                      className={`${btn.secondary} w-full`}
                    >
                      <RotateCcw className="h-4 w-4" />
                      {app.status === "NEEDS_FIX" ? "ดึงกลับมาตรวจต่อ" : "เปิดตรวจใหม่"}
                    </ConfirmSubmit>
                  </ResultForm>
                )}
                {app.status === "APPROVED" && (
                  <Link href={`/academies/manage/${app.academyId}?tab=licences`} className={`${btn.secondary} mt-3 w-full`}>
                    <BadgeCheck className="h-4 w-4" />
                    ดูใบอนุญาต
                  </Link>
                )}
              </Card>
            )}

            <Card title={`บุคลากร (${staff.length})`} icon={Users} tone="violet">
              <ul className="space-y-1.5 text-sm">
                {staff.map((s) => (
                  <li key={s.id} className="flex items-center gap-1.5">
                    <span className="min-w-0 flex-1 truncate text-slate-700">
                      {s.name} <span className="text-xs text-slate-400">· {STAFF_ROLES[s.role] ?? s.role}</span>
                    </span>
                    {s.verifiedLicence ? (
                      <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-700" title="ยืนยันจากฐานข้อมูลผู้ฝึกสอน">
                        <BadgeCheck className="h-3.5 w-3.5" />
                        {LICENCE_LEVELS[s.verifiedLicence]}
                      </span>
                    ) : (
                      s.licence && <span className="text-xs text-slate-500">แจ้ง {LICENCE_LEVELS[s.licence] ?? s.licence}</span>
                    )}
                  </li>
                ))}
                {staff.length === 0 && <li className="text-slate-400">ยังไม่มีรายชื่อ</li>}
              </ul>
            </Card>
            <Card title={`ทีม (${teams.length})`} icon={Shirt} tone="emerald">
              <ul className="space-y-1.5 text-sm">
                {teams.map((t) => {
                  const r = teamCheck(t);
                  return (
                    <li key={t.id} className="flex items-center gap-1.5">
                      {r.ok ? <CheckCircle2 className="h-4 w-4 flex-none text-emerald-500" /> : <TriangleAlert className="h-4 w-4 flex-none text-amber-500" />}
                      <span className="text-slate-700">{r.detail}</span>
                    </li>
                  );
                })}
                {teams.length === 0 && <li className="text-slate-400">ยังไม่มีทีม</li>}
              </ul>
              {teams.length > 0 && (
                <Link href={`/academies/manage/${app.academyId}?tab=people`} className={`${btn.link} mt-3 inline-block text-xs`}>
                  ดูรายชื่อนักเตะ
                </Link>
              )}
            </Card>
    </>
  );

  return (
    <>
      <RecordHeader
        crumbs={[{ href: "/academies/manage/applications", label: "ใบสมัคร" }]}
        academy={{ name: app.academy.nameEn, logoUrl: app.academy.logoUrl, level: app.level }}
        title={
          <Link href={`/academies/manage/${app.academyId}`} className="hover:underline">
            {app.academy.nameEn}
          </Link>
        }
        subtitle={
          <>
            ใบสมัคร FAT {LEVEL_META[app.level].label} · {APPLICATION_KINDS[app.kind]}
            {app.submittedAt && ` · ส่งเมื่อ ${thaiDate(app.submittedAt)}`}
          </>
        }
        meta={
          <>
            <LevelMark level={app.level} />
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${status.tone}`}>{status.label}</span>
            {app.academy.province && <span>{app.academy.province}</span>}
          </>
        }
        facts={[
          { label: "ตรวจแล้ว", value: `${reviewed}/${total} ข้อ`, sub: <Progress value={reviewed} max={total} className="mt-1.5 h-1.5" bar="bg-indigo-500" /> },
          { label: "ผ่าน", value: <span className="text-emerald-700">{tally("PASS")} ข้อ</span> },
          { label: "ต้องแก้ไข / ไม่ผ่าน", value: <span className={tally("FIX") + tally("FAIL") ? "text-amber-700" : ""}>{tally("FIX") + tally("FAIL")} ข้อ</span> },
          { label: "รอตรวจ", value: `${tally("PENDING")} ข้อ` },
        ]}
      />
      <PageBody>
        {!reviewing && (
          <p className="flex items-start gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
            <Info className="mt-0.5 h-4 w-4 flex-none text-slate-400" />
            {STATE_HELP[app.status]}
          </p>
        )}

        {overview ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0 space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                <p className="mr-auto text-sm text-slate-600">เลือกหัวข้อเพื่อตรวจทีละหัวข้อ — สีบอกสถานะการตรวจของหัวข้อ</p>
                <Link href={topicHref("all")} className={btn.secondary}>
                  ดูทุกข้อในหน้าเดียว
                </Link>
                {reviewing && firstOpen && (
                  <Link href={topicHref(firstOpen.code)} className={btn.primary}>
                    ตรวจต่อ: {firstOpen.th}
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
              {groups.map((g) => (
                <CategorySection key={g.no} no={g.no} th={g.th} done={g.subs.reduce((n, t) => n + t.reviewed, 0)} total={g.subs.reduce((n, t) => n + t.total, 0)} unit="ตรวจแล้ว" cols={2}>
                  {g.subs.map((t) => {
                    const tt = tileTone(t);
                    return <TopicTile key={t.code} href={topicHref(t.code)} code={t.code} th={t.th} en={t.en} done={t.reviewed} total={t.total} tone={tt.tone} label={tt.label} />;
                  })}
                </CategorySection>
              ))}
            </div>
            <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
              {sidePanel}
            </aside>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0 space-y-4">
              <Link href={overviewHref} className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:underline">
                <ChevronLeft className="h-4 w-4" />
                หัวข้อทั้งหมด
              </Link>
            {current && (
              <div className="flex flex-wrap items-end justify-between gap-2 border-b border-slate-200 pb-3">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">
                    หมวดที่ {current.catNo} · {current.catTh}
                  </p>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {current.code} {current.th} <span className="text-sm font-normal text-slate-400">{current.en}</span>
                  </h2>
                </div>
                <span className="text-sm text-slate-500">
                  ผ่าน <span className="font-semibold text-slate-900">{current.pass}</span>/{current.total} ข้อ
                </span>
              </div>
            )}
            {shown.length === 0 && <p className="rounded-xl bg-white px-5 py-10 text-center text-sm text-slate-400 ring-1 ring-slate-200">ไม่มีข้อในกลุ่มนี้</p>}
            {shown.map((c, i) => {
              const e = byCode.get(c.code)!;
              const spec = inputSpec(c.code, level);
              const st = itemState(spec, { note: e.note, docCount: e.documents.length }, auto[c.code], docsEnabled());
              const newCat = topic === "all" && (i === 0 || shown[i - 1].catNo !== c.catNo);
              return (
                <div key={c.code} className="space-y-3">
                  {newCat && (
                    <h2 className="pt-3 text-sm font-semibold text-slate-900">
                      หมวดที่ {c.catNo} · {c.catTh}
                    </h2>
                  )}
                  <article id={`c-${c.code}`} className={`scroll-mt-24 rounded-xl border border-l-4 border-slate-200 bg-white p-5 ${BORDER[e.status] ?? BORDER.PENDING}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                          {c.code} · {c.subTh}
                          <ModeBadge mode={spec.mode} />
                        </p>
                        <p className="font-semibold text-slate-900">{c.th}</p>
                      </div>
                      <EvidenceStatusChip status={e.status} />
                    </div>

                    <div className="mt-3 space-y-2">
                      <p className="text-xs font-medium text-slate-500">สิ่งที่อคาเดมีส่งมา</p>
                      {auto[c.code] && <AutoCheckBox check={auto[c.code]} />}
                      <AnswerList spec={spec} note={e.note} />
                      {e.documents.length > 0 && (
                        <ul className="space-y-1">
                          {e.documents.map((d) => (
                            <li key={d.id}>
                              <DocumentLink doc={d} />
                            </li>
                          ))}
                        </ul>
                      )}
                      {!st.filled && (
                        <p className="flex items-start gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
                          <TriangleAlert className="mt-px h-3.5 w-3.5 flex-none" />
                          ยังไม่ครบ: {st.missing.join(" · ")}
                        </p>
                      )}
                    </div>

                    {reviewing ? (
                      <EvidenceReview id={e.id} code={c.code} status={e.status} reviewNote={e.reviewNote} />
                    ) : (
                      e.reviewNote && <p className="mt-3 whitespace-pre-line rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">ความเห็นผู้ตรวจ: {e.reviewNote}</p>
                    )}
                    {e.reviewedBy && <p className="mt-1.5 text-[11px] text-slate-400">ตรวจโดย {e.reviewedBy}</p>}
                  </article>
                </div>
              );
            })}

            {current && (
              <nav aria-label="หัวข้อก่อนหน้า / ถัดไป" className="flex items-center justify-between gap-3 border-t border-slate-200 pt-4">
                {prev ? (
                  <Link href={topicHref(prev.code)} className={btn.secondary}>
                    <ChevronLeft className="h-4 w-4" />
                    {prev.th}
                  </Link>
                ) : (
                  <span />
                )}
                {next ? (
                  <Link href={topicHref(next.code)} className={btn.primary}>
                    หัวข้อถัดไป: {next.th}
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                ) : (
                  reviewing && <span className="text-sm text-slate-500">หัวข้อสุดท้ายแล้ว — ตัดสินผลที่กล่อง “ผลการพิจารณา” ด้านซ้าย</span>
                )}
              </nav>
            )}
            </div>
            <aside className="space-y-4">
              {current && (
                <nav aria-label="ข้อในหัวข้อนี้" className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <p className="border-b border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-900">ข้อในหัวข้อนี้</p>
                  <ul className="py-1">
                    {shown.map((c) => {
                      const st = byCode.get(c.code)!.status;
                      return (
                        <li key={c.code}>
                          <a href={`#c-${c.code}`} className="flex items-start gap-2.5 px-4 py-1.5 text-sm hover:bg-slate-50">
                            <span className={`mt-1.5 h-2 w-2 flex-none rounded-full ${DOT[st === "PASS" ? "pass" : st === "FIX" ? "fix" : st === "FAIL" ? "fail" : "pending"]}`} />
                            <span className="min-w-0">
                              <span className="block text-xs font-medium text-slate-500">ข้อ {c.code}</span>
                              <span className="line-clamp-2 text-slate-700">{c.th}</span>
                            </span>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </nav>
              )}
              {sidePanel}
            </aside>
          </div>
        )}
      </PageBody>
    </>
  );
}
