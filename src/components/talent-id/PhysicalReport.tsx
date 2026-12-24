import { TrendingDown, TrendingUp } from "lucide-react";
import type { Gender } from "@/lib/talent-id/constants";
import { BMI_LEVEL, LEVEL, analyzePhysical, type PhysicalValues } from "@/lib/talent-id/physical";
import { BmiGauge } from "./BmiGauge";
import { Radar } from "./TestCharts";
import { Card, Pill, T, tf } from "./TidUi";

// ผลทดสอบร่างกาย 1 ครั้ง: ภาพรวม · จุดแข็ง/ควรพัฒนา · ทุกรายการพร้อมเกณฑ์และคำแนะนำ
// prev = ครั้งก่อนหน้า (บอกว่าดีขึ้นหรือลดลงเท่าไร)
export function PhysicalReport({ values, prev, gender, still }: { values: PhysicalValues; prev?: PhysicalValues | null; gender: Gender; still?: boolean }) {
  const r = analyzePhysical(values, gender);
  const done = r.tests.filter((t) => t.level);
  const best = done.filter((t) => t.level === "high").sort((a, b) => b.score! - a.score!);
  const weak = done.filter((t) => t.level === "low").sort((a, b) => a.score! - b.score!);
  const top = best.length ? best : [...done].sort((a, b) => b.score! - a.score!).slice(0, 1);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <section className={`${T.card} p-5`}>
          <BmiGauge bmi={r.bmi} gender={gender} still={still} />
          <p className="mt-3 text-center text-sm leading-relaxed text-tid-text-2">{BMI_LEVEL[r.bmiLevel].text}</p>
        </section>
        <section className={`${T.card} grid items-center gap-4 p-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]`}>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-tid-muted">ค่าพลังเฉลี่ย (เต็ม 20)</p>
              <p className={`${tf} text-4xl font-bold leading-tight`}>{r.score ?? "–"}</p>
              <p className="text-sm text-tid-muted">
                จาก {r.done} ใน {r.tests.length} รายการ
              </p>
            </div>
            {top.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-tid-green">{best.length ? "จุดแข็ง" : "ทำได้ดีที่สุดของตัวเอง"}</p>
                <p className="text-sm leading-relaxed">{top.map((t) => t.name).join(" · ")}</p>
              </div>
            )}
            {done.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-tid-gold-ink">ควรพัฒนา</p>
                <p className="text-sm leading-relaxed">{weak.length ? weak.map((t) => t.name).join(" · ") : "ไม่มีรายการที่ต่ำกว่ามาตรฐาน"}</p>
              </div>
            )}
          </div>
          <Radar items={r.tests} label="ค่าพลังร่างกาย" />
        </section>
      </div>

      <Card title="ผลรายข้อและคำแนะนำ">
        <ul>
          {r.tests.map((t) => {
            const before = prev?.[t.key];
            const diff = t.value != null && before != null ? Math.round((t.value - before) * 100) / 100 : 0;
            const better = t.lower ? diff < 0 : diff > 0;
            return (
              <li key={t.key} className="grid gap-x-6 gap-y-2 border-b border-tid-line-soft py-4 first:pt-0 last:border-0 last:pb-0 md:grid-cols-[minmax(0,1.1fr)_9rem_minmax(0,1.6fr)]">
                <div>
                  <p className="font-semibold">{t.name}</p>
                  <p className="text-sm text-tid-muted">{t.test}</p>
                  <p className="mt-0.5 text-xs text-tid-muted">
                    มาตรฐาน {t.range} · ดีมาก {t.best} {t.unit}
                  </p>
                </div>
                <div>
                  {t.value == null ? (
                    <p className="text-sm text-tid-dim">ยังไม่ได้ทดสอบ</p>
                  ) : (
                    <>
                      <p>
                        <b className={`${tf} text-2xl`}>{t.value}</b> <span className="text-sm text-tid-muted">{t.unit}</span>
                      </p>
                      <Pill tone={LEVEL[t.level!].tone}>{LEVEL[t.level!].label}</Pill>
                      {diff !== 0 && (
                        <p className={`mt-1 flex items-center gap-1 text-xs ${better ? "text-tid-green" : "text-tid-muted"}`}>
                          {better ? <TrendingUp aria-hidden className="h-3.5 w-3.5" /> : <TrendingDown aria-hidden className="h-3.5 w-3.5" />}
                          {better ? "ดีขึ้น" : "ลดลง"} {Math.abs(diff)} {t.unit}
                        </p>
                      )}
                    </>
                  )}
                </div>
                {t.advice && <p className="text-sm leading-relaxed text-tid-text-2">{t.advice}</p>}
              </li>
            );
          })}
        </ul>
      </Card>
      <p className="text-xs leading-relaxed text-tid-muted">เทียบกับเกณฑ์อายุ 16 ปี แยกชายและหญิง ใช้ชุดเดียวกันทุกคน · BMI ใช้ดูสุขภาพ ไม่นับเป็นค่าพลัง · คำแนะนำเป็นแนวทางทั่วไป ถ้ามีอาการบาดเจ็บให้หยุดและปรึกษาโค้ชหรือแพทย์</p>
    </div>
  );
}
