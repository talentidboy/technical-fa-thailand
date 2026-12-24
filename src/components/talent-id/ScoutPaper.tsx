import Image from "next/image";
import { Arimo, Noto_Sans_Thai } from "next/font/google";
import logo from "@/assets/talent-id/fifa-tds.png";
import pitch from "@/assets/talent-id/pitch.png";
import { GRADES, be, fullName, posGroup, posShort, teamColor, teamName } from "@/lib/talent-id/constants";
import { POTENTIAL } from "@/lib/talent-id/scout-sheet";

// ใบให้คะแนนสเกาต์แบบกระดาษ — วัดระยะจาก PDF ต้นฉบับของสมาคมฯ (หน้า A4 = 794 × 1123 หน่วย ตรงกับ px ของเว็บ)
// 1 ทีม = 1 หน้า · สีหัวตารางและช่องเบอร์ตามสีทีม · ใช้สีและฟอนต์ตามต้นฉบับ ไม่ใช้ชุดสีของเว็บ
const thai = Noto_Sans_Thai({ subsets: ["thai"], weight: ["400", "700"], preload: false });
const latin = Arimo({ subsets: ["latin"], weight: ["400", "700"], preload: false });

type Entry = {
  id: number;
  shirtNo: number | null;
  dayPosition: string | null;
  player: { firstName: string; lastName: string; school: string | null; club: string | null; position: string | null; birthYear: number | null };
};
const COLS = [
  ["เบอร์", 43],
  ["ชื่อ-นามสกุล", 230],
  ["โรงเรียน/สโมสร", 218],
  ["ตำแหน่ง", 81],
  ["ว/ด/ป", 89],
  ["เกรด", 64],
] as const;

export function ScoutPaper({ event, team, rows }: { event: { name: string; eventDate: Date | null; venue: string | null; ageGroup: string }; team: number | null; rows: Entry[] }) {
  const d = event.eventDate;
  const date = d ? `${d.getUTCDate()}.${d.getUTCMonth() + 1}.${d.getUTCFullYear()}` : "";
  const cell = "border border-black px-[3px] py-[2px] leading-[20px]";
  return (
    <section
      style={{ fontFamily: `${latin.style.fontFamily}, ${thai.style.fontFamily}, sans-serif` }}
      className="relative mx-auto flex h-[1122px] w-[794px] break-after-page flex-col overflow-hidden bg-white px-[28px] text-black shadow-xl [print-color-adjust:exact] last:break-after-auto print:shadow-none"
    >
      <Image src={logo} alt="FIFA Talent Development Scheme" unoptimized className="absolute left-[28px] top-[26px] h-auto w-[82px]" />
      <p className="mx-auto mt-[28px] max-w-[540px] text-center text-[25px] font-bold leading-[30px]">{event.name}</p>
      <p className="mx-auto mt-[3px] max-w-[560px] text-center text-[12.5px] font-bold leading-[18px]">{[date, event.venue].filter(Boolean).join(" ")}</p>
      <div className="absolute left-0 right-0 top-[98px] flex justify-between pl-[125px] pr-[71px] text-[13px] leading-[20px]">
        <b>{team ? `ทีม ${teamName(team)}` : "ยังไม่ได้จัดทีม"}</b>
        <span>ชื่อผู้ให้คะแนน..................................</span>
      </div>

      <div className="absolute inset-x-[28px] bottom-[28px] top-[123px] flex flex-col">
        <table className="w-[725px] flex-none table-fixed border-collapse text-[13px]">
          <colgroup>
            {COLS.map(([k, w]) => (
              <col key={k} style={{ width: w }} />
            ))}
          </colgroup>
          <thead>
            <tr style={{ backgroundColor: teamColor(team) }} className="h-[36px]">
              {COLS.map(([k]) => (
                <th key={k} className={`${cell} text-center font-bold`}>
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => {
              const p = e.player;
              const pos = e.dayPosition ?? p.position;
              return (
                <tr key={e.id} className="h-[26px]">
                  <td style={{ backgroundColor: teamColor(team) }} className={`${cell} text-center`}>
                    {e.shirtNo}
                  </td>
                  <td className={cell}>{fullName(p)}</td>
                  <td className={cell}>{[p.school, p.club].filter((v, i, a) => v && a.indexOf(v) === i).join(" / ")}</td>
                  <td className={`${cell} text-center ${posGroup(pos) === "GK" ? "bg-[#d9d9d9]" : ""}`}>{posShort(pos)}</td>
                  <td className={`${cell} whitespace-nowrap text-center`}>{p.birthYear ? `${p.birthYear} / ${be(p.birthYear)}` : ""}</td>
                  <td className={cell} />
                </tr>
              );
            })}
          </tbody>
        </table>
        {/* รายชื่อยาวกว่าปกติ → ผังสนามย่อลงให้ยังอยู่ในหน้าเดียว */}
        <div className="relative mx-auto mt-[50px] min-h-0 w-[702px] flex-[0_1_437px]">
          <Image src={pitch} alt="ผังตำแหน่งในสนาม" fill unoptimized className="object-contain object-top" />
        </div>
        <div className="mt-[12px] flex-none text-[10.5px] leading-[15px] text-[#666]">
          {GRADES.map((g) => (
            <p key={g}>
              {g} - {POTENTIAL[g].long(event.ageGroup)}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
