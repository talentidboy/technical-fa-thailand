import Image from "next/image";
import Link from "next/link";
import { Activity, ArrowRight, Brain, NotebookPen, QrCode } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { playerQrSvg, requirePlayer } from "@/lib/talent-id/data";
import { QrButton } from "@/components/talent-id/QrDialog";
import { applyToEvent, respondEntry, withdrawApplication } from "@/app/talent-id/account-actions";
import { ResultForm } from "@/components/ui/ResultForm";
import { GENDERS, PLAYER_QR_NOTE, be, bibText, fullName, kindLabel, playerStatus, posLabel, resultVisible, sessionLabel, teamName, thDate } from "@/lib/talent-id/constants";
import { EventCard } from "@/components/talent-id/EventCard";
import { IDP_STATUS, currentSeason, isIdpStatus } from "@/lib/talent-id/idp";
import { Callout, Card, Empty, EntryStatusPill, T, tf } from "@/components/talent-id/TidUi";

export const metadata = { title: "หน้าของนักกีฬา — Talent ID" };

// หน้าของนักกีฬา: บัตร Player ID + QR · อีเวนต์ของฉัน (ยืนยัน/สละสิทธิ์ ทีม เบอร์) · สมัครได้ตอนนี้ · สมัครไว้แล้ว · IDP — ส่วนที่ไม่มีข้อมูลไม่แสดง
export default async function PlayerHome({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const { user, player } = await requirePlayer();
  const welcome = (await searchParams).welcome === "1";
  if (!player) return <Empty>ไม่พบโปรไฟล์นักกีฬาของบัญชี {user.email} — ติดต่อสมาคมฯ</Empty>;
  const season = currentSeason();
  const [entries, open, qr, idp, physical, mental] = await Promise.all([
    prisma.talentEntry.findMany({
      where: { playerId: player.id },
      include: { event: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.talentEvent.findMany({
      where: {
        status: "OPEN",
        regMode: "APPLY",
        gender: player.gender,
        entries: { none: { playerId: player.id } },
        AND: [
          {
            OR: [{ birthYearFrom: null }, { birthYearFrom: { lte: player.birthYear ?? 0 } }],
          },
          {
            OR: [{ birthYearTo: null }, { birthYearTo: { gte: player.birthYear ?? 9999 } }],
          },
        ],
      },
      orderBy: { eventDate: "asc" },
    }),
    playerQrSvg(player.qrToken),
    prisma.talentIdp.findUnique({
      where: { playerId_season: { playerId: player.id, season } },
      select: { status: true },
    }),
    prisma.talentPhysicalTest.findFirst({ where: { playerId: player.id }, orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
    prisma.talentMentalTest.findFirst({ where: { playerId: player.id }, orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
  ]);
  // แสดงตามกติกาการมองเห็น (ยังไม่ประกาศ = เห็นเป็นสมัครแล้ว · เรียกตัวในอีเวนต์ฉบับร่าง = ยังไม่แสดง)
  const mine = entries.flatMap((e) => {
    const status = playerStatus(e, e.event);
    return status ? [{ ...e, status, shown: resultVisible(e.event) }] : [];
  });
  const invites = mine.filter((e) => ["SELECTED", "CONFIRMED", "DECLINED"].includes(e.status));
  const applications = mine.filter((e) => ["APPLIED", "REJECTED"].includes(e.status));
  const pending = invites.filter((e) => e.status === "SELECTED").length;
  // wide = ปุ่มเต็มความกว้างบนโทรศัพท์ (ปุ่มตอบรับหลัก)
  const answer = (entryId: number, value: "CONFIRMED" | "DECLINED", label: string, cls: string, wide = false) => (
    <ResultForm action={respondEntry} quiet className={wide ? "flex-1 sm:flex-none" : ""}>
      <input type="hidden" name="entryId" value={entryId} />
      <button name="answer" value={value} className={`${cls} ${wide ? "w-full" : ""}`}>
        {label}
      </button>
    </ResultForm>
  );

  return (
    <>
      {/* บัตร Player ID */}
      <section className="flex flex-wrap items-center gap-5 rounded-xl border border-tid-line bg-tid-card p-5">
        <div className="relative grid h-24 w-20 flex-none place-items-center overflow-hidden rounded-lg bg-tid-raised text-3xl font-bold text-tid-dim">
          {player.photoUrl ? <Image src={player.photoUrl} alt="" fill sizes="80px" className="object-cover" /> : player.firstName.slice(0, 1)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-tid-muted">
            Player ID <b className={`${tf} text-tid-gold-ink`}>{player.code}</b>
          </p>
          <h2 className="mt-1 text-2xl font-bold leading-tight">{fullName(player)}</h2>
          <p className="mt-1 text-sm text-tid-muted">
            {GENDERS[player.gender as "M" | "F"]} · รุ่นปีเกิด {be(player.birthYear) ?? "—"} · {posLabel(player.position)}
            {player.club ? ` · ${player.club}` : ""}
          </p>
          {!player.photoUrl && (
            <Link href="/talent-id/me/profile" className="mt-1.5 inline-block text-sm font-semibold text-tid-gold-ink underline-offset-4 hover:underline">
              ใส่รูปของคุณ
            </Link>
          )}
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
          <QrButton svg={qr} title="QR ประจำตัว" code={player.code} note={PLAYER_QR_NOTE} className={T.btn}>
            <QrCode className="h-4 w-4" /> QR ประจำตัว
          </QrButton>
          <Link href="/talent-id/me/profile" className={T.btn2}>
            ดูโปรไฟล์
          </Link>
        </div>
      </section>

      {welcome && (
        <Callout className="mt-6 leading-relaxed">
          <b>สมัครเรียบร้อย ได้ Player ID {player.code}</b> — ครั้งต่อไปเข้าสู่ระบบด้วยเลขบัตรประชาชน รหัสผ่านคือวันเกิด (วัน เดือน ปี ค.ศ. ติดกัน เช่น 06062010)
        </Callout>
      )}

      {invites.length > 0 && (
        <Card title={pending ? "คุณได้รับสิทธิ์ — กดยืนยันก่อนไปวันงาน" : "อีเวนต์ของฉัน"} className="mt-6">
          <ul>
            {invites.map((e) => {
              const done = e.event.status === "DONE";
              return (
                <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-tid-line-soft py-3.5 last:border-0">
                  <div className="min-w-0">
                    <Link href={`/talent-id/me/events/${e.event.code}`} className="font-bold hover:text-tid-gold-ink">
                      {e.event.name}
                    </Link>
                    <p className="mt-0.5 text-sm text-tid-muted">
                      {kindLabel(e.event.kind)} · {e.event.ageGroup} ·{" "}
                      {thDate(e.event.eventDate, {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}{" "}
                      · {sessionLabel(e.event.session)}
                      {e.event.venue ? ` · ${e.event.venue}` : ""}
                    </p>
                    {e.shown && e.team && e.status !== "DECLINED" && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {[
                          ["ทีม", teamName(e.team)],
                          ["เบอร์เสื้อ", String(e.shirtNo ?? "—")],
                          ["เลข 3 หลัก", bibText(e.bib)],
                          ["ตำแหน่ง", posLabel(e.dayPosition ?? player.position)],
                        ].map(([k, v], i) => (
                          <span key={k} className="rounded-lg border border-tid-line px-3 py-1.5">
                            <small className="block text-xs text-tid-muted">{k}</small>
                            <b className={`${tf} ${i < 2 ? "text-tid-gold-ink" : ""}`}>{v}</b>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  {e.status === "SELECTED" && !done ? (
                    <div className="flex w-full gap-2 sm:w-auto">
                      {answer(e.id, "CONFIRMED", "ยืนยันสิทธิ์", T.btn, true)}
                      {answer(e.id, "DECLINED", "สละสิทธิ์", T.btnDanger, true)}
                    </div>
                  ) : (
                    <div className="flex flex-col items-end gap-1.5">
                      <EntryStatusPill status={e.status} />
                      {!done && e.status === "CONFIRMED" && answer(e.id, "DECLINED", "เปลี่ยนเป็นสละสิทธิ์", "text-sm text-tid-muted underline-offset-4 hover:text-tid-red hover:underline")}
                      {!done && e.status === "DECLINED" && answer(e.id, "CONFIRMED", "กลับมายืนยันสิทธิ์", "text-sm text-tid-gold-ink underline-offset-4 hover:underline")}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {open.length > 0 && (
        <Card title="สมัครได้ตอนนี้" className="mt-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {open.map((ev) => (
              <EventCard
                key={ev.id}
                ev={ev}
                href={`/talent-id/me/events/${ev.code}`}
                footer={
                  <ResultForm action={applyToEvent} quiet>
                    <input type="hidden" name="code" value={ev.code} />
                    <button className={`${T.btn} w-full`}>สมัครเข้าร่วม</button>
                  </ResultForm>
                }
              />
            ))}
          </div>
        </Card>
      )}

      {applications.length > 0 && (
        <Card title="สมัครไว้แล้ว" className="mt-6">
          <ul>
            {applications.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-tid-line-soft py-3.5 last:border-0">
                <div className="min-w-0">
                  <Link href={`/talent-id/me/events/${e.event.code}`} className="font-bold hover:text-tid-gold-ink">
                    {e.event.name}
                  </Link>
                  <p className="mt-0.5 text-sm text-tid-muted">
                    {e.event.ageGroup} · {thDate(e.event.eventDate)} · {e.status === "APPLIED" ? "รอประกาศรายชื่อผู้มีสิทธิ์" : "ไม่ผ่านการคัดรายชื่อ"}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <EntryStatusPill status={e.status} />
                  {e.status === "APPLIED" && e.event.status !== "DONE" && (
                    <ResultForm action={withdrawApplication} quiet>
                      <input type="hidden" name="entryId" value={e.id} />
                      <button className="text-sm text-tid-muted underline-offset-4 hover:text-tid-red hover:underline">ยกเลิกการสมัคร</button>
                    </ResultForm>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {!invites.length && !open.length && !applications.length && (
        <p className="mt-6 rounded-xl border border-tid-line bg-tid-card px-5 py-6 text-sm leading-relaxed text-tid-muted">ตอนนี้ยังไม่มีอีเวนต์สำหรับรุ่นของคุณ เมื่อเปิดรับสมัครหรือมีการเรียกตัว จะขึ้นที่หน้านี้</p>
      )}

      {/* เครื่องมือ */}
      <section className="mt-6 overflow-hidden rounded-xl border border-tid-line bg-tid-card">
        <h3 className="px-5 pb-1 pt-5 text-base font-semibold">เครื่องมือ</h3>
        {[
          {
            href: "/talent-id/me/physical",
            icon: Activity,
            title: "ทดสอบสมรรถภาพร่างกาย",
            note: physical ? `ทดสอบล่าสุด ${thDate(physical.createdAt)}` : "ใส่ BMI และผลเทส ดูว่าอยู่ระดับไหน พร้อมคำแนะนำ",
          },
          { href: "/talent-id/me/mental", icon: Brain, title: "แบบทดสอบความกดดัน", note: mental ? `ทำล่าสุด ${thDate(mental.createdAt)}` : "28 ข้อ ประมาณ 5 นาที ดูว่ารับมือความกดดันได้แค่ไหน" },
          {
            href: "/talent-id/me/idp",
            icon: NotebookPen,
            title: `IDP แผนพัฒนาตัวเอง ปี ${season}`,
            note: idp && isIdpStatus(idp.status) ? IDP_STATUS[idp.status].label : "ยังไม่เริ่ม — เล่าเรื่องตัวเอง ตั้งเป้าหมาย ประเมินตนเอง แล้วส่งให้โค้ช",
          },
        ].map((t) => (
          <Link key={t.href} href={t.href} className="flex items-center gap-4 border-b border-tid-line-soft px-5 py-4 transition-colors last:border-0 hover:bg-tid-hover">
            <t.icon aria-hidden className="h-6 w-6 flex-none text-tid-gold-ink" />
            <span className="min-w-0 flex-1">
              <b className="block">{t.title}</b>
              <span className="text-sm text-tid-muted">{t.note}</span>
            </span>
            <ArrowRight aria-hidden className="h-5 w-5 flex-none text-tid-muted" />
          </Link>
        ))}
      </section>
    </>
  );
}
