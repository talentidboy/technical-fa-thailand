import { requireArea } from "@/lib/auth";
import { adminGender } from "@/lib/talent-id/data";
import { GENDERS } from "@/lib/talent-id/constants";
import { LEVEL, TESTS, analyzePhysical, latestValues } from "@/lib/talent-id/physical";
import { loadTestPlayers, readTestFilter, testEvents } from "@/lib/talent-id/test-data";
import { TestCharts, TestFilterBar, TestTable, groupBest, type OverviewRow } from "@/components/talent-id/TestOverview";
import { Card, Empty, Figures, PageHead } from "@/components/talent-id/TidUi";

export const metadata = { title: "สมรรถภาพร่างกาย — Talent ID" };
const COLUMNS = TESTS.map((t) => ({ key: t.key, name: t.name, unit: t.unit }));

export default async function PhysicalOverview({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireArea("talent");
  const sp = await searchParams;
  const f = readTestFilter(sp);
  const gender = await adminGender();
  const [players, events] = await Promise.all([loadTestPlayers("physical", gender, f), testEvents(gender)]);
  const rows: OverviewRow[] = players.map(({ physicalTests, ...p }) => {
    const v = latestValues(physicalTests);
    const a = v && analyzePhysical(v, gender);
    return {
      ...p,
      href: `/talent-id/manage/physical/${p.code}`,
      empty: "ยังไม่มีผล — กรอกผลให้",
      score: a?.score ?? null,
      cells: a ? a.tests.map((t) => ({ text: t.value == null ? "–" : String(t.value), level: t.level, score: t.score })) : [],
      extra: a?.bmi.toFixed(1),
    };
  });
  const g = groupBest(COLUMNS, rows);
  return (
    <>
      <PageHead title="สมรรถภาพร่างกาย" desc={`ฐานข้อมูล${GENDERS[gender]} · เทียบเกณฑ์อายุ 16 ปีทุกคน · จะกรอกผลให้ใคร ค้นหาชื่อหรือเลือกอีเวนต์ แล้วกดที่ชื่อ`} />
      <TestFilterBar f={f} events={events} />
      {g.tested > 0 && (
        <>
          <Figures
            className="mb-5"
            items={[
              { label: "มีผลทดสอบ", value: `${g.tested} คน`, sub: rows.length > g.tested ? `ยังไม่มีผล ${rows.length - g.tested} คน` : undefined },
              { label: "ค่าพลังเฉลี่ย", value: g.score, sub: "เต็ม 20" },
              { label: "กลุ่มนี้เด่นเรื่อง", value: g.best?.name ?? "–", sub: g.best && `ค่าพลังเฉลี่ย ${g.best.avg}` },
              { label: "ควรพัฒนาก่อน", value: g.weak?.name ?? "–", sub: g.weak && `ค่าพลังเฉลี่ย ${g.weak.avg}` },
            ]}
          />
          <TestCharts columns={COLUMNS} rows={rows} labels={{ low: LEVEL.low.label, average: LEVEL.average.label, high: LEVEL.high.label }} />
        </>
      )}
      {rows.length ? (
        <TestTable columns={COLUMNS} rows={rows} sort={String(sp.sort ?? "")} f={f} base="/talent-id/manage/physical" extraHead="BMI" />
      ) : (
        <Card>
          <Empty>{f.event || f.q ? "ไม่พบนักกีฬาที่ตรงกับที่ค้นหา" : `ยังไม่มีผลทดสอบของนักกีฬา${GENDERS[gender]} — ค้นหาชื่อหรือเลือกอีเวนต์ด้านบนเพื่อกรอกผลให้ หรือให้นักกีฬากรอกเองที่เมนูเครื่องมือ`}</Empty>
        </Card>
      )}
    </>
  );
}
