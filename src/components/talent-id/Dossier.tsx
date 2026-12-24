import Image from "next/image";
import Link from "next/link";
import { Pencil, QrCode } from "lucide-react";
import {
  GENDERS,
  PLAYER_QR_NOTE,
  be,
  bibText,
  footLabel,
  formatNationalId,
  fullName,
  isPosition,
  maskNationalId,
  posLabel,
  posLabels,
  POSITION_INFO,
  teamName,
  thDate,
} from "@/lib/talent-id/constants";
import { averageGrade, playerQrSvg } from "@/lib/talent-id/data";
import { AbilityPanel } from "./AbilityPanel";
import { PhotoButtons } from "./PlayerPhoto";
import { averagePerf, readSheet } from "@/lib/talent-id/scout-sheet";
import { SheetSummary } from "./SheetSummary";
import { QrButton } from "./QrDialog";
import { EntryStatusPill, InfoLine, Pill, T, tf } from "./TidUi";

// แฟ้มนักกีฬา ใช้ทั้งฝั่งเจ้าหน้าที่และหน้าของนักกีฬา
// staff  = เห็นใบประเมินของสเกาต์ทุกใบ (ข้อมูลลับ) · player = ไม่มีผลประเมินเลย เห็นเฉพาะข้อมูลของตัวเองและประวัติอีเวนต์
type Player = {
  id: number;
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
  evaluations?: { grade: string | null; watch: boolean; note: string | null; attributes: unknown; scout?: { email: string; talentScout?: { name: string } | null } }[];
};

export async function Dossier({ p, entries, mode, editHref }: { p: Player; entries: Entry[]; mode: "staff" | "player"; editHref: string }) {
  const staff = mode === "staff";
  const evals = staff ? entries.flatMap((e) => e.evaluations ?? []) : [];
  const grade = averageGrade(evals.map((e) => e.grade));
  const watch = evals.filter((e) => e.watch).length;
  const perf = averagePerf(evals.map(readSheet));
  const qr = await playerQrSvg(p.qrToken);
  const number = entries.find((e) => e.shirtNo)?.shirtNo ?? (isPosition(p.position) ? POSITION_INFO[p.position].no : 10);
  const age = ageOf(p.dob);

  return (
    <div>
      <div className="grid gap-[14px] xl:grid-cols-[minmax(0,1.55fr)_minmax(260px,0.8fr)]">
        <div className="min-w-0">
          {/* หัวแฟ้ม */}
          <div className="grid items-center gap-6 rounded-xl border border-tid-line bg-tid-card p-6 sm:grid-cols-[140px_1fr]">
            <div className="mx-auto w-[140px] space-y-2 self-start">
              <PlayerArt photo={p.photoUrl} name={fullName(p)} number={number} />
              <PhotoButtons id={staff ? p.id : undefined} photo={p.photoUrl} />
            </div>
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
          {staff && (
            <div className={`${T.card} p-5`}>
              <h3 className="text-base font-semibold">ผลประเมิน</h3>
              {evals.length ? (
                <>
                  <p className="mt-2 text-lg font-bold">
                    เกรดเฉลี่ย {grade ?? "—"} <span className="ml-3">ฟอร์มเฉลี่ย {perf ?? "—"}</span>
                  </p>
                  <p className="mt-1 text-sm text-tid-muted">
                    จาก {evals.length} ใบ{watch ? ` · ติดดาว ${watch}` : ""} · เห็นเฉพาะเจ้าหน้าที่
                  </p>
                </>
              ) : (
                <p className="mt-1 text-sm text-tid-muted">ยังไม่มีสเกาต์ประเมิน</p>
              )}
            </div>
          )}
          <div className={`${T.card} p-5`}>
            <h3 className="mb-3 text-base font-semibold">ข้อมูลส่วนตัว</h3>
            <InfoLine label="วันเกิด / ปีเกิด">{p.dob ? thDate(p.dob, { day: "numeric", month: "short", year: "numeric" }) : `พ.ศ. ${be(p.birthYear) ?? "—"}`}</InfoLine>
            <InfoLine label="ตำแหน่ง">{posLabel(p.position)}</InfoLine>
            {p.position2 && <InfoLine label="ตำแหน่งรอง">{posLabels(p.position2)}</InfoLine>}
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

      <AbilityPanel p={p} staff={staff} />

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
                      {e.team ? ` · ทีม ${teamName(e.team)} เบอร์ ${e.shirtNo ?? "—"} · เลข ${bibText(e.bib)}` : ""}
                      {e.checkedInAt ? " · มาถึงแล้ว" : ""}
                    </small>
                    {staff &&
                      e.evaluations?.map((x, k) => (
                        <div key={k} className="mt-2.5 border-l-2 border-tid-gold pl-3">
                          <SheetSummary sheet={readSheet(x)} by={x.scout?.talentScout?.name ?? x.scout?.email ?? "สเกาต์"} />
                        </div>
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
  const x = (extra ?? {}) as { source?: string; importedAt?: string; records?: SourceRecord[]; notes?: string[]; mergedCodes?: string[]; mergedAt?: string; edits?: Record<string, unknown> };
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
        ข้อมูลเดิมจาก {x.source ?? "แหล่งนำเข้า"}{" "}
        <span className="text-sm font-normal text-tid-muted">
          ({x.records.length} ระเบียน · ต้นฉบับตอนนำเข้า{x.edits ? " — ค่าที่แก้แล้วดูในตารางนักกีฬา" : ""})
        </span>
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
