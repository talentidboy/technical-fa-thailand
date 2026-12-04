import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import { Lock, Star } from "lucide-react";
import { ATTRIBUTE_GROUPS, GENDERS, be, bibText, footLabel, fullName, kindLabel, posLabel, thDate } from "@/lib/talent-id/constants";
import { averageGrade } from "@/lib/talent-id/data";
import { EntryStatusPill, Pill, T, tf } from "./TidUi";

// แฟ้มนักกีฬา (ฝั่งเจ้าหน้าที่): ข้อมูลตัว · ตำแหน่ง · ผลสเกาต์ (ข้อมูลภายใน) · ค่าสเตตัส · ประวัติอีเวนต์ · QR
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
const attrTone = (v: number) => (v >= 16 ? "#1e9e5a" : v >= 11 ? "#7cb342" : v >= 6 ? "#e6b800" : "#d93b3b");
const GRADE_COLOR: Record<string, string> = { A: "#1e9e5a", B: "#2f6fdb", C: "#c99700", D: "#d93b3b" };

export async function Dossier({ p, entries, staff = false }: { p: Player; entries: Entry[]; staff?: boolean }) {
  const evals = entries.flatMap((e) => e.evaluations ?? []);
  const attrs = averageAttributes(evals.map((e) => e.attributes as Record<string, number> | null));
  const grade = averageGrade(evals.map((e) => e.grade));
  const watch = evals.filter((e) => e.watch).length;
  const qr = await QRCode.toString(p.qrToken, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#111111", light: "#ffffff" } });
  const age = ageOf(p.dob);

  return (
    <div className="space-y-4">
      {/* หัวแฟ้ม */}
      <section className={`${T.card} overflow-hidden`}>
        <div className="h-2 bg-[#f2c62e]" />
        <div className="grid items-center gap-6 p-5 sm:p-6 lg:grid-cols-[9rem_minmax(0,1fr)_auto]">
          <div className="relative mx-auto aspect-3/4 w-32 overflow-hidden rounded-xl bg-[#23272b] sm:w-36">
            {p.photoUrl ? (
              <Image src={p.photoUrl} alt={fullName(p)} fill sizes="144px" className="object-cover object-top" />
            ) : (
              <span aria-hidden className={`${tf} absolute inset-0 grid place-items-center text-6xl font-bold text-[#f2c62e]`}>
                {p.firstName.slice(0, 1)}
              </span>
            )}
          </div>
          <div className="text-center lg:text-left">
            <p className={`${tf} text-xs font-bold tracking-[0.18em] text-[#8a6200]`}>PLAYER ID · {p.code}</p>
            <h1 className={`${tf} mt-1 text-3xl font-bold leading-tight sm:text-4xl`}>{fullName(p)}</h1>
            {(p.nickname || p.nameEn) && <p className="text-sm text-[#5b6470]">{[p.nickname && `"${p.nickname}"`, p.nameEn].filter(Boolean).join(" · ")}</p>}
            <div className="mt-3 flex flex-wrap justify-center gap-1.5 lg:justify-start">
              {p.position && <Pill tone="gold">{posLabel(p.position)}</Pill>}
              {p.position2 && <Pill tone="slate">{posLabel(p.position2)}</Pill>}
              <Pill tone={p.gender === "F" ? "red" : "blue"}>{GENDERS[p.gender as "M" | "F"]}</Pill>
              <Pill tone="slate">รุ่นเกิด {be(p.birthYear) ?? "—"}</Pill>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                ["อายุ", age != null ? `${age} ปี` : "—"],
                ["ส่วนสูง", p.heightCm ? `${p.heightCm} ซม.` : "—"],
                ["น้ำหนัก", p.weightKg ? `${p.weightKg} กก.` : "—"],
                ["เท้าถนัด", footLabel(p.foot)],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-[#f6f7f8] px-3 py-2.5">
                  <dt className="text-[11px] text-[#5b6470]">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          {staff && (
            <div className="mx-auto w-44 rounded-2xl bg-[#23272b] p-4 text-center text-white">
              <p className="flex items-center justify-center gap-1.5 text-[10px] font-bold tracking-[0.18em] text-[#f2c62e]">
                <Lock className="h-3 w-3" /> SCOUT SUMMARY
              </p>
              <p className={`${tf} mt-1 text-6xl font-bold leading-none`} style={{ color: grade ? GRADE_COLOR[grade] : "#8a929b" }}>
                {grade ?? "—"}
              </p>
              <p className="mt-2 flex items-center justify-center gap-1 text-xs text-[#f2c62e]">
                <Star className="h-3.5 w-3.5 fill-current" /> {watch} ดาว
              </p>
              <p className="mt-1 text-[11px] text-white/60">เกรดเฉลี่ยจาก {evals.filter((e) => e.grade).length} การประเมิน</p>
            </div>
          )}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
        <section className={`${T.card} p-5`}>
          <h2 className="font-bold">ข้อมูลนักกีฬา</h2>
          <dl className="mt-2 grid gap-x-6 sm:grid-cols-2">
            {[
              ["สโมสร", p.club ?? "—"],
              ["โรงเรียน", p.school ?? "—"],
              ["จังหวัด", p.province ?? "—"],
              ["วันเกิด", p.dob ? thDate(p.dob, { day: "numeric", month: "long", year: "numeric" }) : "—"],
            ].map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 border-b border-[#eef0f2] py-3">
                <dt className="text-sm text-[#5b6470]">{k}</dt>
                <dd className="truncate text-right font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className={`${T.card} p-5`}>
          <h2 className="font-bold">ตำแหน่งในสนาม</h2>
          <Pitch main={p.position} second={p.position2} />
        </section>
      </div>

      {/* ค่าสเตตัส + เรดาร์ (เฉพาะเจ้าหน้าที่ — มาจากผลประเมินของสเกาต์) */}
      {staff && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
          <div className="grid gap-3 md:grid-cols-3">
            {ATTRIBUTE_GROUPS.map((g) => (
              <section key={g.key} className={`${T.card} p-4`}>
                <h3 className="mb-2 text-xs font-bold tracking-[0.14em] text-[#8a6200]">{g.label}</h3>
                {g.items.map(([k, en, th]) => {
                  const v = attrs[k];
                  return (
                    <div key={k} className="py-1.5" title={th}>
                      <div className="flex items-center justify-between text-[13px]">
                        <span>{en}</span>
                        <span className={`${tf} font-bold`} style={{ color: v != null ? attrTone(v) : "#9aa1a9" }}>
                          {v ?? "–"}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#eef0f2]">
                        <div className="h-full rounded-full" style={{ width: `${((v ?? 0) / 20) * 100}%`, background: v != null ? attrTone(v) : "transparent" }} />
                      </div>
                    </div>
                  );
                })}
              </section>
            ))}
          </div>
          <section className={`${T.card} p-4`}>
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold">ภาพรวมค่าสเตตัส</p>
              <Pill tone={Object.keys(attrs).length ? "green" : "slate"}>{Object.keys(attrs).length ? "จากผลประเมิน" : "ยังไม่มีค่าสเตตัส"}</Pill>
            </div>
            <Radar attrs={attrs} />
          </section>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
        <section className={`${T.card} p-5`}>
          <h2 className="font-bold">ประวัติอีเวนต์</h2>
          {entries.length ? (
            <ul className="mt-3 divide-y divide-[#eef0f2]">
              {entries.map((e) => (
                <li key={e.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    {staff ? (
                      <Link href={`/talent-id/manage/events/${e.event.id}`} className="font-semibold hover:text-[#8a6200]">
                        {e.event.name}
                      </Link>
                    ) : (
                      <p className="font-semibold">{e.event.name}</p>
                    )}
                    <p className="text-xs text-[#5b6470]">
                      {kindLabel(e.event.kind)} · {e.event.ageGroup} · {thDate(e.event.eventDate)}
                      {e.team ? ` · ทีม ${e.team} เบอร์ ${e.shirtNo ?? "—"} · เลข ${bibText(e.bib)}` : ""}
                      {e.checkedInAt ? " · มาถึงแล้ว" : ""}
                    </p>
                    {staff &&
                      e.evaluations?.map((x, k) => (
                        <p key={k} className="mt-1.5 rounded-lg bg-[#fff6d6] px-2.5 py-1.5 text-xs text-[#6b5200]">
                          <b style={{ color: x.grade ? GRADE_COLOR[x.grade] : undefined }}>{x.grade ?? "–"}</b>
                          {x.watch ? " ★" : ""} {x.note ? `· ${x.note}` : ""} <span className="text-[#8a929b]">({x.scout?.email ?? "สเกาต์"})</span>
                        </p>
                      ))}
                  </div>
                  <EntryStatusPill status={e.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-[#5b6470]">ยังไม่มีประวัติอีเวนต์</p>
          )}
        </section>
        <section id="qr" className={`${T.card} scroll-mt-24 p-5 text-center`}>
          <h2 className="text-left font-bold">QR ประจำตัว</h2>
          <div className="mx-auto mt-3 w-full max-w-[13rem] rounded-xl border border-[#e3e6ea] bg-white p-2">
            <div className="[&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
          </div>
          <p className={`${tf} mt-2 text-lg font-bold tracking-[0.12em]`}>{p.code}</p>
        </section>
      </div>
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
  const Y: Record<string, number> = { GK: 90, DF: 70, MF: 48, FW: 22 };
  const line = "rgb(255 255 255 / 0.55)";
  return (
    <svg viewBox="0 0 100 120" className="mx-auto mt-3 h-56 w-full max-w-[14rem]" role="img" aria-label={`ตำแหน่ง ${posLabel(main)}`}>
      <rect x="6" y="4" width="88" height="112" rx="4" fill="#3f9a5c" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x="6" y={4 + i * 16} width="88" height="8" fill="rgb(255 255 255 / 0.06)" />
      ))}
      <rect x="10" y="8" width="80" height="104" fill="none" stroke={line} strokeWidth="0.8" />
      <line x1="10" y1="60" x2="90" y2="60" stroke={line} strokeWidth="0.8" />
      <circle cx="50" cy="60" r="10" fill="none" stroke={line} strokeWidth="0.8" />
      <rect x="30" y="8" width="40" height="16" fill="none" stroke={line} strokeWidth="0.8" />
      <rect x="30" y="96" width="40" height="16" fill="none" stroke={line} strokeWidth="0.8" />
      {second && Y[second] != null && <circle cx="50" cy={Y[second]} r="5" fill="#ffffff" opacity="0.7" />}
      {main && Y[main] != null && <circle cx="50" cy={Y[main]} r="6.5" fill="#f2c62e" stroke="#23272b" strokeWidth="1.5" />}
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
        <polygon key={r} points={ring(r)} fill="none" stroke="#e3e6ea" />
      ))}
      <polygon points={axes.map(([, v], i) => pt(i, (84 * v) / 100).join(",")).join(" ")} fill="rgb(242 198 46 / 0.35)" stroke="#c99700" strokeWidth="2" />
      {axes.map(([l], i) => {
        const [x, y] = pt(i, 102);
        return (
          <text key={l} x={x} y={y + 4} textAnchor="middle" className="fill-[#4b535c] text-[10px] font-bold">
            {l}
          </text>
        );
      })}
    </svg>
  );
}
