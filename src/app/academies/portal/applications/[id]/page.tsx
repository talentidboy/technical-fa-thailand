import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { parseId } from "@/lib/route-id";
import { requireAcademy, APPLICATION_KINDS, APPLICATION_STATUS, EDITABLE_STATUSES, OPEN_STATUSES } from "@/lib/academy/portal";
import { LEVEL_META, isLevel, thaiDate } from "@/lib/academy";
import { criteriaList } from "@/lib/academy/criteria";
import { autoChecks } from "@/lib/academy/checks";
import { loadCheckData } from "@/lib/academy/data";
import { docsEnabled } from "@/lib/academy/docs";
import { evidenceStates } from "@/lib/academy/inputs";
import { ResultForm } from "@/components/ui/ResultForm";
import { ConfirmSubmit } from "@/components/ui/ConfirmSubmit";
import { Coin, LEVEL_TEXT } from "@/components/academy/PortalUi";
import { academyPoster } from "@/components/typefaces/academy";
import { LevelSwitch } from "@/components/academy/LevelSwitch";
import { levelProgress } from "@/lib/academy/level-progress";
import { CategorySection, TopicTile, buildTopics, pct } from "@/components/academy/ApplicationTopics";
import { deleteDraft, submitApplication } from "../../actions";
import { certificateHref, certificateReady } from "@/lib/academy/certificate";
import { Award, ArrowLeft, ArrowRight, Check, FileText, ImagePlus, Lock, MessageSquareWarning, Send, TriangleAlert } from "lucide-react";

export const metadata: Metadata = { title: "ใบสมัคร | พอร์ทัลอคาเดมี" };

// ขั้นตอนของใบสมัคร (ตามคู่มือระบบเดิม): กรอกเอกสาร → สมาคมฯ ตรวจสอบ → ผลการพิจารณา
const STEPS = ["กรอกเอกสาร", "ส่งแล้ว · สมาคมฯ ตรวจ", "อนุมัติ / ไม่อนุมัติ"];
const stepOf = (status: string) => (status === "SUBMITTED" ? 1 : status === "APPROVED" || status === "REJECTED" ? 2 : 0);

