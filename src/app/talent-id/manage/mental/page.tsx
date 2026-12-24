import { requireArea } from "@/lib/auth";
import { adminGender } from "@/lib/talent-id/data";
import { GENDERS } from "@/lib/talent-id/constants";
import { MENTAL_SIDES, analyzeMental, validAnswers } from "@/lib/talent-id/mental";
import { loadTestPlayers, readTestFilter, testEvents } from "@/lib/talent-id/test-data";
import { TestCharts, TestFilterBar, TestTable, groupBest, type OverviewRow } from "@/components/talent-id/TestOverview";
import { Card, Empty, Figures, PageHead } from "@/components/talent-id/TidUi";

export const metadata = { title: "แบบทดสอบความกดดัน — Talent ID" };
const COLUMNS = MENTAL_SIDES.map((s) => ({ key: s.key, name: s.short }));

export default async function MentalOverview({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireArea("talent");
  const sp = await searchParams;
  const f = readTestFilter(sp);
  const gender = await adminGender();
  const [players, events] = await Promise.all([loadTestPlayers("mental", gender, f), testEvents(gender)]);
  const rows: OverviewRow[] = players.map(({ mentalTests, ...p }) => {
    const t = mentalTests[0];
    const a = t && validAnswers(t.answers) ? analyzeMental(t.answers) : null;
    return {
      ...p,
      href: a ? `/talent-id/manage/mental/${p.code}/${t.id}` : `/talent-id/manage/players/${p.code}`,
      empty: "ยังไม่ได้ทำแบบทดสอบ",
      score: a?.score ?? null,
      cells: a ? a.sides.map((s) => ({ text: String(s.score), level: s.level, score: s.score })) : [],
    };
  });
  const g = groupBest(COLUMNS, rows);
  return (
    <>
      <PageHead title="แบบทดสอบความกดดัน" desc={`ฐานข้อมูล${GENDERS[gender]} · นักกีฬาทำเองที่เมนูเครื่องมือ · ค่าพลัง 1–20 เทียบกับนักกีฬาทั่วไป`} />
      <TestFilterBar f={f} events={events} />
      {g.tested > 0 && (
        <>
          <Figures
            className="mb-5"
            items={[
              { label: "ทำแล้ว", value: `${g.tested} คน`, sub: rows.length > g.tested ? `ยังไม่ทำ ${rows.length - g.tested} คน` : undefined },
              { label: "ค่าพลังเฉลี่ย", value: g.score, sub: "เต็ม 20" },
              { label: "กลุ่มนี้เด่นเรื่อง", value: g.best?.name ?? "–", sub: g.best && `ค่าพลังเฉลี่ย ${g.best.avg}` },
              { label: "ควรพัฒนาก่อน", value: g.weak?.name ?? "–", sub: g.weak && `ค่าพลังเฉลี่ย ${g.weak.avg}` },
            ]}
          />
          <TestCharts columns={COLUMNS} rows={rows} labels={{ low: "ควรพัฒนา", average: "มาตรฐาน", high: "จุดแข็ง" }} />
        </>
      )}
      {rows.length ? (
        <TestTable columns={COLUMNS} rows={rows} sort={String(sp.sort ?? "")} f={f} base="/talent-id/manage/mental" />
      ) : (
        <Card>
          <Empty>{f.event || f.q ? "ไม่พบนักกีฬาที่ตรงกับที่ค้นหา" : `ยังไม่มีนักกีฬา${GENDERS[gender]}ที่ทำแบบทดสอบ — นักกีฬาทำได้ที่เมนูเครื่องมือในหน้าของตัวเอง`}</Empty>
        </Card>
      )}
    </>
  );
}
