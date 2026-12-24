import { requireArea } from "@/lib/auth";
import Link from "next/link";
import { Printer, Shuffle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ResultForm } from "@/components/ui/ResultForm";
import { autoTeams, saveTeams } from "@/app/talent-id/manage/actions";
import { ON_LIST, POSITION_ORDER, POSITIONS, be, bibText, fullName, isPosition, posLabel, posLabels, teamColor, teamName } from "@/lib/talent-id/constants";
import { hubEvent } from "@/lib/talent-id/event-hub";
import { Card, Empty, EntryStatusPill, Field, T, tf } from "@/components/talent-id/TidUi";

// จัดทีมและพิมพ์ใบรายชื่อ (EVENT DAY PREPARATION): แบ่งทีมอัตโนมัติ (กระจายตำแหน่ง) · แก้ทีม/เบอร์/ตำแหน่งเอง · พิมพ์เอกสารวันงาน
export default async function TeamsPage({ params }: { params: Promise<{ id: string }> }) {
  await requireArea("talent");
  const ev = await hubEvent((await params).id);
  const print = `/talent-id/manage/events/${ev.id}/print`;
  const entries = await prisma.talentEntry.findMany({ where: { eventId: ev.id, status: { in: ON_LIST } }, include: { player: { omit: { extra: true } } }, orderBy: [{ team: "asc" }, { shirtNo: "asc" }, { id: "asc" }] });
  const teamCount = Math.max(ev.teamCount, ...entries.map((e) => e.team ?? 0));
  // สรุปแต่ละทีม: จำนวนคนต่อตำแหน่ง (ดูว่าทีมสมดุลไหม) · แถวสุดท้าย = ยังไม่มีทีม
  const teamRows = [...Array.from({ length: teamCount }, (_, k) => k + 1), 0]
    .map((t) => {
      const list = entries.filter((e) => (e.team ?? 0) === t);
      const at = (p: string) => list.filter((e) => (e.dayPosition ?? e.player.position) === p).length;
      return { t, total: list.length, pos: POSITION_ORDER.map(at), other: list.filter((e) => !isPosition(e.dayPosition ?? e.player.position)).length, noShirt: list.filter((e) => e.shirtNo == null).length };
    })
    .filter((r) => r.t || r.total);

  return (
    <>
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
            <Link href={`${print}?doc=sheets`} target="_blank" className={T.btn2}>
              <Printer className="h-4 w-4" /> ใบรายชื่อแต่ละทีม
            </Link>
            <Link href={`${print}?doc=slips`} target="_blank" className={T.btn2}>
              <Printer className="h-4 w-4" /> ใบแจ้งทีม/เบอร์รายคน
            </Link>
            <Link href={`${print}?doc=scout`} target="_blank" className={T.btn2}>
              <Printer className="h-4 w-4" /> ใบให้คะแนนสเกาต์
            </Link>
          </div>
        </div>
        <p className="mt-3 max-w-4xl text-sm leading-relaxed text-tid-muted">
          กดแบ่งทีมอัตโนมัติก่อน ระบบใส่ทีม เบอร์ และตำแหน่งให้ทุกคน แล้วค่อยแก้รายคนในตาราง · เลข 3 หลัก = ลำดับทีม + เบอร์ (ทีม C เบอร์ 7 → 307)
        </p>
      </div>

      {entries.length > 0 && (
        <Card title="สรุปแต่ละทีม" className="mt-6">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse">
              <thead>
                <tr>
                  <th className={T.th}>ทีม</th>
                  {POSITION_ORDER.map((p) => (
                    <th key={p} title={POSITIONS[p]} className={`${T.th} text-right`}>
                      {p}
                    </th>
                  ))}
                  <th className={`${T.th} text-right`}>ไม่ระบุ</th>
                  <th className={`${T.th} text-right`}>รวม</th>
                  <th className={`${T.th} text-right`}>ยังไม่มีเบอร์</th>
                </tr>
              </thead>
              <tbody>
                {teamRows.map((r) => (
                  <tr key={r.t} className="[&:last-child>td]:border-0">
                    <td className={`${T.td} font-semibold`}>{r.t ? <span aria-hidden style={{ backgroundColor: teamColor(r.t) }} className="mr-2 inline-block h-4 w-4 rounded align-[-2px]" /> : null}{r.t ? `ทีม ${teamName(r.t)}` : "ยังไม่มีทีม"}</td>
                    {r.pos.map((n, k) => (
                      <td key={k} className={`${T.td} ${tf} text-right ${r.t && POSITION_ORDER[k] === "GK" && n === 0 ? "font-bold text-tid-red" : ""}`}>
                        {n}
                      </td>
                    ))}
                    <td className={`${T.td} ${tf} text-right text-tid-muted`}>{r.other}</td>
                    <td className={`${T.td} ${tf} text-right font-bold`}>{r.total}</td>
                    <td className={`${T.td} ${tf} text-right ${r.noShirt ? "font-bold text-tid-gold-ink" : "text-tid-muted"}`}>{r.noShirt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-tid-dim">ตัวแดง = ทีมที่ยังไม่มีผู้รักษาประตู</p>
        </Card>
      )}

      <Card title={`รายชื่อจัดทีม (${entries.length} คน)`} action={<span className="text-sm text-tid-dim">แก้ทีม / เบอร์ / ตำแหน่งได้ในตาราง</span>} className="mt-6">
        {entries.length ? (
          <ResultForm action={saveTeams} successText="บันทึกการจัดทีมแล้ว">
            <input type="hidden" name="eventId" value={ev.id} />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse">
                <thead>
                  <tr>
                    <th className={T.th}>เลข 3 หลัก</th>
                    <th className={T.th}>นักกีฬา</th>
                    <th className={`${T.th} ${T.wide}`}>Player ID</th>
                    <th className={T.th}>ทีม</th>
                    <th className={T.th}>เบอร์เสื้อ</th>
                    <th className={T.th}>ตำแหน่ง</th>
                    <th className={`${T.th} ${T.wide}`}>ปีเกิด</th>
                    <th className={`${T.th} ${T.wide}`}>สถานะ</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((e) => (
                    <tr key={e.id} className={T.tr}>
                      <td className={`${T.td} ${tf} text-lg font-bold text-tid-gold-ink`}>
                        <input type="hidden" name="entry" value={e.id} />
                        {bibText(e.bib)}
                      </td>
                      <td className={T.td}>
                        <b className="text-sm">{fullName(e.player)}</b>
                        <small className="block text-tid-muted">
                          {posLabel(e.player.position)}
                          {e.player.position2 && ` · รอง ${posLabels(e.player.position2)}`}
                        </small>
                      </td>
                      <td className={`${T.td} ${T.wide}`}>{e.player.code}</td>
                      <td className={T.td}>
                        <select name={`team_${e.id}`} defaultValue={e.team ?? ""} aria-label={`ทีมของ ${fullName(e.player)}`} className={`${T.input} w-24 py-2`}>
                          <option value="">—</option>
                          {Array.from({ length: teamCount }, (_, k) => (
                            <option key={k + 1} value={k + 1}>
                              ทีม {teamName(k + 1)}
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
                        <select name={`pos_${e.id}`} defaultValue={[e.dayPosition, e.player.position].find(isPosition) ?? ""} aria-label={`ตำแหน่งของ ${fullName(e.player)}`} className={`${T.input} w-44 py-2`}>
                          <option value="">—</option>
                          {POSITION_ORDER.map((k) => (
                            <option key={k} value={k}>
                              {k} {posLabel(k)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className={`${T.td} ${T.wide}`}>{be(e.player.birthYear) ?? "—"}</td>
                      <td className={`${T.td} ${T.wide}`}>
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
          <Empty>ยังไม่มีรายชื่อในอีเวนต์นี้ — เพิ่มจากแท็บรายชื่อ</Empty>
        )}
      </Card>
    </>
  );
}
