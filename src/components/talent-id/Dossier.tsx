import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import { Lock, Star } from "lucide-react";
import { ATTRIBUTE_GROUPS, GENDERS, be, bibText, footLabel, fullName, kindLabel, posLabel, thDate } from "@/lib/talent-id/constants";
import { averageGrade } from "@/lib/talent-id/data";
import { InView, Reveal } from "./TidMotion";
import { Emblem, EntryStatusPill, Pill, T, goldText, outline, tf } from "./TidUi";
import fx from "./tid.module.css";

// แฟ้มนักกีฬา (Player Dossier) แบบ Football Manager / scouting — ใช้ทั้งฝั่งเจ้าหน้าที่ (staff) และหน้าของนักกีฬาเอง
// ข้อมูลประเมินของสเกาต์ (เกรด ดาว บันทึก ค่าสเตตัส) แสดงเฉพาะ staff เท่านั้น
type Player = {
  code: string;
  gender: string;
  firstName: string;
  lastName: string;
  nickname: string | null;
  nameEn: string | null;
  dob: Date | null;
  birthYear: number | null;
  position: string | null;
  position2: string | null;
  foot: string | null;
  heightCm: number | null;
  weightKg: number | null;
  club: string | null;
  school: string | null;
  province: string | null;
  photoUrl: string | null;
  qrToken: string;
};
type Entry = {
  id: number;
  status: string;
  bib: number | null;
  team: number | null;
  shirtNo: number | null;
  checkedInAt: Date | null;
  event: { id: number; code: string; name: string; kind: string; ageGroup: string; eventDate: Date | null; status: string };
  evaluations?: { grade: string | null; watch: boolean; note: string | null; attributes: unknown; scout?: { email: string } }[];
};

// สีค่าสเตตัสแบบ FM (1–20)
const attrTone = (v: number) => (v >= 16 ? ["#67d39b", "text-[#67d39b]"] : v >= 11 ? ["#b9dd4f", "text-[#c9e46a]"] : v >= 6 ? ["#f2c62e", "text-[#f2c62e]"] : ["#ff7777", "text-[#ff8f8f]"]);
const GRADE_RING: Record<string, string> = { A: "#67d39b", B: "#8ebcff", C: "#f2c62e", D: "#ff7777" };

