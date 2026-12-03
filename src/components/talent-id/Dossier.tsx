import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import { Lock, Star } from "lucide-react";
import { ATTRIBUTE_GROUPS, GENDERS, be, bibText, footLabel, fullName, kindLabel, posLabel, thDate } from "@/lib/talent-id/constants";
import { averageGrade } from "@/lib/talent-id/data";
import { EntryStatusPill, Pill, T, tf } from "./TidUi";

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

const NUM: Record<string, string> = { GK: "1", DF: "4", MF: "8", FW: "9" };

export async function Dossier({ p, entries, staff = false }: { p: Player; entries: Entry[]; staff?: boolean }) {
  const evals = entries.flatMap((e) => e.evaluations ?? []);
  const attrs = averageAttributes(evals.map((e) => e.attributes as Record<string, number> | null));
  const grade = averageGrade(evals.map((e) => e.grade));
  const watch = evals.filter((e) => e.watch).length;
  const qr = await QRCode.toString(p.qrToken, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#111111", light: "#ffffff" } });
  const age = ageOf(p.dob);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(16rem,0.8fr)]">
        {/* หัวแฟ้ม */}
        <section className="relative isolate overflow-hidden rounded-2xl border border-[#51451e] bg-[radial-gradient(circle_at_82%_25%,rgb(242_198_46/0.18),transparent_32%),linear-gradient(115deg,#25251f,#171a1c_62%,#111315)] p-5 sm:p-7">
          <span aria-hidden className={`${tf} pointer-events-none absolute -bottom-14 right-4 -z-10 select-none text-[13rem] font-bold leading-none text-white/[0.04]`}>
            {NUM[p.position ?? ""] ?? "10"}
          </span>
          <div className="grid items-center gap-5 sm:grid-cols-[9rem_minmax(0,1fr)]">
            <div className="relative mx-auto aspect-3/4 w-32 overflow-hidden rounded-xl bg-linear-to-br from-[#e7c33b] via-[#7c6216] to-[#25251f] sm:mx-0 sm:w-36">
              {p.photoUrl ? (
                <Image src={p.photoUrl} alt={fullName(p)} fill sizes="144px" className="object-cover object-top" />
              ) : (
                <span className={`${tf} absolute inset-0 grid place-items-center text-6xl font-bold text-[#171717]/80`}>{p.firstName.slice(0, 1)}</span>
              )}
            </div>
            <div className="text-center sm:text-left">
              <p className={`${tf} text-[11px] font-bold tracking-[0.22em] text-[#f2c62e]`}>THAILAND · PLAYER DOSSIER</p>
              <h1 className={`${tf} mt-2 text-3xl font-bold leading-tight sm:text-4xl`}>{fullName(p)}</h1>
              {(p.nickname || p.nameEn) && <p className="text-sm text-[#c2c7c8]">{[p.nickname && `"${p.nickname}"`, p.nameEn].filter(Boolean).join(" · ")}</p>}
              <p className="mt-1 text-sm text-[#c2c7c8]">
                {posLabel(p.position)}
                {p.position2 ? ` / ${posLabel(p.position2)}` : ""} · {GENDERS[p.gender as "M" | "F"]} · รุ่นเกิด {be(p.birthYear) ?? "—"}
              </p>
              <p className={`${tf} mt-3 inline-flex rounded-lg border border-[#66551e] px-3 py-1.5 text-xs tracking-[0.15em] text-[#f2c62e]`}>OFFICIAL PLAYER ID · {p.code}</p>
            </div>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["สโมสร", p.club ?? "—"],
              ["โรงเรียน", p.school ?? "—"],
              ["ส่วนสูง", p.heightCm ? `${p.heightCm} ซม.` : "—"],
              ["น้ำหนัก", p.weightKg ? `${p.weightKg} กก.` : "—"],
              ["เท้าถนัด", footLabel(p.foot)],
              ["วันเกิด", p.dob ? thDate(p.dob, { day: "numeric", month: "short", year: "numeric" }) : "—"],
              ["อายุ", age != null ? `${age} ปี` : "—"],
              ["จังหวัด", p.province ?? "—"],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-[#30363a] bg-[#202427]/80 p-3">
                <dt className="text-[10px] text-[#90999d]">{k}</dt>
                <dd className="truncate text-sm font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ด้านข้าง: ผลสรุป + ตำแหน่ง */}
        <div className="grid gap-4">
          {staff ? (
            <section className="rounded-2xl border border-[#51451e] bg-linear-to-br from-[#282719] to-[#1a1e20] p-5">
              <p className={`${tf} flex items-center gap-1.5 text-[11px] font-bold tracking-[0.18em] text-[#f2c62e]`}>
                <Lock className="h-3.5 w-3.5" /> SCOUT SUMMARY · ภายใน
              </p>
              <div className="mt-2 flex items-end justify-between">
                <span className={`${tf} text-6xl font-bold leading-none text-[#f2c62e]`}>{grade ?? "—"}</span>
                <span className="flex items-center gap-1 text-sm text-[#f2c62e]">
                  <Star className="h-4 w-4 fill-current" /> {watch}
                </span>
              </div>
              <p className="mt-2 text-xs text-[#aeb5b7]">
                เกรดเฉลี่ยจากสเกาต์ {evals.filter((e) => e.grade).length} ครั้ง · ติดดาวน่าจับตามอง {watch} ครั้ง
              </p>
            </section>
          ) : (
            <section className="rounded-2xl border border-[#51451e] bg-linear-to-br from-[#282719] to-[#1a1e20] p-5">
              <p className={`${tf} text-[11px] font-bold tracking-[0.18em] text-[#f2c62e]`}>PLAYER JOURNEY</p>
              <p className={`${tf} mt-2 text-6xl font-bold leading-none text-[#f2c62e]`}>{entries.length}</p>
              <p className="mt-2 text-xs text-[#aeb5b7]">อีเวนต์ที่สมัคร/ได้รับเชิญ · ยืนยันแล้ว {entries.filter((e) => e.status === "CONFIRMED").length} ครั้ง</p>
            </section>
          )}
          <section className={`${T.card} p-5`}>
            <p className="text-sm font-bold">ตำแหน่งในสนาม</p>
            <Pitch main={p.position} second={p.position2} />
          </section>
        </div>
      </div>

      {/* ค่าสเตตัส + เรดาร์ (เฉพาะเจ้าหน้าที่ — มาจากผลประเมินของสเกาต์) */}
      {staff && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <section className="grid gap-3 md:grid-cols-3">
            {ATTRIBUTE_GROUPS.map((g) => (
              <div key={g.key} className={`${T.card} p-4`}>
                <h3 className={`${tf} mb-2 text-xs font-bold tracking-[0.12em] text-[#f2c62e]`}>{g.label}</h3>
                {g.items.map(([k, en, th]) => {
                  const v = attrs[k];
                  return (
                    <div key={k} className="flex items-center justify-between gap-2 border-b border-[#2b3033] py-1.5 text-xs last:border-0" title={th}>
                      <span className="text-[#d9dfdd]">{en}</span>
                      <span className={`${tf} min-w-7 rounded px-1.5 text-center text-sm font-bold ${v == null ? "text-[#5f686d]" : v >= 15 ? "bg-[#1c382b] text-[#67d39b]" : v >= 10 ? "bg-[#39331f] text-[#f2c62e]" : "bg-[#422629] text-[#ff9a9a]"}`}>{v ?? "–"}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </section>
          <section className={`${T.card} p-4`}>
            <div className="flex items-center justify-between">
              <p className={`${tf} text-sm font-bold`}>ATTRIBUTE ANALYSIS</p>
              <Pill tone={Object.keys(attrs).length ? "green" : "slate"}>{Object.keys(attrs).length ? "จากผลประเมิน" : "ยังไม่มีค่าสเตตัส"}</Pill>
            </div>
            <Radar attrs={attrs} />
          </section>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        {/* ประวัติอีเวนต์ */}
        <section className={`${T.card} p-5`}>
          <h2 className="font-bold">ประวัติอีเวนต์</h2>
          {entries.length ? (
            <ol className="mt-3 space-y-2">
              {entries.map((e) => (
                <li key={e.id} className="grid grid-cols-[0.75rem_minmax(0,1fr)_auto] items-start gap-3 rounded-xl bg-[#1b2022] p-3">
                  <span className="mt-1.5 h-2.5 w-2.5 rounded-full bg-[#f2c62e] shadow-[0_0_0_4px_#453a18]" />
                  <div className="min-w-0">
                    {staff ? (
                      <Link href={`/talent-id/manage/events/${e.event.id}`} className="font-semibold hover:text-[#f2c62e]">
                        {e.event.name}
                      </Link>
                    ) : (
                      <p className="font-semibold">{e.event.name}</p>
                    )}
                    <p className="text-[11px] text-[#9aa2a7]">
                      {kindLabel(e.event.kind)} · {e.event.ageGroup} · {thDate(e.event.eventDate)}
                      {e.team ? ` · ทีม ${e.team} เบอร์ ${e.shirtNo ?? "—"} · เลข ${bibText(e.bib)}` : ""}
                      {e.checkedInAt ? " · มาถึงแล้ว" : ""}
                    </p>
                    {staff &&
                      e.evaluations?.map((x, k) => (
                        <p key={k} className="mt-1 text-[11px] text-[#e8dcae]">
                          <span className="font-bold">{x.grade ?? "–"}</span>
                          {x.watch ? " ★" : ""} {x.note ? `· ${x.note}` : ""} <span className="text-[#737d82]">({x.scout?.email ?? "สเกาต์"})</span>
                        </p>
                      ))}
                  </div>
                  <EntryStatusPill status={e.status} />
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 text-sm text-[#9aa2a7]">ยังไม่มีประวัติอีเวนต์</p>
          )}
        </section>

        {/* QR ประจำตัว */}
        <section className={`${T.card} p-5`}>
          <h2 className={`${tf} font-bold`}>PLAYER ID · QR CODE</h2>
          <p className="mt-1 text-xs text-[#9aa2a7]">เปิดหน้านี้ให้เจ้าหน้าที่สแกนที่จุดลงทะเบียน · เจ้าหน้าที่ตรวจสิทธิ์กับอีเวนต์ก่อนเช็กอิน</p>
          <div className="mx-auto mt-4 w-full max-w-[15rem] rounded-xl bg-white p-3 text-center text-[#111]">
            <div className="[&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
            <p className={`${tf} mt-1 text-sm font-bold tracking-[0.15em]`}>{p.code}</p>
          </div>
        </section>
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

// สนาม (แนวตั้ง) พร้อมจุดตำแหน่งหลัก/รอง
function Pitch({ main, second }: { main: string | null; second: string | null }) {
  const Y: Record<string, number> = { GK: 88, DF: 68, MF: 46, FW: 22 };
  return (
    <svg viewBox="0 0 100 100" className="mt-3 h-44 w-full" role="img" aria-label={`ตำแหน่ง ${posLabel(main)}`}>
      <rect x="10" y="4" width="80" height="92" rx="3" fill="#163423" stroke="#2f6b46" />
      <line x1="10" y1="50" x2="90" y2="50" stroke="#2f6b46" />
      <circle cx="50" cy="50" r="9" fill="none" stroke="#2f6b46" />
      <rect x="32" y="4" width="36" height="14" fill="none" stroke="#2f6b46" />
      <rect x="32" y="82" width="36" height="14" fill="none" stroke="#2f6b46" />
      {second && Y[second] != null && <circle cx="50" cy={Y[second]} r="5" fill="#f2c62e" opacity="0.5" />}
      {main && Y[main] != null && <circle cx="50" cy={Y[main]} r="6.5" fill="#67d39b" stroke="#0d0f10" strokeWidth="1.5" />}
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
      {[84, 63, 42, 21].map((r) => (
        <polygon key={r} points={ring(r)} fill="none" stroke="#343b3d" />
      ))}
      <polygon points={axes.map(([, v], i) => pt(i, (84 * v) / 100).join(",")).join(" ")} fill="rgb(242 198 46 / 0.25)" stroke="#f2c62e" strokeWidth="2" />
      {axes.map(([l], i) => {
        const [x, y] = pt(i, 102);
        return (
          <text key={l} x={x} y={y + 4} textAnchor="middle" className="fill-[#c0c7c8] text-[10px] font-bold">
            {l}
          </text>
        );
      })}
    </svg>
  );
}
