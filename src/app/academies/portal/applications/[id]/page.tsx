import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { parseId } from "@/lib/route-id";
import { requireAcademy, APPLICATION_KINDS, APPLICATION_STATUS, EDITABLE_STATUSES } from "@/lib/academy-portal";
import { LEVEL_META, isLevel, thaiDate } from "@/lib/academy";
import { criteriaList } from "@/lib/academy-criteria";
import { autoChecks } from "@/lib/academy-checks";
import { loadCheckData } from "@/lib/academy-data";
import { docsEnabled } from "@/lib/academy-docs";
import { ResultForm } from "@/components/ResultForm";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { Coin, LEVEL_TEXT } from "@/components/academy/PortalUi";
import { academyPoster } from "@/components/typefaces/academy";
import { TOPIC_ICON, TOPIC_TONE, buildTopics, pct } from "@/components/academy/ApplicationTopics";
import { deleteDraft, submitApplication } from "../../actions";
import { ArrowLeft, Check, ChevronRight, MessageSquareWarning, PencilLine, Send, TriangleAlert } from "lucide-react";

export const metadata: Metadata = { title: "ใบสมัคร | พอร์ทัลอคาเดมี" };

// ขั้นตอนของใบสมัคร (ตามคู่มือระบบเดิม): กรอกเอกสาร → สมาคมฯ ตรวจสอบ → ผลการพิจารณา
const STEPS = ["กรอกเอกสาร", "สมาคมฯ ตรวจสอบ", "ผลการพิจารณา"];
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

  const editable = EDITABLE_STATUSES.includes(app.status);
  const check = await loadCheckData(member.academyId);
  const auto = autoChecks(app.level, check.staff, check.teams);
  const byCode = new Map(app.evidence.map((e) => [e.criterion, e]));
  const items = criteriaList(app.level).filter((c) => byCode.has(c.code));
  const { categories, filled, total } = buildTopics(items, byCode, new Set(Object.keys(auto)), app.status);
  const status = APPLICATION_STATUS[app.status];
  const step = stepOf(app.status);
  const percent = pct(filled, total);
  const toFix = app.evidence.filter((e) => e.status === "FIX" || e.status === "FAIL").length;
  const base = `/academies/portal/applications/${app.id}`;

  return (
    <div className="space-y-6">
      <Link href="/academies/portal/applications" className="inline-flex items-center gap-1 text-sm font-semibold text-[#0b6cb0] hover:underline">
        <ArrowLeft className="h-4 w-4" />
        ใบสมัครทั้งหมด
      </Link>

      {/* หัวใบสมัคร */}
      <section className="overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200">
        <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 p-5 sm:p-6">
          <Coin level={app.level} className="w-16 flex-none" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold" style={{ color: LEVEL_TEXT[app.level] }}>
              {APPLICATION_KINDS[app.kind]}
            </p>
            <h1 className={`${academyPoster.className} text-2xl font-bold leading-tight text-[#0b1220] sm:text-3xl`}>FAT {LEVEL_META[app.level].label} Level Academy</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              {member.academy.nameEn} · เริ่ม {thaiDate(app.createdAt)}
              {app.submittedAt && ` · ส่งล่าสุด ${thaiDate(app.submittedAt)}`}
            </p>
          </div>
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ring-1 ${status.tone}`}>{status.label}</span>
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

        {(app.decisionNote || (editable && !docsEnabled()) || (app.status === "NEEDS_FIX" && toFix > 0)) && (
          <div className="space-y-2 border-t border-slate-100 p-5 sm:px-6">
            {app.status === "NEEDS_FIX" && toFix > 0 && (
              <p className="flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                <MessageSquareWarning className="mt-0.5 h-4 w-4 flex-none" />
                สมาคมฯ ขอให้แก้ไข {toFix} ข้อ — หัวข้อที่มีป้าย “ต้องแก้ไข” ด้านล่าง แก้แล้วกด “ส่งฉบับแก้ไข”
              </p>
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
                ระบบแนบเอกสารยังไม่เปิดใช้งาน — กรอกคำอธิบายไว้ก่อนได้ แล้วกลับมาแนบเอกสารเมื่อระบบพร้อม
              </p>
            )}
          </div>
        )}
      </section>

      {/* หมวดใหญ่ → หัวข้อ */}
      {categories.map((cat) => (
        <section key={cat.no} aria-labelledby={`cat-${cat.no}`} className="overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200">
          <div className="flex flex-wrap items-center gap-3 bg-[#0b1220] px-5 py-3.5 text-white sm:px-6">
            <span className={`${academyPoster.className} flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-[#ffd426] text-base font-bold text-[#0b1220]`}>{cat.no}</span>
            <h2 id={`cat-${cat.no}`} className="min-w-0 flex-1 font-bold">
              หมวดที่ {cat.no} · {cat.th}
            </h2>
            <span className="flex items-center gap-2 text-sm">
              <span className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-white/15 sm:block">
                <span className="block h-full rounded-full bg-[#ffd426]" style={{ width: `${pct(cat.filled, cat.total)}%` }} />
              </span>
              <span className="font-semibold tabular-nums">{pct(cat.filled, cat.total)}%</span>
              <span className="text-white/60">
                ({cat.filled}/{cat.total})
              </span>
            </span>
          </div>
          <ul className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
            {cat.topics.map((t) => {
              const Icon = TOPIC_ICON[t.code] ?? PencilLine;
              const tone = TOPIC_TONE[t.tone];
              return (
                <li key={t.code}>
                  <Link
                    href={`${base}/topic/${t.code}`}
                    className="group flex h-full items-center gap-3 rounded-2xl p-3.5 ring-1 ring-slate-200 transition hover:bg-[#f4f8fc] hover:ring-[#1e96dc]"
                  >
                    <span className={`flex h-12 w-12 flex-none items-center justify-center rounded-xl ${tone.icon}`}>
                      <Icon className="h-6 w-6" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-1.5">
                        <span className="truncate font-bold text-[#0b1220]">{t.th}</span>
                        <span className="truncate text-xs text-slate-400">{t.en}</span>
                      </span>
                      <span className="mt-1.5 flex items-center gap-2">
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <span className={`block h-full rounded-full ${tone.bar}`} style={{ width: `${pct(t.filled, t.total)}%` }} />
                        </span>
                        <span className="text-xs tabular-nums text-slate-500">
                          {t.filled}/{t.total}
                        </span>
                      </span>
                      <span className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${tone.chip}`}>{tone.label}</span>
                    </span>
                    <ChevronRight className="h-5 w-5 flex-none text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#1e96dc]" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {editable && (
        <section className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-2xl bg-[#0b1220] p-4 text-white shadow-xl">
          <p className="flex-1 text-sm">{filled < total ? `ยังเหลือ ${total - filled} ข้อที่ยังไม่ได้กรอก (${percent}%)` : "กรอกครบทุกข้อแล้ว — ส่งให้สมาคมฯ ตรวจได้เลย"}</p>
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
            <ConfirmSubmit message="ส่งใบสมัครให้สมาคมฯ ตรวจใช่ไหม? ระหว่างรอตรวจจะแก้ไขไม่ได้" className="inline-flex items-center gap-2 rounded-xl bg-[#ffd426] px-5 py-2.5 text-sm font-bold text-[#0b1220] hover:bg-[#ffe066]">
              <Send className="h-4 w-4" />
              {app.status === "NEEDS_FIX" ? "ส่งฉบับแก้ไข" : "ส่งใบสมัคร"}
            </ConfirmSubmit>
          </ResultForm>
        </section>
      )}
    </div>
  );
}
