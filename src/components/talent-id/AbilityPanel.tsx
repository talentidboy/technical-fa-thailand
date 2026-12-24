import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Gender } from "@/lib/talent-id/constants";
import { analyzeMental, validAnswers } from "@/lib/talent-id/mental";
import { BMI_LEVEL, LEVEL, analyzePhysical, latestValues } from "@/lib/talent-id/physical";
import { AttributeRow, LevelLegend, Radar } from "./TestCharts";
import { testTime } from "./TestShared";
import { Pill, T, tf } from "./TidUi";

const LABELS = { low: LEVEL.low.label, average: LEVEL.average.label, high: LEVEL.high.label };

// ค่าพลังในโปรไฟล์ (แบบหน้านักเตะในเกมผู้จัดการทีม 1–20): ร่างกาย · จิตใจ — ค่าล่าสุดของแต่ละรายการ
export async function AbilityPanel({ p, staff }: { p: { id: number; code: string; gender: string }; staff: boolean }) {
  const [physical, mental] = await Promise.all([
    prisma.talentPhysicalTest.findMany({ where: { playerId: p.id }, orderBy: { createdAt: "desc" } }),
    prisma.talentMentalTest.findFirst({ where: { playerId: p.id }, orderBy: { createdAt: "desc" } }),
  ]);
  const values = latestValues(physical);
  const body = values && analyzePhysical(values, p.gender as Gender);
  const mind = mental && validAnswers(mental.answers) ? analyzeMental(mental.answers) : null;
  const link = "text-sm font-semibold text-tid-gold-ink underline-offset-4 hover:underline";
  const physicalHref = staff ? `/talent-id/manage/physical/${p.code}` : "/talent-id/me/physical";
  const head = (title: string, score: number | null | undefined) => (
    <div className="mb-2 flex items-baseline justify-between gap-3">
      <h3 className="text-base font-semibold">{title}</h3>
      {score != null && (
        <span className="text-sm text-tid-muted">
          เฉลี่ย <b className={`${tf} text-xl text-tid-text`}>{score}</b>
        </span>
      )}
    </div>
  );
  return (
    <section aria-label="ค่าพลัง" className={`${T.card} mt-4 p-5 print:hidden`}>
      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-2">
        <div>
          {head("ร่างกาย", body?.score)}
          {body ? (
            <>
              <Radar items={body.tests} label="ค่าพลังร่างกาย" />
              <ul className="mt-3">
                {body.tests.map((t) => (
                  <AttributeRow key={t.key} name={t.name} score={t.score} level={t.level} title={t.value == null ? "ยังไม่ได้ทดสอบ" : `${t.test}: ${t.value} ${t.unit}`} />
                ))}
              </ul>
              <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                BMI <b className={tf}>{body.bmi.toFixed(2)}</b> <Pill tone={BMI_LEVEL[body.bmiLevel].tone}>{BMI_LEVEL[body.bmiLevel].label}</Pill>
              </p>
              <p className="mt-2 text-sm text-tid-muted">
                ล่าสุด {testTime(physical[0].createdAt)} ·{" "}
                <Link href={staff ? `${physicalHref}/${physical[0].id}` : `/talent-id/me/physical/${physical[0].id}`} className={link}>
                  ดูผลและคำแนะนำ
                </Link>
              </p>
            </>
          ) : (
            <p className="text-sm text-tid-muted">
              ยังไม่มีผลทดสอบร่างกาย ·{" "}
              <Link href={physicalHref} className={link}>
                {staff ? "กรอกผลให้นักกีฬา" : "เริ่มทดสอบ"}
              </Link>
            </p>
          )}
        </div>
        <div>
          {head("จิตใจ", mind?.score)}
          {mind && mental ? (
            <>
              <Radar items={mind.sides.map((s) => ({ name: s.short, score: s.score }))} label="ค่าพลังจิตใจ" />
              <ul className="mt-3">
                {mind.sides.map((s) => (
                  <AttributeRow key={s.key} name={s.short} score={s.score} level={s.level} title={s.desc} />
                ))}
              </ul>
              <p className="mt-2 text-sm text-tid-muted">
                ล่าสุด {testTime(mental.createdAt)} ·{" "}
                <Link href={staff ? `/talent-id/manage/mental/${p.code}/${mental.id}` : `/talent-id/me/mental/${mental.id}`} className={link}>
                  ดูผลและคำแนะนำ
                </Link>
              </p>
            </>
          ) : (
            <p className="text-sm text-tid-muted">
              ยังไม่ได้ทำแบบทดสอบความกดดัน
              {!staff && (
                <>
                  {" · "}
                  <Link href="/talent-id/me/mental" className={link}>
                    เริ่มทำ
                  </Link>
                </>
              )}
            </p>
          )}
        </div>
      </div>
      {(body || mind) && (
        <div className="mt-5 border-t border-tid-line-soft pt-3">
          <LevelLegend labels={LABELS} />
        </div>
      )}
    </section>
  );
}
