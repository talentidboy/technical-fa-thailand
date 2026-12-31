import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireAcademy, APPLICATION_STATUS } from "@/lib/academy/portal";
import { LEVEL_META, currentLicence, isLevel, levelRank, licenceState } from "@/lib/academy";
import { criteriaList, type CriterionItem } from "@/lib/academy/criteria";
import { autoChecks } from "@/lib/academy/checks";
import { loadCheckData } from "@/lib/academy/data";
import { criterionTitle, inputSpec, type InputSpec } from "@/lib/academy/inputs";
import { levelProgress } from "@/lib/academy/level-progress";
import { ResultForm } from "@/components/ui/ResultForm";
import { btn } from "@/components/academy/ManageUi";
import { PortalTitle } from "@/components/academy/PortalUi";
import { SpecBadges } from "@/components/academy/EvidenceFields";
import { AutoCheckBox } from "@/components/academy/EvidenceBits";
import { LevelSwitch, levelHref } from "@/components/academy/LevelSwitch";
import { TOPIC_ICON } from "@/components/academy/ApplicationTopics";
import { createApplication } from "../../../actions";
import { ArrowLeft, ChevronRight, ClipboardList, FilePlus2 } from "lucide-react";

export const metadata: Metadata = { title: "ข้อที่ต้องกรอกของแต่ละระดับ | พอร์ทัลอคาเดมี" };

// สิ่งที่ต้องเตรียมของข้อนั้น — อ่านจากช่องกรอกจริงของใบสมัคร จึงตรงกับหน้ากรอกเสมอ
function needs(spec: InputSpec): string[] {
  if (spec.mode === "auto") return [];
  if (spec.mode === "file") return [spec.hint];
  const fields = spec.fields.map((f) => (f.type === "rows" ? `${f.label}: ${f.cols.map((c) => c.label).join(", ")}` : f.label) + (f.optional ? " (ไม่บังคับ)" : "when" in f && f.when ? ` (เมื่อเลือก “${f.when.is}”)` : ""));
  return spec.files ? [...fields, `${spec.files.hint}${spec.files.replaces ? " (แนบแทนการกรอกได้)" : ""}${spec.files.when ? ` (เมื่อเลือก “${spec.files.when.is}”)` : ""}`] : fields;
}

