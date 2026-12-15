import Image from "next/image";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { tf } from "./TidUi";
import { footLabel, fullName, posLabel, thDate } from "@/lib/talent-id/constants";
import { ABOUT_QUESTIONS, FIELD_BY_KEY, IDP_STATUS, KSS_AREAS, KSS_COLS, PILLARS, RATING_TONE, idpText, projectedHeight, type IdpData } from "@/lib/talent-id/idp";
import { ageOn, type IdpRow } from "@/lib/talent-id/idp-data";

// เอกสาร IDP 1 คน (A4 · พื้นขาว) — ใช้ทั้งหน้าพิมพ์ของเจ้าหน้าที่ (พิมพ์ทีละคนหรือทั้งหมด) และของนักกีฬา (บันทึกเป็น PDF)
// audience "staff" = ครบทุกส่วน รวมความเห็นและระดับของโค้ช ผลทดสอบ สถิติ (ยกเว้นบันทึกส่วนตัวของโค้ช)
// audience "player" = คำตอบของนักกีฬา + แผนพัฒนาที่โค้ชวางไว้ (เมื่อโค้ชตรวจแล้ว) — ไม่มีระดับ/ความเห็นของโค้ช

const TONE: Record<string, string> = {
  green: "bg-[#e1f3e8] text-[#156c3d]",
  gold: "bg-[#fbf0c6] text-[#6b4f00]",
  red: "bg-[#fcebeb] text-[#ad2626]",
};

function Rating({ value }: { value: string }) {
  if (!value) return null;
  return <span className={`inline-block rounded-full px-2 py-px text-[9px] font-semibold ${TONE[RATING_TONE[value]] ?? "bg-neutral-100"}`}>{value}</span>;
}

function Sec({ n, title, right, children }: { n: number; title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-4">
      <h3 className="mb-1.5 flex items-center gap-2 border-b border-neutral-300 pb-1 text-[12px] font-bold text-neutral-900 break-after-avoid">
        <span className={`${tf} grid h-[15px] w-[15px] place-items-center rounded-[3px] bg-[#f2c62e] text-[10px] leading-none text-neutral-900`}>{n}</span>
        <span className="flex-1">{title}</span>
        {right}
      </h3>
      {children}
    </section>
  );
}

function Box({ k, v, span = "", tone = "" }: { k: string; v: React.ReactNode; span?: string; tone?: string }) {
  return (
    <div className={`break-inside-avoid rounded-[5px] border border-neutral-200 px-2 py-1 ${span} ${tone}`}>
      <p className="text-[8.5px] font-medium text-neutral-500">{k}</p>
      <div className="whitespace-pre-line text-[10.5px] font-semibold leading-snug text-neutral-900">{v || "—"}</div>
    </div>
  );
}

function Coach({ text }: { text: string }) {
  if (!text) return null;
  return (
    <p className="mt-1 whitespace-pre-line rounded-[4px] bg-[#f3f6fb] px-2 py-1 text-[9.5px] leading-snug text-[#1c3f78]">
      <b className="font-semibold">ความเห็นโค้ช · </b>
      {text}
    </p>
  );
}

