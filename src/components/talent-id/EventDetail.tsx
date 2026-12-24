import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getPlayerUser } from "@/lib/talent-id/data";
import { applyToEvent } from "@/app/talent-id/account-actions";
import { ResultForm } from "@/components/ui/ResultForm";
import { ACTIVE_ENTRY, GENDERS, be, bibText, kindLabel, fullName, playerStatus, resultVisible, sessionLabel, teamName, thDate } from "@/lib/talent-id/constants";
import { EntryStatusPill, EventStatusPill, T, tf } from "@/components/talent-id/TidUi";

// รายละเอียดอีเวนต์: ข้อมูล · สมัคร / สถานะของฉัน · ประกาศรายชื่อผู้มีสิทธิ์แยกตามทีม (ชื่อ-นามสกุล · เบอร์)
// ใช้สองที่: หน้าสาธารณะ /talent-id/events/[code] และในหน้าของนักกีฬา /talent-id/me/events/[code] (portal = ไม่ต้องเว้นขอบเอง ปุ่มย้อนกลับไปรายการอีเวนต์ในหน้าของนักกีฬา)
export async function EventDetail({ code, portal = false }: { code: string; portal?: boolean }) {
  const ev = await prisma.talentEvent.findUnique({ where: { code } });
  if (!ev || ev.status === "DRAFT") notFound();
  const me = await getPlayerUser();
  const raw = me?.player ? await prisma.talentEntry.findUnique({ where: { eventId_playerId: { eventId: ev.id, playerId: me.player.id } } }) : null;
  const myStatus = raw ? playerStatus(raw, ev) : null;
  const mine = raw && myStatus ? { ...raw, status: myStatus, team: resultVisible(ev) ? raw.team : null } : null;
  const listed = ["ANNOUNCED", "DONE"].includes(ev.status)
    ? await prisma.talentEntry.findMany({
        where: { eventId: ev.id, status: { in: [...ACTIVE_ENTRY] } },
        include: { player: { select: { code: true, firstName: true, lastName: true } } },
        orderBy: [{ team: "asc" }, { shirtNo: "asc" }, { id: "asc" }],
      })
    : [];
  const canApply = ev.status === "OPEN" && ev.regMode === "APPLY" && (!ev.regCloseAt || ev.regCloseAt > new Date());
  const eligible =
    me?.player && me.player.gender === ev.gender && (!ev.birthYearFrom || (me.player.birthYear ?? 0) >= ev.birthYearFrom) && (!ev.birthYearTo || (me.player.birthYear ?? 9999) <= ev.birthYearTo);
  const teams = [...new Set(listed.map((e) => e.team))];
  const facts = [
    ["วันคัดเลือก", thDate(ev.eventDate, { weekday: "long", day: "numeric", month: "long", year: "numeric" })],
    ["รอบ", sessionLabel(ev.session)],
    ["สนาม", ev.venue ?? "แจ้งภายหลัง"],
    ["ปีเกิด", ev.birthYearFrom ? `พ.ศ. ${be(ev.birthYearFrom)}${ev.birthYearTo && ev.birthYearTo !== ev.birthYearFrom ? `–${be(ev.birthYearTo)}` : ""}` : "ทุกปีเกิด"],
    ...(ev.regCloseAt ? [["ปิดรับสมัคร", thDate(ev.regCloseAt, { day: "numeric", month: "long", year: "numeric" })]] : []),
  ];

  return (
    <div className={portal ? "space-y-6" : "mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6"}>
      <Link href={portal ? "/talent-id/me/events" : "/talent-id"} className="inline-flex min-h-10 items-center gap-1.5 text-sm text-tid-muted hover:text-tid-text">
        <ArrowLeft className="h-4 w-4" /> อีเวนต์ทั้งหมด
      </Link>

      <section>
        <div className="flex flex-wrap items-center gap-2 text-sm text-tid-muted">
          <b className="text-tid-text">
            {GENDERS[ev.gender as "M" | "F"]} {ev.ageGroup}
          </b>
          · {kindLabel(ev.kind)}
          <EventStatusPill status={ev.status} />
        </div>
        <h1 className="mt-2 text-2xl font-bold leading-tight sm:text-3xl">{ev.name}</h1>
        <dl className="mt-5 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-tid-line bg-tid-line sm:grid-cols-2 lg:grid-cols-4">
          {facts.map(([k, v]) => (
            <div key={k} className="bg-tid-card px-4 py-3">
              <dt className="text-xs text-tid-muted">{k}</dt>
              <dd className="mt-0.5 text-sm font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
        {ev.description && <p className="mt-5 max-w-3xl whitespace-pre-line leading-relaxed text-tid-text-2">{ev.description}</p>}
      </section>

      {/* สมัคร / สถานะของฉัน */}
      <section className="rounded-xl border border-tid-callout-line bg-tid-callout p-5">
        {mine ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-bold">สถานะของคุณในอีเวนต์นี้</p>
              {mine.team ? (
                <p className="mt-1 text-sm">
                  ทีม <b>{teamName(mine.team)}</b> · เบอร์ <b>{mine.shirtNo ?? "—"}</b> · เลข 3 หลัก <b>{bibText(mine.bib)}</b>
                </p>
              ) : (
                <p className="mt-1 text-sm text-tid-muted">{mine.status === "APPLIED" ? "สมัครแล้ว — รอประกาศรายชื่อผู้มีสิทธิ์" : "ทีมและเบอร์จะแสดงเมื่อเจ้าหน้าที่จัดทีม"}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <EntryStatusPill status={mine.status} />
              <Link href="/talent-id/me" className={T.btn2}>
                หน้าของฉัน
              </Link>
            </div>
          </div>
        ) : canApply ? (
          me ? (
            eligible ? (
              <ResultForm action={applyToEvent} successText="สมัครแล้ว — รอประกาศรายชื่อผู้มีสิทธิ์" className="flex flex-wrap items-center justify-between gap-3">
                <input type="hidden" name="code" value={ev.code} />
                <p className="font-bold">
                  สมัครด้วย Player ID <span className={tf}>{me.player?.code}</span>
                </p>
                <button className={`${T.btn} min-h-12 w-full px-6 sm:w-auto`}>สมัครเข้าร่วม</button>
              </ResultForm>
            ) : (
              <p className="text-sm font-semibold text-tid-red">โปรไฟล์ของคุณไม่ตรงกับเงื่อนไขของอีเวนต์นี้ (เพศ หรือ ปีเกิด)</p>
            )
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-bold">เข้าสู่ระบบบัญชีนักกีฬาเพื่อสมัคร</p>
              <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
                <Link href="/talent-id/login" className={T.btn2}>
                  เข้าสู่ระบบ
                </Link>
                <Link href="/talent-id/register" className={T.btn}>
                  สมัครบัญชีนักกีฬา
                </Link>
              </div>
            </div>
          )
        ) : (
          <p className="text-sm text-tid-text-2">{ev.regMode === "INVITE" ? "อีเวนต์นี้เป็นการเรียกตัว — นักกีฬาที่ได้รับเชิญจะเห็นคำเชิญในหน้าของตัวเอง" : "ปิดรับสมัครแล้ว"}</p>
        )}
      </section>

      {/* ประกาศรายชื่อผู้มีสิทธิ์ */}
      {listed.length > 0 && (
        <section id="list" className="scroll-mt-20">
          <h2 className="mb-3 text-lg font-bold">ประกาศรายชื่อผู้มีสิทธิ์ ({listed.length} คน)</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {teams.map((t) => {
              const rows = listed.filter((e) => e.team === t);
              return (
                <div key={t ?? "none"} className={`${T.card} overflow-hidden`}>
                  <p className="flex items-center justify-between border-b border-tid-line px-4 py-3 font-bold">
                    {t != null ? `ทีม ${teamName(t)}` : "รายชื่อ"} <span className="text-xs font-medium text-tid-muted">{rows.length} คน</span>
                  </p>
                  <table className="w-full">
                    <tbody>
                      {rows.map((e) => (
                        <tr key={e.id}>
                          <td className={`${T.td} ${tf} w-14 text-center text-sm font-bold text-tid-gold-ink`}>{e.shirtNo ?? "–"}</td>
                          <td className={`${T.td} text-sm`}>{fullName(e.player)}</td>
                          <td className={`${T.td} text-right text-tid-muted`}>{e.player.code}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
