import Image from "next/image";
import Link from "next/link";
import { Lock, Pencil, QrCode } from "lucide-react";
import { ATTRIBUTE_GROUPS, GENDERS, PLAYER_QR_NOTE, be, bibText, footLabel, formatNationalId, fullName, maskNationalId, posLabel, thDate } from "@/lib/talent-id/constants";
import { averageGrade, playerQrSvg } from "@/lib/talent-id/data";
import { QrButton } from "./QrDialog";
import { EntryStatusPill, InfoLine, Pill, T, tf } from "./TidUi";
import { thaiTrack } from "@/lib/thai-tracking";

// แฟ้มนักกีฬา (PLAYER DOSSIER · ต้นแบบ v9) ใช้ทั้งฝั่งเจ้าหน้าที่และหน้าของนักกีฬา
// staff  = เห็นค่าสเตตัส/เรดาร์/ดัชนีพัฒนาการ (เฉลี่ยจากสเกาต์) + เกรด ดาว บันทึก (ข้อมูลภายใน)
// player = ช่องสเตตัสแสดงเป็น "ข้อมูลภายใน" (ผลประเมินทั้งหมดเห็นเฉพาะเจ้าหน้าที่)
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
  userId?: number | null;
  nationalId?: string | null;
  email?: string | null;
  lineId?: string | null;
  extra?: unknown;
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

const SHIRT: Record<string, number> = { GK: 1, DF: 5, MF: 8, FW: 9 };
const RADAR = ["OFF", "DEF", "TEC", "MEN", "PHY", "VIS"] as const;

