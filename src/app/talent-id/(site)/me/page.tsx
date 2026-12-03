import Image from "next/image";
import Link from "next/link";
import { BellRing, IdCard, Pencil } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePlayer } from "@/lib/talent-id/data";
import { applyToEvent, respondEntry, withdrawApplication } from "@/app/talent-id/account-actions";
import { ResultForm } from "@/components/ui/ResultForm";
import { GENDERS, be, bibText, fullName, kindLabel, playerStatus, posLabel, resultVisible, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { EventCard } from "@/components/talent-id/EventCard";
import { Empty, EntryStatusPill, Pill, T, tf } from "@/components/talent-id/TidUi";

export const metadata = { title: "หน้าของฉัน — Talent ID" };

// หน้าของนักกีฬา: การ์ดประจำตัว · สิทธิ์/คำเชิญที่ต้องยืนยัน · อีเวนต์ของฉัน (ทีม เบอร์ เลข 3 หลัก) · อีเวนต์ที่สมัครได้
export default async function PlayerHome() {
  const { user, player } = await requirePlayer();
  if (!player) return <p className="p-10 text-center">ไม่พบโปรไฟล์นักกีฬาของบัญชี {user.email} — ติดต่อสมาคมฯ</p>;
  const [entries, open] = await Promise.all([
    prisma.talentEntry.findMany({ where: { playerId: player.id }, include: { event: true }, orderBy: { createdAt: "desc" } }),
    prisma.talentEvent.findMany({
      where: {
        status: "OPEN",
        regMode: "APPLY",
        gender: player.gender,
        entries: { none: { playerId: player.id } },
        AND: [
          { OR: [{ birthYearFrom: null }, { birthYearFrom: { lte: player.birthYear ?? 0 } }] },
          { OR: [{ birthYearTo: null }, { birthYearTo: { gte: player.birthYear ?? 9999 } }] },
        ],
      },
      orderBy: { eventDate: "asc" },
    }),
  ]);
  // แสดงตามกติกาการมองเห็น (ยังไม่ประกาศ = เห็นเป็นสมัครแล้ว · เรียกตัวในอีเวนต์ฉบับร่าง = ยังไม่แสดง)
  const mine = entries.flatMap((e) => {
    const status = playerStatus(e, e.event);
    return status ? [{ ...e, status, shown: resultVisible(e.event) }] : [];
  });
  const pending = mine.filter((e) => e.status === "SELECTED");

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      {/* การ์ดประจำตัว */}
      <section className="relative isolate grid items-center gap-5 overflow-hidden rounded-2xl border border-[#5b4b1e] bg-linear-to-r from-[#2c281a] to-[#191d1f] p-5 sm:grid-cols-[6.5rem_minmax(0,1fr)_auto] sm:p-6">
        <div className="relative mx-auto grid aspect-[5/6] w-24 place-items-center overflow-hidden rounded-xl bg-linear-to-br from-[#f2c62e] to-[#795d0b] sm:w-[6.5rem]">
          {player.photoUrl ? <Image src={player.photoUrl} alt="" fill sizes="104px" className="object-cover" /> : <span className={`${tf} text-4xl font-bold text-[#151515]`}>{player.firstName.slice(0, 1)}</span>}
        </div>
        <div className="text-center sm:text-left">
          <p className={`${tf} text-[11px] font-bold tracking-[0.2em] text-[#f2c62e]`}>OFFICIAL PLAYER ID · {player.code}</p>
          <h1 className={`${tf} mt-1 text-3xl font-bold`}>{fullName(player)}</h1>
          <p className={`text-sm ${T.muted}`}>
            {GENDERS[player.gender as "M" | "F"]} · รุ่นเกิด {be(player.birthYear) ?? "—"} · {posLabel(player.position)}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Link href="/talent-id/me/profile" className={T.btn}>
            <IdCard className="h-4 w-4" /> แฟ้มนักกีฬา + QR
          </Link>
          <Link href="/talent-id/me/edit" className={T.btn2}>
            <Pencil className="h-4 w-4" /> แก้ไขข้อมูล
          </Link>
        </div>
      </section>

      {/* ต้องยืนยัน */}
      {pending.length > 0 && (
        <section className="rounded-2xl border border-[#2d4a6e] bg-[#14202e] p-5">
          <h2 className="flex items-center gap-2 font-bold text-[#8ebcff]">
            <BellRing className="h-5 w-5" /> คุณได้รับสิทธิ์/คำเชิญ — กรุณายืนยัน
          </h2>
          <ul className="mt-3 space-y-2">
            {pending.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#0d0f10]/60 p-4">
                <div>
                  <p className="font-semibold">{e.event.name}</p>
                  <p className={`text-xs ${T.muted}`}>
                    {kindLabel(e.event.kind)} · {thDate(e.event.eventDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {sessionLabel(e.event.session)}
                    {e.event.venue ? ` · ${e.event.venue}` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  <ResultForm action={respondEntry} quiet>
                    <input type="hidden" name="entryId" value={e.id} />
                    <button name="answer" value="CONFIRMED" className={T.btn}>
                      ยืนยันเข้าร่วม
                    </button>
                  </ResultForm>
                  <ResultForm action={respondEntry} quiet>
                    <input type="hidden" name="entryId" value={e.id} />
                    <button name="answer" value="DECLINED" className={T.btnDanger}>
                      สละสิทธิ์
                    </button>
                  </ResultForm>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* อีเวนต์ของฉัน */}
      <section className={`${T.card} p-5`}>
        <h2 className="font-bold">อีเวนต์ของฉัน</h2>
        {mine.length ? (
          <ul className="mt-3 divide-y divide-[#2b3033]">
            {mine.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                <div className="min-w-0">
                  <Link href={`/talent-id/events/${e.event.code}`} className="font-semibold hover:text-[#f2c62e]">
                    {e.event.name}
                  </Link>
                  <p className={`text-xs ${T.muted}`}>
                    {thDate(e.event.eventDate)} · {sessionLabel(e.event.session)}
                  </p>
                  {e.shown && e.team && ["SELECTED", "CONFIRMED"].includes(e.status) && (
                    <p className="mt-2 flex flex-wrap gap-1.5">
                      <Pill tone="gold">ทีม {e.team}</Pill>
                      <Pill tone="gold">เบอร์ {e.shirtNo ?? "—"}</Pill>
                      <Pill tone="gold">เลข {bibText(e.bib)}</Pill>
                      <Pill tone="slate">{posLabel(e.dayPosition)}</Pill>
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <EntryStatusPill status={e.status} />
                  {e.status === "APPLIED" && (
                    <ResultForm action={withdrawApplication} quiet>
                      <input type="hidden" name="entryId" value={e.id} />
                      <button className="text-xs text-[#9aa2a7] hover:text-white">ยกเลิกการสมัคร</button>
                    </ResultForm>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-3">
            <Empty>ยังไม่ได้สมัครอีเวนต์</Empty>
          </div>
        )}
      </section>

      {/* สมัครได้ */}
      <section>
        <h2 className={`${tf} text-xl font-bold`}>อีเวนต์ที่คุณสมัครได้</h2>
        {open.length ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {open.map((ev) => (
              <EventCard
                key={ev.id}
                ev={ev}
                footer={
                  <ResultForm action={applyToEvent} quiet>
                    <input type="hidden" name="code" value={ev.code} />
                    <button className={`${T.btn} w-full`}>สมัครเข้าร่วม</button>
                  </ResultForm>
                }
              />
            ))}
          </div>
        ) : (
          <div className="mt-4">
            <Empty>ยังไม่มีอีเวนต์ที่ตรงกับรุ่นของคุณเปิดรับสมัคร</Empty>
          </div>
        )}
      </section>
    </div>
  );
}
