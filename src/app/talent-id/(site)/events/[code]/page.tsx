import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Clock, MapPin, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getPlayerUser } from "@/lib/talent-id/data";
import { applyToEvent } from "@/app/talent-id/account-actions";
import { ResultForm } from "@/components/ui/ResultForm";
import { ACTIVE_ENTRY, GENDERS, be, bibText, kindLabel, fullName, playerStatus, resultVisible, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { EntryStatusPill, EventStatusPill, Pill, T, tf } from "@/components/talent-id/TidUi";

export const dynamic = "force-dynamic";

// หน้าอีเวนต์ (สาธารณะ): รายละเอียด · สมัคร (ต้องมีบัญชีนักกีฬา) · ประกาศรายชื่อผู้มีสิทธิ์ (ชื่อ-นามสกุล · ทีม · เบอร์)
export default async function EventPage({ params }: { params: Promise<{ code: string }> }) {
  const code = decodeURIComponent((await params).code).toUpperCase();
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
  const eligible = me?.player && me.player.gender === ev.gender && (!ev.birthYearFrom || (me.player.birthYear ?? 0) >= ev.birthYearFrom) && (!ev.birthYearTo || (me.player.birthYear ?? 9999) <= ev.birthYearTo);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link href="/talent-id" className="inline-flex items-center gap-1.5 text-sm text-[#9aa2a7] hover:text-white">
        <ArrowLeft className="h-4 w-4" /> อีเวนต์ทั้งหมด
      </Link>
      <section className="relative isolate mt-4 overflow-hidden rounded-2xl border border-[#51451e] bg-[radial-gradient(circle_at_85%_20%,rgb(242_198_46/0.16),transparent_35%),linear-gradient(115deg,#25251f,#171a1c_62%)] p-6 sm:p-8">
        <span aria-hidden className={`${tf} pointer-events-none absolute -bottom-10 right-4 -z-10 select-none text-[10rem] font-bold leading-none text-white/[0.04]`}>
          {ev.ageGroup}
        </span>
        <div className="flex flex-wrap gap-1.5">
          <Pill>{kindLabel(ev.kind)}</Pill>
          <Pill tone={ev.gender === "F" ? "red" : "blue"}>{GENDERS[ev.gender as "M" | "F"]}</Pill>
          <EventStatusPill status={ev.status} />
        </div>
        <h1 className={`${tf} mt-3 text-3xl font-bold leading-tight sm:text-4xl`}>{ev.name}</h1>
        <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-[#f2c62e]" /> {thDate(ev.eventDate, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#f2c62e]" /> {sessionLabel(ev.session)}
          </div>
          {ev.venue && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#f2c62e]" /> {ev.venue}
            </div>
          )}
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#f2c62e]" /> รุ่น {ev.ageGroup}
            {ev.birthYearFrom ? ` · เกิด พ.ศ. ${be(ev.birthYearFrom)}${ev.birthYearTo && ev.birthYearTo !== ev.birthYearFrom ? `–${be(ev.birthYearTo)}` : ""}` : ""}
          </div>
        </dl>
        {ev.description && <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-[#c2c7c8]">{ev.description}</p>}
      </section>

      {/* สมัคร / สถานะของฉัน */}
      <section className={`${T.card} mt-4 p-5 sm:p-6`}>
        {mine ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-bold">สถานะของคุณในอีเวนต์นี้</p>
              {mine.team && (
                <p className={`mt-1 text-sm ${T.muted}`}>
                  ทีม {mine.team} · เบอร์ {mine.shirtNo ?? "—"} · เลข 3 หลัก {bibText(mine.bib)}
                </p>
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
              <ResultForm action={applyToEvent} successText="สมัครแล้ว — รอประกาศรายชื่อผู้มีสิทธิ์">
                <input type="hidden" name="code" value={ev.code} />
                <p className="font-bold">สมัครอีเวนต์นี้ด้วยโปรไฟล์ {me.player?.code}</p>
                <p className={`mt-1 text-sm ${T.muted}`}>ตรวจข้อมูลในหน้าของฉันให้เป็นปัจจุบันก่อนสมัคร</p>
                <button className={`${T.btn} mt-4 min-h-12 px-6`}>สมัครเข้าร่วม</button>
              </ResultForm>
            ) : (
              <p className="text-sm text-[#ffaaaa]">โปรไฟล์ของคุณไม่ตรงกับเงื่อนไขของอีเวนต์นี้ (เพศ หรือ ปีเกิด)</p>
            )
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-bold">เข้าสู่ระบบบัญชีนักกีฬาเพื่อสมัคร</p>
              <div className="flex gap-2">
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
          <p className={`text-sm ${T.muted}`}>{ev.regMode === "INVITE" ? "อีเวนต์นี้เป็นการเรียกตัว — นักกีฬาที่ได้รับเชิญจะเห็นคำเชิญในหน้าของตัวเอง" : "ปิดรับสมัครแล้ว"}</p>
        )}
      </section>

      {/* ประกาศรายชื่อผู้มีสิทธิ์ */}
      {listed.length > 0 && (
        <section id="list" className={`${T.card} mt-4 scroll-mt-20 p-5 sm:p-6`}>
          <h2 className={`${tf} text-xl font-bold`}>ประกาศรายชื่อผู้มีสิทธิ์เข้าคัดเลือก ({listed.length} คน)</h2>
          <p className={`mt-1 text-xs ${T.muted}`}>ค้นชื่อของคุณด้วย Player ID · ทีมและเบอร์ดูได้ในหน้าของฉัน</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[480px]">
              <thead>
                <tr>
                  <th className={T.th}>Player ID</th>
                  <th className={T.th}>ชื่อ</th>
                  <th className={T.th}>ทีม</th>
                  <th className={T.th}>เบอร์</th>
                </tr>
              </thead>
              <tbody>
                {listed.map((e) => (
                  <tr key={e.id}>
                    <td className={`${T.td} ${tf} font-bold text-[#f2c62e]`}>{e.player.code}</td>
                    <td className={T.td}>{fullName(e.player)}</td>
                    <td className={T.td}>{e.team ?? "—"}</td>
                    <td className={T.td}>{e.shirtNo ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
