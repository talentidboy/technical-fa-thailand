import { can } from "@/lib/auth/permissions";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { parseId } from "@/lib/route-id";
import { APPLICATION_KINDS, APPLICATION_STATUS, decisionRecipients } from "@/lib/academy/portal";
import { LEVEL_META, isLevel, thaiDate, bangkokDay } from "@/lib/academy";
import { criteriaList } from "@/lib/academy/criteria";
import { ageList, autoChecks, groupPeople, LICENCE_LEVELS, STAFF_ROLES, teamCheck } from "@/lib/academy/checks";
import { loadStaff, loadTeams } from "@/lib/academy/data";
import { CRITERION_ABOUT, criterionTitle, inputSpec, itemState, rowFileIds } from "@/lib/academy/inputs";
import { isEmailConfigured } from "@/lib/email";
import { docsEnabled } from "@/lib/academy/docs";
import { ResultForm } from "@/components/ui/ResultForm";
import { ConfirmSubmit } from "@/components/ui/ConfirmSubmit";
import { Card, btn } from "@/components/academy/ManageUi";
import { AcademyCrest } from "@/components/academy/AcademyCrest";
import { LEVEL_TEXT } from "@/components/academy/PortalUi";
import { CategorySection, TOPIC_ICON, TOPIC_TONE, TopicStatus, TopicTile, pct, type TopicTone } from "@/components/academy/ApplicationTopics";
import { AutoCheckBox, DocumentLink, EvidenceStatusChip, StaffCertificate } from "@/components/academy/EvidenceBits";
import { EvidenceReview } from "@/components/academy/EvidenceReview";
import { AnswerList, SpecBadges } from "@/components/academy/EvidenceFields";
import { fieldClass } from "@/components/academy/AcademyShell";
import { approveApplication, passAllPending, rejectApplication, reopenApplication, requestFix } from "../../review-actions";
import {
  ArrowDown,
  ArrowLeft,
  BadgeCheck,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  ClipboardList,
  Gavel,
  Info,
  ListChecks,
  Mail,
  RotateCcw,
  Send,
  ShieldCheck,
  Shirt,
  TriangleAlert,
  Users,
  XCircle,
} from "lucide-react";

// สถานะรวมของแต่ละหัวข้อเกณฑ์
type Tone = "pass" | "fix" | "fail" | "pending";
const BORDER: Record<string, string> = { PENDING: "border-l-slate-300", PASS: "border-l-emerald-500", FIX: "border-l-amber-500", FAIL: "border-l-red-500" };

// คำอธิบายสถานะใบสมัครที่ตรวจไม่ได้แล้ว / ยังตรวจไม่ได้
const STATE_HELP: Record<string, string> = {
  DRAFT: "อคาเดมียังไม่ได้ส่งใบสมัครนี้ — ตรวจได้เมื่ออคาเดมีกดส่งแล้ว",
  NEEDS_FIX: "ส่งกลับให้อคาเดมีแก้ไขแล้ว — รออคาเดมีส่งฉบับแก้ไขกลับมา ใบสมัครจะกลับมาอยู่ในคิว “รอตรวจ” เอง",
  APPROVED: "อนุมัติและออกใบอนุญาตแล้ว — แก้ไขหรือระงับใบอนุญาตได้ที่หน้าอคาเดมี แท็บใบอนุญาต",
  REJECTED: "ไม่อนุมัติแล้ว — อคาเดมีต้องเริ่มใบสมัครใหม่ ถ้าตัดสินผิดกด “เปิดตรวจใหม่” ได้",
};

// ขั้นตอน (แบบหน้าใบสมัครในพอร์ทัล): อคาเดมีส่ง → สมาคมฯ ตรวจ → ผลการพิจารณา
const STEPS = ["อคาเดมีส่งใบสมัคร", "สมาคมฯ ตรวจ", "ผลการพิจารณา"];