export async function Dossier({ p, entries, mode, editHref }: { p: Player; entries: Entry[]; mode: "staff" | "player"; editHref: string }) {
  const staff = mode === "staff";
  const evals = staff ? entries.flatMap((e) => e.evaluations ?? []) : [];
  const attrs = averageAttributes(evals.map((e) => e.attributes as Record<string, number> | null));
  const values = Object.values(attrs);
  const index = values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length / 20) * 100) : null;
  const grade = averageGrade(evals.map((e) => e.grade));
  const watch = evals.filter((e) => e.watch).length;
  const graded = evals.filter((e) => e.grade).length;
  const qr = await playerQrSvg(p.qrToken);
  const number = entries.find((e) => e.shirtNo)?.shirtNo ?? SHIRT[p.position ?? ""] ?? 10;
  const age = ageOf(p.dob);

  return (
    <div>
      <div className="grid gap-[14px] xl:grid-cols-[minmax(0,1.55fr)_minmax(260px,0.8fr)]">
        <div className="min-w-0">
          {/* หัวแฟ้ม */}
          <div className="grid items-center gap-6 rounded-xl border border-tid-line bg-tid-card p-6 sm:grid-cols-[140px_1fr]">
            <PlayerArt photo={p.photoUrl} name={fullName(p)} number={number} />
            <div className="min-w-0">
              <p className="text-sm text-tid-muted">
                Player ID <b className={`${tf} text-tid-gold-ink`}>{p.code}</b>
              </p>
              <h2 className="my-1.5 text-[clamp(24px,3vw,34px)] font-bold leading-tight">{fullName(p)}</h2>
              {(p.nickname || p.nameEn) && <p className="-mt-1 mb-1.5 text-sm text-tid-text-2">{[p.nickname && `“${p.nickname}”`, p.nameEn].filter(Boolean).join(" · ")}</p>}
              <p className="text-sm text-tid-text-2">
                {posLabel(p.position)} · {GENDERS[p.gender as "M" | "F"]} · รุ่นเกิด {be(p.birthYear) ?? "—"}
                {age != null ? ` · อายุ ${age} ปี` : ""}
              </p>
              {staff && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  <Pill tone={p.userId ? "green" : "slate"}>{p.userId ? "มีบัญชีนักกีฬา" : "เพิ่มโดยเจ้าหน้าที่"}</Pill>
                  {watch > 0 && <Pill tone="gold">★ น่าจับตามอง</Pill>}
                </div>
              )}
            </div>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-tid-line bg-tid-line sm:grid-cols-4">
            {[
              ["สโมสร", p.club ?? "—"],
              ["โรงเรียน", p.school ?? "—"],
              ["ส่วนสูง", p.heightCm ? `${p.heightCm} ซม.` : "—"],
              ["เท้าถนัด", footLabel(p.foot)],
            ].map(([k, v]) => (
              <div key={k} className="min-w-0 bg-tid-card px-4 py-3">
                <dt className="text-xs text-tid-muted">{k}</dt>
                <dd className="mt-0.5 truncate text-sm font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="grid content-start gap-3">
          {/* ดัชนีพัฒนาการ */}
          <div className={`${T.card} p-5`}>
            <p className="text-sm text-tid-muted">ดัชนีพัฒนาการ</p>
            {staff ? (
              <>
                <div className="mt-1 flex items-end justify-between gap-3">
                  <span className={`${tf} text-[56px] font-bold leading-none text-tid-gold-ink`}>{index ?? "—"}</span>
                  <span aria-label={index != null ? `${Math.round(index / 20)} ดาว` : "ยังไม่มีคะแนน"} className="text-[15px] tracking-[3px] text-tid-gold-ink">
                    {index != null ? "★★★★★".slice(0, Math.round(index / 20)) + "☆☆☆☆☆".slice(0, 5 - Math.round(index / 20)) : "☆☆☆☆☆"}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-tid-muted">{index != null ? "คำนวณจากค่าสเตตัสเฉลี่ยของสเกาต์ · ข้อมูลภายใน" : "ยังไม่มีค่าสเตตัสจากการประเมิน"}</p>
                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-tid-line-soft pt-3">
                  <Pill tone="slate">เกรดเฉลี่ย {grade ?? "—"}</Pill>
                  <Pill tone="gold">★ {watch} ดาว</Pill>
                  <Pill tone="slate">{graded} การประเมิน</Pill>
                </div>
              </>
            ) : (
              <>
                <div className="mt-1 flex items-end justify-between gap-3">
                  <span className="flex h-12 items-center gap-2 text-tid-text-2">
                    <Lock className="h-6 w-6" />
                    <span className="text-lg font-bold">ข้อมูลภายใน</span>
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-tid-muted">ผลประเมินและค่าสเตตัสเห็นเฉพาะเจ้าหน้าที่</p>
              </>
            )}
          </div>
          <div className={`${T.card} p-5`}>
            <h3 className="mb-3 text-base font-semibold">ข้อมูลส่วนตัว</h3>
            <InfoLine label="วันเกิด / ปีเกิด">{p.dob ? thDate(p.dob, { day: "numeric", month: "short", year: "numeric" }) : `พ.ศ. ${be(p.birthYear) ?? "—"}`}</InfoLine>
            <InfoLine label="ตำแหน่ง">{[posLabel(p.position), p.position2 && posLabel(p.position2)].filter(Boolean).join(" / ")}</InfoLine>
            <InfoLine label="น้ำหนัก">{p.weightKg ? `${p.weightKg} กก.` : "—"}</InfoLine>
            <InfoLine label="จังหวัด">{p.province ?? "—"}</InfoLine>
            <InfoLine label="Player ID">{p.code}</InfoLine>
            <InfoLine label="เลขบัตรประชาชน">{staff ? formatNationalId(p.nationalId) : maskNationalId(p.nationalId)}</InfoLine>
            {staff && p.email && <InfoLine label="อีเมล">{p.email}</InfoLine>}
            {staff && p.lineId && <InfoLine label="ไลน์">{p.lineId}</InfoLine>}
            <Link href={editHref} className={`${T.btn2} mt-3 w-full`}>
              <Pencil className="h-4 w-4" /> {staff ? "แก้ไขข้อมูลนักกีฬา" : "แก้ไขข้อมูลของฉัน"}
            </Link>
          </div>
        </div>
      </div>

      <nav className="mb-3 mt-4 flex flex-wrap gap-[5px] border-b border-tid-line-mid pb-[9px]" aria-label="ส่วนของแฟ้ม">
        <a href="#attributes" className="rounded-lg bg-tid-gold-soft px-3 py-[9px] text-xs text-tid-gold-ink">
          ATTRIBUTES
        </a>
        <a href="#history" className="rounded-lg px-3 py-[9px] text-xs text-tid-muted hover:text-tid-text">
          ประวัติอีเวนต์
        </a>
        <a href="#qr" className="rounded-lg px-3 py-[9px] text-xs text-tid-muted hover:text-tid-text">
          PLAYER QR
        </a>
      </nav>

      {/* ค่าสเตตัส + เรดาร์ */}
      <div id="attributes" className="grid scroll-mt-24 gap-[14px] xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="grid gap-3 md:grid-cols-3">
          {ATTRIBUTE_GROUPS.map((g) => (
            <section key={g.key} className="rounded-xl border border-tid-line-mid bg-tid-card p-[13px]">
              <h4 className={`mb-2.5 text-[11px] font-bold ${thaiTrack(g.label, "tracking-[0.09em]")} text-tid-gold-ink`}>{g.label}</h4>
              {g.items.map(([k, en, th]) => (
                <div key={k} title={th} className="flex justify-between gap-2 border-b border-tid-line py-1.5 text-[11px] last:border-0">
                  <span>{en}</span>
                  {staff ? (
                    <em className={`${tf} font-extrabold not-italic ${attrs[k] != null ? "text-tid-gold-ink" : "text-tid-faint"}`}>{attrs[k] ?? "–"}</em>
                  ) : (
                    <Lock aria-label="ข้อมูลภายใน" className="h-3.5 w-3.5 text-tid-faint" />
                  )}
                </div>
              ))}
            </section>
          ))}
        </div>
        <section className="min-h-[300px] rounded-xl border border-tid-line bg-tid-card p-4">
          <div className="flex items-center justify-between gap-2">
            <b className="text-sm">แผนภาพค่าสเตตัส</b>
            {staff ? <Pill tone={values.length ? "green" : "slate"}>{values.length ? "จากผลประเมิน" : "ยังไม่มีข้อมูล"}</Pill> : <Pill tone="red">ข้อมูลภายใน</Pill>}
          </div>
          <Radar attrs={staff ? attrs : null} />
          <p className="text-center text-xs text-tid-muted">{staff ? "ค่าเฉลี่ยจากสเกาต์ทุกคน (1–20) · เห็นเฉพาะเจ้าหน้าที่" : "แผนภาพค่าสเตตัสจากการประเมินเป็นข้อมูลภายในของเจ้าหน้าที่"}</p>
        </section>
      </div>

      {/* ประวัติอีเวนต์ + QR */}
      <div id="history" className="mt-4 grid scroll-mt-24 gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <section className={`${T.card} p-5`}>
          <h3 className="mb-3 text-base font-semibold">{staff ? "ประวัติอีเวนต์" : "ประวัติอีเวนต์ของฉัน"}</h3>
          {entries.length ? (
            <ol className="grid gap-2.5">
              {entries.map((e) => (
                <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 border-b border-tid-line-soft pb-2.5 last:border-0 last:pb-0">
                  <div className="min-w-0">
                    {staff ? (
                      <Link href={`/talent-id/manage/events/${e.event.id}`} className="font-bold hover:text-tid-gold-ink">
                        {e.event.name}
                      </Link>
                    ) : (
                      <b>{e.event.name}</b>
                    )}
                    <small className="block text-xs text-tid-muted">
                      {e.event.ageGroup} · {thDate(e.event.eventDate)}
                      {e.team ? ` · ทีม ${e.team} เบอร์ ${e.shirtNo ?? "—"} · เลข ${bibText(e.bib)}` : ""}
                      {e.checkedInAt ? " · มาถึงแล้ว" : ""}
                    </small>
                    {staff &&
                      e.evaluations?.map((x, k) => (
                        <p key={k} className="mt-1.5 rounded-lg border border-tid-callout-line bg-tid-callout px-2.5 py-1.5 text-xs text-tid-callout-text">
                          <Lock className="mr-1 inline h-3 w-3" />
                          <b className="text-tid-gold-ink">{x.grade ?? "–"}</b>
                          {x.watch ? " ★" : ""} {x.note ? `· ${x.note}` : ""} <span className="text-tid-muted">({x.scout?.email ?? "สเกาต์"})</span>
                        </p>
                      ))}
                  </div>
                  <EntryStatusPill status={e.status} />
                </li>
              ))}
            </ol>
          ) : (
            <p className="py-6 text-center text-sm text-tid-muted">ยังไม่มีประวัติการเข้าร่วมอีเวนต์</p>
          )}
        </section>
        <section id="qr" className={`${T.card} scroll-mt-24 p-5`}>
          <h3 className="text-base font-semibold">QR ประจำตัว</h3>
          <p className="mb-4 mt-1 text-sm text-tid-muted">ใช้แสดงตัวตนที่จุดลงทะเบียน เจ้าหน้าที่จะตรวจสอบสิทธิ์กับอีเวนต์ก่อนเช็กอิน</p>
          <QrButton svg={qr} title={staff ? `QR ของ ${fullName(p)}` : "QR ประจำตัว"} code={p.code} note={staff ? undefined : PLAYER_QR_NOTE} className={`${T.btn} w-full justify-center`}>
            <QrCode className="h-4 w-4" /> แสดง QR
          </QrButton>
        </section>
      </div>
      {staff && <SourceData extra={p.extra} />}
    </div>
  );
}

// ข้อมูลเดิมจากแหล่งที่นำเข้า (Airtable) — ทุกช่องตามต้นฉบับ แยกตามตาราง · เห็นเฉพาะเจ้าหน้าที่
type SourceRecord = { table: string; id: string; fields: Record<string, unknown> };
function SourceData({ extra }: { extra: unknown }) {
  const x = (extra ?? {}) as { source?: string; importedAt?: string; records?: SourceRecord[]; notes?: string[]; mergedCodes?: string[]; mergedAt?: string };
  if (!x.records?.length) return null;
  const show = (v: unknown): React.ReactNode => {
    if (v === true) return "✓";
    if (Array.isArray(v)) return v.map(String).join(", ");
    if (typeof v === "string" && /^https?:\/\//.test(v))
      return (
        <a href={v} target="_blank" rel="noreferrer" className="break-all text-tid-gold-ink underline underline-offset-4">
          เปิดลิงก์
        </a>
      );
    return String(v);
  };
  return (
    <details className={`${T.card} mt-[14px] p-5`}>
      <summary className="cursor-pointer text-[15px] font-bold">
        ข้อมูลเดิมจาก {x.source ?? "แหล่งนำเข้า"} <span className="text-sm font-normal text-tid-muted">({x.records.length} ระเบียน · ข้อมูลภายใน)</span>
      </summary>
      {x.notes?.length ? (
        <ul className="mt-3 space-y-1 rounded-lg border border-tid-callout-line bg-tid-callout px-3 py-2 text-sm text-tid-callout-text">
          {x.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      ) : null}
      {x.records.map((r) => (
        <section key={r.id} className="mt-4">
          <h4 className="text-sm font-semibold text-tid-text-2">{r.table}</h4>
          <dl className="mt-2 grid gap-x-6 sm:grid-cols-2 xl:grid-cols-3">
            {Object.entries(r.fields).map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-3 border-b border-tid-line-soft py-1.5 text-xs">
                <dt className="text-tid-muted">{k}</dt>
                <dd className="whitespace-pre-line text-right font-semibold text-tid-text-2">{show(v)}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      {x.mergedCodes?.length ? (
        <p className="mt-4 text-xs text-tid-dim">
          รวมข้อมูลซ้ำจาก {x.mergedCodes.join(", ")}
          {x.mergedAt ? ` เมื่อ ${thDate(x.mergedAt)}` : ""} (Player ID เหล่านี้ถูกยกเลิก)
        </p>
      ) : null}
      {x.importedAt && <p className="mt-4 text-xs text-tid-dim">นำเข้าเมื่อ {thDate(x.importedAt, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>}
    </details>
  );
}

// รูปนักกีฬา (ไม่มีรูป = กรอบเรียบ + เบอร์เสื้อ แทนภาพคนวาด)
function PlayerArt({ photo, name, number }: { photo: string | null; name: string; number: number }) {
  return (
    <div className="relative mx-auto grid h-[175px] w-[140px] place-items-center overflow-hidden rounded-lg bg-tid-raised">
      {photo ? <Image src={photo} alt={name} fill sizes="140px" className="object-cover object-top" /> : <span className={`${tf} text-6xl font-bold text-tid-underline`}>{number}</span>}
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

// เรดาร์ 6 ด้าน (ค่าเฉลี่ย 1–20 → 0–100) · attrs = null → แสดงเฉพาะกรอบ (ข้อมูลภายใน)
function Radar({ attrs }: { attrs: Record<string, number> | null }) {
  const avg = (keys: string[]) => {
    const v = keys.map((k) => attrs?.[k]).filter((x): x is number => x != null);
    return v.length ? (v.reduce((a, b) => a + b, 0) / v.length / 20) * 100 : 0;
  };
  const vals = [
    avg(["finishing", "dribbling", "crossing"]),
    avg(["anticipation", "strength", "workRate"]),
    avg(["firstTouch", "passing", "technique"]),
    avg(["decisions", "composure", "teamwork"]),
    avg(["acceleration", "stamina", "pace", "agility", "balance"]),
    avg(["vision", "passing", "decisions"]),
  ];
  const pt = (i: number, r: number) => {
    const a = ((-90 + i * 60) * Math.PI) / 180;
    return [130 + Math.cos(a) * r, 112 + Math.sin(a) * r];
  };
  const ring = (r: number) => RADAR.map((_, i) => pt(i, r).join(",")).join(" ");
  const has = attrs && vals.some((v) => v > 0);
  return (
    <svg viewBox="0 0 260 240" className="my-1 block h-[240px] w-full" role="img" aria-label={has ? "แผนภาพค่าสเตตัส" : "ยังไม่มีค่าสเตตัส"}>
      <polygon points={ring(82)} fill="none" className="stroke-tid-line-strong" />
      <polygon points={ring(62)} fill="none" className="stroke-tid-line-mid" />
      <polygon points={ring(42)} fill="none" className="stroke-tid-line-mid" />
      {has && <polygon points={vals.map((v, i) => pt(i, (82 * v) / 100).join(",")).join(" ")} fill="rgba(242,198,46,.25)" className="stroke-tid-gold-ink" strokeWidth="2" />}
      {!attrs && (
        <text x="130" y="116" textAnchor="middle" className="fill-tid-faint text-[11px] font-bold">
          ข้อมูลภายใน
        </text>
      )}
      {RADAR.map((l, i) => {
        const [x, y] = pt(i, 104);
        return (
          <text key={l} x={x} y={y + 4} textAnchor="middle" className="fill-tid-text-2 text-[10px]">
            {l}
          </text>
        );
      })}
    </svg>
  );
}
