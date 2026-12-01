import { ACADEMY_LEVELS, LEVEL_META, type AcademyLevel } from "@/lib/academy";
import { ACADEMY_CRITERIA, LEVEL_INDEX, LEVEL_SUMMARY, criteriaList } from "@/lib/academy-criteria";
import { inputSpec, type InputSpec } from "@/lib/academy-inputs";
import { Coin, LEVEL_TEXT } from "@/components/academy/PortalUi";
import { ModeBadge, MODE_UI } from "@/components/academy/EvidenceFields";
import { ChevronDown, Columns3, Minus } from "lucide-react";

const modeCount = (l: AcademyLevel) => {
  const n: Record<InputSpec["mode"], number> = { form: 0, file: 0, auto: 0 };
  for (const c of criteriaList(l)) n[inputSpec(c.code, l).mode]++;
  return n;
};

// เปรียบเทียบ Bronze / Silver / Gold: ข้อกำหนดหลัก + จำนวนข้อแต่ละรูปแบบ → เทียบทีละข้อ (ระดับไหนต้องมี และต้องกรอกหรือแนบไฟล์)
export function LevelCompare({ current }: { current?: AcademyLevel | null }) {
  const counts = Object.fromEntries(ACADEMY_LEVELS.map((l) => [l, modeCount(l)])) as Record<AcademyLevel, ReturnType<typeof modeCount>>;
  const rows: { label: string; cells: (l: AcademyLevel) => React.ReactNode }[] = [
    { label: "หัวหน้าอคาเดมี", cells: (l) => LEVEL_SUMMARY[l].head },
    { label: "ผู้ฝึกสอน", cells: (l) => LEVEL_SUMMARY[l].coaches },
    { label: "ผู้ช่วยผู้ฝึกสอน", cells: (l) => LEVEL_SUMMARY[l].assistants ?? <Minus className="mx-auto h-4 w-4 text-slate-300" aria-label="ไม่ต้องมี" /> },
    { label: "ทีม / นักกีฬา", cells: (l) => LEVEL_SUMMARY[l].teams },
    { label: "เกณฑ์ทั้งหมด", cells: (l) => <b className="text-sm sm:text-base">{criteriaList(l).length} ข้อ</b> },
    ...(["form", "file", "auto"] as const).map((m) => ({
      label: `— ${MODE_UI[m].label}`,
      cells: (l: AcademyLevel) => `${counts[l][m]} ข้อ`,
    })),
  ];
  // คอลัมน์ระดับกว้างเท่ากันทุกตาราง
  const cols = (
    <colgroup>
      <col className="w-[34%]" />
      <col className="w-[22%]" />
      <col className="w-[22%]" />
      <col className="w-[22%]" />
    </colgroup>
  );
  const head = (
    <thead>
      <tr>
        <th className="px-3 py-3 text-left text-xs font-semibold text-slate-500 sm:px-4">ข้อกำหนด</th>
        {ACADEMY_LEVELS.map((l) => (
          <th key={l} scope="col" className={`px-1.5 py-3 text-center sm:px-3 ${current === l ? "bg-[#fff8d6]" : ""}`}>
            <Coin level={l} className="mx-auto w-8 sm:w-10" />
            <span className="mt-1 block text-sm font-bold" style={{ color: LEVEL_TEXT[l] }}>
              {LEVEL_META[l].label}
            </span>
            {current === l && <span className="mt-0.5 inline-block rounded-full bg-[#ffd426] px-2 py-px text-[10px] font-bold text-[#0b1220]">ระดับปัจจุบัน</span>}
          </th>
        ))}
      </tr>
    </thead>
  );

  return (
    <section aria-labelledby="level-compare" className="overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200">
      <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
        <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-[#e6f3fc] text-[#0b6cb0]">
          <Columns3 className="h-5 w-5" />
        </span>
        <div>
          <h2 id="level-compare" className="font-bold text-[#0b1220]">
            เปรียบเทียบแต่ละระดับ — ต้องใช้อะไรบ้าง
          </h2>
          <p className="text-sm text-slate-500">ข้อกำหนดหลัก และจำนวนข้อที่ต้องกรอกข้อมูล / แนบไฟล์ / ระบบตรวจจากรายชื่อบุคลากรและทีมให้</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full table-fixed text-xs sm:text-sm">
          {cols}
          {head}
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.label}>
                <th scope="row" className={`px-3 py-2.5 text-left font-medium sm:px-4 ${r.label.startsWith("—") ? "pl-5 text-slate-500 sm:pl-8" : "text-slate-700"}`}>
                  {r.label}
                </th>
                {ACADEMY_LEVELS.map((l) => (
                  <td key={l} className={`px-1.5 py-2.5 text-center font-semibold text-[#0b1220] sm:px-3 ${current === l ? "bg-[#fffbea]" : ""}`}>
                    {r.cells(l)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* เทียบทีละข้อ */}
      <details className="group border-t border-slate-100">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3.5 text-sm font-semibold text-[#0b6cb0] hover:bg-[#f4f8fc] sm:px-6">
          <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
          เทียบทีละข้อ — ระดับไหนต้องมีข้อใด และต้องกรอกหรือแนบไฟล์
        </summary>
        <p className="border-t border-slate-100 px-5 pt-3 text-xs text-slate-400 sm:hidden">เลื่อนตารางไปทางขวาเพื่อดู Silver และ Gold →</p>
        <div className="overflow-x-auto border-slate-100 sm:border-t">
          <table className="w-full min-w-[44rem] table-fixed text-sm">
            {cols}
            {head}
            {ACADEMY_CRITERIA.map((cat) => (
              <tbody key={cat.no}>
                <tr>
                  <th colSpan={4} scope="colgroup" className="bg-[#0b1220] px-4 py-2 text-left text-sm font-bold text-white">
                    <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#ffd426] text-xs text-[#0b1220]">{cat.no}</span>
                    หมวดที่ {cat.no} · {cat.th}
                  </th>
                </tr>
                {cat.subs.flatMap((sub) =>
                  sub.rows.map((row, n) => {
                    const code = `${sub.code}.${n + 1}`;
                    const label = row.find(Boolean)!.th;
                    return (
                      <tr key={code} className="border-b border-slate-100 align-top">
                        <th scope="row" className="px-4 py-2.5 text-left font-normal">
                          <span className="block text-xs font-semibold text-[#0b6cb0]">
                            {code} · {sub.th}
                          </span>
                          <span className="block text-slate-700">{label}</span>
                        </th>
                        {ACADEMY_LEVELS.map((l) => {
                          const cell = row[LEVEL_INDEX[l]];
                          return (
                            <td key={l} className={`px-3 py-2.5 text-center ${current === l ? "bg-[#fffbea]" : ""}`}>
                              {cell ? (
                                <>
                                  <ModeBadge mode={inputSpec(code, l).mode} />
                                  {cell.th !== label && <span className="mt-1 block text-left text-xs leading-snug text-slate-600">{cell.th}</span>}
                                </>
                              ) : (
                                <Minus className="mx-auto h-4 w-4 text-slate-300" aria-label="ไม่ต้องมี" />
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  }),
                )}
              </tbody>
            ))}
          </table>
        </div>
      </details>
    </section>
  );
}
