import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireAcademy, APPLICATION_KINDS, APPLICATION_STATUS, OPEN_STATUSES } from "@/lib/academy/portal";
import { ACADEMY_LEVELS, LEVEL_META, currentLicence, isLevel, levelRank, licenceState, thaiDate } from "@/lib/academy";
import { LEVEL_SUMMARY, criteriaCount } from "@/lib/academy/criteria";
import { ResultForm } from "@/components/ui/ResultForm";
import { Card, btn } from "@/components/academy/ManageUi";
import { Coin, LEVEL_TEXT, PortalTitle } from "@/components/academy/PortalUi";
import { LevelSwitch } from "@/components/academy/LevelSwitch";
import { levelProgress } from "@/lib/academy/level-progress";
import { loadCheckData } from "@/lib/academy/data";
import { LevelCompare } from "@/components/academy/LevelCompare";
import { createApplication } from "../actions";
import { ChevronRight, FilePlus2, History } from "lucide-react";

export const metadata: Metadata = { title: "Academy Licensing | พอร์ทัลอคาเดมี" };

export default async function PortalApplicationsPage() {
  const { member } = await requireAcademy();
  const academy = await prisma.academy.findUniqueOrThrow({
    where: { id: member.academyId },
    include: { licences: true, applications: { orderBy: { createdAt: "desc" }, include: { evidence: { select: { status: true } } } } },
  });
  const progress = await levelProgress(member.academyId, await loadCheckData(member.academyId));
  const current = currentLicence(academy.licences);
  const state = licenceState(current, new Date());
  const holding = current && state !== "revoked" && state !== "expired" && isLevel(current.level) ? current.level : null;
  const open = academy.applications.find((a) => OPEN_STATUSES.includes(a.status));
  const levels = ACADEMY_LEVELS.filter((l) => !holding || levelRank(l) >= levelRank(holding));

  return (
    <div className="space-y-6">
      <PortalTitle title="Academy Licensing" description="ขอใบอนุญาตใหม่ ต่ออายุ หรือเลื่อนระดับ — กรอกข้อมูลและแนบไฟล์ตามเกณฑ์ของระดับที่ขอให้ครบทุกข้อ แล้วส่งให้สมาคมฯ ตรวจ" />

      <LevelSwitch levels={progress} />

      {open ? (
        <Link href={`/academies/portal/applications/${open.id}`} className="flex items-center gap-3 rounded-2xl bg-[#1e96dc] p-5 text-[#0b1220] shadow-[0_4px_0_#0b6cb0] hover:bg-[#2ea3e6]">
          <FilePlus2 className="h-6 w-6 flex-none" />
          <span className="flex-1 text-sm font-semibold">
            มีใบสมัคร FAT {LEVEL_META[open.level as keyof typeof LEVEL_META]?.label} ที่กำลังดำเนินการ ({APPLICATION_STATUS[open.status].label}) — ทำใบนี้ให้เสร็จก่อนเริ่มใบใหม่
          </span>
          <span className="flex flex-none items-center gap-1 rounded-lg bg-[#0b1220] px-3 py-1.5 text-xs font-bold text-white">
            ทำต่อ <ChevronRight className="h-4 w-4 text-[#ffd426]" />
          </span>
        </Link>
      ) : (
        <Card title="เริ่มใบสมัครใหม่ — เลือกระดับที่ต้องการขอ" icon={FilePlus2} tone="amber">
          <ResultForm action={createApplication}>
            <div role="radiogroup" className="grid gap-3 md:grid-cols-3">
              {levels.map((l, i) => (
                <label key={l} className="relative flex cursor-pointer gap-3 rounded-2xl p-4 ring-2 ring-slate-200 transition hover:ring-[#9fd0f0] has-checked:bg-[#e6f3fc] has-checked:ring-[#1e96dc]">
                  <input type="radio" name="level" value={l} required defaultChecked={i === 0} className="sr-only" />
                  <Coin level={l} className="w-12 flex-none self-start" />
                  <span>
                    <span className="block font-bold" style={{ color: LEVEL_TEXT[l] }}>
                      {LEVEL_SUMMARY[l].title}
                    </span>
                    <span className="block text-xs text-slate-500">
                      {!holding ? "ขอใบอนุญาตใหม่" : l === holding ? "ต่ออายุ" : "เลื่อนระดับ"} · {criteriaCount(l)} ข้อ
                    </span>
                    <span className="mt-1 block text-xs text-slate-500">{LEVEL_SUMMARY[l].audience.th}</span>
                    {/* ต้องมีอะไรบ้าง (ข้อกำหนดหลักของระดับนี้) */}
                    <span className="mt-3 block space-y-1 border-t border-slate-200 pt-3 text-xs text-slate-600">
                      <span className="block font-semibold text-[#0b1220]">ต้องมี</span>
                      <span className="block">
                        หัวหน้าอคาเดมี: <b className="font-semibold text-[#0b1220]">{LEVEL_SUMMARY[l].head}</b>
                      </span>
                      <span className="block">
                        ผู้ฝึกสอน: <b className="font-semibold text-[#0b1220]">{LEVEL_SUMMARY[l].coaches}</b>
                        {LEVEL_SUMMARY[l].assistants && (
                          <>
                            {" "}
                            + ผู้ช่วย <b className="font-semibold text-[#0b1220]">{LEVEL_SUMMARY[l].assistants}</b>
                          </>
                        )}
                      </span>
                      <span className="block">
                        ทีม: <b className="font-semibold text-[#0b1220]">{LEVEL_SUMMARY[l].teams}</b>
                      </span>
                      {LEVEL_SUMMARY[l].highlights.map((h) => (
                        <span key={h} className="flex gap-1.5">
                          <span className="mt-1.5 h-1 w-1 flex-none rounded-full bg-[#1e96dc]" />
                          {h}
                        </span>
                      ))}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            <button type="submit" className={`${btn.primary} mt-4`}>
              <FilePlus2 className="h-4 w-4" />
              เริ่มใบสมัคร
            </button>
          </ResultForm>
        </Card>
      )}

      <LevelCompare current={holding} />

      <Card title="ประวัติใบสมัคร" icon={History} tone="ink" flush>
        {academy.applications.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-400">ยังไม่มีใบสมัคร</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {academy.applications.map((a) => (
              <li key={a.id}>
                <Link href={`/academies/portal/applications/${a.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-[#f4f8fc]">
                  <Coin level={isLevel(a.level) ? a.level : null} className="w-10 flex-none" />
                  <span className="flex-1">
                    <span className="block text-sm font-semibold text-slate-800">
                      FAT {LEVEL_META[a.level as keyof typeof LEVEL_META]?.label} · {APPLICATION_KINDS[a.kind]}
                    </span>
                    <span className="block text-xs text-slate-500">
                      {a.submittedAt ? `ส่งเมื่อ ${thaiDate(a.submittedAt)}` : `เริ่มเมื่อ ${thaiDate(a.createdAt)}`}
                      {a.decidedAt && ` · ตัดสินเมื่อ ${thaiDate(a.decidedAt)}`}
                    </span>
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${APPLICATION_STATUS[a.status].tone}`}>{APPLICATION_STATUS[a.status].label}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