export async function Dossier({ p, entries, staff = false }: { p: Player; entries: Entry[]; staff?: boolean }) {
  const evals = entries.flatMap((e) => e.evaluations ?? []);
  const attrs = averageAttributes(evals.map((e) => e.attributes as Record<string, number> | null));
  const grade = averageGrade(evals.map((e) => e.grade));
  const watch = evals.filter((e) => e.watch).length;
  const qr = await QRCode.toString(p.qrToken, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#111111", light: "#ffffff" } });
  const age = ageOf(p.dob);
  const confirmed = entries.filter((e) => e.status === "CONFIRMED").length;
  const arrived = entries.filter((e) => e.checkedInAt).length;

  return (
    <div className="space-y-5">
      {/* ===== หัวแฟ้ม ===== */}
      <section className={`${fx.rise} relative isolate overflow-hidden rounded-[2rem] border border-[#f2c62e]/20 bg-[radial-gradient(ellipse_at_75%_20%,rgb(242_198_46/0.2),transparent_50%),linear-gradient(140deg,#1b1d17,#111314_55%,#0b0c0d)] p-6 sm:p-9`}>
        <span aria-hidden className="absolute inset-0 -z-10 bg-[repeating-linear-gradient(115deg,transparent_0_22px,rgb(255_255_255/0.022)_22px_23px)]" />
        <p aria-hidden className={`${tf} ${outline} pointer-events-none absolute -bottom-10 -right-2 -z-10 select-none whitespace-nowrap text-[10rem] font-bold uppercase leading-none sm:text-[15rem]`}>
          {p.nameEn?.trim().split(/s+/).at(-1) ?? p.position ?? "TID"}
        </p>
        <div className="grid items-center gap-8 lg:grid-cols-[14rem_minmax(0,1fr)_auto]">
          {/* รูป */}
          <div className="relative mx-auto aspect-3/4 w-48 rounded-[24px] bg-linear-to-br from-[#fff1a8] via-[#f2c62e] to-[#6d4a00] p-[2px] shadow-[0_40px_70px_-30px_rgb(242_198_46/0.55)] sm:w-56">
            <div className={`${fx.sheen} relative h-full overflow-hidden rounded-[22px] bg-[radial-gradient(circle_at_30%_0%,#40361a,#0d0e0f_62%)]`}>
              {p.photoUrl ? (
                <Image src={p.photoUrl} alt={fullName(p)} fill sizes="224px" className="object-cover object-top" />
              ) : (
                <span aria-hidden className={`${tf} ${goldText} absolute inset-0 grid place-items-center text-[8rem] font-bold`}>
                  {p.firstName.slice(0, 1)}
                </span>
              )}
              <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-black/80 to-transparent" />
              <span className="absolute bottom-3 left-3 flex items-center gap-1.5">
                <Emblem className="h-6 w-6" />
                <span className={`${tf} text-[11px] font-bold tracking-[0.16em] text-[#f2c62e]`}>{p.code}</span>
              </span>
            </div>
          </div>

          {/* ตัวตน */}
          <div className="text-center lg:text-left">
            <p className={`${tf} text-xs font-bold tracking-[0.28em] text-[#f2c62e]`}>THAILAND · PLAYER DOSSIER</p>
            <h1 className={`${tf} mt-3 text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl`}>{fullName(p)}</h1>
            {(p.nickname || p.nameEn) && <p className="mt-2 text-[#c9cfd0]">{[p.nickname && `"${p.nickname}"`, p.nameEn].filter(Boolean).join(" · ")}</p>}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
              {p.position && (
                <span className="flex items-center gap-2 rounded-full bg-[#f2c62e] py-1 pl-1 pr-3.5 text-sm font-bold text-[#151515]">
                  <span className={`${tf} grid h-7 min-w-7 place-items-center rounded-full bg-[#151515] px-1.5 text-xs text-[#f2c62e]`}>{p.position}</span>
                  {posLabel(p.position)}
                </span>
              )}
              {p.position2 && (
                <span className="flex items-center gap-2 rounded-full border border-white/15 py-1 pl-1 pr-3.5 text-sm font-semibold">
                  <span className={`${tf} grid h-7 min-w-7 place-items-center rounded-full bg-white/10 px-1.5 text-xs`}>{p.position2}</span>
                  {posLabel(p.position2)}
                </span>
              )}
              <Pill tone={p.gender === "F" ? "red" : "blue"}>{GENDERS[p.gender as "M" | "F"]}</Pill>
              <span className={`${tf} rounded-full border border-[#f2c62e]/40 px-3 py-1 text-xs font-bold tracking-[0.14em] text-[#f2c62e]`}>OFFICIAL PLAYER ID · {p.code}</span>
            </div>
            {/* ตัวเลขหลัก */}
            <dl className="mt-7 grid grid-cols-2 divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-black/25 sm:grid-cols-4 sm:divide-x">
              {[
                ["อายุ", age != null ? String(age) : "—", "ปี"],
                ["ส่วนสูง", p.heightCm ? String(p.heightCm) : "—", "ซม."],
                ["น้ำหนัก", p.weightKg ? String(p.weightKg) : "—", "กก."],
                ["เท้าถนัด", footLabel(p.foot), ""],
              ].map(([k, v, u]) => (
                <div key={k} className="px-4 py-4 text-center">
                  <dd className={`${tf} text-3xl font-bold leading-none sm:text-4xl`}>
                    {v}
                    {u && v !== "—" && <span className="ml-1 text-sm font-semibold text-[#8f989c]">{u}</span>}
                  </dd>
                  <dt className="mt-2 text-[11px] font-medium tracking-wide text-[#8f989c]">{k}</dt>
                </div>
              ))}
            </dl>
          </div>

          {/* สรุปด้านขวา */}
          {staff ? (
            <div className="mx-auto w-48 rounded-3xl border border-[#f2c62e]/25 bg-black/35 p-5 text-center backdrop-blur-md">
              <p className={`${tf} flex items-center justify-center gap-1.5 text-[10px] font-bold tracking-[0.2em] text-[#f2c62e]`}>
                <Lock className="h-3 w-3" /> SCOUT SUMMARY
              </p>
              <div className="relative mx-auto mt-3 grid h-28 w-28 place-items-center">
                <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
                  <circle cx="50" cy="50" r="44" fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth="6" />
                  <circle cx="50" cy="50" r="44" fill="none" stroke={grade ? GRADE_RING[grade] : "#3a4044"} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${grade ? ({ A: 1, B: 0.75, C: 0.5, D: 0.25 }[grade] ?? 0) * 276 : 0} 276`} />
                </svg>
                <span className={`${tf} text-6xl font-bold leading-none`} style={{ color: grade ? GRADE_RING[grade] : "#5f686d" }}>
                  {grade ?? "—"}
                </span>
              </div>
              <p className="mt-3 flex items-center justify-center gap-1 text-sm font-bold text-[#f2c62e]">
                {Array.from({ length: Math.min(watch, 5) }, (_, i) => (
                  <Star key={i} className="h-4 w-4 fill-current" />
                ))}
                {watch === 0 && <span className="text-xs font-medium text-[#8f989c]">ยังไม่มีดาว</span>}
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-[#8f989c]">
                เกรดเฉลี่ยจาก {evals.filter((e) => e.grade).length} การประเมิน · ดาว {watch}
              </p>
            </div>
          ) : (
            <div className="mx-auto grid w-48 gap-2.5">
              {[
                ["อีเวนต์ทั้งหมด", entries.length],
                ["ยืนยันแล้ว", confirmed],
                ["ลงสนามแล้ว", arrived],
              ].map(([k, v], i) => (
                <div key={k} className={`rounded-2xl p-4 text-center ${i === 0 ? "bg-linear-to-br from-[#ffd94d] to-[#e2ad0c] text-[#151515]" : "border border-white/10 bg-black/30"}`}>
                  <p className={`${tf} text-4xl font-bold leading-none`}>{v}</p>
                  <p className={`mt-1.5 text-[11px] font-semibold ${i === 0 ? "text-[#151515]/70" : "text-[#8f989c]"}`}>{k}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ===== ข้อมูล + ตำแหน่ง ===== */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
        <Reveal>
          <section className={`${T.card} h-full p-6`}>
            <h2 className={`${tf} text-xs font-bold tracking-[0.24em] text-[#f2c62e]`}>PLAYER INFORMATION</h2>
            <dl className="mt-4 grid gap-x-6 sm:grid-cols-2">
              {[
                ["สโมสร", p.club ?? "—"],
                ["โรงเรียน", p.school ?? "—"],
                ["จังหวัด", p.province ?? "—"],
                ["วันเกิด", p.dob ? thDate(p.dob, { day: "numeric", month: "long", year: "numeric" }) : "—"],
                ["รุ่นปีเกิด", be(p.birthYear) ? `พ.ศ. ${be(p.birthYear)}` : "—"],
                ["ตำแหน่ง", `${posLabel(p.position)}${p.position2 ? ` / ${posLabel(p.position2)}` : ""}`],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4 border-b border-white/[0.06] py-3.5">
                  <dt className="text-sm text-[#8f989c]">{k}</dt>
                  <dd className="truncate text-right font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        </Reveal>
        <Reveal delay={120}>
          <section className={`${T.card} h-full p-6`}>
            <div className="flex items-center justify-between">
              <h2 className={`${tf} text-xs font-bold tracking-[0.24em] text-[#f2c62e]`}>POSITION MAP</h2>
              <span className="text-xs text-[#8f989c]">{posLabel(p.position)}</span>
            </div>
            <Pitch main={p.position} second={p.position2} />
          </section>
        </Reveal>
      </div>

      {/* ===== ค่าสเตตัส + เรดาร์ (เฉพาะเจ้าหน้าที่ — มาจากผลประเมินของสเกาต์) ===== */}
      {staff && (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
          <InView className="grid gap-4 md:grid-cols-3">
            {ATTRIBUTE_GROUPS.map((g, gi) => (
              <section key={g.key} className={`${T.card} p-5`}>
                <h3 className={`${tf} mb-3 text-xs font-bold tracking-[0.2em] text-[#f2c62e]`}>{g.label}</h3>
                {g.items.map(([k, en, th], i) => {
                  const v = attrs[k];
                  const [bar, txt] = v != null ? attrTone(v) : ["#3a4044", "text-[#5f686d]"];
                  return (
                    <div key={k} className="py-1.5" title={th}>
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="text-[#d9dfdd]">{en}</span>
                        <span className={`${tf} text-base font-bold ${txt}`}>{v ?? "–"}</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                        <div className={`${fx.bar} h-full rounded-full`} style={{ width: `${((v ?? 0) / 20) * 100}%`, background: bar, "--d": `${gi * 120 + i * 60}ms` } as React.CSSProperties} />
                      </div>
                    </div>
                  );
                })}
              </section>
            ))}
          </InView>
          <section className={`${T.card} p-5`}>
            <div className="flex items-center justify-between">
              <p className={`${tf} text-xs font-bold tracking-[0.24em] text-[#f2c62e]`}>ATTRIBUTE ANALYSIS</p>
              <Pill tone={Object.keys(attrs).length ? "green" : "slate"}>{Object.keys(attrs).length ? "จากผลประเมิน" : "ยังไม่มีค่าสเตตัส"}</Pill>
            </div>
            <Radar attrs={attrs} />
          </section>
        </div>
      )}

      {/* ===== ประวัติ + QR ===== */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <Reveal>
          <section className={`${T.card} h-full p-6`}>
            <h2 className={`${tf} text-xs font-bold tracking-[0.24em] text-[#f2c62e]`}>EVENT HISTORY</h2>
            {entries.length ? (
              <ol className="relative mt-5 space-y-3 before:absolute before:bottom-4 before:left-[0.45rem] before:top-4 before:w-px before:bg-linear-to-b before:from-[#f2c62e]/60 before:to-transparent">
                {entries.map((e) => (
                  <li key={e.id} className="relative pl-8">
                    <span className="absolute left-0 top-4 h-[0.95rem] w-[0.95rem] rounded-full border-[3px] border-[#101213] bg-[#f2c62e] shadow-[0_0_0_3px_rgb(242_198_46/0.2)]" />
                    <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4">
                      <div className="min-w-0">
                        <p className="flex items-baseline gap-2">
                          <span className={`${tf} text-xl font-bold text-[#f2c62e]`}>{e.event.ageGroup}</span>
                          {staff ? (
                            <Link href={`/talent-id/manage/events/${e.event.id}`} className="font-semibold hover:text-[#f2c62e]">
                              {e.event.name}
                            </Link>
                          ) : (
                            <span className="font-semibold">{e.event.name}</span>
                          )}
                        </p>
                        <p className="mt-0.5 text-xs text-[#8f989c]">
                          {kindLabel(e.event.kind)} · {thDate(e.event.eventDate)}
                          {e.team ? ` · ทีม ${e.team} เบอร์ ${e.shirtNo ?? "—"} · เลข ${bibText(e.bib)}` : ""}
                          {e.checkedInAt ? " · มาถึงแล้ว" : ""}
                        </p>
                        {staff &&
                          e.evaluations?.map((x, k) => (
                            <p key={k} className="mt-2 rounded-lg bg-[#f2c62e]/[0.07] px-2.5 py-1.5 text-xs text-[#e8dcae]">
                              <span className={`${tf} font-bold`} style={{ color: x.grade ? GRADE_RING[x.grade] : undefined }}>
                                {x.grade ?? "–"}
                              </span>
                              {x.watch ? " ★" : ""} {x.note ? `· ${x.note}` : ""} <span className="text-[#737d82]">({x.scout?.email ?? "สเกาต์"})</span>
                            </p>
                          ))}
                      </div>
                      <EntryStatusPill status={e.status} />
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-4 text-sm text-[#8f989c]">ยังไม่มีประวัติอีเวนต์</p>
            )}
          </section>
        </Reveal>

        {/* QR ประจำตัว — แบบบัตรผ่าน */}
        <Reveal delay={120}>
          <section id="qr" className="relative h-full scroll-mt-24 overflow-hidden rounded-2xl bg-linear-to-b from-[#ffd94d] to-[#e2ad0c] p-[2px]">
            <div className="flex h-full flex-col rounded-[14px] bg-[#0f1112]">
              <div className="flex items-center justify-between px-6 pt-6">
                <span className="flex items-center gap-2">
                  <Emblem className="h-8 w-8" />
                  <span className={`${tf} text-sm font-bold tracking-[0.18em]`}>PLAYER PASS</span>
                </span>
                <span className={`${tf} text-xs font-bold tracking-[0.14em] text-[#f2c62e]`}>{p.code}</span>
              </div>
              <div className="relative mx-auto my-6 w-full max-w-[15rem] rounded-2xl bg-white p-3 text-center text-[#111]">
                <div className="[&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
                <span aria-hidden className={`${fx.scan} absolute inset-x-3 h-0.5 bg-[#f2c62e] shadow-[0_0_12px_#f2c62e]`} />
              </div>
              <div className="relative mt-auto border-t-2 border-dashed border-white/10 px-6 py-5">
                <span aria-hidden className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-[#08090a]" />
                <span aria-hidden className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-[#08090a]" />
                <p className={`${tf} text-lg font-bold`}>{fullName(p)}</p>
                <p className="mt-1 text-xs leading-relaxed text-[#8f989c]">เปิดบัตรนี้ให้เจ้าหน้าที่สแกนที่จุดลงทะเบียน · เจ้าหน้าที่ตรวจสิทธิ์กับอีเวนต์ก่อนเช็กอิน</p>
              </div>
            </div>
          </section>
        </Reveal>
      </div>
      {!staff && <p className="text-center text-[11px] text-[#737d82]">ผลประเมินของสเกาต์เป็นข้อมูลภายในของสมาคมฯ ไม่แสดงในหน้านี้</p>}
    </div>
  );
}

// อายุ (ปีเต็ม) ณ วันนี้
function ageOf(dob: Date | null) {
  return dob ? Math.floor((Date.now() - dob.getTime()) / (365.25 * 24 * 3600 * 1000)) : null;
}

// ค่าเฉลี่ยค่าสเตตัสจากสเกาต์หลายคน
function averageAttributes(list: (Record<string, number> | null)[]) {
  const sum: Record<string, [number, number]> = {};
  for (const a of list) for (const [k, v] of Object.entries(a ?? {})) if (typeof v === "number") sum[k] = [(sum[k]?.[0] ?? 0) + v, (sum[k]?.[1] ?? 0) + 1];
  return Object.fromEntries(Object.entries(sum).map(([k, [s, n]]) => [k, Math.round(s / n)])) as Record<string, number>;
}

// สนาม (แนวตั้ง) พร้อมความร้อนรอบตำแหน่งหลัก/รอง
function Pitch({ main, second }: { main: string | null; second: string | null }) {
  const Y: Record<string, number> = { GK: 90, DF: 70, MF: 48, FW: 22 };
  const line = "rgb(255 255 255 / 0.28)";
  return (
    <svg viewBox="0 0 100 120" className="mx-auto mt-4 h-64 w-full max-w-[16rem]" role="img" aria-label={`ตำแหน่ง ${posLabel(main)}`}>
      <defs>
        <linearGradient id="dossier-grass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a4a2e" />
          <stop offset="1" stopColor="#0f2c1c" />
        </linearGradient>
        <radialGradient id="dossier-heat">
          <stop offset="0" stopColor="#ff6b3d" stopOpacity="0.95" />
          <stop offset="0.45" stopColor="#f2c62e" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f2c62e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="6" y="4" width="88" height="112" rx="4" fill="url(#dossier-grass)" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x="6" y={4 + i * 16} width="88" height="8" fill="rgb(255 255 255 / 0.025)" />
      ))}
      <rect x="10" y="8" width="80" height="104" fill="none" stroke={line} strokeWidth="0.8" />
      <line x1="10" y1="60" x2="90" y2="60" stroke={line} strokeWidth="0.8" />
      <circle cx="50" cy="60" r="10" fill="none" stroke={line} strokeWidth="0.8" />
      <rect x="30" y="8" width="40" height="16" fill="none" stroke={line} strokeWidth="0.8" />
      <rect x="30" y="96" width="40" height="16" fill="none" stroke={line} strokeWidth="0.8" />
      {second && Y[second] != null && <ellipse cx="50" cy={Y[second]} rx="26" ry="14" fill="url(#dossier-heat)" opacity="0.55" />}
      {main && Y[main] != null && (
        <>
          <ellipse cx="50" cy={Y[main]} rx="34" ry="18" fill="url(#dossier-heat)" />
          <circle cx="50" cy={Y[main]} r="4" fill="#fff" stroke="#0d0f10" strokeWidth="1.2" />
          <circle cx="50" cy={Y[main]} r="4" fill="none" stroke="#fff" strokeWidth="1" className={fx.ping} style={{ transformOrigin: `50px ${Y[main]}px`, transformBox: "view-box" }} />
        </>
      )}
    </svg>
  );
}

// เรดาร์ 6 ด้าน (คิดจากค่าสเตตัสเฉลี่ย 1–20 → 0–100)
function Radar({ attrs }: { attrs: Record<string, number> }) {
  const avg = (keys: string[]) => {
    const v = keys.map((k) => attrs[k]).filter((x): x is number => x != null);
    return v.length ? (v.reduce((a, b) => a + b, 0) / v.length / 20) * 100 : 0;
  };
  const axes: [string, number][] = [
    ["OFF", avg(["finishing", "dribbling", "crossing"])],
    ["DEF", avg(["anticipation", "strength", "workRate"])],
    ["TEC", avg(["firstTouch", "passing", "technique"])],
    ["MEN", avg(["decisions", "composure", "teamwork"])],
    ["PHY", avg(["acceleration", "stamina", "pace", "agility", "balance"])],
    ["VIS", avg(["vision", "passing", "decisions"])],
  ];
  const pt = (i: number, r: number) => {
    const a = ((-90 + i * 60) * Math.PI) / 180;
    return [130 + Math.cos(a) * r, 115 + Math.sin(a) * r];
  };
  const ring = (r: number) => axes.map((_, i) => pt(i, r).join(",")).join(" ");
  return (
    <svg viewBox="0 0 260 235" className="mt-2 w-full" role="img" aria-label="แผนภาพค่าสเตตัส">
      <defs>
        <radialGradient id="dossier-radar">
          <stop offset="0" stopColor="#f2c62e" stopOpacity="0.15" />
          <stop offset="1" stopColor="#f2c62e" stopOpacity="0.45" />
        </radialGradient>
      </defs>
      {[84, 63, 42, 21].map((r) => (
        <polygon key={r} points={ring(r)} fill="none" stroke="rgb(255 255 255 / 0.08)" />
      ))}
      {axes.map((_, i) => {
        const [x, y] = pt(i, 84);
        return <line key={i} x1="130" y1="115" x2={x} y2={y} stroke="rgb(255 255 255 / 0.06)" />;
      })}
      <polygon points={axes.map(([, v], i) => pt(i, (84 * v) / 100).join(",")).join(" ")} fill="url(#dossier-radar)" stroke="#f2c62e" strokeWidth="2" strokeLinejoin="round" />
      {axes.map(([l, v], i) => {
        const [x, y] = pt(i, 103);
        return (
          <text key={l} x={x} y={y + 4} textAnchor="middle" className="fill-[#c0c7c8] text-[10px] font-bold">
            {l} <tspan className="fill-[#f2c62e]">{v ? Math.round((v / 100) * 20) : ""}</tspan>
          </text>
        );
      })}
    </svg>
  );
}
