import Link from "next/link";
import { Printer, Shuffle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ResultForm } from "@/components/ui/ResultForm";
import { autoTeams, saveTeams } from "@/app/talent-id/manage/actions";
import { ON_LIST, POSITIONS, be, bibText, fullName, posLabel } from "@/lib/talent-id/constants";
import { EventBar, NoEvent, workspaceEvent } from "@/components/talent-id/Workspace";
import { Card, Empty, EntryStatusPill, Field, PageHead, T, tf } from "@/components/talent-id/TidUi";

// จัดทีมและพิมพ์ใบรายชื่อ (EVENT DAY PREPARATION): แบ่งทีมอัตโนมัติ (กระจายตำแหน่ง) · แก้ทีม/เบอร์/ตำแหน่งเอง · พิมพ์เอกสารวันงาน
export default async function TeamsPage({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  const { ev, options } = await workspaceEvent((await searchParams).event);
  const print = ev ? `/talent-id/manage/events/${ev.id}/print` : "";
  const head = (
    <PageHead
      title="จัดทีมและพิมพ์ใบรายชื่อ"
      desc="กำหนดจำนวนทีม จัดผู้เล่น ใส่เบอร์เสื้อและตำแหน่ง แล้วพิมพ์ได้ทันที"
      action={
        ev && (
          <Link href={`${print}?doc=sheets`} target="_blank" className={T.btn}>
            <Printer className="h-4 w-4" /> พิมพ์ใบรายชื่อ
          </Link>
        )
      }
    />
  );
  if (!ev)
    return (
      <>
        {head}
        <NoEvent />
      </>
    );

  const entries = await prisma.talentEntry.findMany({ where: { eventId: ev.id, status: { in: ON_LIST } }, include: { player: true }, orderBy: [{ team: "asc" }, { shirtNo: "asc" }, { id: "asc" }] });
  const teamCount = Math.max(ev.teamCount, ...entries.map((e) => e.team ?? 0));

  return (
    <>
      {head}
      <EventBar ev={ev} options={options} />
      <div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <ResultForm action={autoTeams} successText="แบ่งทีมแล้ว" className="flex flex-wrap items-end gap-2.5">
            <input type="hidden" name="eventId" value={ev.id} />
            <Field label="จำนวนทีม (1–9)">
              <input name="teamCount" type="number" min={1} max={9} defaultValue={ev.teamCount} className={`${T.input} w-28`} />
            </Field>
            <button className={T.btn}>
              <Shuffle className="h-4 w-4" /> แบ่งทีมอัตโนมัติ
            </button>
          </ResultForm>
          <div className="flex flex-wrap gap-2">
            <Link href={`${print}?doc=slips`} target="_blank" className={T.btn2}>
              <Printer className="h-4 w-4" /> ใบแจ้งทีม/เบอร์รายคน
            </Link>
            <Link href={`${print}?doc=scout`} target="_blank" className={T.btn2}>
              <Printer className="h-4 w-4" /> ใบให้คะแนนสเกาต์
            </Link>
          </div>
        </div>
        <p className="mt-3 max-w-4xl text-sm leading-relaxed text-[#8b9499]">
          รวมทุกคนในรายชื่อ (ยกเว้นไม่ผ่าน/สละสิทธิ์) ไม่ต้องรอให้สิทธิ์ก่อน · แบ่งอัตโนมัติกระจายตำแหน่งให้ทุกทีมใกล้เคียงกัน แล้วแก้ทีม/เบอร์/ตำแหน่งเองได้ · เลข 3 หลัก = ทีม × 100 + เบอร์ (ทีม 3 เบอร์ 7 → 307)
        </p>
      </div>

      <Card title={`รายชื่อจัดทีม (${entries.length} คน)`} action={<span className="text-sm text-[#8b9499]">แก้ทีม / เบอร์ / ตำแหน่งได้ในตาราง</span>} className="mt-6">
        {entries.length ? (
          <ResultForm action={saveTeams} successText="บันทึกการจัดทีมแล้ว">
            <input type="hidden" name="eventId" value={ev.id} />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse">
                <thead>
                  <tr>
                    <th className={T.th}>เลข 3 หลัก</th>
                    <th className={T.th}>นักกีฬา</th>
                    <th className={T.th}>Player ID</th>
                    <th className={T.th}>ทีม</th>
                    <th className={T.th}>เบอร์เสื้อ</th>
                    <th className={T.th}>ตำแหน่ง</th>
                    <th className={T.th}>ปีเกิด</th>
                    <th className={T.th}>สถานะ</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((e) => (
                    <tr key={e.id} className={T.tr}>
                      <td className={`${T.td} ${tf} text-lg font-bold text-[#f2c62e]`}>
                        <input type="hidden" name="entry" value={e.id} />
                        {bibText(e.bib)}
                      </td>
                      <td className={T.td}>
                        <b className="text-sm">{fullName(e.player)}</b>
                        <small className="block text-[#9aa2a7]">ตำแหน่งหลัก {posLabel(e.player.position)}</small>
                      </td>
                      <td className={T.td}>{e.player.code}</td>
                      <td className={T.td}>
                        <select name={`team_${e.id}`} defaultValue={e.team ?? ""} aria-label={`ทีมของ ${fullName(e.player)}`} className={`${T.input} w-24 py-2`}>
                          <option value="">—</option>
                          {Array.from({ length: teamCount }, (_, k) => (
                            <option key={k + 1} value={k + 1}>
                              ทีม {k + 1}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className={T.td}>
                        <input
                          name={`shirt_${e.id}`}
                          type="number"
                          min={1}
                          max={99}
                          defaultValue={e.shirtNo ?? ""}
                          aria-label={`เบอร์เสื้อของ ${fullName(e.player)}`}
                          className={`${T.input} w-[75px] py-2`}
                        />
                      </td>
                      <td className={T.td}>
                        <select name={`pos_${e.id}`} defaultValue={e.dayPosition ?? e.player.position ?? ""} aria-label={`ตำแหน่งของ ${fullName(e.player)}`} className={`${T.input} w-36 py-2`}>
                          <option value="">—</option>
                          {Object.entries(POSITIONS).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className={T.td}>{be(e.player.birthYear) ?? "—"}</td>
                      <td className={T.td}>
                        <EntryStatusPill status={e.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button className={`${T.btn2} mt-3`}>บันทึกการจัดทีม</button>
          </ResultForm>
        ) : (
          <Empty>ยังไม่มีรายชื่อในอีเวนต์นี้ — เพิ่ม/เรียกตัวในหน้าผู้สมัครหรือเรียกตัว / คำเชิญ</Empty>
        )}
      </Card>
    </>
  );
}
