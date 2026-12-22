import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { parseId } from "@/lib/route-id";
import { requireAcademy, EDITABLE_STATUSES } from "@/lib/academy/portal";
import { LEVEL_META, isLevel } from "@/lib/academy";
import { criteriaList } from "@/lib/academy/criteria";
import { autoChecks } from "@/lib/academy/checks";
import { loadCheckData } from "@/lib/academy/data";
import { docsEnabled } from "@/lib/academy/docs";
import { criterionTitle, evidenceStates } from "@/lib/academy/inputs";
import { evidencePrefill } from "@/lib/academy/prefill";
import { academyPoster } from "@/components/typefaces/academy";
import { EvidenceCard } from "@/components/academy/EvidenceCard";
import { TOPIC_ICON, TOPIC_TONE, buildTopics, pct } from "@/components/academy/ApplicationTopics";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Circle, PencilLine, TriangleAlert, XCircle } from "lucide-react";

export const metadata: Metadata = { title: "กรอกใบสมัคร | พอร์ทัลอคาเดมี" };

// หน้ากรอกหนึ่งหัวข้อ (ตามคู่มือระบบเดิม): ซ้าย = แบบฟอร์มของแต่ละข้อในหัวข้อนี้ · ขวา = รายการตรวจสอบของหัวข้อ + ไปหัวข้อก่อนหน้า/ถัดไป
export default async function PortalTopicPage({ params }: { params: Promise<{ id: string; code: string }> }) {
  const { member } = await requireAcademy();
  const p = await params;
  const id = parseId(p.id);
  if (!id) notFound();
  const app = await prisma.academyApplication.findFirst({
    where: { id, academyId: member.academyId },
    include: { evidence: { include: { documents: { orderBy: { id: "asc" } } } } },
  });
  if (!app || !isLevel(app.level)) notFound();

  const editable = EDITABLE_STATUSES.includes(app.status);
  const check = await loadCheckData(member.academyId);
  const level = app.level;
  const auto = autoChecks(level, check.staff, check.teams);
  const prefill = evidencePrefill(member.academy, check);
  const byCode = new Map(app.evidence.map((e) => [e.criterion, e]));
  const items = criteriaList(app.level).filter((c) => byCode.has(c.code));
  const states = evidenceStates(app.level, app.evidence.map((e) => ({ criterion: e.criterion, note: e.note, docCount: e.documents.length })), auto, docsEnabled());
  const { topics, isFilled } = buildTopics(items, byCode, (code) => !!states.get(code)?.state.filled, app.status);
  const at = topics.findIndex((t) => t.code === decodeURIComponent(p.code));
  if (at < 0) notFound();
  const topic = topics[at];
  const prev = topics[at - 1] ?? null;
  const next = topics[at + 1] ?? null;
  const base = `/academies/portal/applications/${app.id}`;
  const Icon = TOPIC_ICON[topic.code] ?? PencilLine;
  const tone = TOPIC_TONE[topic.tone];
  const reviewed = app.status !== "DRAFT";

  return (
    <div className="space-y-6">
      <Link href={base} className="inline-flex items-center gap-1 text-sm font-semibold text-[#0b6cb0] hover:underline">
        <ArrowLeft className="h-4 w-4" />
        กลับหน้าใบสมัคร FAT {LEVEL_META[app.level].label}
      </Link>

      {/* หัวหัวข้อ */}
      <section className="flex flex-wrap items-center gap-4 rounded-3xl bg-white p-5 ring-1 ring-slate-200 sm:p-6">
        <span className={`flex h-14 w-14 flex-none items-center justify-center rounded-2xl ${tone.icon}`}>
          <Icon className="h-7 w-7" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-slate-500">
            หมวดที่ {topic.catNo} · {topic.catTh}
          </p>
          <h1 className={`${academyPoster.className} text-2xl font-bold leading-tight text-[#0b1220]`}>
            {topic.th} <span className="text-base font-semibold text-slate-400">{topic.en}</span>
          </h1>
        </div>
        <div className="w-full sm:w-56">
          <div className="flex items-baseline justify-between text-sm">
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tone.chip}`}>{tone.label}</span>
            <span className="font-semibold tabular-nums text-[#0b1220]">
              {topic.filled}/{topic.total} ข้อ · {pct(topic.filled, topic.total)}%
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
            <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${pct(topic.filled, topic.total)}%` }} />
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        {/* แบบฟอร์มของแต่ละข้อ */}
        <div className="min-w-0 space-y-4">
          {topic.items.map((c) => (
            <EvidenceCard key={c.code} c={c} e={byCode.get(c.code)!} {...states.get(c.code)!} level={level} prefill={prefill[c.code]} auto={auto[c.code]} editable={editable} canUpload={docsEnabled()} showStatus={reviewed} />
          ))}
        </div>

        {/* รายการตรวจสอบของหัวข้อ */}
        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <nav aria-label="ข้อในหัวข้อนี้" className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
            <p className="border-b border-slate-100 px-4 py-3 text-sm font-bold text-[#0b1220]">ข้อในหัวข้อนี้</p>
            <ul className="py-1.5">
              {topic.items.map((c) => {
                const e = byCode.get(c.code)!;
                const st = reviewed ? e.status : isFilled(c) ? "FILLED" : "EMPTY";
                const mark =
                  st === "PASS" || st === "FILLED" ? (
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
                    <a href={`#c-${c.code}`} className="flex items-start gap-2.5 px-4 py-2 text-sm hover:bg-[#f4f8fc]">
                      <span className="mt-0.5 flex-none">{mark}</span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-[#0b6cb0]">ข้อ {c.code}</span>
                        <span className="line-clamp-2 text-slate-700">{criterionTitle(c, level).th}</span>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="grid gap-2">
            {next ? (
              <Link href={`${base}/topic/${next.code}`} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1e96dc] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0b6cb0]">
                หัวข้อถัดไป: {next.th}
                <ChevronRight className="h-4 w-4" />
              </Link>
            ) : (
              <Link href={base} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#ffd426] px-4 py-2.5 text-sm font-bold text-[#0b1220] hover:bg-[#ffe066]">
                หัวข้อสุดท้ายแล้ว — กลับไปส่งใบสมัคร
              </Link>
            )}
            {prev && (
              <Link href={`${base}/topic/${prev.code}`} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-[#f4f8fc]">
                <ChevronLeft className="h-4 w-4" />
                {prev.th}
              </Link>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