// หน้าตรวจใบสมัคร (สมาคมฯ) — หน้าตาเดียวกับหน้าใบสมัครของอคาเดมี
// ไม่ระบุ topic = หน้ารวม: หัวใบสมัคร + ขั้นตอน + ความคืบหน้าการตรวจ → 3 หมวด แต่ละหมวดมีไทล์หัวข้อ → ผลการพิจารณา
// topic=รหัสหัวข้อ = ตรวจหัวข้อนั้น (แบบหน้ากรอกหัวข้อของอคาเดมี) · topic=all = ทุกข้อในหน้าเดียว
export default async function ReviewApplicationPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ topic?: string }> }) {
  const user = await getCurrentUser();
  if (!user || (!can(user, "academy"))) redirect("/academies");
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
    staff.map((s) => ({ name: s.name, coachId: s.coachId, role: s.role, licence: s.licence, verifiedLicence: s.verifiedLicence })),
    teams.map((t) => ({ name: t.name, ageGroup: t.ageGroup, players: t.players })),
  );
  const persons = groupPeople(staff); // คนเดียวกันหลายหน้าที่ = 1 คน
  const byCode = new Map(app.evidence.map((e) => [e.criterion, e]));
  const items = criteriaList(app.level).filter((c) => byCode.has(c.code));
  const reviewing = app.status === "SUBMITTED";
  const recipients = reviewing ? await decisionRecipients(app.academyId) : [];
  const tally = (s: string) => app.evidence.filter((e) => e.status === s).length;
  const total = app.evidence.length;
  const reviewed = total - tally("PENDING");
  const percent = pct(reviewed, total);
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
    t.tone === "pass"
      ? { tone: "pass", label: "ผ่านครบ" }
      : t.tone === "fail"
        ? { tone: "fail", label: "มีข้อไม่ผ่าน" }
        : t.tone === "fix"
          ? { tone: "fix", label: "มีข้อต้องแก้" }
          : t.reviewed > 0
            ? { tone: "partial", label: "ตรวจแล้วบางส่วน" }
            : { tone: "review", label: "รอตรวจ" };
  const step = app.status === "DRAFT" || app.status === "NEEDS_FIX" ? 0 : app.status === "SUBMITTED" ? 1 : 2;

  // ===== ผลการพิจารณา + บุคลากร/ทีม (หน้ารวม และหน้าทุกข้อ) =====
  const decision = (
    <section id="decision" aria-labelledby="decision-title" className="scroll-mt-24 overflow-hidden rounded-2xl bg-white shadow-adm">
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
        <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-[var(--ac-ink,#0b1220)] text-[#ffd426]">
          <Gavel className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="decision-title" className="font-bold text-[color:var(--ac-ink,#0b1220)]">
            {reviewing ? "ผลการพิจารณา" : "สถานะใบสมัคร"}
          </h2>
          <p className="text-sm text-slate-500">{reviewing ? "ตรวจครบทุกหัวข้อแล้ว เลือกผลการพิจารณาของใบสมัครนี้" : STATE_HELP[app.status]}</p>
        </div>
        {reviewing && tally("PENDING") > 0 && (
          <ResultForm action={passAllPending} quiet>
            <input type="hidden" name="id" value={app.id} />
            <ConfirmSubmit
              message={`ให้ผ่านทั้ง ${tally("PENDING")} ข้อที่ยังรอตรวจใช่ไหม? (ข้อที่ตรวจแล้วไม่เปลี่ยน)`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100"
            >
              <CheckCheck className="h-4 w-4" />
              ผ่านทุกข้อที่ยังรอตรวจ ({tally("PENDING")})
            </ConfirmSubmit>
          </ResultForm>
        )}
      </div>

      {reviewing && (
        <p className="flex items-start gap-2 border-b border-slate-100 px-5 py-3 text-sm text-slate-600 sm:px-6">
          <Mail className="mt-0.5 h-4 w-4 flex-none text-[color:var(--ac-blue-dark,#0b6cb0)]" />
          <span className="min-w-0 break-words">
            {!isEmailConfigured() ? (
              <span className="font-semibold text-amber-800">ยังไม่ได้ตั้งค่าอีเมลของระบบ — อคาเดมีจะเห็นผลในพอร์ทัลเท่านั้น</span>
            ) : recipients.length ? (
              <>
                ผลทั้ง 3 แบบส่งเข้าพอร์ทัลของอคาเดมี และส่งอีเมลถึง <b className="font-semibold text-slate-800">{recipients.join(", ")}</b>
              </>
            ) : (
              <span className="font-semibold text-amber-800">อคาเดมียังไม่มีอีเมล — จะเห็นผลในพอร์ทัลเท่านั้น</span>
            )}
          </span>
        </p>
      )}

      {reviewing ? (
        <div className="grid gap-4 p-5 sm:p-6 md:grid-cols-3 md:items-start">
          <details name="decision" open={suggest === "approve"} className="rounded-2xl ring-1 ring-emerald-200 open:bg-emerald-50/60">
            <summary className="flex cursor-pointer list-none items-center gap-2.5 px-4 py-3.5 font-bold text-emerald-800">
              <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-emerald-100">
                <ShieldCheck className="h-4.5 w-4.5" />
              </span>
              อนุมัติและออกใบอนุญาต
            </summary>
            <div className="space-y-2.5 px-4 pb-4">
              <p className="text-xs text-emerald-900/80">ใช้เมื่อทุกข้อผ่าน — ระบบออกใบอนุญาต FAT {LEVEL_META[app.level].label} ให้ทันที อคาเดมีขึ้นทำเนียบสาธารณะและได้รับแจ้งเตือน</p>
              {!allPass && (
                <p className="rounded-xl bg-white px-3 py-2 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                  ยังผ่านไม่ครบ {notPassed.length} ข้อ: {notPassed.map((c) => c.code).join(", ")}
                </p>
              )}
              <ResultForm action={approveApplication} className="space-y-2">
                <input type="hidden" name="id" value={app.id} />
                <label className="block text-xs font-semibold text-slate-600">
                  วันหมดอายุ (เว้นว่าง = 31 ธ.ค. ของปีนี้ หรือเท่าใบเดิมถ้านานกว่า)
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
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
                >
                  <ShieldCheck className="h-4 w-4" />
                  อนุมัติ
                </ConfirmSubmit>
              </ResultForm>
            </div>
          </details>

          <details name="decision" open={suggest === "fix"} className="rounded-2xl ring-1 ring-amber-200 open:bg-amber-50/60">
            <summary className="flex cursor-pointer list-none items-center gap-2.5 px-4 py-3.5 font-bold text-amber-800">
              <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-amber-100">
                <Send className="h-4.5 w-4.5" />
              </span>
              ส่งกลับให้แก้ไข ({toFix.length} ข้อ)
            </summary>
            <div className="space-y-2.5 px-4 pb-4">
              <p className="text-xs text-amber-900/80">ใช้เมื่อมีข้อที่ต้องแก้ — อคาเดมีแก้เฉพาะข้อที่ทำเครื่องหมายไว้ แล้วส่งกลับมาให้ตรวจอีกครั้ง</p>
              {toFix.length === 0 ? (
                <p className="rounded-xl bg-white px-3 py-2 text-xs text-slate-600 ring-1 ring-amber-200">ยังไม่มีข้อที่ต้องแก้ — เลือก “ต้องแก้ไข” หรือ “ไม่ผ่าน” ที่ข้อนั้นแล้วกดบันทึกผลก่อน</p>
              ) : (
                <div className="rounded-xl bg-white p-3 ring-1 ring-amber-200">
                  <p className="text-[11px] font-bold text-slate-500">อคาเดมีจะได้รับรายการนี้</p>
                  <ul className="mt-1 space-y-1 text-xs text-slate-700">
                    {toFix.map((c) => (
                      <li key={c.code}>
                        <Link href={`${topicHref(c.subCode)}#c-${c.code}`} className="font-bold text-amber-800 hover:underline">
                          ข้อ {c.code}
                        </Link>
                        : {byCode.get(c.code)!.reviewNote ?? <span className="text-red-600">ยังไม่ได้เขียนสิ่งที่ต้องแก้</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <ResultForm action={requestFix} className="space-y-2">
                <input type="hidden" name="id" value={app.id} />
                <textarea name="note" rows={2} placeholder="ข้อความรวมถึงอคาเดมี (ไม่บังคับ) เช่น กำหนดส่งกลับ" className={`${fieldClass} py-2`} />
                <button type="submit" className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-600">
                  <Send className="h-4 w-4" />
                  ส่งกลับให้แก้ไข
                </button>
              </ResultForm>
            </div>
          </details>

          <details name="decision" className="rounded-2xl ring-1 ring-red-200 open:bg-red-50/60">
            <summary className="flex cursor-pointer list-none items-center gap-2.5 px-4 py-3.5 font-bold text-red-700">
              <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-red-100">
                <XCircle className="h-4.5 w-4.5" />
              </span>
              ไม่อนุมัติ
            </summary>
            <div className="space-y-2.5 px-4 pb-4">
              <p className="text-xs text-red-900/80">ใช้เมื่อไม่ผ่านเกณฑ์และไม่ควรแก้ต่อ — ปิดใบสมัครนี้ อคาเดมีต้องเริ่มใบสมัครใหม่</p>
              <ResultForm action={rejectApplication} className="space-y-2">
                <input type="hidden" name="id" value={app.id} />
                <textarea name="note" rows={3} required placeholder="เหตุผล (แจ้งให้อคาเดมีทราบ)" className={`${fieldClass} py-2`} />
                <ConfirmSubmit message="ยืนยันไม่อนุมัติใบสมัครนี้?" className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-700">
                  <XCircle className="h-4 w-4" />
                  ไม่อนุมัติ
                </ConfirmSubmit>
              </ResultForm>
            </div>
          </details>
        </div>
      ) : (
        <div className="space-y-3 p-5 sm:p-6">
          <p className={`inline-flex rounded-full px-3 py-1 text-sm font-semibold ring-1 ${status.tone}`}>{status.label}</p>
          {app.decidedAt && (
            <p className="text-xs text-slate-500">
              ตัดสินเมื่อ {thaiDate(app.decidedAt)}
              {app.decidedBy && ` โดย ${app.decidedBy}`}
            </p>
          )}
          {app.decisionNote && <p className="whitespace-pre-line rounded-xl bg-[var(--ac-bg,#f4f8fc)] p-3 text-sm text-slate-700">ข้อความถึงอคาเดมี: {app.decisionNote}</p>}
          <div className="flex flex-wrap gap-2">
            {(app.status === "NEEDS_FIX" || app.status === "REJECTED") && (
              <ResultForm action={reopenApplication}>
                <input type="hidden" name="id" value={app.id} />
                <ConfirmSubmit message="เปิดตรวจใบสมัครนี้อีกครั้งใช่ไหม? อคาเดมีจะแก้ไขไม่ได้ระหว่างตรวจ" className={btn.secondary}>
                  <RotateCcw className="h-4 w-4" />
                  {app.status === "NEEDS_FIX" ? "ดึงกลับมาตรวจต่อ" : "เปิดตรวจใหม่"}
                </ConfirmSubmit>
              </ResultForm>
            )}
            {app.status === "APPROVED" && (
              <Link href={`/academies/manage/${app.academyId}?tab=licences`} className={btn.secondary}>
                <BadgeCheck className="h-4 w-4" />
                ดูใบอนุญาต
              </Link>
            )}
          </div>
        </div>
      )}
    </section>
  );

  const people = (
    <aside aria-label="บุคลากรและทีม" className="grid gap-4 md:grid-cols-2">
      <Card title={`บุคลากร (${persons.length} คน)`} icon={Users} tone="violet">
        <ul className="space-y-2 text-sm">
          {persons.map((rows) => {
            const verified = rows.find((s) => s.verifiedLicence)?.verifiedLicence;
            const claimed = rows.find((s) => s.licence)?.licence;
            return (
              <li key={rows[0].id} className="flex items-start gap-1.5">
                <span className="min-w-0 flex-1 text-slate-700">
                  <span className="block font-semibold">{rows[0].name}</span>
                  {rows.map((s) => (
                    <span key={s.id} className="block text-xs text-slate-500">
                      {STAFF_ROLES[s.role] ?? s.role}
                      {s.ageGroups && ` · ${ageList(s.ageGroups).map((n) => `U${n}`).join(", ")}`}
                      <StaffCertificate staff={s} />
                    </span>
                  ))}
                </span>
                {verified ? (
                  <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-700" title="ยืนยันจากฐานข้อมูลผู้ฝึกสอน">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    {LICENCE_LEVELS[verified]}
                  </span>
                ) : (
                  claimed && <span className="text-xs text-slate-500">แจ้ง {LICENCE_LEVELS[claimed] ?? claimed}</span>
                )}
              </li>
            );
          })}
          {staff.length === 0 && <li className="text-slate-400">ยังไม่มีรายชื่อ</li>}
        </ul>
      </Card>
      <Card title={`ทีม (${teams.length})`} icon={Shirt} tone="emerald">
        <ul className="space-y-2 text-sm">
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
            ดูรายชื่อผู้เล่น
          </Link>
        )}
      </Card>
    </aside>
  );

  // ===== การ์ดตรวจหนึ่งข้อ (แบบการ์ดกรอกข้อของอคาเดมี) =====
  const reviewCard = (c: (typeof items)[number]) => {
    const e = byCode.get(c.code)!;
    const spec = inputSpec(c.code, level);
    const title = criterionTitle(c, level);
    const inRows = new Set(rowFileIds(spec, e.note));
    const loose = e.documents.filter((d) => !inRows.has(d.id));
    const st = itemState(spec, { note: e.note, docCount: e.documents.length }, auto[c.code], docsEnabled());
    return (
      <article key={c.code} id={`c-${c.code}`} className={`scroll-mt-24 rounded-2xl border border-l-4 border-slate-200 bg-white p-5 ${BORDER[e.status] ?? BORDER.PENDING}`}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[color:var(--ac-blue-dark,#0b6cb0)]">
              ข้อ {c.code}
              <SpecBadges spec={spec} />
            </p>
            <p className="mt-1 font-semibold text-[color:var(--ac-ink,#0b1220)]">{title.th}</p>
            <p className="text-xs text-slate-400">{title.en}</p>
            {CRITERION_ABOUT[c.code] && <p className="mt-1.5 text-sm text-slate-600">{CRITERION_ABOUT[c.code]}</p>}
          </div>
          <EvidenceStatusChip status={e.status} />
        </div>

        <div className="mt-3 space-y-2">
          <p className="text-xs font-semibold text-slate-500">สิ่งที่อคาเดมีส่งมา</p>
          {auto[c.code] && <AutoCheckBox check={auto[c.code]} />}
          <AnswerList spec={spec} note={e.note} tidLinks />
          {loose.length > 0 && (
            <ul className="space-y-1">
              {loose.map((d) => (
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
    );
  };

  const back = (href: string, label: string) => (
    <Link href={href} className="inline-flex items-center gap-1 text-sm font-semibold text-[color:var(--ac-blue-dark,#0b6cb0)] hover:underline">
      <ArrowLeft className="h-4 w-4" />
      {label}
    </Link>
  );

  // ===== ตรวจทีละหัวข้อ (แบบหน้ากรอกหัวข้อของอคาเดมี) =====
  if (!overview && current) {
    const Icon = TOPIC_ICON[current.code] ?? ClipboardList;
    const tt = tileTone(current);
    const tone = TOPIC_TONE[tt.tone];
    return (
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {back(overviewHref, `กลับหน้าตรวจใบสมัคร ${app.academy.nameEn}`)}

        <section className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-5 shadow-adm sm:p-6">
          <span className={`flex h-14 w-14 flex-none items-center justify-center rounded-2xl ${tone.icon}`}>
            <Icon className="h-7 w-7" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-slate-500">
              หมวดที่ {current.catNo} · {current.catTh}
            </p>
            <h1 className={`text-2xl font-bold leading-tight text-[color:var(--ac-ink,#0b1220)]`}>
              {current.th} <span className="text-base font-semibold text-slate-400">{current.en}</span>
            </h1>
          </div>
          <div className="w-full sm:w-60">
            <div className="flex items-baseline justify-between text-sm">
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tone.chip}`}>{tt.label}</span>
              <span className="font-semibold tabular-nums text-[color:var(--ac-ink,#0b1220)]">
                ตรวจแล้ว {current.reviewed}/{current.total} ข้อ
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${pct(current.reviewed, current.total)}%` }} />
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="min-w-0 space-y-4">{shown.map(reviewCard)}</div>

          <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
            <nav aria-label="ข้อในหัวข้อนี้" className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
              <p className="border-b border-slate-100 px-4 py-3 text-sm font-bold text-[color:var(--ac-ink,#0b1220)]">ข้อในหัวข้อนี้</p>
              <ul className="py-1.5">
                {shown.map((c) => {
                  const st = byCode.get(c.code)!.status;
                  const mark =
                    st === "PASS" ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : st === "FIX" ? (
                      <TriangleAlert className="h-4 w-4 text-amber-500" />
                    ) : st === "FAIL" ? (
                      <XCircle className="h-4 w-4 text-red-500" />
                    ) : (
                      <Circle className="h-4 w-4 text-slate-300" />
                    );
                  return (
                    <li key={c.code}>
                      <a href={`#c-${c.code}`} className="flex items-start gap-2.5 px-4 py-2 text-sm hover:bg-[var(--ac-bg,#f4f8fc)]">
                        <span className="mt-0.5 flex-none">{mark}</span>
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold text-[color:var(--ac-blue-dark,#0b6cb0)]">ข้อ {c.code}</span>
                          <span className="line-clamp-2 text-slate-700">{c.th}</span>
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="grid gap-2">
              {next ? (
                <Link href={topicHref(next.code)} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--ac-blue,#1e96dc)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--ac-blue-dark,#0b6cb0)]">
                  หัวข้อถัดไป: {next.th}
                  <ChevronRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link href={`${overviewHref}#decision`} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#ffd426] px-4 py-2.5 text-sm font-bold text-[color:var(--ac-ink,#0b1220)] hover:bg-[#ffe066]">
                  หัวข้อสุดท้ายแล้ว — ไปผลการพิจารณา
                </Link>
              )}
              {prev && (
                <Link href={topicHref(prev.code)} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-[var(--ac-bg,#f4f8fc)]">
                  <ChevronLeft className="h-4 w-4" />
                  {prev.th}
                </Link>
              )}
            </div>
          </aside>
        </div>
      </main>
    );
  }

  // ===== หน้ารวม (และหน้าทุกข้อ) =====
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      {back(overview ? "/academies/manage/applications" : overviewHref, overview ? "ใบสมัครทั้งหมด" : `กลับหน้าตรวจใบสมัคร ${app.academy.nameEn}`)}

      {/* หัวใบสมัคร */}
      <section className="overflow-hidden rounded-2xl bg-white shadow-adm">
        <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 p-5 sm:p-6">
          <AcademyCrest name={app.academy.nameEn} logoUrl={app.academy.logoUrl} level={app.level} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold" style={{ color: LEVEL_TEXT[app.level] }}>
              ใบสมัคร FAT {LEVEL_META[app.level].label} · {APPLICATION_KINDS[app.kind]}
            </p>
            <h1 className={`text-2xl font-bold leading-tight text-[color:var(--ac-ink,#0b1220)] sm:text-3xl`}>
              <Link href={`/academies/manage/${app.academyId}`} className="hover:underline">
                {app.academy.nameEn}
              </Link>
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              {app.academy.province ?? "ไม่ระบุจังหวัด"}
              {app.submittedAt ? ` · ส่งเมื่อ ${thaiDate(app.submittedAt)}` : ` · เริ่ม ${thaiDate(app.createdAt)}`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-sm font-semibold ring-1 ${status.tone}`}>{status.label}</span>
            {overview && (
              <Link href={topicHref("all")} className={btn.secondary}>
                <ListChecks className="h-4 w-4 text-[color:var(--ac-blue,#1e96dc)]" />
                ดูทุกข้อในหน้าเดียว
              </Link>
            )}
          </div>
        </div>

        <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_17rem] md:items-center">
          <ol className="flex items-start">
            {STEPS.map((label, i) => {
              const done = i < step || (i === 2 && step === 2);
              const now = i === step && !done;
              const rejected = i === 2 && app.status === "REJECTED";
              const text = i === 0 && app.status === "NEEDS_FIX" ? "รออคาเดมีแก้ไข" : i === 2 && app.status === "APPROVED" ? "อนุมัติแล้ว" : rejected ? "ไม่อนุมัติ" : label;
              return (
                <li key={label} className="relative flex flex-1 flex-col items-center text-center">
                  {i > 0 && <span aria-hidden className={`absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 ${i <= step ? "bg-[var(--ac-blue,#1e96dc)]" : "bg-slate-200"}`} />}
                  <span
                    className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ring-4 ring-white ${
                      rejected ? "bg-red-500 text-white" : done ? "bg-[var(--ac-blue,#1e96dc)] text-white" : now ? "bg-[var(--ac-ink,#0b1220)] text-[#ffd426]" : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {done && !rejected ? <Check className="h-4 w-4" /> : i + 1}
                  </span>
                  <span className={`mt-2 text-xs font-semibold sm:text-sm ${now || done ? "text-[color:var(--ac-ink,#0b1220)]" : "text-slate-400"}`}>{text}</span>
                </li>
              );
            })}
          </ol>

          <div className="rounded-2xl bg-[var(--ac-bg,#f4f8fc)] p-4">
            <div className="flex items-end justify-between">
              <span className="text-sm font-semibold text-slate-600">ตรวจแล้ว</span>
              <span className={`text-3xl font-bold leading-none text-[color:var(--ac-blue-dark,#0b6cb0)]`}>{percent}%</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white">
              <div className={`h-full rounded-full ${percent === 100 ? "bg-emerald-500" : "bg-[var(--ac-blue,#1e96dc)]"}`} style={{ width: `${percent}%` }} />
            </div>
            <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold">
              <span className="text-slate-500">
                {reviewed}/{total} ข้อ
              </span>
              <span className="text-emerald-700">ผ่าน {tally("PASS")}</span>
              <span className={tally("FIX") + tally("FAIL") ? "text-amber-700" : "text-slate-400"}>ต้องแก้/ไม่ผ่าน {tally("FIX") + tally("FAIL")}</span>
              <span className="text-slate-500">รอตรวจ {tally("PENDING")}</span>
            </p>
          </div>
        </div>

        {!reviewing && (
          <p className="flex gap-2 border-t border-slate-100 px-5 py-4 text-sm text-slate-600 sm:px-6">
            <Info className="mt-0.5 h-4 w-4 flex-none text-[color:var(--ac-blue,#1e96dc)]" />
            {STATE_HELP[app.status]}
          </p>
        )}
      </section>

      {overview ? (
        <>
          {/* หมวดใหญ่ → หัวข้อ (กดไทล์เพื่อตรวจหัวข้อนั้น) */}
          {groups.map((g) => (
            <CategorySection key={g.no} no={g.no} th={g.th} done={g.subs.reduce((n, t) => n + t.reviewed, 0)} total={g.subs.reduce((n, t) => n + t.total, 0)} unit="ตรวจแล้ว">
              {g.subs.map((t) => {
                const tt = tileTone(t);
                return <TopicTile key={t.code} href={topicHref(t.code)} code={t.code} th={t.th} en={t.en} done={t.reviewed} total={t.total} tone={tt.tone} label={tt.label} />;
              })}
            </CategorySection>
          ))}

          {reviewing && (
            <section className="sticky bottom-4 z-10 flex flex-wrap items-center gap-2 rounded-2xl bg-[var(--ac-ink,#0b1220)] p-3 text-white shadow-xl sm:gap-3 sm:p-4">
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-semibold">
                  ตรวจแล้ว {reviewed}/{total} ข้อ ({percent}%)
                </p>
                <p className="hidden text-xs text-white/70 sm:block">
                  ผ่าน {tally("PASS")} · ต้องแก้/ไม่ผ่าน {tally("FIX") + tally("FAIL")} · รอตรวจ {tally("PENDING")}
                </p>
              </div>
              {tally("PENDING") > 0 && firstOpen && (
                <Link href={topicHref(firstOpen.code)} className="inline-flex items-center gap-1.5 rounded-xl bg-[#ffd426] px-4 py-2.5 text-sm font-bold text-[color:var(--ac-ink,#0b1220)] hover:bg-[#ffe066]">
                  ตรวจต่อ<span className="hidden sm:inline">: {firstOpen.th}</span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              )}
              <a href="#decision" className="hidden items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold ring-1 ring-white/25 hover:bg-white/10 sm:inline-flex">
                ผลการพิจารณา
                <ArrowDown className="h-4 w-4" />
              </a>
            </section>
          )}
        </>
      ) : (
        // ทุกข้อในหน้าเดียว: แถบหมวด → หัวข้อ → การ์ดตรวจแต่ละข้อ
        groups.map((g) => (
          <section key={g.no} className="space-y-4">
            <h2 className="flex items-center gap-3 rounded-2xl bg-[var(--ac-ink,#0b1220)] px-5 py-3 font-bold text-white">
              <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-[#ffd426] text-[color:var(--ac-ink,#0b1220)]">{g.no}</span>
              หมวดที่ {g.no} · {g.th}
            </h2>
            {g.subs.map((t) => {
              const Icon = TOPIC_ICON[t.code] ?? ClipboardList;
              const tt = tileTone(t);
              return (
                <div key={t.code} id={`t-${t.code}`} className="scroll-mt-24 space-y-3">
                  <h3 className="flex items-center gap-2.5 pt-2">
                    <span className={`flex h-9 w-9 flex-none items-center justify-center rounded-xl ${TOPIC_TONE[tt.tone].icon}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-bold text-[color:var(--ac-ink,#0b1220)]">
                      {t.code} {t.th} <span className="text-sm font-normal text-slate-400">{t.en}</span>
                    </span>
                    <TopicStatus tone={tt.tone} className="ml-auto">
                      {tt.label} · {t.reviewed}/{t.total}
                    </TopicStatus>
                  </h3>
                  {items.filter((c) => c.subCode === t.code).map(reviewCard)}
                </div>
              );
            })}
          </section>
        ))
      )}

      {decision}
      {people}
    </main>
  );
}