// หน้ารวมใบสมัคร: หัวใบสมัคร + ขั้นตอน + ความคืบหน้า → หมวดใหญ่ 3 หมวด แต่ละหมวดมีไทล์หัวข้อ (กดเพื่อกรอกหัวข้อนั้น) → ส่งใบสมัคร
export default async function PortalApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { member } = await requireAcademy();
  const id = parseId((await params).id);
  if (!id) notFound();
  const app = await prisma.academyApplication.findFirst({
    where: { id, academyId: member.academyId },
    include: { evidence: { include: { documents: { select: { id: true } } } } },
  });
  if (!app || !isLevel(app.level)) notFound();

  const level = app.level;
  const academy = member.academy;
  const editable = EDITABLE_STATUSES.includes(app.status);
  const check = await loadCheckData(member.academyId);
  const auto = autoChecks(app.level, check.staff, check.teams);
  const byCode = new Map(app.evidence.map((e) => [e.criterion, e]));
  const items = criteriaList(app.level).filter((c) => byCode.has(c.code));
  const states = evidenceStates(app.level, app.evidence.map((e) => ({ criterion: e.criterion, note: e.note, docCount: e.documents.length })), auto, docsEnabled());
  const { categories, topics, filled, total } = buildTopics(items, byCode, (code) => !!states.get(code)?.state.filled, app.status);
  // ข้อแรกที่ยังไม่ครบ (ปุ่ม "ไปข้อที่ยังไม่ครบ")
  const firstGap = items.find((c) => !states.get(c.code)?.state.filled);
  const status = APPLICATION_STATUS[app.status];
  const licence = app.licenceId ? await prisma.academyLicence.findFirst({ where: { id: app.licenceId, academyId: member.academyId } }) : null;
  const step = stepOf(app.status);
  const percent = pct(filled, total);
  const toFix = app.evidence.filter((e) => e.status === "FIX" || e.status === "FAIL").length;
  const levels = OPEN_STATUSES.includes(app.status) ? await levelProgress(member.academyId, check) : null;
  const base = `/academies/portal/applications/${app.id}`;

  return (
    <div className="space-y-6">
      <Link href="/academies/portal/applications" className="inline-flex items-center gap-1 text-sm font-semibold text-[#0b6cb0] hover:underline">
        <ArrowLeft className="h-4 w-4" />
        ใบสมัครทั้งหมด
      </Link>

      {levels && <LevelSwitch levels={levels} active={level} />}

      {/* หัวใบสมัคร */}
      <section className="overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200">
        {/* ซ้าย: โลโก้ + ชื่อไทย/อังกฤษ · ขวา: เหรียญและระดับที่ขอ (แบบระบบเดิม) */}
        <div className="flex flex-col gap-6 bg-[#e6f3fc] p-5 sm:p-7 md:flex-row md:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-6">
            {academy.logoUrl ? (
              <span className="relative h-24 w-24 flex-none overflow-hidden rounded-full bg-white ring-4 ring-white sm:h-32 sm:w-32">
                <Image src={academy.logoUrl} alt={`โลโก้ ${academy.nameEn}`} fill sizes="128px" className="object-contain p-3" />
              </span>
            ) : (
              <Link
                href="/academies/portal/profile#logo"
                className="flex h-24 w-24 flex-none flex-col items-center justify-center gap-1 rounded-full border-2 border-dashed border-[#1e96dc] bg-white text-center text-xs font-bold text-[#0b6cb0] hover:bg-[#ffd426] hover:text-[#0b1220] sm:h-32 sm:w-32 sm:text-sm"
              >
                <ImagePlus className="h-6 w-6" />
                ใส่โลโก้
              </Link>
            )}
            <div className="min-w-0">
              <h1 className="text-2xl font-bold leading-tight text-[#0b1220] sm:text-4xl">{academy.nameTh || academy.nameEn}</h1>
              {academy.nameTh && <p className={`${academyPoster.className} mt-1 text-base text-slate-600 sm:text-xl`}>{academy.nameEn}</p>}
              <p className="mt-2 text-sm text-slate-500">
                {APPLICATION_KINDS[app.kind]} · เริ่ม {thaiDate(app.createdAt)}
                {app.submittedAt && ` · ส่งล่าสุด ${thaiDate(app.submittedAt)}`}
              </p>
            </div>
          </div>
          <div className="flex flex-none flex-col gap-3 md:items-center">
            <p className="flex items-center gap-3">
              <Coin level={app.level} className="w-20 flex-none" />
              <span className={`${academyPoster.className} text-3xl font-bold sm:text-4xl`} style={{ color: LEVEL_TEXT[app.level] }}>
                {LEVEL_META[app.level].label}
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-sm font-semibold ring-1 ${status.tone}`}>{status.label}</span>
            <Link href={`${base}/full`} className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-sm font-semibold text-[#0b1220] ring-1 ring-slate-300 hover:bg-[#f4f8fc]">
              <FileText className="h-4 w-4 text-[#1e96dc]" />
              ดูใบสมัครแบบเต็ม
            </Link>
            </div>
          </div>
        </div>

        <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_16rem] md:items-center">
          {/* ขั้นตอน */}
          <ol className="flex items-start">
            {STEPS.map((label, i) => {
              const done = i < step || (i === 2 && step === 2);
              const now = i === step && !done;
              const rejected = i === 2 && app.status === "REJECTED";
              return (
                <li key={label} className="relative flex flex-1 flex-col items-center text-center">
                  {i > 0 && <span aria-hidden className={`absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 ${i <= step ? "bg-[#1e96dc]" : "bg-slate-200"}`} />}
                  <span
                    className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ring-4 ring-white ${
                      rejected ? "bg-red-500 text-white" : done ? "bg-[#1e96dc] text-white" : now ? "bg-[#0b1220] text-[#ffd426]" : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {done && !rejected ? <Check className="h-4 w-4" /> : i + 1}
                  </span>
                  <span className={`mt-2 text-xs font-semibold sm:text-sm ${now || done ? "text-[#0b1220]" : "text-slate-400"}`}>
                    {i === 2 && app.status === "APPROVED" ? "อนุมัติแล้ว" : rejected ? "ไม่อนุมัติ" : label}
                  </span>
                </li>
              );
            })}
          </ol>

          {/* ความคืบหน้ารวม */}
          <div className="rounded-2xl bg-[#f4f8fc] p-4">
            <div className="flex items-end justify-between">
              <span className="text-sm font-semibold text-slate-600">กรอกแล้ว</span>
              <span className={`${academyPoster.className} text-3xl font-bold leading-none text-[#0b6cb0]`}>{percent}%</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white">
              <div className={`h-full rounded-full ${percent === 100 ? "bg-emerald-500" : "bg-[#1e96dc]"}`} style={{ width: `${percent}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              {filled}/{total} ข้อ
            </p>
          </div>
        </div>

        {(app.decisionNote || certificateReady(licence) || (editable && !docsEnabled()) || (app.status === "NEEDS_FIX" && toFix > 0)) && (
          <div className="space-y-2 border-t border-slate-100 p-5 sm:px-6">
            {app.status === "NEEDS_FIX" && toFix > 0 && (
              <p className="flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                <MessageSquareWarning className="mt-0.5 h-4 w-4 flex-none" />
                สมาคมฯ ขอให้แก้ไข {toFix} ข้อ — หัวข้อที่มีป้าย “ต้องแก้ไข” ด้านล่าง แก้แล้วกด “ส่งฉบับแก้ไข”
              </p>
            )}
            {certificateReady(licence) && (
              <a href={certificateHref(licence.id)} target="_blank" rel="noopener" className="inline-flex items-center gap-2 self-start rounded-xl bg-[#0b1220] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1b2230]">
                <Award className="h-4 w-4 text-[#ffd426]" />
                ใบประกาศ (PDF)
              </a>
            )}
            {app.decisionNote && (
              <p className={`flex gap-2 rounded-xl p-3 text-sm ${app.status === "APPROVED" ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>
                <MessageSquareWarning className="mt-0.5 h-4 w-4 flex-none" />
                {app.decisionNote}
              </p>
            )}
            {editable && !docsEnabled() && (
              <p className="flex gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                <TriangleAlert className="mt-0.5 h-4 w-4 flex-none text-amber-500" />
                ระบบแนบเอกสารยังไม่เปิดใช้งาน — ข้อแบบแนบไฟล์ให้กรอกคำอธิบายเอกสารแทนไว้ก่อน
              </p>
            )}
          </div>
        )}
      </section>

      {/* หมวดใหญ่ → หัวข้อ (กดไทล์เพื่อกรอกหัวข้อนั้น) */}
      {categories.map((cat) => (
        <CategorySection key={cat.no} no={cat.no} th={cat.th} done={cat.filled} total={cat.total} unit="ข้อ">
          {cat.topics.map((t) => (
            <TopicTile key={t.code} href={`${base}/topic/${t.code}`} code={t.code} th={t.th} en={t.en} done={t.filled} total={t.total} tone={t.tone} color={LEVEL_META[level].hex} />
          ))}
        </CategorySection>
      ))}

      {editable && (
        <section className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-2xl bg-[#0b1220] p-4 text-white shadow-xl">
          <div className="min-w-0 flex-1 text-sm">
            {filled < total ? (
              <>
                <p className="flex items-center gap-1.5 font-semibold">
                  <Lock className="h-4 w-4 text-[#ffd426]" />
                  ต้องกรอกให้ครบ 100% จึงจะส่งได้ — ยังเหลือ {total - filled} ข้อ ({percent}%)
                </p>
                {firstGap && (
                  <Link href={`${base}/topic/${firstGap.subCode}#c-${firstGap.code}`} className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-[#9fd0f0] hover:underline">
                    ไปข้อที่ยังไม่ครบ: ข้อ {firstGap.code} {topics.find((t) => t.code === firstGap.subCode)?.th}
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
              </>
            ) : (
              <p className="font-semibold">กรอกครบทุกข้อแล้ว{academy.logoUrl && " — ส่งให้สมาคมฯ ตรวจได้เลย"}</p>
            )}
            {!academy.logoUrl && (
              <Link href="/academies/portal/profile#logo" className="mt-0.5 flex w-fit items-center gap-1 text-xs font-semibold text-[#ffd426] hover:underline">
                ต้องใส่โลโก้อคาเดมีก่อนส่ง
                <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </div>
          {app.status === "DRAFT" && (
            <ResultForm action={deleteDraft} quiet>
              <input type="hidden" name="id" value={app.id} />
              <ConfirmSubmit message="ลบใบสมัครฉบับร่างนี้และเอกสารที่แนบทั้งหมดใช่ไหม?" className="rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/10">
                ลบฉบับร่าง
              </ConfirmSubmit>
            </ResultForm>
          )}
          <ResultForm action={submitApplication} successText="ส่งใบสมัครแล้ว">
            <input type="hidden" name="id" value={app.id} />
            <ConfirmSubmit
              message="ส่งใบสมัครให้สมาคมฯ ตรวจใช่ไหม? ระหว่างรอตรวจจะแก้ไขไม่ได้"
              disabled={filled < total || !academy.logoUrl}
              className="inline-flex items-center gap-2 rounded-xl bg-[#ffd426] px-5 py-2.5 text-sm font-bold text-[#0b1220] hover:bg-[#ffe066] disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/50"
            >
              <Send className="h-4 w-4" />
              {app.status === "NEEDS_FIX" ? "ส่งฉบับแก้ไข" : "ส่งใบสมัคร"}
            </ConfirmSubmit>
          </ResultForm>
        </section>
      )}
    </div>
  );
}
