import { LEVEL } from "@/lib/talent-id/physical";
import { OVERALL, analyzeMental } from "@/lib/talent-id/mental";
import { LEVEL_FILL, Radar } from "./TestCharts";
import { Card, Pill, T, tf } from "./TidUi";

const label = (l: keyof typeof LEVEL) => (l === "high" ? "จุดแข็ง" : LEVEL[l].label);

// ผลแบบทดสอบความกดดัน 1 ครั้ง: ภาพรวม · 7 ด้านพร้อมคำแนะนำ · คำตอบทุกข้อ (พับไว้)
export function MentalReport({ answers }: { answers: number[] }) {
  const r = analyzeMental(answers);
  const o = OVERALL[r.level];
  return (
    <div className="space-y-4">
      <section className={`${T.card} grid items-center gap-6 p-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]`}>
        <div>
          <p className="text-sm text-tid-muted">ภาพรวมการรับมือทางจิตใจ</p>
          <h3 className="mt-1 text-2xl font-bold leading-tight">{o.title}</h3>
          <p className="mt-3">
            <b className={`${tf} text-4xl`}>{r.percentile}</b> <span className="text-sm text-tid-muted">เปอร์เซ็นไทล์ · คะแนนดิบ {r.raw} จาก 84</span>
          </p>
          <p className="mt-1 text-sm text-tid-muted">ถ้ามีนักกีฬา 100 คน คะแนนนี้สูงกว่าประมาณ {r.percentile} คน</p>
          <p className="mt-3 text-sm leading-relaxed text-tid-text-2">{o.text}</p>
        </div>
        <Radar items={r.sides.map((s) => ({ name: s.short, score: s.score }))} label="ค่าพลังจิตใจ" />
      </section>

      <Card title="ผล 7 ด้านและคำแนะนำ">
        <ul>
          {[...r.sides]
            .sort((a, b) => b.percentile - a.percentile)
            .map((s) => (
              <li key={s.key} className="grid gap-x-6 gap-y-2 border-b border-tid-line-soft py-4 first:pt-0 last:border-0 last:pb-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{s.name}</p>
                    <Pill tone={LEVEL[s.level].tone}>{label(s.level)}</Pill>
                  </div>
                  <p className="mt-0.5 text-sm text-tid-muted">{s.desc}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-tid-raised">
                      <span className={`block h-full rounded-full ${LEVEL_FILL[s.level]}`} style={{ width: `${Math.max(2, s.percentile)}%` }} />
                    </span>
                    <span className="text-xs text-tid-muted">เปอร์เซ็นไทล์ {s.percentile < 1 ? "ต่ำกว่า 1" : s.percentile}</span>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-tid-text-2">{s.text[s.level]}</p>
              </li>
            ))}
        </ul>
      </Card>

      <details className={`${T.card} p-5`}>
        <summary className="cursor-pointer font-semibold">ดูคำตอบทั้ง 28 ข้อ</summary>
        <ol className="mt-3">
          {r.sides
            .flatMap((s) => s.items)
            .sort((a, b) => a.no - b.no)
            .map((i) => (
              <li key={i.no} className="flex justify-between gap-4 border-b border-tid-line-soft py-2 text-sm last:border-0">
                <span>
                  {i.no}. {i.text}
                </span>
                <b className="flex-none">{i.answer}</b>
              </li>
            ))}
        </ol>
      </details>
      <p className="text-xs leading-relaxed text-tid-muted">
        อ้างอิงแบบวัด ACSI-28 (Smith et al., 1995) · ผลนี้ใช้เพื่อการฝึกซ้อม ไม่ใช่การวินิจฉัยทางการแพทย์ · ถ้ารู้สึกเครียดหรือไม่สบายใจ คุยกับผู้ปกครองหรือโค้ชที่ไว้ใจได้ หรือโทรสายด่วนสุขภาพจิต 1323 ฟรี 24 ชั่วโมง
      </p>
    </div>
  );
}
