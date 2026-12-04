import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BellRing, CalendarDays, IdCard, MapPin, Pencil, QrCode } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePlayer } from "@/lib/talent-id/data";
import { applyToEvent, respondEntry, withdrawApplication } from "@/app/talent-id/account-actions";
import { ResultForm } from "@/components/ui/ResultForm";
import { GENDERS, be, bibText, fullName, kindLabel, playerStatus, posLabel, resultVisible, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { EventCard } from "@/components/talent-id/EventCard";
import { CountUp, Countdown, Reveal } from "@/components/talent-id/TidMotion";
import { Empty, Emblem, EntryStatusPill, T, goldText, outline, tf } from "@/components/talent-id/TidUi";
import fx from "@/components/talent-id/tid.module.css";

export const metadata = { title: "หน้าของฉัน — Talent ID" };

// วันคัดเลือกยังมาไม่ถึง (ใช้ตัดสินว่าจะแสดงนาฬิกานับถอยหลังหรือไม่)
function upcoming(d: Date | null) {
  return !!d && d.getTime() + 86_400_000 > Date.now();
}

// หน้าของนักกีฬา: บัตรประจำตัว · สิทธิ์/คำเชิญที่ต้องยืนยัน · บัตรวันคัดเลือก (ทีม เบอร์ เลข 3 หลัก) · อีเวนต์ของฉัน · อีเวนต์ที่สมัครได้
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
  const confirmed = mine.filter((e) => e.status === "CONFIRMED").length;
  // บัตรวันคัดเลือก: อีเวนต์ที่ได้สิทธิ์ มีทีมแล้ว และยังไม่จบ
  const matchday = mine.find((e) => e.shown && e.team && ["SELECTED", "CONFIRMED"].includes(e.status) && e.event.status !== "DONE");

  return (
    <>
      {/* ===== หัวหน้า: บัตรนักกีฬา ===== */}
      <section className="relative isolate overflow-hidden border-b border-white/[0.06]">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_20%_30%,rgb(242_198_46/0.2),transparent_50%),linear-gradient(180deg,#121416,#08090a)]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[repeating-linear-gradient(115deg,transparent_0_22px,rgb(255_255_255/0.022)_22px_23px)]" />
        <p aria-hidden className={`${tf} ${outline} pointer-events-none absolute -bottom-10 right-0 -z-10 select-none text-[14rem] font-bold leading-none sm:text-[20rem]`}>{player.position ?? "TID"}</p>

        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:px-8 lg:py-16">
          {/* บัตร */}
          <div className={`${fx.rise} mx-auto`}>
            <div className="relative aspect-[5/7] w-56 rounded-[26px] bg-linear-to-br from-[#fff1a8] via-[#f2c62e] to-[#6d4a00] p-[2px] shadow-[0_40px_80px_-30px_rgb(242_198_46/0.6)]">
              <div className={`${fx.sheen} relative flex h-full flex-col overflow-hidden rounded-[24px] bg-[radial-gradient(circle_at_30%_0%,#40361a,#0d0e0f_62%)]`}>
                {player.photoUrl ? (
                  <Image src={player.photoUrl} alt={fullName(player)} fill sizes="224px" className="object-cover object-top" />
                ) : (
                  <span aria-hidden className={`${tf} ${goldText} absolute inset-0 grid place-items-center pb-10 text-[7rem] font-bold`}>
                    {player.firstName.slice(0, 1)}
                  </span>
                )}
                <span aria-hidden className="absolute inset-0 bg-linear-to-t from-black via-black/10 to-black/40" />
                <div className="relative flex items-start justify-between p-4">
                  <span>
                    <span className={`${tf} ${goldText} block text-4xl font-bold leading-none`}>{player.position ?? "—"}</span>
                    <span className="mt-1 block text-[10px] text-white/80">{posLabel(player.position)}</span>
                  </span>
                  <Emblem className="h-8 w-8" />
                </div>
                <div className="relative mt-auto p-4">
                  <p className={`${tf} truncate text-lg font-bold leading-tight`}>{fullName(player)}</p>
                  <p className={`${tf} mt-1 text-sm font-bold tracking-[0.14em] text-[#f2c62e]`}>{player.code}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="text-center lg:text-left">
            <p className={`${tf} ${fx.rise} text-xs font-bold tracking-[0.28em] text-[#f2c62e]`}>OFFICIAL PLAYER ID · {player.code}</p>
            <h1 className={`${tf} ${fx.rise} mt-3 text-4xl font-bold leading-tight tracking-tight sm:text-6xl`} style={{ "--d": "100ms" } as React.CSSProperties}>
              สวัสดี, <span className={goldText}>{player.nickname || player.firstName}</span>
            </h1>
            <p className={`${fx.rise} mt-2 text-[#a9b1b4]`} style={{ "--d": "180ms" } as React.CSSProperties}>
              {GENDERS[player.gender as "M" | "F"]} · รุ่นเกิด {be(player.birthYear) ?? "—"} · {posLabel(player.position)}
              {player.club ? ` · ${player.club}` : ""}
            </p>
            <dl className="mx-auto mt-7 grid max-w-lg grid-cols-3 gap-2.5 lg:mx-0">
              {[
                ["อีเวนต์ทั้งหมด", mine.length],
                ["ยืนยันแล้ว", confirmed],
                ["รอยืนยัน", pending.length],
              ].map(([k, v], i) => (
                <div key={k} className={`${fx.rise} rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-center`} style={{ "--d": `${260 + i * 80}ms` } as React.CSSProperties}>
                  <dd className={`${tf} text-4xl font-bold leading-none ${i === 2 && pending.length ? "text-[#f2c62e]" : ""}`}>
                    <CountUp to={Number(v)} />
                  </dd>
                  <dt className="mt-2 text-[11px] font-medium text-[#8f989c]">{k}</dt>
                </div>
              ))}
            </dl>
          </div>

          <div className={`${fx.rise} flex flex-wrap justify-center gap-2 lg:flex-col`} style={{ "--d": "400ms" } as React.CSSProperties}>
            <Link href="/talent-id/me/profile" className={`${T.btn} min-h-12 px-5`}>
              <IdCard className="h-4 w-4" /> แฟ้มนักกีฬา + QR
            </Link>
            <Link href="/talent-id/me/edit" className={`${T.btn2} min-h-12 px-5`}>
              <Pencil className="h-4 w-4" /> แก้ไขข้อมูล
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        {/* ===== ต้องยืนยัน ===== */}
        {pending.length > 0 && (
          <Reveal>
            <section className="relative overflow-hidden rounded-3xl bg-linear-to-r from-[#f2c62e] via-[#ffdf6a] to-[#f2c62e] p-[2px] shadow-[0_30px_70px_-30px_rgb(242_198_46/0.7)]">
              <div className="rounded-[22px] bg-[#0f1112] p-6 sm:p-8">
                <h2 className={`${tf} flex items-center gap-3 text-2xl font-bold sm:text-3xl`}>
                  <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-[#f2c62e] text-[#151515]">
                    <span className={`${fx.ping} absolute inset-0 rounded-2xl bg-[#f2c62e]/60`} />
                    <BellRing className="relative h-6 w-6" />
                  </span>
                  คุณได้รับสิทธิ์ — กรุณายืนยัน
                </h2>
                <ul className="mt-6 space-y-3">
                  {pending.map((e) => (
                    <li key={e.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                      <div className="flex items-center gap-4">
                        <span className={`${tf} ${goldText} text-5xl font-bold leading-none`}>{e.event.ageGroup}</span>
                        <div>
                          <p className={`${tf} text-lg font-bold`}>{e.event.name}</p>
                          <p className="text-sm text-[#a9b1b4]">
                            {kindLabel(e.event.kind)} · {thDate(e.event.eventDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {sessionLabel(e.event.session)}
                            {e.event.venue ? ` · ${e.event.venue}` : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <ResultForm action={respondEntry} quiet>
                          <input type="hidden" name="entryId" value={e.id} />
                          <button name="answer" value="CONFIRMED" className={`${T.btn} min-h-12 px-6 text-base`}>
                            ยืนยันเข้าร่วม
                          </button>
                        </ResultForm>
                        <ResultForm action={respondEntry} quiet>
                          <input type="hidden" name="entryId" value={e.id} />
                          <button name="answer" value="DECLINED" className={`${T.btnDanger} min-h-12`}>
                            สละสิทธิ์
                          </button>
                        </ResultForm>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </Reveal>
        )}

        {/* ===== บัตรวันคัดเลือก ===== */}
        {matchday && (
          <Reveal>
            <section className="relative isolate overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(ellipse_at_85%_50%,rgb(242_198_46/0.22),transparent_55%),linear-gradient(135deg,#16191b,#0b0c0d)] p-6 sm:p-10">
              <span aria-hidden className="absolute inset-0 -z-10 bg-[repeating-linear-gradient(115deg,transparent_0_22px,rgb(255_255_255/0.025)_22px_23px)]" />
              <div className="grid items-center gap-8 lg:grid-cols-[auto_minmax(0,1fr)_auto]">
                <div className="text-center lg:text-left">
                  <p className={`${tf} text-xs font-bold tracking-[0.28em] text-[#f2c62e]`}>MATCHDAY</p>
                  <p className="mt-1 text-sm text-[#a9b1b4]">เลขประจำตัวของคุณในวันคัดเลือก</p>
                  <p className={`${tf} ${goldText} mt-2 text-[8rem] font-bold leading-[0.85] tracking-tight sm:text-[10rem]`}>{bibText(matchday.bib)}</p>
                </div>
                <div>
                  <p className={`${tf} text-2xl font-bold sm:text-3xl`}>{matchday.event.name}</p>
                  <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#a9b1b4]">
                    <span className="flex items-center gap-1.5">
                      <CalendarDays className="h-4 w-4 text-[#f2c62e]" /> {thDate(matchday.event.eventDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {sessionLabel(matchday.event.session)}
                    </span>
                    {matchday.event.venue && (
                      <span className="flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-[#f2c62e]" /> {matchday.event.venue}
                      </span>
                    )}
                  </p>
                  <div className="mt-5 grid max-w-md grid-cols-3 gap-2.5">
                    {[
                      ["ทีม", String(matchday.team)],
                      ["เบอร์เสื้อ", String(matchday.shirtNo ?? "—")],
                      ["ตำแหน่ง", matchday.dayPosition ?? player.position ?? "—"],
                    ].map(([k, v]) => (
                      <div key={k} className="rounded-2xl border border-white/10 bg-black/30 p-3 text-center">
                        <p className={`${tf} text-3xl font-bold leading-none`}>{v}</p>
                        <p className="mt-1.5 text-[11px] text-[#8f989c]">{k}</p>
                      </div>
                    ))}
                  </div>
                  {upcoming(matchday.event.eventDate) && matchday.event.eventDate && (
                    <div className="mt-5 max-w-md">
                      <p className="text-xs font-semibold text-[#a9b1b4]">นับถอยหลังสู่วันคัดเลือก</p>
                      <Countdown to={matchday.event.eventDate.toISOString()} className={`${tf} mt-2`} />
                    </div>
                  )}
                </div>
                <Link href="/talent-id/me/profile#qr" className="group flex flex-col items-center gap-3 rounded-3xl border border-[#f2c62e]/40 bg-[#f2c62e]/10 px-8 py-7 text-center transition-colors hover:bg-[#f2c62e] hover:text-[#151515]">
                  <QrCode className="h-14 w-14 text-[#f2c62e] transition-colors group-hover:text-[#151515]" />
                  <span className="text-sm font-bold">แสดง QR วันงาน</span>
                </Link>
              </div>
            </section>
          </Reveal>
        )}

        {/* ===== อีเวนต์ของฉัน ===== */}
        <section>
          <Reveal>
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <p className={`${tf} text-xs font-bold tracking-[0.28em] text-[#f2c62e]`}>MY JOURNEY</p>
                <h2 className={`${tf} mt-2 text-3xl font-bold sm:text-4xl`}>อีเวนต์ของฉัน</h2>
              </div>
            </div>
          </Reveal>
          {mine.length ? (
            <ol className="relative space-y-3 before:absolute before:bottom-6 before:left-[1.4rem] before:top-6 before:w-px before:bg-linear-to-b before:from-[#f2c62e]/60 before:to-transparent">
              {mine.map((e, i) => (
                <li key={e.id}>
                  <Reveal delay={i * 70}>
                    <div className="relative flex flex-wrap items-center gap-4 rounded-2xl border border-white/[0.07] bg-[#101213] p-4 pl-16 transition-colors hover:border-white/15 sm:p-5 sm:pl-16">
                      <span className="absolute left-[1.05rem] top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-[#f2c62e] shadow-[0_0_0_5px_rgb(242_198_46/0.15)]" />
                      <span className={`${tf} w-16 text-3xl font-bold leading-none text-white/80`}>{e.event.ageGroup}</span>
                      <div className="min-w-0 flex-1">
                        <Link href={`/talent-id/events/${e.event.code}`} className={`${tf} text-lg font-bold transition-colors hover:text-[#f2c62e]`}>
                          {e.event.name}
                        </Link>
                        <p className="text-sm text-[#8f989c]">
                          {kindLabel(e.event.kind)} · {thDate(e.event.eventDate)} · {sessionLabel(e.event.session)}
                          {e.shown && e.team && ["SELECTED", "CONFIRMED"].includes(e.status) ? ` · ทีม ${e.team} · เบอร์ ${e.shirtNo ?? "—"} · เลข ${bibText(e.bib)}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <EntryStatusPill status={e.status} />
                        {e.status === "APPLIED" && (
                          <ResultForm action={withdrawApplication} quiet>
                            <input type="hidden" name="entryId" value={e.id} />
                            <button className="text-xs text-[#8f989c] underline-offset-4 hover:text-white hover:underline">ยกเลิกการสมัคร</button>
                          </ResultForm>
                        )}
                      </div>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          ) : (
            <Empty>ยังไม่ได้สมัครอีเวนต์ — เลือกอีเวนต์ที่เปิดรับด้านล่าง</Empty>
          )}
        </section>

        {/* ===== สมัครได้ ===== */}
        <section>
          <Reveal>
            <p className={`${tf} text-xs font-bold tracking-[0.28em] text-[#f2c62e]`}>OPEN FOR YOU</p>
            <h2 className={`${tf} mb-6 mt-2 text-3xl font-bold sm:text-4xl`}>อีเวนต์ที่คุณสมัครได้</h2>
          </Reveal>
          {open.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {open.map((ev, i) => (
                <Reveal key={ev.id} delay={(i % 3) * 110} className="h-full">
                  <EventCard
                    ev={ev}
                    footer={
                      <ResultForm action={applyToEvent} quiet>
                        <input type="hidden" name="code" value={ev.code} />
                        <button className={`${T.btn} min-h-12 w-full`}>
                          สมัครเข้าร่วม <ArrowRight className="h-4 w-4" />
                        </button>
                      </ResultForm>
                    }
                  />
                </Reveal>
              ))}
            </div>
          ) : (
            <Empty>ยังไม่มีอีเวนต์ที่ตรงกับรุ่นของคุณเปิดรับสมัคร</Empty>
          )}
        </section>
      </div>
    </>
  );
}
