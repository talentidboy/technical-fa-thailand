import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { parseId } from "@/lib/route-id";
import { requireAcademy, APPLICATION_KINDS, APPLICATION_STATUS, EDITABLE_STATUSES } from "@/lib/academy/portal";
import { LEVEL_META, isLevel, thaiDate } from "@/lib/academy";
import { criteriaList } from "@/lib/academy/criteria";
import { autoChecks } from "@/lib/academy/checks";
import { loadCheckData } from "@/lib/academy/data";
import { docsEnabled } from "@/lib/academy/docs";
import { evidenceStates } from "@/lib/academy/inputs";
import { evidencePrefill } from "@/lib/academy/prefill";
import { Coin } from "@/components/academy/PortalUi";
import { academyPoster } from "@/components/typefaces/academy";
import { EvidenceCard } from "@/components/academy/EvidenceCard";
import { TOPIC_ICON, TOPIC_TONE, TopicStatus, buildTopics, pct } from "@/components/academy/ApplicationTopics";
import { PrintButton } from "@/components/admin/PrintButton";
import { ArrowLeft, ClipboardList } from "lucide-react";

export const metadata: Metadata = { title: "ใบสมัครฉบับเต็ม | พอร์ทัลอคาเดมี" };

// ใบสมัครฉบับเต็ม: ทุกหมวด ทุกหัวข้อ ทุกข้อในหน้าเดียว (ไว้ตรวจทานก่อนส่ง หรือพิมพ์เก็บไว้) — แก้ไขได้เหมือนหน้าหัวข้อ
export default async function PortalApplicationFullPage({ params }: { params: Promise<{ id: string }> }) {
  const { member } = await requireAcademy();
  const id = parseId((await params).id);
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
  const prefill = await evidencePrefill(member.academy, check, { id: app.id, level: app.level });
  const byCode = new Map(app.evidence.map((e) => [e.criterion, e]));
  const items = criteriaList(app.level).filter((c) => byCode.has(c.code));
  const states = evidenceStates(app.level, app.evidence.map((e) => ({ criterion: e.criterion, note: e.note, docCount: e.documents.length })), auto, docsEnabled());
  const { categories, filled, total } = buildTopics(items, byCode, (code) => !!states.get(code)?.state.filled, app.status);
  const base = `/academies/portal/applications/${app.id}`;
  const status = APPLICATION_STATUS[app.status];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={base} className="inline-flex items-center gap-1 text-sm font-semibold text-[#0b6cb0] hover:underline">
          <ArrowLeft className="h-4 w-4" />
          กลับหน้าใบสมัคร
        </Link>
        <PrintButton label="พิมพ์ / บันทึกเป็น PDF" />
      </div>

      <section className="flex flex-wrap items-center gap-4 rounded-3xl bg-white p-5 ring-1 ring-slate-200 sm:p-6">
        <Coin level={app.level} className="w-14 flex-none" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-slate-500">ใบสมัครฉบับเต็ม · {APPLICATION_KINDS[app.kind]}</p>
          <h1 className={`${academyPoster.className} text-2xl font-bold text-[#0b1220]`}>FAT {LEVEL_META[app.level].label} Level Academy</h1>
          <p className="text-sm text-slate-500">
            {member.academy.nameEn} · เริ่ม {thaiDate(app.createdAt)}
            {app.submittedAt && ` · ส่งล่าสุด ${thaiDate(app.submittedAt)}`}
          </p>
        </div>
        <div className="text-right">
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ring-1 ${status.tone}`}>{status.label}</span>
          <p className="mt-2 text-sm text-slate-600">
            กรอกแล้ว <b className="text-[#0b6cb0]">{pct(filled, total)}%</b> ({filled}/{total} ข้อ)
          </p>
        </div>
      </section>

      {/* สารบัญ */}
      <nav aria-label="สารบัญ" className="rounded-3xl bg-white p-5 ring-1 ring-slate-200 print:hidden sm:p-6">
        <p className="text-sm font-bold text-[#0b1220]">สารบัญ</p>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          {categories.map((cat) => (
            <div key={cat.no}>
              <p className="text-xs font-semibold text-slate-500">
                หมวดที่ {cat.no} · {cat.th} ({pct(cat.filled, cat.total)}%)
              </p>
              <ul className="mt-1.5 space-y-1 text-sm">
                {cat.topics.map((t) => (
                  <li key={t.code}>
                    <a href={`#t-${t.code}`} className="flex items-center gap-2 text-slate-700 hover:text-[#0b6cb0] hover:underline">
                      <span className={`h-2 w-2 flex-none rounded-full ${TOPIC_TONE[t.tone].bar}`} />
                      {t.th}
                      <span className="text-xs text-slate-400">
                        {t.filled}/{t.total}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      {categories.map((cat) => (
        <section key={cat.no} className="space-y-4">
          <h2 className="flex items-center gap-3 rounded-2xl bg-[#0b1220] px-5 py-3 font-bold text-white">
            <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-[#ffd426] text-[#0b1220]">{cat.no}</span>
            หมวดที่ {cat.no} · {cat.th}
            <span className="ml-auto text-sm font-semibold text-white/70">{pct(cat.filled, cat.total)}%</span>
          </h2>
          {cat.topics.map((t) => {
            const Icon = TOPIC_ICON[t.code] ?? ClipboardList;
            return (
              <div key={t.code} id={`t-${t.code}`} className="scroll-mt-24 space-y-3">
                <h3 className="flex items-center gap-2.5 pt-2">
                  <span className={`flex h-9 w-9 flex-none items-center justify-center rounded-xl ${TOPIC_TONE[t.tone].icon}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-bold text-[#0b1220]">
                    {t.code} {t.th} <span className="text-sm font-normal text-slate-400">{t.en}</span>
                  </span>
                  <TopicStatus tone={t.tone} className="ml-auto">
                    {TOPIC_TONE[t.tone].label} · {t.filled}/{t.total}
                  </TopicStatus>
                </h3>
                {t.items.map((c) => (
                  <EvidenceCard key={c.code} c={c} e={byCode.get(c.code)!} {...states.get(c.code)!} level={level} prefill={prefill[c.code]} auto={auto[c.code]} editable={editable} canUpload={docsEnabled()} showStatus={app.status !== "DRAFT"} />
                ))}
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
