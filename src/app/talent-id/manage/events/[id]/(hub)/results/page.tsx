import { requireArea } from "@/lib/auth";
import Image from "next/image";
import Link from "next/link";
import { Download, Star } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ResultForm } from "@/components/ui/ResultForm";
import { invitePlayers } from "@/app/talent-id/manage/actions";
import { averageGrade } from "@/lib/talent-id/data";
import { averagePerf, readSheet } from "@/lib/talent-id/scout-sheet";
import { SheetSummary } from "@/components/talent-id/SheetSummary";
import { GRADES, GRADE_TONE, be, fullName, posLabel, teamName, thDate } from "@/lib/talent-id/constants";
import { eventPath, hubEvent } from "@/lib/talent-id/event-hub";
import { SelectAll } from "@/components/talent-id/ClientBits";
import { Card, Empty, Field, T, tf } from "@/components/talent-id/TidUi";

// ผลคัดเลือก (ข้อมูลลับ): จัดอันดับจากศักยภาพเฉลี่ย → ฟอร์มเฉลี่ย → จำนวนดาว · กดอ่านใบประเมินของสเกาต์ทุกคน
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
      include: {
        player: { omit: { extra: true } },
        evaluations: {
          include: {
            scout: {
              select: { email: true, talentScout: { select: { name: true } } },
            },
          },
        },
      },
    }),
    prisma.talentEvent.findMany({
      where: { gender: ev.gender, id: { not: ev.id }, status: { not: "DONE" } },
      orderBy: [{ eventDate: "asc" }, { id: "desc" }],
      select: { id: true, name: true, eventDate: true },
    }),
  ]);

  const all = entries
    .map((e) => {
      const sheets = e.evaluations.map((x) => ({
        sheet: readSheet(x),
        by: x.scout.talentScout?.name ?? x.scout.email,
      }));
      return {
        e,
        sheets,
        avg: averageGrade(sheets.map((x) => x.sheet.grade)),
        perf: averagePerf(sheets.map((x) => x.sheet)),
        stars: sheets.filter((x) => x.sheet.watch).length,
      };
    })
    .sort((a, b) => (RANK[b.avg ?? ""] ?? 0) - (RANK[a.avg ?? ""] ?? 0) || (b.perf ?? 0) - (a.perf ?? 0) || b.stars - a.stars)
    .map((r, i) => ({ ...r, rank: i + 1 }));
  const rows = all.filter((r) => (!min || (RANK[r.avg ?? ""] ?? 0) >= RANK[min]) && (!starOnly || r.stars > 0));
  const byAvg = (g: string) => all.filter((r) => r.avg === g).length;

  return (
    <>
      <p className="mb-4 text-sm text-tid-muted">
        เรียงจากศักยภาพเฉลี่ย แล้วฟอร์มเฉลี่ย · ข้อมูลลับ นักกีฬาไม่เห็น
        {all.length > 0 && ` · ${GRADES.map((g) => `${g} ${byAvg(g)} คน`).join(" · ")}`}
      </p>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <form className="flex flex-wrap items-end gap-3">
          <Field label="ศักยภาพอย่างน้อย">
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
          <ResultForm action={invitePlayers} successText="เรียกตัวแล้ว — ดูได้ในแท็บรายชื่อของอีเวนต์นั้น">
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
            <label className="flex min-h-11 items-center gap-3 px-1 text-sm text-tid-muted">
              <SelectAll name="player" /> เลือกทั้งหมด {rows.length} คน
            </label>
            <ul>
              {rows.map(({ e, sheets, avg, perf, stars, rank }) => (
                <li key={e.id} className="flex items-start gap-3 border-t border-tid-line-soft px-1 py-4">
                  <input type="checkbox" name="player" value={e.player.id} aria-label={`เลือก ${fullName(e.player)}`} className={`${T.check} mt-6 flex-none`} />
                  <span className="relative block h-[4.5rem] w-[3.6rem] flex-none overflow-hidden rounded-lg bg-tid-raised">
                    {e.player.photoUrl && <Image src={e.player.photoUrl} alt="" fill sizes="58px" className="object-cover object-top" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
                      <div className="min-w-0">
                        <p>
                          <span className={`${tf} mr-2 text-tid-muted`}>{rank}.</span>
                          <Link href={`/talent-id/manage/players/${e.player.code}`} className={T.link}>
                            {fullName(e.player)}
                          </Link>
                        </p>
                        <p className="mt-0.5 text-sm text-tid-muted">
                          {[
                            e.team && `ทีม ${teamName(e.team)} เบอร์ ${e.shirtNo ?? "—"}`,
                            posLabel(e.dayPosition ?? e.player.position),
                            e.player.birthYear && `เกิด ${be(e.player.birthYear)}`,
                            e.player.club,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <p className="flex items-center gap-4 text-sm">
                        <span className="inline-flex items-center gap-2 text-tid-muted">
                          ศักยภาพ {avg ? <span className={`${tf} grid h-8 w-8 place-items-center rounded-md text-base font-bold ${GRADE_TONE[avg]}`}>{avg}</span> : "—"}
                        </span>
                        <span className="text-tid-muted">
                          ฟอร์ม <b className={`${tf} text-lg text-tid-text`}>{perf ?? "—"}</b>
                        </span>
                        {stars > 0 && (
                          <span className="inline-flex items-center gap-1 font-semibold text-tid-gold-ink">
                            <Star aria-label="ติดดาว" className="h-4 w-4 fill-current" /> {stars}
                          </span>
                        )}
                      </p>
                    </div>
                    <details className="mt-1">
                      <summary className="inline-flex min-h-10 cursor-pointer items-center text-sm text-tid-muted underline decoration-tid-underline underline-offset-4 hover:text-tid-text">
                        อ่านใบประเมิน {sheets.length} ใบ
                      </summary>
                      <div className="mt-1 space-y-4">
                        {sheets.map((x) => (
                          <SheetSummary key={x.by} sheet={x.sheet} by={x.by} />
                        ))}
                      </div>
                    </details>
                  </div>
                </li>
              ))}
            </ul>
          </ResultForm>
        ) : (
          <Empty>{all.length ? "ไม่มีนักกีฬาตามเงื่อนไขนี้" : "ยังไม่มีผลประเมิน — สเกาต์ประเมินได้ในแท็บประเมิน"}</Empty>
        )}
      </Card>
    </>
  );
}
