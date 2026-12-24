import { requireArea } from "@/lib/auth";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ResultForm } from "@/components/ui/ResultForm";
import { ListSwitch } from "@/components/talent-id/EventTabs";
import { callUpFromEvents, invitePlayers, setEventStatus, updateEntries } from "@/app/talent-id/manage/actions";
import { GENDERS, GRADES, be, fullName, posLabel, resultVisible, thDate } from "@/lib/talent-id/constants";
import { hubEvent } from "@/lib/talent-id/event-hub";
import { Callout, Card, Empty, Field, Pill, T } from "@/components/talent-id/TidUi";

// เรียกตัว / คำเชิญ (CALL-UP & INVITATIONS): ติดตามการตอบรับ · ส่งคำเชิญอีกครั้ง · เรียกตัวจากฐานข้อมูล · เรียกจากผลคัดเลือก (เข้าแคมป์)
type Search = { find?: string };
const ANSWER: Record<string, [string, string]> = { SELECTED: ["รอตอบรับ", "gold"], CONFIRMED: ["ยืนยันสิทธิ์", "green"], DECLINED: ["สละสิทธิ์", "red"] };
const when = (d: Date | null) => (d ? d.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "2-digit" }) : "—");

export default async function InvitesPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  await requireArea("talent");
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const ev = await hubEvent(id);
  const find = (sp.find ?? "").trim();
  const [invites, candidates, sources] = await Promise.all([
    prisma.talentEntry.findMany({ where: { eventId: ev.id, status: { in: ["SELECTED", "CONFIRMED", "DECLINED"] } }, include: { player: { omit: { extra: true } } }, orderBy: [{ selectedAt: "desc" }, { id: "desc" }] }),
    find
      ? prisma.talentPlayer.findMany({
          where: {
            gender: ev.gender,
            entries: { none: { eventId: ev.id } },
            OR: [
              { firstName: { contains: find, mode: "insensitive" } },
              { lastName: { contains: find, mode: "insensitive" } },
              { code: { contains: find.toUpperCase() } },
              { club: { contains: find, mode: "insensitive" } },
              { school: { contains: find, mode: "insensitive" } },
            ],
          },
          take: 30,
          orderBy: { code: "asc" },
        })
      : Promise.resolve([]),
    prisma.talentEvent.findMany({
      where: { gender: ev.gender, id: { not: ev.id }, entries: { some: { evaluations: { some: {} } } } },
      orderBy: { eventDate: "desc" },
      take: 20,
      select: { id: true, name: true, code: true, eventDate: true },
    }),
  ]);
  const tally = (s: string) => invites.filter((e) => e.status === s).length;
  const hidden = !resultVisible(ev);

  return (
    <>
      <ListSwitch id={ev.id} waiting={tally("SELECTED")} />
      {hidden && (
        <Callout className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <span>{ev.regMode === "INVITE" ? "อีเวนต์ยังเป็นฉบับร่าง — นักกีฬาจะเห็นคำเชิญเมื่อเปลี่ยนสถานะออกจากเตรียมการ" : "นักกีฬายังไม่เห็นคำเชิญ — คำเชิญและผลจะแสดงในหน้าของนักกีฬาเมื่อเปลี่ยนสถานะเป็น “ประกาศผู้มีสิทธิ์”"}</span>
          <ResultForm action={setEventStatus} quiet>
            <input type="hidden" name="id" value={ev.id} />
            <input type="hidden" name="status" value={ev.regMode === "INVITE" ? "OPEN" : "ANNOUNCED"} />
            <button className={`${T.btn} min-h-9 text-xs`}>{ev.regMode === "INVITE" ? "เปิดอีเวนต์ให้นักกีฬาเห็น" : "ประกาศผู้มีสิทธิ์ตอนนี้"}</button>
          </ResultForm>
        </Callout>
      )}

      <Card
        title={`คำเชิญที่ส่งแล้ว (${invites.length})`}
        action={
          <span className="flex flex-wrap gap-1.5">
            <Pill tone="gold">รอตอบรับ {tally("SELECTED")}</Pill>
            <Pill tone="green">ยืนยัน {tally("CONFIRMED")}</Pill>
            <Pill tone="red">สละสิทธิ์ {tally("DECLINED")}</Pill>
          </span>
        }
      >
        {invites.length ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse md:min-w-[720px]">
              <thead>
                <tr>
                  <th className={T.th}>นักกีฬา</th>
                  <th className={`${T.th} ${T.wide}`}>Player ID</th>
                  <th className={`${T.th} ${T.wide}`}>วันที่ส่ง</th>
                  <th className={T.th}>การตอบรับ</th>
                  <th className={`${T.th} ${T.wide}`}>ตอบเมื่อ</th>
                  <th className={T.th}>การจัดการ</th>
                </tr>
              </thead>
              <tbody>
                {invites.map((e) => {
                  const [label, tone] = ANSWER[e.status];
                  const act = e.status === "DECLINED" ? ["SELECT", "ส่งอีกครั้ง"] : e.status === "SELECTED" ? ["CONFIRM", "ยืนยันแทนนักกีฬา"] : null;
                  return (
                    <tr key={e.id} className={T.tr}>
                      <td className={T.td}>
                        <Link href={`/talent-id/manage/players/${e.player.code}`} className={`${T.link} text-sm`}>
                          {fullName(e.player)}
                        </Link>
                        <small className="block text-tid-muted">{e.source === "INVITED" ? "เรียกตัว" : e.source === "WALKIN" ? "ลงทะเบียนหน้างาน" : "สมัครเอง · ได้สิทธิ์"}</small>
                      </td>
                      <td className={`${T.td} ${T.wide}`}>{e.player.code}</td>
                      <td className={`${T.td} ${T.wide}`}>{when(e.selectedAt)}</td>
                      <td className={T.td}>
                        <Pill tone={tone}>{label}</Pill>
                      </td>
                      <td className={`${T.td} ${T.wide}`}>{e.status === "SELECTED" ? "—" : when(e.respondedAt)}</td>
                      <td className={T.td}>
                        {act && (
                          <ResultForm action={updateEntries} quiet>
                            <input type="hidden" name="eventId" value={ev.id} />
                            <input type="hidden" name="entry" value={e.id} />
                            <button name="action" value={act[0]} className={`${T.btn2} min-h-8 px-3 text-xs`}>
                              {act[1]}
                            </button>
                          </ResultForm>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>ยังไม่มีคำเชิญ — ให้สิทธิ์จากรายชื่อทั้งหมด หรือเรียกตัวจากฐานข้อมูลด้านล่าง</Empty>
        )}
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card
          title="เรียกตัวจากฐานข้อมูลนักกีฬา"
          action={
            <Link
              href="/talent-id/manage/players/new"
              target="_blank"
              className="inline-flex min-h-10 items-center text-sm text-tid-muted underline decoration-tid-underline underline-offset-4 hover:text-tid-text"
            >
              เพิ่มนักกีฬาใหม่
            </Link>
          }
        >
          <p className="-mt-1.5 mb-3 text-xs text-tid-muted">ค้นหานักกีฬา{GENDERS[ev.gender as "M" | "F"]} แล้วติ๊กเลือก → ได้สิทธิ์ทันที นักกีฬายืนยัน/สละสิทธิ์ในหน้าของตัวเอง</p>
          <form className="flex gap-2">
            <input name="find" defaultValue={find} placeholder="ชื่อ / Player ID / สโมสร / โรงเรียน" className={T.input} />
            <button className={`${T.btn2} flex-none`}>ค้นหา</button>
          </form>
          {find && (
            <ResultForm action={invitePlayers} successText="เรียกตัวแล้ว" className="mt-3">
              <input type="hidden" name="eventId" value={ev.id} />
              {candidates.length ? (
                <>
                  <ul className="max-h-80 overflow-y-auto">
                    {candidates.map((p) => (
                      <li key={p.id} className="border-b border-tid-line last:border-0">
                        <label className="flex cursor-pointer items-center gap-3 py-2.5 text-sm">
                          <input type="checkbox" name="player" value={p.id} className={T.check} />
                          <span className="min-w-0 flex-1">
                            <b className="block">{fullName(p)}</b>
                            <span className="block text-xs text-tid-muted">
                              {p.code} · เกิด {be(p.birthYear) ?? "—"} · {posLabel(p.position)} · {p.club ?? "—"}
                            </span>
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>
                  <button className={`${T.btn} mt-3`}>เรียกตัวที่เลือก</button>
                </>
              ) : (
                <Empty>ไม่พบนักกีฬาที่ยังไม่อยู่ในอีเวนต์นี้</Empty>
              )}
            </ResultForm>
          )}
        </Card>
        <Card title="เรียกจากผลคัดเลือก (เข้าแคมป์)">
          <p className="-mt-1.5 mb-3 text-xs text-tid-muted">ดึงนักกีฬาที่สเกาต์ติดดาว “น่าจับตามอง” หรือได้เกรดตามที่กำหนด จากอีเวนต์ที่เลือก</p>
          {sources.length ? (
            <ResultForm action={callUpFromEvents} successText="เรียกตัวแล้ว" className="space-y-3">
              <input type="hidden" name="eventId" value={ev.id} />
              <div className="max-h-48 space-y-1.5 overflow-y-auto">
                {sources.map((s) => (
                  <label key={s.id} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="source" value={s.id} className={T.check} /> {s.name}
                    <span className="text-xs text-tid-muted">
                      {s.code} · {thDate(s.eventDate)}
                    </span>
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <Field label="เกรดอย่างน้อย">
                  <select name="minGrade" defaultValue="B" className={T.input}>
                    {GRADES.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </Field>
                <label className="flex items-center gap-2 pb-2.5 text-sm">
                  <input type="checkbox" name="watch" className={T.check} /> เฉพาะคนที่ติดดาว
                </label>
              </div>
              <button className={T.btn}>เรียกตัวตามเงื่อนไข</button>
            </ResultForm>
          ) : (
            <Empty>ยังไม่มีอีเวนต์ที่มีผลประเมิน</Empty>
          )}
        </Card>
      </div>
    </>
  );
}
