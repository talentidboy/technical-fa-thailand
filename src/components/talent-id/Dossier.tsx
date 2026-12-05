import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import { Lock, Pencil } from "lucide-react";
import { ATTRIBUTE_GROUPS, GENDERS, be, bibText, footLabel, fullName, posLabel, thDate } from "@/lib/talent-id/constants";
import { averageGrade } from "@/lib/talent-id/data";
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
  const qr = await QRCode.toString(p.qrToken, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#111111", light: "#ffffff" } });
  const number = entries.find((e) => e.shirtNo)?.shirtNo ?? SHIRT[p.position ?? ""] ?? 10;
  const age = ageOf(p.dob);

  return (
    <div>
      <div className="grid gap-[14px] xl:grid-cols-[minmax(0,1.55fr)_minmax(260px,0.8fr)]">
        <div className="min-w-0">
          {/* หัวแฟ้ม */}
          <div className="grid items-center gap-6 rounded-xl border border-[#2a2f33] bg-[#151819] p-6 sm:grid-cols-[140px_1fr]">
            <PlayerArt photo={p.photoUrl} name={fullName(p)} number={number} />
            <div className="min-w-0">
              <p className="text-sm text-[#9aa2a7]">
                Player ID <b className={`${tf} text-[#f2c62e]`}>{p.code}</b>
              </p>
              <h2 className="my-1.5 text-[clamp(24px,3vw,34px)] font-bold leading-tight">{fullName(p)}</h2>
              {(p.nickname || p.nameEn) && <p className="-mt-1 mb-1.5 text-sm text-[#c2c7c8]">{[p.nickname && `“${p.nickname}”`, p.nameEn].filter(Boolean).join(" · ")}</p>}
              <p className="text-sm text-[#c2c7c8]">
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
          <dl className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[#2a2f33] bg-[#2a2f33] sm:grid-cols-4">
            {[
              ["สโมสร", p.club ?? "—"],
              ["โรงเรียน", p.school ?? "—"],
              ["ส่วนสูง", p.heightCm ? `${p.heightCm} ซม.` : "—"],
              ["เท้าถนัด", footLabel(p.foot)],
            ].map(([k, v]) => (
              <div key={k} className="min-w-0 bg-[#151819] px-4 py-3">
                <dt className="text-xs text-[#9aa2a7]">{k}</dt>
                <dd className="mt-0.5 truncate text-sm font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="grid content-start gap-3">
          {/* ดัชนีพัฒนาการ */}
          <div className={`${T.card} p-5`}>
            <p className="text-sm text-[#9aa2a7]">ดัชนีพัฒนาการ</p>
            {staff ? (
              <>
                <div className="mt-1 flex items-end justify-between gap-3">
                  <span className={`${tf} text-[56px] font-bold leading-none text-[#f2c62e]`}>{index ?? "—"}</span>
                  <span aria-label={index != null ? `${Math.round(index / 20)} ดาว` : "ยังไม่มีคะแนน"} className="text-[15px] tracking-[3px] text-[#f2c62e]">
                    {index != null ? "★★★★★".slice(0, Math.round(index / 20)) + "☆☆☆☆☆".slice(0, 5 - Math.round(index / 20)) : "☆☆☆☆☆"}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#9aa2a7]">{index != null ? "คำนวณจากค่าสเตตัสเฉลี่ยของสเกาต์ · ข้อมูลภายใน" : "ยังไม่มีค่าสเตตัสจากการประเมิน"}</p>
                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#23282b] pt-3">
                  <Pill tone="slate">เกรดเฉลี่ย {grade ?? "—"}</Pill>
                  <Pill tone="gold">★ {watch} ดาว</Pill>
                  <Pill tone="slate">{graded} การประเมิน</Pill>
                </div>
              </>
            ) : (
              <>
                <div className="mt-1 flex items-end justify-between gap-3">
                  <span className="flex h-12 items-center gap-2 text-[#c2c7c8]">
                    <Lock className="h-6 w-6" />
                    <span className="text-lg font-bold">ข้อมูลภายใน</span>
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#9aa2a7]">ผลประเมินและค่าสเตตัสเห็นเฉพาะเจ้าหน้าที่</p>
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
            <Link href={editHref} className={`${T.btn2} mt-3 w-full`}>
              <Pencil className="h-4 w-4" /> {staff ? "แก้ไขข้อมูลนักกีฬา" : "แก้ไขข้อมูลของฉัน"}
            </Link>
          </div>
        </div>
      </div>

      <nav className="mb-3 mt-4 flex flex-wrap gap-[5px] border-b border-[#343a3e] pb-[9px]" aria-label="ส่วนของแฟ้ม">
        <a href="#attributes" className="rounded-lg bg-[#3a321b] px-3 py-[9px] text-xs text-[#f2c62e]">
          ATTRIBUTES
        </a>
        <a href="#history" className="rounded-lg px-3 py-[9px] text-xs text-[#9da5a8] hover:text-[#f5f5f1]">
          ประวัติอีเวนต์
        </a>
        <a href="#qr" className="rounded-lg px-3 py-[9px] text-xs text-[#9da5a8] hover:text-[#f5f5f1]">
          PLAYER QR
        </a>
      </nav>

      {/* ค่าสเตตัส + เรดาร์ */}
      <div id="attributes" className="grid scroll-mt-24 gap-[14px] xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="grid gap-3 md:grid-cols-3">
          {ATTRIBUTE_GROUPS.map((g) => (
            <section key={g.key} className="rounded-xl border border-[#343a3e] bg-[#1a1e20] p-[13px]">
              <h4 className={`mb-2.5 text-[11px] font-bold ${thaiTrack(g.label, "tracking-[0.09em]")} text-[#f2c62e]`}>{g.label}</h4>
              {g.items.map(([k, en, th]) => (
                <div key={k} title={th} className="flex justify-between gap-2 border-b border-[#2b3033] py-1.5 text-[11px] last:border-0">
                  <span>{en}</span>
                  {staff ? (
                    <em className={`${tf} font-extrabold not-italic ${attrs[k] != null ? "text-[#f2c62e]" : "text-[#5d666b]"}`}>{attrs[k] ?? "–"}</em>
                  ) : (
                    <Lock aria-label="ข้อมูลภายใน" className="h-3.5 w-3.5 text-[#6b7479]" />
                  )}
                </div>
              ))}
            </section>
          ))}
        </div>
        <section className="min-h-[300px] rounded-xl border border-[#2a2f33] bg-[#151819] p-4">
          <div className="flex items-center justify-between gap-2">
            <b className="text-sm">แผนภาพค่าสเตตัส</b>
            {staff ? <Pill tone={values.length ? "green" : "slate"}>{values.length ? "จากผลประเมิน" : "ยังไม่มีข้อมูล"}</Pill> : <Pill tone="red">ข้อมูลภายใน</Pill>}
          </div>
          <Radar attrs={staff ? attrs : null} />
          <p className="text-center text-xs text-[#9aa2a7]">{staff ? "ค่าเฉลี่ยจากสเกาต์ทุกคน (1–20) · เห็นเฉพาะเจ้าหน้าที่" : "แผนภาพค่าสเตตัสจากการประเมินเป็นข้อมูลภายในของเจ้าหน้าที่"}</p>
        </section>
      </div>

      {/* ประวัติอีเวนต์ + QR */}
      <div id="history" className="mt-4 grid scroll-mt-24 gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <section className={`${T.card} p-5`}>
          <h3 className="mb-3 text-base font-semibold">{staff ? "ประวัติอีเวนต์" : "ประวัติอีเวนต์ของฉัน"}</h3>
          {entries.length ? (
            <ol className="grid gap-2.5">
              {entries.map((e) => (
                <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 border-b border-[#23282b] pb-2.5 last:border-0 last:pb-0">
                  <div className="min-w-0">
                    {staff ? (
                      <Link href={`/talent-id/manage/events/${e.event.id}`} className="font-bold hover:text-[#f2c62e]">
                        {e.event.name}
                      </Link>
                    ) : (
                      <b>{e.event.name}</b>
                    )}
                    <small className="block text-xs text-[#9aa2a7]">
                      {e.event.ageGroup} · {thDate(e.event.eventDate)}
                      {e.team ? ` · ทีม ${e.team} เบอร์ ${e.shirtNo ?? "—"} · เลข ${bibText(e.bib)}` : ""}
                      {e.checkedInAt ? " · มาถึงแล้ว" : ""}
                    </small>
                    {staff &&
                      e.evaluations?.map((x, k) => (
                        <p key={k} className="mt-1.5 rounded-lg border border-[#4a3f1f] bg-[#1f1d16] px-2.5 py-1.5 text-xs text-[#e8dcae]">
                          <Lock className="mr-1 inline h-3 w-3" />
                          <b className="text-[#f2c62e]">{x.grade ?? "–"}</b>
                          {x.watch ? " ★" : ""} {x.note ? `· ${x.note}` : ""} <span className="text-[#9aa2a7]">({x.scout?.email ?? "สเกาต์"})</span>
                        </p>
                      ))}
                  </div>
                  <EntryStatusPill status={e.status} />
                </li>
              ))}
            </ol>
          ) : (
            <p className="py-6 text-center text-sm text-[#9aa2a7]">ยังไม่มีประวัติการเข้าร่วมอีเวนต์</p>
          )}
        </section>
        <section id="qr" className={`${T.card} scroll-mt-24 p-5`}>
          <h3 className="text-base font-semibold">QR ประจำตัว</h3>
          <p className="mb-3 mt-1 text-sm text-[#9aa2a7]">ใช้แสดงตัวตนที่จุดลงทะเบียน เจ้าหน้าที่จะตรวจสอบสิทธิ์กับอีเวนต์ก่อนเช็กอิน</p>
          <div className="grid min-h-[220px] place-items-center rounded-xl bg-white p-[13px] text-center text-[#111]">
            <div>
              <div className="mx-auto w-[170px] [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
              <small className={`${tf} mt-1 block text-sm font-extrabold`}>{p.code}</small>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

// รูปนักกีฬา (ไม่มีรูป = กรอบเรียบ + เบอร์เสื้อ แทนภาพคนวาด)
function PlayerArt({ photo, name, number }: { photo: string | null; name: string; number: number }) {
  return (
    <div className="relative mx-auto grid h-[175px] w-[140px] place-items-center overflow-hidden rounded-lg bg-[#202427]">
      {photo ? <Image src={photo} alt={name} fill sizes="140px" className="object-cover object-top" /> : <span className={`${tf} text-6xl font-bold text-[#4a5156]`}>{number}</span>}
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
      <polygon points={ring(82)} fill="none" stroke="#41494b" />
      <polygon points={ring(62)} fill="none" stroke="#343b3d" />
      <polygon points={ring(42)} fill="none" stroke="#343b3d" />
      {has && <polygon points={vals.map((v, i) => pt(i, (82 * v) / 100).join(",")).join(" ")} fill="rgba(242,198,46,.25)" stroke="#f2c62e" strokeWidth="2" />}
      {!attrs && (
        <text x="130" y="116" textAnchor="middle" className="fill-[#6b7479] text-[11px] font-bold">
          ข้อมูลภายใน
        </text>
      )}
      {RADAR.map((l, i) => {
        const [x, y] = pt(i, 104);
        return (
          <text key={l} x={x} y={y + 4} textAnchor="middle" className="fill-[#c0c7c8] text-[10px]">
            {l}
          </text>
        );
      })}
    </svg>
  );
}
