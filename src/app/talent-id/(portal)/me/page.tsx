import Image from "next/image";
import Link from "next/link";
import { BellRing, QrCode } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePlayer } from "@/lib/talent-id/data";
import { applyToEvent, respondEntry, withdrawApplication } from "@/app/talent-id/account-actions";
import { ResultForm } from "@/components/ui/ResultForm";
import { GENDERS, be, bibText, fullName, kindLabel, playerStatus, posLabel, resultVisible, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { EventCard } from "@/components/talent-id/EventCard";
import { Card, Empty, EntryStatusPill, PageHead, Pill, T, tf } from "@/components/talent-id/TidUi";

export const metadata = { title: "หน้าของนักกีฬา — Talent ID" };

// หน้าของนักกีฬา (PLAYER PORTAL): การ์ด Player ID · อีเวนต์ที่เปิดรับสมัคร · คำเชิญที่ได้รับ (ยืนยัน/สละสิทธิ์ เปลี่ยนได้) · ใบสมัครของฉัน
export default async function PlayerHome() {
  const { user, player } = await requirePlayer();
  if (!player) return <Empty>ไม่พบโปรไฟล์นักกีฬาของบัญชี {user.email} — ติดต่อสมาคมฯ</Empty>;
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
  const invites = mine.filter((e) => ["SELECTED", "CONFIRMED", "DECLINED"].includes(e.status));
  const applications = mine.filter((e) => ["APPLIED", "REJECTED"].includes(e.status));
  const pending = invites.filter((e) => e.status === "SELECTED").length;
  const answer = (entryId: number, value: "CONFIRMED" | "DECLINED", label: string, cls: string) => (
    <ResultForm action={respondEntry} quiet>
      <input type="hidden" name="entryId" value={entryId} />
      <button name="answer" value={value} className={cls}>
        {label}
      </button>
    </ResultForm>
  );

  return (
    <>
      <PageHead
        eyebrow="PLAYER PORTAL"
        title={`สวัสดี, ${player.firstName}`}
        desc="พื้นที่ส่วนตัวสำหรับจัดการโปรไฟล์ สมัครอีเวนต์ และยืนยันคำเชิญ"
        action={<Pill tone="green">PLAYER ACCOUNT</Pill>}
      />

      {/* การ์ด Player ID (ต้นแบบ .profilehero) */}
      <section className="grid grid-cols-[75px_minmax(0,1fr)] items-center gap-[18px] rounded-2xl border border-[#5b4b1e] p-[22px] sm:grid-cols-[105px_minmax(0,1fr)_auto]" style={{ background: "linear-gradient(110deg, #2c281a, #191d1f 65%)" }}>
        <div className="relative grid h-[90px] w-[75px] place-items-center overflow-hidden rounded-xl text-[38px] font-black text-[#151515] sm:h-[115px] sm:w-[100px]" style={{ background: "linear-gradient(145deg, #f2c62e, #795d0b)" }}>
          {player.photoUrl ? <Image src={player.photoUrl} alt="" fill sizes="100px" className="object-cover" /> : player.firstName.slice(0, 1)}
        </div>
        <div className="min-w-0">
          <p className={`${tf} text-[10px] tracking-[0.2em] text-[#f2c62e]`}>OFFICIAL PLAYER ID · {player.code}</p>
          <h2 className="my-[3px] text-[26px] font-bold leading-tight">{fullName(player)}</h2>
          <p className="text-sm text-[#9aa2a7]">
            {GENDERS[player.gender as "M" | "F"]} · รุ่นปีเกิด {be(player.birthYear) ?? "—"} · {posLabel(player.position)}
            {player.club ? ` · ${player.club}` : ""}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <Pill tone="gold">PLAYER PROFILE</Pill>
            <Pill tone="green">บัญชีพร้อมใช้งาน</Pill>
          </div>
        </div>
        <div className="col-span-full flex flex-wrap gap-2 sm:col-span-1 sm:flex-col">
          <Link href="/talent-id/me/profile" className={T.btn}>
            ดูโปรไฟล์ของฉัน
          </Link>
          <Link href="/talent-id/me/profile#qr" className={T.btnGhost}>
            <QrCode className="h-4 w-4" /> QR ประจำตัว
          </Link>
        </div>
      </section>

      {pending > 0 && (
        <p className="mt-[15px] flex items-center gap-3 rounded-[14px] border border-[#5d4c1e] bg-[#2b281d] px-5 py-4 text-sm font-semibold text-[#e8dcae]">
          <BellRing className="h-5 w-5 flex-none text-[#f2c62e]" /> คุณได้รับสิทธิ์ {pending} รายการ — กดยืนยันหรือสละสิทธิ์ในคำเชิญด้านล่าง
        </p>
      )}

      <Card title="อีเวนต์ที่เปิดรับสมัคร" className="mt-[15px]">
        {open.length ? (
          <div className="grid gap-[13px] sm:grid-cols-2 xl:grid-cols-3">
            {open.map((ev) => (
              <EventCard
                key={ev.id}
                ev={ev}
                footer={
                  <ResultForm action={applyToEvent} quiet>
                    <input type="hidden" name="code" value={ev.code} />
                    <button className={T.btn}>สมัครเข้าร่วม</button>
                  </ResultForm>
                }
              />
            ))}
          </div>
        ) : (
          <Empty>ยังไม่มีอีเวนต์ที่ตรงกับรุ่นของคุณเปิดรับสมัคร</Empty>
        )}
      </Card>

      <Card title="คำเชิญที่ได้รับ" className="mt-[15px]">
        {invites.length ? (
          <ul>
            {invites.map((e) => {
              const done = e.event.status === "DONE";
              return (
                <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#343a3e] py-3 last:border-0">
                  <div className="min-w-0">
                    <Link href={`/talent-id/events/${e.event.code}`} className="font-bold hover:text-[#f2c62e]">
                      {e.event.name}
                    </Link>
                    <p className="text-[11px] text-[#9aa2a7]">
                      {kindLabel(e.event.kind)} · {e.event.ageGroup} · {thDate(e.event.eventDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {sessionLabel(e.event.session)}
                      {e.event.venue ? ` · ${e.event.venue}` : ""}
                    </p>
                    {e.shown && e.team && e.status !== "DECLINED" && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {[
                          ["เลข 3 หลัก", bibText(e.bib)],
                          ["ทีม", String(e.team)],
                          ["เบอร์เสื้อ", String(e.shirtNo ?? "—")],
                          ["ตำแหน่ง", posLabel(e.dayPosition ?? player.position)],
                        ].map(([k, v], i) => (
                          <span key={k} className={`rounded-[9px] px-3 py-1.5 ${i === 0 ? "border border-[#5b4b1e] bg-[#2b281d]" : "bg-[#202528]"}`}>
                            <small className="block text-[10px] text-[#9aa2a7]">{k}</small>
                            <b className={`${tf} ${i === 0 ? "text-[#f2c62e]" : ""}`}>{v}</b>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  {e.status === "SELECTED" && !done ? (
                    <div className="flex flex-wrap gap-2">
                      {answer(e.id, "CONFIRMED", "ยืนยันสิทธิ์", T.btn)}
                      {answer(e.id, "DECLINED", "สละสิทธิ์", T.btnDanger)}
                    </div>
                  ) : (
                    <div className="flex flex-col items-end gap-1.5">
                      <EntryStatusPill status={e.status} />
                      {!done && e.status === "CONFIRMED" && answer(e.id, "DECLINED", "เปลี่ยนเป็นสละสิทธิ์", "text-[11px] text-[#9aa2a7] hover:text-[#ffaaaa]")}
                      {!done && e.status === "DECLINED" && answer(e.id, "CONFIRMED", "กลับมายืนยันสิทธิ์", "text-[11px] text-[#f2c62e] hover:underline")}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty>ยังไม่มีคำเชิญ</Empty>
        )}
      </Card>

      <Card title="ใบสมัครของฉัน" className="mt-[15px]">
        {applications.length ? (
          <ul>
            {applications.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#343a3e] py-3 last:border-0">
                <div className="min-w-0">
                  <Link href={`/talent-id/events/${e.event.code}`} className="font-bold hover:text-[#f2c62e]">
                    {e.event.name}
                  </Link>
                  <p className="text-[11px] text-[#9aa2a7]">
                    {e.event.ageGroup} · {thDate(e.event.eventDate)} · {e.status === "APPLIED" ? "รอประกาศรายชื่อผู้มีสิทธิ์" : "ไม่ผ่านการคัดรายชื่อ"}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <EntryStatusPill status={e.status} />
                  {e.status === "APPLIED" && e.event.status !== "DONE" && (
                    <ResultForm action={withdrawApplication} quiet>
                      <input type="hidden" name="entryId" value={e.id} />
                      <button className="text-[11px] text-[#9aa2a7] hover:text-[#ffaaaa]">ยกเลิกการสมัคร</button>
                    </ResultForm>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>ยังไม่ได้สมัครอีเวนต์ — เลือกอีเวนต์ที่เปิดรับด้านบน</Empty>
        )}
      </Card>
    </>
  );
}
