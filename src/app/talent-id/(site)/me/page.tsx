import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import { BellRing, Pencil } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePlayer } from "@/lib/talent-id/data";
import { applyToEvent, respondEntry, updateMyProfile, withdrawApplication } from "@/app/talent-id/account-actions";
import { ResultForm } from "@/components/ui/ResultForm";
import { GENDERS, be, bibText, fullName, kindLabel, playerStatus, posLabel, resultVisible, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { PlayerFields } from "@/components/talent-id/PlayerForm";
import { Empty, EntryStatusPill, Pill, SectionHead, T, tf } from "@/components/talent-id/TidUi";

export const metadata = { title: "หน้าของฉัน — Talent ID" };

// หน้าของนักกีฬา (หน้าเดียวจบ): บัตร Player ID + QR · อีเวนต์ของฉัน (ทีม เบอร์ เลข 3 หลัก · ยืนยัน/สละสิทธิ์ เปลี่ยนได้) · อีเวนต์ที่สมัครได้ · แก้ไขข้อมูล
export default async function PlayerHome() {
  const { user, player } = await requirePlayer();
  if (!player) return <p className="p-10 text-center">ไม่พบโปรไฟล์นักกีฬาของบัญชี {user.email} — ติดต่อสมาคมฯ</p>;
  const [entries, open, qr] = await Promise.all([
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
    QRCode.toString(player.qrToken, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#111111", light: "#ffffff" } }),
  ]);
  // แสดงตามกติกาการมองเห็น (ยังไม่ประกาศ = เห็นเป็นสมัครแล้ว · เรียกตัวในอีเวนต์ฉบับร่าง = ยังไม่แสดง)
  const mine = entries.flatMap((e) => {
    const status = playerStatus(e, e.event);
    return status ? [{ ...e, status, shown: resultVisible(e.event) }] : [];
  });
  const pending = mine.filter((e) => e.status === "SELECTED").length;
  const answer = (entryId: number, value: "CONFIRMED" | "DECLINED", label: string, cls: string) => (
    <ResultForm action={respondEntry} quiet>
      <input type="hidden" name="entryId" value={entryId} />
      <button name="answer" value={value} className={cls}>
        {label}
      </button>
    </ResultForm>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
      {/* บัตร Player ID + QR */}
      <section className={`${T.card} overflow-hidden`}>
        <div className="grid gap-5 p-5 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:items-center sm:p-6">
          <div className="relative grid aspect-3/4 w-24 place-items-center overflow-hidden rounded-xl bg-[#23272b]">
            {player.photoUrl ? <Image src={player.photoUrl} alt="" fill sizes="96px" className="object-cover" /> : <span className={`${tf} text-4xl font-bold text-[#f2c62e]`}>{player.firstName.slice(0, 1)}</span>}
          </div>
          <div className="min-w-0">
            <p className={`${tf} text-sm font-bold tracking-[0.12em] text-[#8a6200]`}>PLAYER ID · {player.code}</p>
            <h1 className={`${tf} mt-0.5 text-2xl font-bold sm:text-3xl`}>{fullName(player)}</h1>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Pill tone={player.gender === "F" ? "red" : "blue"}>{GENDERS[player.gender as "M" | "F"]}</Pill>
              <Pill tone="slate">รุ่นเกิด {be(player.birthYear) ?? "—"}</Pill>
              {player.position && <Pill tone="gold">{posLabel(player.position)}</Pill>}
              {player.club && <Pill tone="slate">{player.club}</Pill>}
            </div>
            <a href="#edit" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#8a6200] hover:underline">
              <Pencil className="h-3.5 w-3.5" /> แก้ไขข้อมูลส่วนตัว
            </a>
          </div>
          <div id="qr" className="scroll-mt-20 text-center">
            <div className="mx-auto w-36 rounded-xl border border-[#e3e6ea] bg-white p-1.5 [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
            <p className="mt-1.5 text-[11px] text-[#5b6470]">แสดง QR นี้ให้เจ้าหน้าที่สแกนวันงาน</p>
          </div>
        </div>
      </section>

      {pending > 0 && (
        <p className="flex items-center gap-3 rounded-2xl bg-[#23272b] px-5 py-4 font-semibold text-white">
          <BellRing className="h-5 w-5 flex-none text-[#f2c62e]" /> คุณได้รับสิทธิ์ {pending} รายการ — กดยืนยันหรือสละสิทธิ์ในรายการด้านล่าง
        </p>
      )}

      {/* อีเวนต์ของฉัน */}
      <section>
        <SectionHead title="อีเวนต์ของฉัน" />
        {mine.length ? (
          <ul className="space-y-3">
            {mine.map((e) => {
              const placed = e.shown && e.team && ["SELECTED", "CONFIRMED"].includes(e.status);
              const done = e.event.status === "DONE";
              return (
                <li key={e.id} className={`rounded-2xl border bg-white p-4 sm:p-5 ${e.status === "SELECTED" ? "border-2 border-[#f2c62e]" : "border-[#e3e6ea]"}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={`/talent-id/events/${e.event.code}`} className="font-bold hover:text-[#8a6200]">
                        {e.event.name}
                      </Link>
                      <p className="text-sm text-[#5b6470]">
                        {kindLabel(e.event.kind)} · {e.event.ageGroup} · {thDate(e.event.eventDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {sessionLabel(e.event.session)}
                        {e.event.venue ? ` · ${e.event.venue}` : ""}
                      </p>
                    </div>
                    <EntryStatusPill status={e.status} />
                  </div>
                  {placed && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {[
                        ["เลข 3 หลัก", bibText(e.bib)],
                        ["ทีม", String(e.team)],
                        ["เบอร์เสื้อ", String(e.shirtNo ?? "—")],
                        ["ตำแหน่ง", posLabel(e.dayPosition ?? player.position)],
                      ].map(([k, v], i) => (
                        <span key={k} className={`rounded-xl px-3.5 py-2 ${i === 0 ? "bg-[#23272b] text-white" : "bg-[#f6f7f8]"}`}>
                          <span className={`block text-[10px] ${i === 0 ? "text-white/60" : "text-[#5b6470]"}`}>{k}</span>
                          <span className={`${tf} text-lg font-bold ${i === 0 ? "text-[#f2c62e]" : ""}`}>{v}</span>
                        </span>
                      ))}
                    </div>
                  )}
                  {!done && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {e.status === "SELECTED" && (
                        <>
                          {answer(e.id, "CONFIRMED", "ยืนยันเข้าร่วม", T.btn)}
                          {answer(e.id, "DECLINED", "สละสิทธิ์", T.btn2)}
                        </>
                      )}
                      {e.status === "CONFIRMED" && answer(e.id, "DECLINED", "เปลี่ยนเป็นสละสิทธิ์", "text-xs text-[#5b6470] underline-offset-4 hover:text-[#b42318] hover:underline")}
                      {e.status === "DECLINED" && e.shown && answer(e.id, "CONFIRMED", "กลับมายืนยันเข้าร่วม", T.btn2)}
                      {e.status === "APPLIED" && (
                        <ResultForm action={withdrawApplication} quiet>
                          <input type="hidden" name="entryId" value={e.id} />
                          <button className="text-xs text-[#5b6470] underline-offset-4 hover:text-[#b42318] hover:underline">ยกเลิกการสมัคร</button>
                        </ResultForm>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty>ยังไม่ได้สมัครอีเวนต์ — เลือกอีเวนต์ที่เปิดรับด้านล่าง</Empty>
        )}
      </section>

      {/* สมัครได้ */}
      <section>
        <SectionHead title="อีเวนต์ที่คุณสมัครได้" />
        {open.length ? (
          <ul className={`${T.card} divide-y divide-[#eef0f2] overflow-hidden`}>
            {open.map((ev) => (
              <li key={ev.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5">
                <span className={`${tf} w-14 flex-none text-lg font-bold text-[#8a6200]`}>{ev.ageGroup}</span>
                <span className="min-w-0 flex-1">
                  <Link href={`/talent-id/events/${ev.code}`} className="block font-semibold hover:text-[#8a6200]">
                    {ev.name}
                  </Link>
                  <span className="block text-xs text-[#5b6470]">
                    {thDate(ev.eventDate)} · {sessionLabel(ev.session)}
                    {ev.venue ? ` · ${ev.venue}` : ""}
                    {ev.regCloseAt ? ` · ปิดรับ ${thDate(ev.regCloseAt)}` : ""}
                  </span>
                </span>
                <ResultForm action={applyToEvent} quiet>
                  <input type="hidden" name="code" value={ev.code} />
                  <button className={T.btn}>สมัครเข้าร่วม</button>
                </ResultForm>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>ยังไม่มีอีเวนต์ที่ตรงกับรุ่นของคุณเปิดรับสมัคร</Empty>
        )}
      </section>

      {/* แก้ไขข้อมูล (หน้าเดียวกัน) */}
      <details id="edit" className={`${T.card} scroll-mt-20 p-5`}>
        <summary className="cursor-pointer font-bold">แก้ไขข้อมูลส่วนตัว</summary>
        <p className="mt-1 text-xs text-[#5b6470]">ข้อมูลที่เป็นปัจจุบันช่วยให้ลงทะเบียนวันงานเร็วขึ้น · เพศแก้ไม่ได้ (ติดต่อสมาคมฯ ถ้ากรอกผิด)</p>
        <ResultForm action={updateMyProfile} className="mt-4 space-y-5">
          <PlayerFields p={player} gender="fixed" requireGuardian />
          <button className={T.btn}>บันทึก</button>
        </ResultForm>
      </details>
    </div>
  );
}
