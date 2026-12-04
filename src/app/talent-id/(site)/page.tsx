import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import { ArrowRight, ArrowUpRight, BadgeCheck, CheckCircle2, ClipboardList, QrCode, Shirt, Telescope, UserPlus, UserRound } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getPlayerUser } from "@/lib/talent-id/data";
import { g15Bg, talentIdBg } from "@/lib/section-images";
import { GENDERS, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { EventCard } from "@/components/talent-id/EventCard";
import { Countdown, InView, Reveal } from "@/components/talent-id/TidMotion";
import { Emblem, SectionHead, T, goldText, outline, tf } from "@/components/talent-id/TidUi";
import fx from "@/components/talent-id/tid.module.css";

export const dynamic = "force-dynamic";

// หน้าแรก Talent ID (สาธารณะ): hero ภาพจริง + อีเวนต์ถัดไป · อีเวนต์เปิดรับสมัคร · ประกาศรายชื่อ · เส้นทางนักกีฬา · บัตร Player ID · ชาย/หญิง
const PATH = [
  { icon: UserPlus, title: "สมัครบัญชีนักกีฬา", text: "ผู้ปกครองสมัครให้ได้ รับ Player ID ถาวรทันที" },
  { icon: ClipboardList, title: "สมัครอีเวนต์", text: "เลือกรุ่นอายุที่ตรงกับปีเกิดของตัวเอง" },
  { icon: BadgeCheck, title: "ประกาศผู้มีสิทธิ์", text: "ได้สิทธิ์แล้วกดยืนยันการเข้าร่วมในหน้าของฉัน" },
  { icon: Shirt, title: "ทีม · เบอร์ · เลข 3 หลัก", text: "รู้ทีมและตำแหน่งของตัวเองก่อนวันคัดเลือก" },
  { icon: QrCode, title: "สแกน QR วันงาน", text: "เจ้าหน้าที่สแกนบัตร Player ID ลงทะเบียนหน้าสนาม" },
  { icon: Telescope, title: "สเกาต์ประเมิน", text: "ผลงานในสนามคือโอกาสถูกเรียกเข้าแคมป์รอบต่อไป" },
];
const TILES = [
  ["1 คน · 1 ID", "Player ID ถาวร ใช้ได้ทุกอีเวนต์"],
  ["ชาย · หญิง", "เปิดคัดเลือกทุกรุ่นอายุ"],
  ["QR", "ลงทะเบียนหน้างานในไม่กี่วินาที"],
  ["101–999", "เลข 3 หลักประจำตัววันคัดเลือก"],
];
const MARQUEE = ["TALENT IDENTIFICATION", "เส้นทางสู่ทีมชาติไทย", "FA THAILAND", "PLAYER PATHWAY", "ค้นหาดาวรุ่งทั่วประเทศ"];

export default async function TalentHome() {
  const [me, open, announced] = await Promise.all([
    getPlayerUser(),
    prisma.talentEvent.findMany({ where: { status: "OPEN", regMode: "APPLY" }, orderBy: [{ eventDate: "asc" }, { id: "asc" }] }),
    prisma.talentEvent.findMany({ where: { status: "ANNOUNCED" }, orderBy: { eventDate: "asc" }, take: 8 }),
  ]);
  const next = open[0];
  const byGender = { M: open.filter((e) => e.gender === "M").length, F: open.filter((e) => e.gender === "F").length };
  const sampleQr = await QRCode.toString("TALENT ID · FA THAILAND", { type: "svg", margin: 0, color: { dark: "#111111", light: "#ffffff" } });
  const loggedIn = !!me?.player;

  return (
    <>
      {/* ===== HERO ===== */}
      <section className="relative isolate -mt-16 flex h-[100svh] max-h-[980px] min-h-[680px] items-end overflow-hidden pt-16">
        <Image src={talentIdBg} alt="นักฟุตบอลเยาวชนทีมชาติไทยในวันคัดเลือก Talent ID" fill priority placeholder="blur" sizes="100vw" className={`${fx.kenburns} -z-20 object-cover object-[55%_35%]`} />
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-r from-[#08090a] via-[#08090a]/85 to-[#08090a]/15" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-[#08090a] via-[#08090a]/10 to-[#08090a]/60" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_60%,rgb(242_198_46/0.22),transparent_55%)]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[repeating-linear-gradient(115deg,transparent_0_22px,rgb(255_255_255/0.025)_22px_23px)]" />
        <p aria-hidden className={`${tf} ${outline} pointer-events-none absolute -right-[0.06em] bottom-[18%] -z-10 hidden select-none text-[19vw] font-bold leading-none tracking-tighter sm:block`}>TALENT</p>

        <div className="mx-auto grid w-full max-w-7xl items-end gap-10 px-4 pb-24 sm:px-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] lg:px-8 lg:pb-28">
          <div>
            <p className={`${fx.rise} inline-flex items-center gap-2.5 rounded-full border border-[#f2c62e]/30 bg-black/40 px-3.5 py-1.5 text-[11px] font-bold tracking-[0.24em] text-[#f2c62e] backdrop-blur-md`}>
              <span className="relative flex h-2 w-2">
                <span className={`${fx.ping} absolute inline-flex h-full w-full rounded-full bg-[#f2c62e]`} />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#f2c62e]" />
              </span>
              <span className={tf}>FA THAILAND · TALENT IDENTIFICATION</span>
            </p>
            <h1 className={`${tf} mt-6 text-[3.4rem] font-bold leading-[0.98] tracking-tight sm:text-[5.5rem] lg:text-[6.6rem]`}>
              <span className="block overflow-hidden pt-[0.16em]">
                <span className={fx.maskUp} style={{ "--d": "100ms" } as React.CSSProperties}>
                  เส้นทางสู่
                </span>
              </span>
              <span className="block overflow-hidden pt-[0.16em]">
                <span className={`${fx.maskUp} ${goldText}`} style={{ "--d": "240ms" } as React.CSSProperties}>
                  ทีมชาติไทย
                </span>
              </span>
              <span className="block overflow-hidden pt-[0.16em]">
                <span className={`${fx.maskUp} text-white/35`} style={{ "--d": "380ms" } as React.CSSProperties}>
                  เริ่มที่นี่
                </span>
              </span>
            </h1>
            <p className={`${fx.rise} mt-6 max-w-xl text-base leading-relaxed text-[#c9cfd0] sm:text-lg`} style={{ "--d": "520ms" } as React.CSSProperties}>
              คัดเลือกนักฟุตบอลเยาวชนชายและหญิงทุกรุ่นอายุ สมัครครั้งเดียว ได้ Player ID ติดตัวตลอดเส้นทาง ตั้งแต่วันคัดเลือกจนถึงแคมป์ทีมชาติ
            </p>
            <div className={`${fx.rise} mt-8 flex flex-wrap gap-3`} style={{ "--d": "640ms" } as React.CSSProperties}>
              <Link href={loggedIn ? "/talent-id/me" : "/talent-id/register"} className={`${T.btn} group min-h-14 rounded-2xl px-7 text-base`}>
                {loggedIn ? "ไปหน้าของฉัน" : "สมัครบัญชีนักกีฬา"} <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link href="#events" className="inline-flex min-h-14 items-center gap-2 rounded-2xl border border-white/20 bg-white/5 px-7 text-base font-semibold backdrop-blur-md transition-colors hover:border-white/40 hover:bg-white/10">
                ดูอีเวนต์ที่เปิดรับ
              </Link>
            </div>
          </div>

          {/* อีเวนต์ถัดไป */}
          <div className={`${fx.rise} hidden lg:block`} style={{ "--d": "760ms" } as React.CSSProperties}>
            {next ? (
              <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-black/50 p-6 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.9)] backdrop-blur-xl">
                <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-transparent via-[#f2c62e] to-transparent" />
                <p className={`${tf} flex items-center gap-2 text-[11px] font-bold tracking-[0.22em] text-[#f2c62e]`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#67d39b]" /> NEXT EVENT · OPEN
                </p>
                <p className={`${tf} ${goldText} mt-3 text-7xl font-bold leading-none`}>{next.ageGroup}</p>
                <p className={`${tf} mt-2 text-xl font-bold leading-snug`}>{next.name}</p>
                <p className="mt-1 text-sm text-[#a9b1b4]">
                  {GENDERS[next.gender as "M" | "F"]} · {thDate(next.eventDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {sessionLabel(next.session)}
                </p>
                {next.regCloseAt && (
                  <>
                    <p className="mt-5 text-xs font-semibold text-[#a9b1b4]">ปิดรับสมัครใน</p>
                    <Countdown to={next.regCloseAt.toISOString()} tone="dark" className={`${tf} mt-2`} />
                  </>
                )}
                <Link href={`/talent-id/events/${next.code}`} className={`${T.btn} mt-5 min-h-12 w-full`}>
                  ดูรายละเอียด / สมัคร <ArrowRight className="h-4 w-4" />
                </Link>
                {open.length > 1 && <p className="mt-3 text-center text-xs text-[#8f989c]">และอีก {open.length - 1} อีเวนต์ที่เปิดรับสมัคร</p>}
              </div>
            ) : (
              <div className="rounded-3xl border border-white/15 bg-black/50 p-6 backdrop-blur-xl">
                <Emblem className="h-12 w-12" />
                <p className={`${tf} mt-4 text-xl font-bold`}>ยังไม่มีอีเวนต์เปิดรับสมัคร</p>
                <p className="mt-2 text-sm leading-relaxed text-[#a9b1b4]">สมัครบัญชีนักกีฬาไว้ก่อน เมื่อเปิดรับสมัครจะเห็นอีเวนต์ที่ตรงกับรุ่นของคุณในหน้าของฉันทันที</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ===== จุดเด่น (ทับขอบล่างของ hero) ===== */}
      <div className="relative z-10 mx-auto -mt-14 grid max-w-7xl grid-cols-2 gap-3 px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
        {TILES.map(([big, small], i) => (
          <div
            key={big}
            className={`${fx.rise} rounded-2xl p-5 ${i === 0 ? "bg-linear-to-br from-[#ffd94d] to-[#e2ad0c] text-[#151515] shadow-[0_24px_50px_-24px_rgb(242_198_46/0.7)]" : "border border-white/10 bg-[#121516]/90 backdrop-blur-xl"}`}
            style={{ "--d": `${880 + i * 90}ms` } as React.CSSProperties}
          >
            <p className={`${tf} text-2xl font-bold leading-none sm:text-3xl`}>{big}</p>
            <p className={`mt-2 text-xs sm:text-sm ${i === 0 ? "text-[#151515]/75" : "text-[#a9b1b4]"}`}>{small}</p>
          </div>
        ))}
      </div>

      {/* ===== แถบตัวหนังสือวิ่ง ===== */}
      <div aria-hidden className="relative mt-16 -rotate-[1.5deg] overflow-hidden border-y border-[#f2c62e] bg-[#f2c62e] py-3.5 text-[#151515]">
        <div className={`${fx.marquee} flex w-max`}>
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0">
              {[...MARQUEE, ...MARQUEE].map((m, i) => (
                <span key={i} className={`${tf} flex items-center gap-6 pr-6 text-xl font-bold tracking-wide sm:text-2xl`}>
                  {m} <span className="text-base">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-28 px-4 py-24 sm:px-6 lg:space-y-36 lg:px-8 lg:py-32">
        {/* ===== อีเวนต์ที่เปิดรับสมัคร ===== */}
        <section id="events" className="scroll-mt-24">
          <Reveal>
            <SectionHead
              index="01"
              eyebrow="OPEN CALL"
              title={
                <>
                  อีเวนต์ที่<span className={goldText}>เปิดรับสมัคร</span>
                </>
              }
              desc="เลือกอีเวนต์ที่ตรงกับเพศและปีเกิดของคุณ สมัครด้วยบัญชีนักกีฬา แล้วรอประกาศรายชื่อผู้มีสิทธิ์"
            />
          </Reveal>
          {open.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {open.map((e, i) => (
                <Reveal key={e.id} delay={(i % 3) * 110} className="h-full">
                  <EventCard
                    ev={e}
                    footer={
                      <Link href={`/talent-id/events/${e.code}`} className={`${T.btn} min-h-12 w-full`}>
                        ดูรายละเอียด / สมัคร <ArrowRight className="h-4 w-4" />
                      </Link>
                    }
                  />
                </Reveal>
              ))}
            </div>
          ) : (
            <Reveal>
              <div className="relative isolate overflow-hidden rounded-3xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-16 text-center">
                <p aria-hidden className={`${tf} ${outline} pointer-events-none absolute inset-x-0 top-1/2 -z-10 -translate-y-1/2 select-none text-[9rem] font-bold leading-none`}>
                  SOON
                </p>
                <Emblem className="mx-auto h-14 w-14" />
                <p className={`${tf} mt-5 text-2xl font-bold`}>ยังไม่มีอีเวนต์เปิดรับสมัครในตอนนี้</p>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#a9b1b4]">สมัครบัญชีนักกีฬาไว้ก่อน เมื่อสมาคมฯ เปิดรับสมัคร อีเวนต์ที่ตรงกับรุ่นของคุณจะขึ้นในหน้าของฉัน</p>
                {!loggedIn && (
                  <Link href="/talent-id/register" className={`${T.btn} mt-6 min-h-12 px-6`}>
                    สมัครบัญชีนักกีฬา <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </Reveal>
          )}
        </section>

        {/* ===== ประกาศรายชื่อผู้มีสิทธิ์ ===== */}
        {announced.length > 0 && (
          <section>
            <Reveal>
              <SectionHead index="02" eyebrow="ANNOUNCEMENT" title="ประกาศรายชื่อผู้มีสิทธิ์" desc="ตรวจชื่อของคุณ ทีม และเบอร์เสื้อ แล้วกดยืนยันการเข้าร่วมในหน้าของฉัน" />
            </Reveal>
            <ul className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
              {announced.map((e, i) => (
                <li key={e.id}>
                  <Reveal delay={i * 70}>
                    <Link href={`/talent-id/events/${e.code}#list`} className="group grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-4 py-5 transition-colors hover:bg-white/[0.02] sm:grid-cols-[8rem_minmax(0,1fr)_auto] sm:px-3">
                      <span className={`${tf} ${goldText} text-4xl font-bold leading-none sm:text-5xl`}>{e.ageGroup}</span>
                      <span className="min-w-0">
                        <span className={`${tf} block truncate text-lg font-bold transition-colors group-hover:text-[#f2c62e] sm:text-xl`}>{e.name}</span>
                        <span className="block text-sm text-[#8f989c]">
                          {GENDERS[e.gender as "M" | "F"]} · {thDate(e.eventDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {sessionLabel(e.session)}
                        </span>
                      </span>
                      <span className="grid h-11 w-11 place-items-center rounded-full border border-white/15 transition-all group-hover:border-[#f2c62e] group-hover:bg-[#f2c62e] group-hover:text-[#151515]">
                        <ArrowUpRight className="h-5 w-5" />
                      </span>
                    </Link>
                  </Reveal>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ===== เส้นทางนักกีฬา ===== */}
        <section id="pathway" className="scroll-mt-24">
          <Reveal>
            <SectionHead
              index={announced.length ? "03" : "02"}
              eyebrow="THE PATHWAY"
              title={
                <>
                  จากวันสมัคร <span className="text-white/35">สู่</span> <span className={goldText}>วันคัดเลือก</span>
                </>
              }
              desc="ทุกขั้นตอนอยู่ในบัญชีนักกีฬาของคุณ ไม่ต้องกรอกเอกสารซ้ำ ไม่ต้องรอประกาศทางกระดาษ"
            />
          </Reveal>
          <InView className="relative">
            <svg aria-hidden className="absolute left-0 right-0 top-7 hidden h-2 w-full lg:block" preserveAspectRatio="none" viewBox="0 0 100 2">
              <line x1="4" y1="1" x2="96" y2="1" stroke="rgb(255 255 255 / 0.1)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              <line x1="4" y1="1" x2="96" y2="1" stroke="#f2c62e" strokeWidth="2" vectorEffect="non-scaling-stroke" pathLength={1} className={fx.draw} />
            </svg>
            <ol className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-6 lg:gap-3">
              {PATH.map((s, i) => (
                <li key={s.title}>
                  <Reveal delay={i * 120} className="h-full">
                    <div className="group h-full">
                      <span className="relative z-10 grid h-14 w-14 place-items-center rounded-2xl border border-[#f2c62e]/40 bg-[#0d0f10] text-[#f2c62e] shadow-[0_0_0_6px_#08090a] transition-colors duration-300 group-hover:bg-[#f2c62e] group-hover:text-[#151515]">
                        <s.icon className="h-6 w-6" />
                      </span>
                      <div className="mt-4">
                        <span className={`${tf} text-sm font-bold text-white/30`}>{String(i + 1).padStart(2, "0")}</span>
                        <p className={`${tf} mt-1 text-lg font-bold leading-snug`}>{s.title}</p>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#8f989c]">{s.text}</p>
                      </div>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          </InView>
        </section>

        {/* ===== บัตร Player ID ===== */}
        <section id="player-id" className="scroll-mt-24">
          <div className="relative isolate grid items-center gap-14 overflow-hidden rounded-[2rem] border border-white/[0.07] bg-[radial-gradient(ellipse_at_80%_40%,rgb(242_198_46/0.16),transparent_55%),linear-gradient(160deg,#141719,#0b0c0d)] px-6 py-14 sm:px-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:px-16 lg:py-20">
            <p aria-hidden className={`${tf} ${outline} pointer-events-none absolute -left-4 -top-6 -z-10 select-none text-[11rem] font-bold leading-none`}>
              ID
            </p>
            <Reveal>
              <p className={`${tf} flex items-center gap-3 text-xs font-bold tracking-[0.28em] text-[#f2c62e]`}>
                <span className="text-white/40">{announced.length ? "04" : "03"}</span>
                <span className="h-px w-10 bg-[#f2c62e]/60" />
                PLAYER ID
              </p>
              <h2 className={`${tf} mt-3 text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl`}>
                แฟ้มนักฟุตบอล
                <br />
                <span className={goldText}>ของคุณเอง</span>
              </h2>
              <p className="mt-4 max-w-lg leading-relaxed text-[#a9b1b4]">สมัครครั้งเดียว ได้รหัสนักกีฬาถาวรพร้อม QR ประจำตัว ใช้ได้กับทุกอีเวนต์ของ Talent ID ตลอดเส้นทางการเป็นนักฟุตบอล</p>
              <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                {["Player ID ถาวร 1 คน 1 รหัส", "QR ลงทะเบียนวันคัดเลือก", "ประวัติทุกอีเวนต์ที่เคยร่วม", "ทีม เบอร์ เลข 3 หลัก ก่อนวันงาน"].map((t) => (
                  <li key={t} className="flex items-center gap-2.5 text-sm font-medium">
                    <CheckCircle2 className="h-5 w-5 flex-none text-[#f2c62e]" /> {t}
                  </li>
                ))}
              </ul>
              {!loggedIn && (
                <Link href="/talent-id/register" className={`${T.btn} mt-8 min-h-12 px-6`}>
                  รับ Player ID ของคุณ <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </Reveal>

            {/* ตัวอย่างบัตร */}
            <Reveal delay={200} className="mx-auto">
              <div className={fx.float} style={{ "--r": "-4deg" } as React.CSSProperties}>
                <div className="relative aspect-[5/7] w-[290px] rounded-[30px] bg-linear-to-br from-[#fff1a8] via-[#f2c62e] to-[#6d4a00] p-[2px] shadow-[0_50px_90px_-35px_rgb(242_198_46/0.6)] sm:w-[330px]">
                  <div className={`${fx.sheen} relative flex h-full flex-col overflow-hidden rounded-[28px] bg-[radial-gradient(circle_at_30%_0%,#40361a,#0d0e0f_62%)] p-5`}>
                    <span aria-hidden className="absolute inset-0 bg-[repeating-linear-gradient(135deg,transparent_0_10px,rgb(242_198_46/0.04)_10px_11px)]" />
                    <div className="relative flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Emblem className="h-8 w-8" />
                        <span className={`${tf} text-sm font-bold tracking-[0.18em]`}>TALENT ID</span>
                      </span>
                      <span className={`${tf} text-[10px] font-bold tracking-[0.2em] text-[#f2c62e]`}>THAILAND</span>
                    </div>
                    <div className="relative mt-4 flex items-start justify-between">
                      <div>
                        <p className={`${tf} ${goldText} text-6xl font-bold leading-none`}>MF</p>
                        <p className="mt-1 text-xs text-[#c9cfd0]">กองกลาง</p>
                      </div>
                      <UserRound aria-hidden className="h-28 w-28 text-[#f2c62e]/25" strokeWidth={1} />
                    </div>
                    <div className="relative mt-auto">
                      <p className={`${tf} text-2xl font-bold leading-tight`}>ชื่อ นามสกุล</p>
                      <p className="text-xs text-[#a9b1b4]">ตัวอย่างบัตร · ข้อมูลจริงแสดงหลังสมัคร</p>
                      <div className="mt-4 flex items-end justify-between gap-3 border-t border-white/10 pt-4">
                        <div>
                          <p className="text-[10px] tracking-[0.2em] text-[#8f989c]">PLAYER ID</p>
                          <p className={`${tf} text-xl font-bold tracking-[0.12em] text-[#f2c62e]`}>TID-00000</p>
                        </div>
                        <div className="relative h-16 w-16 overflow-hidden rounded-lg bg-white p-1.5">
                          <div className="[&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: sampleQr }} />
                          <span aria-hidden className={`${fx.scan} absolute inset-x-0 h-0.5 bg-[#f2c62e] shadow-[0_0_10px_#f2c62e]`} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===== ชาย / หญิง ===== */}
        <section className="grid gap-5 md:grid-cols-2">
          {(
            [
              ["M", talentIdBg, "MEN'S PATHWAY", "object-[60%_40%]"],
              ["F", g15Bg, "WOMEN'S PATHWAY", "object-[50%_30%]"],
            ] as const
          ).map(([g, img, en, pos], i) => (
            <Reveal key={g} delay={i * 140}>
              <Link href="#events" className="group relative isolate flex h-[420px] flex-col justify-end overflow-hidden rounded-[2rem] border border-white/10 p-7 sm:p-9">
                <Image src={img} alt="" fill placeholder="blur" sizes="(min-width:768px) 50vw, 100vw" className={`-z-20 object-cover ${pos} transition-transform duration-[1.4s] ease-out group-hover:scale-[1.07]`} />
                <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-black via-black/55 to-black/10" />
                <span aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-1 origin-left scale-x-0 bg-[#f2c62e] transition-transform duration-700 group-hover:scale-x-100" />
                <p className={`${tf} text-xs font-bold tracking-[0.28em] text-[#f2c62e]`}>{en}</p>
                <p className={`${tf} mt-1 text-6xl font-bold leading-none sm:text-7xl`}>{GENDERS[g]}</p>
                <p className="mt-3 flex items-center gap-2 text-sm text-[#d5dadb]">
                  {byGender[g] ? `เปิดรับสมัคร ${byGender[g]} อีเวนต์` : "ยังไม่มีอีเวนต์เปิดรับสมัคร"}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </p>
              </Link>
            </Reveal>
          ))}
        </section>
      </div>

      {/* ===== ปิดท้าย ===== */}
      <section className="relative isolate overflow-hidden bg-linear-to-br from-[#ffd94d] via-[#f2c62e] to-[#d39a05] text-[#151515]">
        <span aria-hidden className="absolute inset-0 -z-10 bg-[repeating-linear-gradient(115deg,transparent_0_26px,rgb(0_0_0/0.05)_26px_27px)]" />
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-8 px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <Reveal>
            <p className={`${tf} text-xs font-bold tracking-[0.3em] text-[#151515]/60`}>YOUR PATHWAY STARTS HERE</p>
            <h2 className={`${tf} mt-2 text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl`}>พร้อมเริ่มเส้นทางของคุณหรือยัง</h2>
          </Reveal>
          <Reveal delay={150}>
            <Link href={loggedIn ? "/talent-id/me" : "/talent-id/register"} className="group inline-flex min-h-16 items-center gap-3 rounded-2xl bg-[#0b0c0d] px-8 text-lg font-bold text-[#f2c62e] shadow-[0_24px_50px_-20px_rgb(0_0_0/0.6)] transition-transform hover:-translate-y-1">
              {loggedIn ? "ไปหน้าของฉัน" : "สมัครบัญชีนักกีฬา"} <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