export function IdpReport({ row, season, audience, printedAt = new Date() }: { row: IdpRow; season: number; audience: "staff" | "player"; printedAt?: Date }) {
  const { player: p, idp } = row;
  const d: IdpData = idp?.data ?? {};
  const v = (k: string) => idpText(d, k).trim();
  const staff = audience === "staff";
  const showPlan = staff || idp?.status === "REVIEWED";
  const age = ageOn(p.dob, printedAt);
  const proj = projectedHeight(d, p.gender);
  const role = v("primary_role") || posLabel(p.position);
  const tags = [v("age_group"), role, p.foot ? `เท้า${footLabel(p.foot)}` : "", p.club ?? "", v("international_caps") && Number(v("international_caps")) > 0 ? `ติดทีมชาติ ${v("international_caps")} นัด` : ""].filter(Boolean);
  const about = ABOUT_QUESTIONS.filter((a) => v(a.key));
  const kss = KSS_AREAS.filter((a) => KSS_COLS.some((c) => v(`${a.key}_${c.key}`)) || (staff && (v(`eval_${a.rating}_rating`) || v(`eval_${a.rating}_comments`))));
  const plans = [1, 2, 3, 4].filter((n) => v(`idp${n}_focus`) || v(`idp${n}_action`));
  const strengths = [1, 2, 3].map((n) => v(`strength${n}`)).filter(Boolean);
  const improves = [1, 2, 3].map((n) => v(`improve${n}`)).filter(Boolean);
  const group = (g: string) => [...FIELD_BY_KEY.values()].filter((f) => f.group === g && f.type !== "textarea" && f.type !== "url" && v(f.key));
  const tests = staff ? group("ทดสอบร่างกาย") : [];
  const matches = staff ? group("สรุปการแข่งขัน") : [];
  const hudl = staff ? group("สถิติ HUDL") : [];
  const coachSummary = staff && (v("eval_overall_rating") || v("eval_xfactor") || v("eval_potential"));
  let n = 0;
  const next = () => ++n;

  return (
    <article className="idp-sheet mx-auto w-full max-w-[210mm] bg-white text-[10.5px] leading-snug text-neutral-900 [print-color-adjust:exact]">
      {/* หัวเอกสาร */}
      <header className="grid grid-cols-[26mm_minmax(0,1fr)_auto] items-stretch gap-4 border-b-[3px] border-[#f2c62e] pb-3">
        <div className="relative h-[32mm] w-[26mm] overflow-hidden rounded-md bg-neutral-100">
          {p.photoUrl ? (
            <Image src={p.photoUrl} alt="" fill sizes="120px" className="object-cover object-top" />
          ) : (
            <span className="grid h-full place-items-center text-3xl font-bold text-neutral-400">{p.firstName.slice(0, 1)}</span>
          )}
        </div>
        <div className="flex min-w-0 flex-col justify-center">
          <p className="text-[10px] font-semibold text-[#8a6400]">แผนพัฒนารายบุคคล (IDP) · ปี {season}</p>
          <h2 className="mt-0.5 text-[22px] font-bold leading-tight">{fullName(p)}</h2>
          <p className="text-[11px] text-neutral-600">
            {p.nickname ? `"${p.nickname}" · ` : ""}Player ID <b className={tf}>{p.code}</b>
          </p>
          {tags.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {tags.map((t) => (
                <span key={t} className="rounded-[4px] border border-neutral-300 px-1.5 py-px text-[9.5px] font-medium text-neutral-700">
                  {t}
                </span>
              ))}
              {staff && <Rating value={v("eval_overall_rating")} />}
            </div>
          )}
        </div>
        <div className="flex flex-col items-end justify-between text-right">
          <BrandLogo tone="navy" className="h-11" />
          <div>
            <p className={`${tf} text-[22px] font-bold leading-none`}>{season}</p>
            {v("squad_number") && <p className={`${tf} text-[13px] font-bold text-neutral-500`}>#{v("squad_number")}</p>}
            {staff && <p className="mt-0.5 text-[8px] font-semibold text-neutral-500">เอกสารภายใน</p>}
          </div>
        </div>
      </header>

      {/* 1 ข้อมูลนักกีฬา */}
      <Sec n={next()} title="ข้อมูลนักกีฬา">
        <div className="grid grid-cols-5 gap-1">
          <Box k="วันเกิด" v={p.dob ? thDate(p.dob, { day: "numeric", month: "short", year: "numeric" }) : ""} />
          <Box k="อายุ" v={age != null ? `${age} ปี` : ""} />
          <Box k="ส่วนสูง" v={p.heightCm ? `${p.heightCm} ซม.` : ""} />
          <Box k="น้ำหนัก" v={p.weightKg ? `${p.weightKg} กก.` : ""} />
          <Box k="ตำแหน่งรอง" v={v("secondary_roles")} />
          <Box k="การศึกษา" v={v("education") || p.school || ""} span="col-span-2" />
          <Box k="โค้ช / ผู้ดูแล" v={v("mentor")} span="col-span-2" />
          <Box k="สโมสรก่อนหน้า" v={v("last_club")} />
          {v("parents_siblings") && <Box k="พ่อแม่ / พี่น้อง" v={v("parents_siblings")} span="col-span-3" />}
          {v("joined_year") && <Box k="เข้าทีมชาติ / แคมป์ครั้งแรก" v={v("joined_year")} span={v("parents_siblings") ? "col-span-2" : ""} />}
          {(v("father_height") || v("mother_height")) && (
            <>
              <Box k="ส่วนสูงพ่อ / แม่" v={`${v("father_height") || "—"} / ${v("mother_height") || "—"} ซม.`} span="col-span-2" />
              <Box k="ส่วนสูงเมื่อโตเต็มที่ (ประมาณ)" v={proj ? `~${proj} ซม.` : ""} span="col-span-3" />
            </>
          )}
        </div>
        {v("football_achievements") && <Box k="ผลงานและรางวัล" v={<span className="font-normal">{v("football_achievements")}</span>} span="mt-1 block" />}
        {v("injury_history") && <Box k="ประวัติการบาดเจ็บ" v={<span className="font-normal">{v("injury_history")}</span>} span="mt-1 block" tone="border-[#f0cbcb] bg-[#fff8f8]" />}
      </Sec>

      {/* 2 รู้จักตัวเอง */}
      {about.length > 0 && (
        <Sec n={next()} title="รู้จักตัวเอง">
          <div className="grid grid-cols-2 gap-x-4">
            {about.map((a, i) => (
              <div key={a.key} className={`break-inside-avoid border-b border-neutral-100 py-1 ${i === about.length - 1 && about.length % 2 ? "col-span-2" : ""}`}>
                <p className="text-[8.5px] font-medium text-neutral-500">{a.q}</p>
                <p className="whitespace-pre-line text-[10px] leading-snug text-neutral-800">{v(a.key)}</p>
              </div>
            ))}
          </div>
        </Sec>
      )}

      {/* 3 เป้าหมายและแนวทางพัฒนา */}
      <Sec n={next()} title="เป้าหมายและแนวทางพัฒนา">
        <div className="grid grid-cols-2 gap-1.5">
          <Box k="เป้าหมายระยะสั้น (3–6 เดือน)" v={<span className="font-normal">{v("goal_short")}</span>} tone="border-[#efdb92] bg-[#fffbea]" />
          <Box k="เป้าหมายระยะยาว (1 ปีขึ้นไป)" v={<span className="font-normal">{v("goal_long")}</span>} tone="border-[#c9d8f2] bg-[#f6f9ff]" />
        </div>
        <div className="mt-1.5 grid grid-cols-4 gap-1">
          {PILLARS.map((pl) => (
            <div key={pl.key} className="break-inside-avoid">
              <Box k={`ด้าน${pl.label}`} v={v(`dev_${pl.key}`)} />
              {staff && <Coach text={v(`dev_${pl.key}_comments`)} />}
            </div>
          ))}
        </div>
        {(strengths.length > 0 || improves.length > 0) && (
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            <div className="break-inside-avoid rounded-[5px] border border-[#bfe5cf] bg-[#f5fcf8] px-2 py-1">
              <p className="text-[8.5px] font-semibold text-[#156c3d]">จุดแข็ง</p>
              {strengths.map((s) => (
                <p key={s} className="text-[10px] text-[#0f4a2b]">
                  • {s}
                </p>
              ))}
              {staff && <Coach text={v("strength_comments")} />}
            </div>
            <div className="break-inside-avoid rounded-[5px] border border-[#f0cbcb] bg-[#fff8f8] px-2 py-1">
              <p className="text-[8.5px] font-semibold text-[#ad2626]">จุดที่ต้องพัฒนา</p>
              {improves.map((s) => (
                <p key={s} className="text-[10px] text-[#7a1b1b]">
                  • {s}
                </p>
              ))}
              {staff && <Coach text={v("improve_comments")} />}
            </div>
          </div>
        )}
      </Sec>

      {/* 4 KEEP / START / STOP */}
      {kss.length > 0 && (
        <Sec n={next()} title="KEEP / START / STOP — มุมมองของนักกีฬาในสนาม">
          <div className="space-y-1">
            {kss.map((a) => (
              <div key={a.key} className="break-inside-avoid overflow-hidden rounded-[5px] border border-neutral-200">
                <div className="flex items-center justify-between gap-2 bg-neutral-100 px-2 py-0.5">
                  <b className="text-[10px]">{a.title}</b>
                  {staff && <Rating value={v(`eval_${a.rating}_rating`)} />}
                </div>
                <div className="grid grid-cols-3 divide-x divide-neutral-200">
                  {KSS_COLS.map((c) => (
                    <div key={c.key} className="px-2 py-1">
                      <p className={`${tf} text-[9px] font-bold ${c.key === "keep" ? "text-[#156c3d]" : c.key === "start" ? "text-[#8a6400]" : "text-[#ad2626]"}`}>{c.label}</p>
                      <p className="whitespace-pre-line text-[9.5px] leading-snug text-neutral-800">{v(`${a.key}_${c.key}`) || "—"}</p>
                    </div>
                  ))}
                </div>
                {staff && v(`eval_${a.rating}_comments`) && <div className="px-2 pb-1">{<Coach text={v(`eval_${a.rating}_comments`)} />}</div>}
              </div>
            ))}
          </div>
        </Sec>
      )}

      {/* 5 แผนพัฒนา */}
      {showPlan && plans.length > 0 && (
        <Sec n={next()} title="แผนพัฒนาและวิธีวัดผล">
          <div className="space-y-1">
            {plans.map((k) => (
              <div key={k} className="break-inside-avoid rounded-[5px] border border-neutral-200 border-l-[3px] border-l-[#f2c62e] px-2 py-1">
                <p className="text-[10.5px] font-bold">
                  <span className={`${tf} mr-1.5 text-[#8a6400]`}>{k}</span>
                  {v(`idp${k}_focus`) || "—"}
                  {v(`idp${k}_area`) && <span className="ml-1.5 text-[9px] font-medium text-neutral-500">· {v(`idp${k}_area`)}</span>}
                </p>
                {v(`idp${k}_action`) && <p className="whitespace-pre-line text-[10px] text-neutral-700">วิธีฝึก: {v(`idp${k}_action`)}</p>}
                {v(`idp${k}_kpi`) && <p className="text-[10px] font-semibold text-[#1c3f78]">วัดผล: {v(`idp${k}_kpi`)}</p>}
              </div>
            ))}
          </div>
        </Sec>
      )}

      {/* 6 การประเมินของโค้ช (เจ้าหน้าที่) */}
      {coachSummary && (
        <Sec n={next()} title="การประเมินของโค้ช" right={<Rating value={v("eval_overall_rating")} />}>
          <div className="grid grid-cols-3 gap-1">
            <Box k="ระดับภาพรวม" v={v("eval_overall_rating")} />
            <Box k="จุดเด่นพิเศษ (X-Factor)" v={v("eval_xfactor")} span="col-span-2" />
            {v("eval_potential") && <Box k="ประเมินศักยภาพ" v={<span className="font-normal">{v("eval_potential")}</span>} span="col-span-3" />}
          </div>
        </Sec>
      )}

      {/* 7 ร่างกาย การแข่งขัน สถิติ (เจ้าหน้าที่) */}
      {(tests.length > 0 || matches.length > 0 || hudl.length > 0 || (staff && v("phys_sc_comments"))) && (
        <Sec n={next()} title="ผลทดสอบร่างกายและสถิติการแข่งขัน">
          {[
            ["ทดสอบร่างกาย", tests],
            ["สรุปการแข่งขัน", matches],
            ["สถิติ HUDL", hudl],
          ].map(([label, list]) =>
            (list as typeof tests).length ? (
              <div key={label as string} className="mb-1">
                <p className="mb-0.5 text-[9px] font-semibold text-neutral-500">{label as string}</p>
                <div className="grid grid-cols-6 gap-1">
                  {(list as typeof tests).map((f) => (
                    <Box key={f.key} k={f.label} v={v(f.key)} />
                  ))}
                </div>
              </div>
            ) : null,
          )}
          {v("phys_sc_comments") && <Coach text={v("phys_sc_comments")} />}
        </Sec>
      )}

      {/* ท้ายเอกสาร */}
      <footer className="mt-5 grid grid-cols-[1fr_1fr_1.2fr_1.2fr] items-end gap-4 border-t-2 border-neutral-800 pt-2 text-[9px] break-inside-avoid">
        <div>
          <p className="text-neutral-500">วันที่พิมพ์</p>
          <p className="font-semibold">{thDate(printedAt, { day: "numeric", month: "long", year: "numeric" })}</p>
        </div>
        <div>
          <p className="text-neutral-500">สถานะ</p>
          <p className="font-semibold">{idp ? IDP_STATUS[idp.status].short : "ยังไม่เริ่มกรอก"}</p>
        </div>
        <div className="text-center">
          <div className="mx-auto mb-1 mt-6 w-36 border-t border-neutral-400" />
          <p className="text-neutral-500">ลายมือชื่อนักกีฬา</p>
        </div>
        <div className="text-center">
          <div className="mx-auto mb-1 mt-6 w-36 border-t border-neutral-400" />
          <p className="text-neutral-500">ลายมือชื่อโค้ช{v("mentor") ? ` (${v("mentor")})` : ""}</p>
        </div>
      </footer>
    </article>
  );
}