// ดูว่าใบสมัครของระดับนี้ต้องกรอกอะไรบ้าง ก่อนเริ่มใบสมัครจริง
export default async function PortalLevelPage({ params }: { params: Promise<{ level: string }> }) {
  const { member } = await requireAcademy();
  const level = (await params).level.toUpperCase();
  if (!isLevel(level)) notFound();
  const [licences, check] = await Promise.all([prisma.academyLicence.findMany({ where: { academyId: member.academyId } }), loadCheckData(member.academyId)]);
  const levels = await levelProgress(member.academyId, check);
  const open = levels.find((p) => p.level === level && p.open);
  const others = levels.filter((p) => p.level !== level && p.open);
  const current = currentLicence(licences);
  const state = licenceState(current, new Date());
  const holding = current && state !== "revoked" && state !== "expired" && isLevel(current.level) ? current.level : null;
  const tooLow = !!holding && levelRank(level) < levelRank(holding);
  const auto = autoChecks(level, check.staff, check.teams);

  const topics: { code: string; th: string; en: string; catNo: number; catTh: string; items: CriterionItem[] }[] = [];
  for (const c of criteriaList(level)) {
    const topic = topics.find((x) => x.code === c.subCode);
    if (topic) topic.items.push(c);
    else topics.push({ code: c.subCode, th: c.subTh, en: c.subEn, catNo: c.catNo, catTh: c.catTh, items: [c] });
  }

  return (
    <div className="space-y-6">
      <Link href="/academies/portal/applications" className="inline-flex items-center gap-1 text-sm font-semibold text-[#0b6cb0] hover:underline">
        <ArrowLeft className="h-4 w-4" />
        ใบสมัครทั้งหมด
      </Link>
      <PortalTitle title={`ข้อที่ต้องกรอก ระดับ ${LEVEL_META[level].label}`} description="ดูไว้เตรียมข้อมูลและเอกสารได้ก่อน หน้านี้ยังไม่บันทึกข้อมูล" />
      <LevelSwitch levels={levels} active={level} />

      <section className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 sm:px-5">
        {open?.open ? (
          <>
            <p className="min-w-0 flex-1 text-sm text-slate-700">
              ใบสมัครระดับนี้เริ่มแล้ว ({APPLICATION_STATUS[open.open.status].label})
            </p>
            <Link href={levelHref(open)} className={btn.primary}>
              เปิดใบสมัคร {LEVEL_META[open.level].label}
              <ChevronRight className="h-4 w-4" />
            </Link>
          </>
        ) : tooLow ? (
          <p className="text-sm text-slate-700">อคาเดมีได้ระดับ {LEVEL_META[holding!].label} อยู่แล้ว จึงขอระดับที่ต่ำกว่าไม่ได้</p>
        ) : (
          <>
            <p className="min-w-0 flex-1 text-sm text-slate-700">
              พร้อมแล้วเริ่มใบสมัครระดับนี้ได้เลย กรอกทีละข้อและกลับมาทำต่อได้
              {others.length > 0 && ` · ใบสมัคร ${others.map((p) => LEVEL_META[p.level].label).join(" และ ")} ที่เริ่มไว้ยังอยู่ครบ`}
            </p>
            <ResultForm action={createApplication}>
              <input type="hidden" name="level" value={level} />
              <button type="submit" className={btn.primary}>
                <FilePlus2 className="h-4 w-4" />
                เริ่มใบสมัคร {LEVEL_META[level].label}
              </button>
            </ResultForm>
          </>
        )}
      </section>

      {[...new Set(topics.map((x) => x.catNo))].map((no) => {
        const list = topics.filter((x) => x.catNo === no);
        return (
          <section key={no} aria-labelledby={`cat-${no}`} className="overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200">
            <div className="flex items-center gap-3 bg-[#0b3a5e] px-5 py-3.5 text-white sm:px-6">
              <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-[#ffd426] font-bold text-[#0b1220]">{no}</span>
              <h2 id={`cat-${no}`} className="min-w-0 flex-1 font-bold">
                หมวดที่ {no} · {list[0].catTh}
              </h2>
              <span className="text-sm text-white/70">{list.reduce((n, x) => n + x.items.length, 0)} ข้อ</span>
            </div>
            <div className="divide-y divide-slate-100">
              {list.map((topic) => {
                const Icon = TOPIC_ICON[topic.code] ?? ClipboardList;
                return (
                  <div key={topic.code} className="grid gap-4 p-5 sm:px-6 md:grid-cols-[14rem_minmax(0,1fr)]">
                    <h3 className="flex items-start gap-3">
                      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full text-white" style={{ background: LEVEL_META[level].hex }}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="font-bold leading-snug text-[#0b1220]">
                        {topic.th}
                        <span className="block text-xs font-normal text-slate-500">{topic.en}</span>
                      </span>
                    </h3>
                    <ul className="space-y-4">
                      {topic.items.map((c) => {
                        const spec = inputSpec(c.code, level);
                        const list = needs(spec);
                        return (
                          <li key={c.code}>
                            <p className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-semibold text-[#0b6cb0]">ข้อ {c.code}</span>
                              <SpecBadges spec={spec} />
                            </p>
                            <p className="mt-0.5 text-sm font-semibold text-[#0b1220]">{criterionTitle(c, level).th}</p>
                            {list.length > 0 && (
                              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-600">
                                {list.map((n) => (
                                  <li key={n}>{n}</li>
                                ))}
                              </ul>
                            )}
                            {auto[c.code] && <AutoCheckBox check={auto[c.code]} />}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
