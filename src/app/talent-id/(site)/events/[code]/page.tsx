import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, Clock, MapPin, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getPlayerUser } from "@/lib/talent-id/data";
import { applyToEvent } from "@/app/talent-id/account-actions";
import { ResultForm } from "@/components/ui/ResultForm";
import { ACTIVE_ENTRY, GENDERS, be, bibText, kindLabel, fullName, playerStatus, resultVisible, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { eventPhoto } from "@/components/talent-id/EventCard";
import { Countdown, Reveal } from "@/components/talent-id/TidMotion";
import { EntryStatusPill, EventStatusPill, Pill, T, goldText, outline, tf } from "@/components/talent-id/TidUi";
import fx from "@/components/talent-id/tid.module.css";

export const dynamic = "force-dynamic";

// หน้าอีเวนต์ (สาธารณะ): โปสเตอร์ภาพจริง · สมัคร / สถานะของฉัน · ประกาศรายชื่อผู้มีสิทธิ์แยกตามทีม (ชื่อ-นามสกุล · เบอร์)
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
  const years = ev.birthYearFrom ? `พ.ศ. ${be(ev.birthYearFrom)}${ev.birthYearTo && ev.birthYearTo !== ev.birthYearFrom ? `–${be(ev.birthYearTo)}` : ""}` : "ทุกปีเกิด";
  const facts = [
    { icon: CalendarDays, label: "วันคัดเลือก", value: thDate(ev.eventDate, { weekday: "short", day: "numeric", month: "long", year: "numeric" }) },
    { icon: Clock, label: "รอบ", value: sessionLabel(ev.session) },
    { icon: MapPin, label: "สนาม", value: ev.venue ?? "แจ้งภายหลัง" },
    { icon: Users, label: "ปีเกิด", value: years },
  ];

  return (
    <>
      <section className="relative isolate -mt-16 overflow-hidden pt-16">
        <Image src={eventPhoto(ev.gender)} alt="" fill priority placeholder="blur" sizes="100vw" className={`${fx.kenburns} -z-20 object-cover object-[55%_35%]`} />
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-r from-[#08090a] via-[#08090a]/85 to-[#08090a]/30" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-[#08090a] via-transparent to-[#08090a]/60" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[repeating-linear-gradient(115deg,transparent_0_22px,rgb(255_255_255/0.025)_22px_23px)]" />
        <p aria-hidden className={`${tf} ${outline} pointer-events-none absolute -right-4 top-14 -z-10 select-none text-[16rem] font-bold leading-none tracking-tighter sm:text-[22rem]`}>{ev.ageGroup}</p>

        <div className="mx-auto grid max-w-7xl items-end gap-10 px-4 pb-14 pt-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_25rem] lg:px-8 lg:pb-20 lg:pt-16">
          <div>
            <Link href="/talent-id#events" className="inline-flex items-center gap-1.5 text-sm text-[#b9c0c3] transition-colors hover:text-white">
              <ArrowLeft className="h-4 w-4" /> อีเวนต์ทั้งหมด
            </Link>
            <div className={`${fx.rise} mt-6 flex flex-wrap gap-1.5`}>
              <Pill>{kindLabel(ev.kind)}</Pill>
              <Pill tone={ev.gender === "F" ? "red" : "blue"}>{GENDERS[ev.gender as "M" | "F"]}</Pill>
              <EventStatusPill status={ev.status} />
            </div>
            <p className={`${tf} ${goldText} ${fx.rise} mt-4 text-8xl font-bold leading-[0.85] tracking-tight sm:text-[9rem]`} style={{ "--d": "100ms" } as React.CSSProperties}>
              {ev.ageGroup}
            </p>
            <h1 className={`${tf} ${fx.rise} mt-3 max-w-3xl text-3xl font-bold leading-tight sm:text-5xl`} style={{ "--d": "200ms" } as React.CSSProperties}>
              {ev.name}
            </h1>
            <dl className="mt-8 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
              {facts.map((f, i) => (
                <div key={f.label} className={`${fx.rise} rounded-2xl border border-white/10 bg-black/40 p-4 backdrop-blur-md`} style={{ "--d": `${300 + i * 80}ms` } as React.CSSProperties}>
                  <dt className="flex items-center gap-1.5 text-[11px] font-semibold text-[#f2c62e]">
                    <f.icon className="h-3.5 w-3.5" /> {f.label}
                  </dt>
                  <dd className="mt-1.5 text-sm font-semibold leading-snug">{f.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* สมัคร / สถานะของฉัน */}
          <aside className={`${fx.rise} relative overflow-hidden rounded-3xl border border-white/15 bg-black/55 p-6 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.9)] backdrop-blur-xl`} style={{ "--d": "450ms" } as React.CSSProperties}>
            <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-transparent via-[#f2c62e] to-transparent" />
            {mine ? (
              <>
                <p className={`${tf} text-[11px] font-bold tracking-[0.22em] text-[#f2c62e]`}>YOUR STATUS</p>
                <div className="mt-3">
                  <EntryStatusPill status={mine.status} />
                </div>
                {mine.team ? (
                  <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                    {[
                      ["ทีม", String(mine.team)],
                      ["เบอร์", String(mine.shirtNo ?? "—")],
                      ["เลข 3 หลัก", bibText(mine.bib)],
                    ].map(([k, v], i) => (
                      <div key={k} className={`rounded-2xl p-3 ${i === 2 ? "bg-[#f2c62e] text-[#151515]" : "bg-white/[0.06]"}`}>
                        <p className={`${tf} text-3xl font-bold leading-none`}>{v}</p>
                        <p className="mt-1.5 text-[10px] font-semibold opacity-70">{k}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-[#a9b1b4]">{mine.status === "APPLIED" ? "สมัครแล้ว — รอประกาศรายชื่อผู้มีสิทธิ์" : "ทีมและเบอร์จะแสดงเมื่อเจ้าหน้าที่จัดทีมเสร็จ"}</p>
                )}
                <Link href="/talent-id/me" className={`${T.btn} mt-5 min-h-12 w-full`}>
                  หน้าของฉัน <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            ) : canApply ? (
              <>
                <p className={`${tf} flex items-center gap-2 text-[11px] font-bold tracking-[0.22em] text-[#f2c62e]`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#67d39b]" /> REGISTRATION OPEN
                </p>
                {ev.regCloseAt && (
                  <>
                    <p className="mt-3 text-xs font-semibold text-[#a9b1b4]">ปิดรับสมัครใน · {thDate(ev.regCloseAt)}</p>
                    <Countdown to={ev.regCloseAt.toISOString()} tone="dark" className={`${tf} mt-2`} />
                  </>
                )}
                {me ? (
                  eligible ? (
                    <ResultForm action={applyToEvent} successText="สมัครแล้ว — รอประกาศรายชื่อผู้มีสิทธิ์" className="mt-5">
                      <input type="hidden" name="code" value={ev.code} />
                      <p className="text-sm text-[#c9cfd0]">
                        สมัครด้วยโปรไฟล์ <span className={`${tf} font-bold text-[#f2c62e]`}>{me.player?.code}</span>
                      </p>
                      <button className={`${T.btn} mt-3 min-h-12 w-full text-base`}>สมัครเข้าร่วม</button>
                    </ResultForm>
                  ) : (
                    <p className="mt-5 rounded-xl bg-[#422629] px-4 py-3 text-sm text-[#ffbcbc]">โปรไฟล์ของคุณไม่ตรงกับเงื่อนไขของอีเวนต์นี้ (เพศ หรือ ปีเกิด)</p>
                  )
                ) : (
                  <div className="mt-5 space-y-2">
                    <Link href="/talent-id/register" className={`${T.btn} min-h-12 w-full text-base`}>
                      สมัครบัญชีนักกีฬา
                    </Link>
                    <Link href="/talent-id/login" className={`${T.btn2} min-h-12 w-full`}>
                      มีบัญชีแล้ว · เข้าสู่ระบบ
                    </Link>
                  </div>
                )}
              </>
            ) : (
              <>
                <p className={`${tf} text-[11px] font-bold tracking-[0.22em] text-[#f2c62e]`}>{ev.regMode === "INVITE" ? "INVITATION ONLY" : "REGISTRATION CLOSED"}</p>
                <p className={`${tf} mt-3 text-2xl font-bold`}>{ev.regMode === "INVITE" ? "อีเวนต์เรียกตัว" : "ปิดรับสมัครแล้ว"}</p>
                <p className="mt-2 text-sm leading-relaxed text-[#a9b1b4]">
                  {ev.regMode === "INVITE" ? "นักกีฬาที่ได้รับเชิญจะเห็นคำเชิญและกดยืนยันได้ในหน้าของตัวเอง" : listed.length ? "ดูรายชื่อผู้มีสิทธิ์ด้านล่าง" : "ติดตามประกาศรายชื่อผู้มีสิทธิ์ในหน้านี้"}
                </p>
              </>
            )}
          </aside>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-16 px-4 pb-24 pt-6 sm:px-6 lg:px-8">
        {ev.description && (
          <Reveal>
            <section className={`${T.card} p-6 sm:p-8`}>
              <h2 className={`${tf} text-xs font-bold tracking-[0.24em] text-[#f2c62e]`}>DETAILS</h2>
              <p className="mt-3 max-w-3xl whitespace-pre-line leading-relaxed text-[#c9cfd0]">{ev.description}</p>
            </section>
          </Reveal>
        )}

        {/* ประกาศรายชื่อผู้มีสิทธิ์ */}
        {listed.length > 0 && (
          <section id="list" className="scroll-mt-24">
            <Reveal>
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className={`${tf} text-xs font-bold tracking-[0.28em] text-[#f2c62e]`}>OFFICIAL LIST</p>
                  <h2 className={`${tf} mt-2 text-3xl font-bold sm:text-5xl`}>ประกาศรายชื่อผู้มีสิทธิ์</h2>
                </div>
                <p className={`${tf} text-right`}>
                  <span className={`${goldText} text-6xl font-bold leading-none`}>{listed.length}</span>
                  <span className="ml-2 text-sm text-[#a9b1b4]">คน{teams[0] != null ? ` · ${teams.length} ทีม` : ""}</span>
                </p>
              </div>
            </Reveal>
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {teams.map((t, i) => {
                const rows = listed.filter((e) => e.team === t);
                return (
                  <Reveal key={t ?? "none"} delay={(i % 3) * 110}>
                    <div className="overflow-hidden rounded-3xl border border-white/[0.08] bg-[#101213]">
                      <div className="flex items-center justify-between bg-linear-to-r from-[#f2c62e]/15 to-transparent px-5 py-4">
                        <p className={`${tf} text-2xl font-bold`}>{t != null ? `ทีม ${t}` : "รายชื่อ"}</p>
                        <span className="text-xs font-semibold text-[#a9b1b4]">{rows.length} คน</span>
                      </div>
                      <ul className="divide-y divide-white/[0.05]">
                        {rows.map((e) => (
                          <li key={e.id} className="flex items-center gap-3 px-5 py-3">
                            <span className={`${tf} grid h-10 w-10 flex-none place-items-center rounded-xl bg-white/[0.06] text-lg font-bold text-[#f2c62e]`}>{e.shirtNo ?? "–"}</span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-semibold">{fullName(e.player)}</span>
                              <span className={`${tf} block text-[11px] tracking-wider text-[#8f989c]`}>{e.player.code}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
