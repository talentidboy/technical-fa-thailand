import { requireArea } from "@/lib/auth";
import Link from "next/link";
import { Download, Star } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ResultForm } from "@/components/ui/ResultForm";
import { invitePlayers } from "@/app/talent-id/manage/actions";
import { averageGrade } from "@/lib/talent-id/data";
import { GRADES, GRADE_TONE, be, bibText, fullName, posLabel, thDate } from "@/lib/talent-id/constants";
import { eventPath, hubEvent } from "@/lib/talent-id/event-hub";
import { SelectAll } from "@/components/talent-id/ClientBits";
import { Callout, Card, Empty, Field, Figures, T, tf } from "@/components/talent-id/TidUi";

// ผลคัดเลือก (ข้อมูลลับ): จัดอันดับจากเกรดเฉลี่ยของสเกาต์ทุกคน → จำนวนดาว → จำนวนเกรด A · อ่านบันทึกของสเกาต์ทุกคน
// ติ๊กแล้วเรียกตัวเข้าอีเวนต์อื่น (เช่น แคมป์) ได้ทันที · ดาวน์โหลด Excel
const RANK: Record<string, number> = { A: 4, B: 3, C: 2, D: 1 };

export default async function ResultsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ min?: string; star?: string }> }) {
  await requireArea("talent");
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const ev = await hubEvent(id);
  const min = sp.min && sp.min in RANK ? sp.min : "";
  const starOnly = sp.star === "1";
  const [entries, targets] = await Promise.all([
    prisma.talentEntry.findMany({
      where: { eventId: ev.id, evaluations: { some: {} } },
      include: { player: { omit: { extra: true } }, evaluations: { include: { scout: { select: { email: true, talentScout: { select: { name: true } } } } } } },
    }),
    prisma.talentEvent.findMany({
      where: { gender: ev.gender, id: { not: ev.id }, status: { not: "DONE" } },
      orderBy: [{ eventDate: "asc" }, { id: "desc" }],
      select: { id: true, name: true, eventDate: true },
    }),
  ]);

  const all = entries
    .map((e) => {
      const grades = e.evaluations.map((x) => x.grade);
      return { e, avg: averageGrade(grades), stars: e.evaluations.filter((x) => x.watch).length, count: (g: string) => grades.filter((x) => x === g).length };
    })
    .sort((a, b) => (RANK[b.avg ?? ""] ?? 0) - (RANK[a.avg ?? ""] ?? 0) || b.stars - a.stars || b.count("A") - a.count("A"))
    .map((r, i) => ({ ...r, rank: i + 1 }));
  const rows = all.filter((r) => (!min || (RANK[r.avg ?? ""] ?? 0) >= RANK[min]) && (!starOnly || r.stars > 0));
  const byAvg = (g: string) => all.filter((r) => r.avg === g).length;

  return (
    <>
      <Callout className="mb-6">ข้อมูลลับ — ใช้ภายในทีมงานเท่านั้น ไม่แสดงในหน้าของนักกีฬา · จัดอันดับจากเกรดเฉลี่ยของสเกาต์ทุกคน แล้วตามจำนวนดาว “น่าจับตามอง”</Callout>
      <Figures items={[...GRADES.map((g) => ({ label: `เกรดเฉลี่ย ${g}`, value: byAvg(g) })), { label: "ติดดาวอย่างน้อย 1 ดวง", value: all.filter((r) => r.stars > 0).length }]} />

      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <form className="flex flex-wrap items-end gap-3">
          <Field label="เกรดเฉลี่ยอย่างน้อย">
            <select name="min" defaultValue={min} className={`${T.input} w-36`}>
              <option value="">ทุกเกรด</option>
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </Field>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" name="star" value="1" defaultChecked={starOnly} className={T.check} /> เฉพาะคนที่ติดดาว
          </label>
          <button className={T.btn2}>กรอง</button>
        </form>
        <a href={`${eventPath(ev.id)}/export?only=eval`} className={T.btn2}>
          <Download className="h-4 w-4" /> ผลประเมิน (Excel)
        </a>
      </div>

      <Card className="mt-4">
        {rows.length ? (
          <ResultForm action={invitePlayers} successText="เรียกตัวแล้ว — ดูได้ในแท็บเรียกตัวของอีเวนต์นั้น">
            {/* เรียกตัวคนที่ติ๊กเข้าอีเวนต์อื่น */}
            <div className="-mx-5 -mt-5 mb-2 flex flex-wrap items-end gap-3 border-b border-tid-line-soft px-5 py-4">
              {targets.length ? (
                <>
                  <Field label="เรียกคนที่เลือกเข้าอีเวนต์" className="min-w-[min(100%,18rem)] flex-1">
                    <select name="eventId" className={T.input} required defaultValue="">
                      <option value="" disabled>
                        — เลือกอีเวนต์ (เช่น แคมป์) —
                      </option>
                      {targets.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} · {thDate(t.eventDate)}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <button className={T.btn}>เรียกตัวที่เลือก</button>
                </>
              ) : (
                <p className="text-sm text-tid-muted">
                  สร้างอีเวนต์แคมป์ก่อน แล้วกลับมาติ๊กเรียกตัวจากหน้านี้ได้ —{" "}
                  <Link href="/talent-id/manage/events/new" className="font-semibold text-tid-text underline decoration-tid-underline underline-offset-4">
                    สร้างอีเวนต์
                  </Link>
                </p>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse md:min-w-[860px]">
                <thead>
                  <tr>
                    <th className={`${T.th} w-10`}>
                      <SelectAll name="player" />
                    </th>
                    <th className={`${T.th} w-12 text-right`}>อันดับ</th>
                    <th className={T.th}>นักกีฬา</th>
                    <th className={`${T.th} ${T.wide}`}>ตำแหน่ง</th>
                    <th className={T.th}>เฉลี่ย</th>
                    <th className={`${T.th} ${T.wide}`}>A · B · C · D</th>
                    <th className={T.th}>ดาว</th>
                    <th className={`${T.th} ${T.wide}`}>บันทึกของสเกาต์</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ e, avg, stars, count, rank }) => {
                    const notes = e.evaluations.filter((x) => x.note);
                    return (
                      <tr key={e.id} className={`${T.tr} align-top`}>
                        <td className={T.td}>
                          <input type="checkbox" name="player" value={e.player.id} aria-label={`เลือก ${fullName(e.player)}`} className={T.check} />
                        </td>
                        <td className={`${T.td} ${tf} text-right text-lg font-bold`}>{rank}</td>
                        <td className={T.td}>
                          <Link href={`/talent-id/manage/players/${e.player.code}`} className={`${T.link} text-sm`}>
                            {fullName(e.player)}
                          </Link>
                          <span className="block text-xs text-tid-muted">
                            {e.bib ? `${bibText(e.bib)} · ` : ""}
                            {e.player.code} · เกิด {be(e.player.birthYear) ?? "—"}
                            {e.player.club ? ` · ${e.player.club}` : ""}
                          </span>
                          <span className={T.onPhone}>{posLabel(e.dayPosition ?? e.player.position)}</span>
                        </td>
                        <td className={`${T.td} ${T.wide}`}>{posLabel(e.dayPosition ?? e.player.position)}</td>
                        <td className={T.td}>{avg ? <span className={`${tf} inline-grid h-8 w-8 place-items-center rounded-md text-base font-bold ${GRADE_TONE[avg]}`}>{avg}</span> : "—"}</td>
                        <td className={`${T.td} ${T.wide} ${tf} text-tid-text-2`}>{GRADES.map((g) => count(g)).join(" · ")}</td>
                        <td className={T.td}>
                          {stars ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-tid-gold-ink">
                              <Star aria-hidden className="h-4 w-4 fill-current" /> {stars}
                            </span>
                          ) : (
                            <span className="text-tid-faint">—</span>
                          )}
                        </td>
                        <td className={`${T.td} ${T.wide} max-w-md`}>
                          {notes.length ? (
                            <ul className="space-y-1 text-xs leading-relaxed text-tid-text-2">
                              {notes.map((x) => (
                                <li key={x.id}>
                                  <b className="text-tid-text">{x.scout.talentScout?.name ?? x.scout.email}</b> {x.note}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <span className="text-xs text-tid-faint">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </ResultForm>
        ) : (
          <Empty>{all.length ? "ไม่มีนักกีฬาตามเงื่อนไขนี้" : "ยังไม่มีผลประเมิน — สเกาต์ประเมินได้ในแท็บประเมิน หรือในหน้าของสเกาต์"}</Empty>
        )}
      </Card>
    </>
  );
}
