import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getPlayerUser } from "@/lib/talent-id/data";
import { applyToEvent } from "@/app/talent-id/account-actions";
import { ResultForm } from "@/components/ui/ResultForm";
import { ACTIVE_ENTRY, GENDERS, be, bibText, kindLabel, fullName, playerStatus, resultVisible, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { EntryStatusPill, EventStatusPill, Pill, T, tf } from "@/components/talent-id/TidUi";

export const dynamic = "force-dynamic";

// หน้าอีเวนต์ (สาธารณะ): รายละเอียด · สมัคร / สถานะของฉัน · ประกาศรายชื่อผู้มีสิทธิ์แยกตามทีม (ชื่อ-นามสกุล · เบอร์)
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
  const teams = [...new Set(listed.map((e) => e.team))];
  const facts = [
    ["วันคัดเลือก", thDate(ev.eventDate, { weekday: "long", day: "numeric", month: "long", year: "numeric" })],
    ["รอบ", sessionLabel(ev.session)],
    ["สนาม", ev.venue ?? "แจ้งภายหลัง"],
    ["ปีเกิด", ev.birthYearFrom ? `พ.ศ. ${be(ev.birthYearFrom)}${ev.birthYearTo && ev.birthYearTo !== ev.birthYearFrom ? `–${be(ev.birthYearTo)}` : ""}` : "ทุกปีเกิด"],
    ...(ev.regCloseAt ? [["ปิดรับสมัคร", thDate(ev.regCloseAt, { day: "numeric", month: "long", year: "numeric" })]] : []),
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-[15px] px-4 py-7 sm:px-6">
      <Link href="/talent-id" className="inline-flex items-center gap-1.5 text-xs text-[#9aa2a7] hover:text-[#f2c62e]">
        <ArrowLeft className="h-4 w-4" /> อีเวนต์ทั้งหมด
      </Link>

      <section className="overflow-hidden rounded-[18px] border border-[#51451e] bg-[#171a1c]">
        <div className="flex flex-wrap items-center gap-4 p-5 sm:p-6" style={{ background: "radial-gradient(circle at 82% 25%, rgba(242,198,46,.18), transparent 30%), linear-gradient(115deg, #25251f, #171a1c 62%, #111315)" }}>
          <span className={`${tf} text-4xl font-bold text-[#f2c62e]`}>{ev.ageGroup}</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-1.5">
              <Pill tone={ev.gender === "F" ? "red" : "blue"}>{GENDERS[ev.gender as "M" | "F"]}</Pill>
              <Pill tone="slate">{kindLabel(ev.kind)}</Pill>
              <EventStatusPill status={ev.status} />
            </div>
            <h1 className="mt-1.5 text-2xl font-bold leading-tight sm:text-3xl">{ev.name}</h1>
          </div>
        </div>
        <dl className="grid gap-2 border-t border-[#343a3e] p-3 sm:grid-cols-2 lg:grid-cols-4">
          {facts.map(([k, v]) => (
            <div key={k} className="rounded-[10px] border border-[#30363a] bg-[#202427] p-[11px]">
              <dt className="text-[10px] text-[#90999d]">{k}</dt>
              <dd className="text-[13px] font-bold">{v}</dd>
            </div>
          ))}
        </dl>
        {ev.description && <p className="whitespace-pre-line border-t border-[#343a3e] px-5 py-4 text-sm leading-relaxed text-[#c2c7c8]">{ev.description}</p>}
      </section>

      {/* สมัคร / สถานะของฉัน */}
      <section className="rounded-[14px] border border-[#5b4b1e] p-5" style={{ background: "linear-gradient(110deg, #2c281a, #191d1f 65%)" }}>
        {mine ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-bold">สถานะของคุณในอีเวนต์นี้</p>
              {mine.team ? (
                <p className="mt-1 text-sm">
                  ทีม <b>{mine.team}</b> · เบอร์ <b>{mine.shirtNo ?? "—"}</b> · เลข 3 หลัก <b>{bibText(mine.bib)}</b>
                </p>
              ) : (
                <p className="mt-1 text-sm text-[#9aa2a7]">{mine.status === "APPLIED" ? "สมัครแล้ว — รอประกาศรายชื่อผู้มีสิทธิ์" : "ทีมและเบอร์จะแสดงเมื่อเจ้าหน้าที่จัดทีม"}</p>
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
                <button className={`${T.btn} min-h-11 px-6`}>สมัครเข้าร่วม</button>
              </ResultForm>
            ) : (
              <p className="text-sm font-semibold text-[#ffaaaa]">โปรไฟล์ของคุณไม่ตรงกับเงื่อนไขของอีเวนต์นี้ (เพศ หรือ ปีเกิด)</p>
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
          <p className="text-sm text-[#c2c7c8]">{ev.regMode === "INVITE" ? "อีเวนต์นี้เป็นการเรียกตัว — นักกีฬาที่ได้รับเชิญจะเห็นคำเชิญในหน้าของตัวเอง" : "ปิดรับสมัครแล้ว"}</p>
        )}
      </section>

      {/* ประกาศรายชื่อผู้มีสิทธิ์ */}
      {listed.length > 0 && (
        <section id="list" className="scroll-mt-20">
          <h2 className="mb-3 text-[15px] font-bold">ประกาศรายชื่อผู้มีสิทธิ์ ({listed.length} คน)</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {teams.map((t) => {
              const rows = listed.filter((e) => e.team === t);
              return (
                <div key={t ?? "none"} className={`${T.card} overflow-hidden`}>
                  <p className="flex items-center justify-between border-b border-[#343a3e] bg-[#202427] px-4 py-2.5 font-bold">
                    {t != null ? `ทีม ${t}` : "รายชื่อ"} <span className="text-xs font-medium text-[#9aa2a7]">{rows.length} คน</span>
                  </p>
                  <table className="w-full">
                    <tbody>
                      {rows.map((e) => (
                        <tr key={e.id}>
                          <td className={`${T.td} ${tf} w-14 text-center text-sm font-bold text-[#f2c62e]`}>{e.shirtNo ?? "–"}</td>
                          <td className={`${T.td} text-sm`}>{fullName(e.player)}</td>
                          <td className={`${T.td} text-right text-[#9aa2a7]`}>{e.player.code}</td>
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
