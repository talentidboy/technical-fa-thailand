import type { CsCoach, CsPhoto } from "./changsuek";

// ทำเนียบหัวหน้าผู้ฝึกสอนทีมชาติไทยชุดใหญ่ → รายคน (คนที่คุมทีมหลายช่วงรวมเป็นคนเดียว) สำหรับหน้า /thailand-national-team/coaches/<slug>
// ลำดับในรายการ = ยุคที่ (คนสุดท้าย = คนปัจจุบัน) · slug มาจากชื่อภาษาอังกฤษ (ไม่มี = era-<ยุคแรก>)

export type CoachStint = { era: number; c: CsCoach };
export type CoachRecord = { p: number; w: number; d: number; l: number; pct: number };
export type CoachPerson = {
  slug: string;
  name: string;
  nameEn: string | null;
  country: string | null;
  photo: CsPhoto | null;
  stints: CoachStint[];
  current: boolean;
  record: CoachRecord | null;
  honours: string[];
};

const ascii = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// สถิติรวมทุกช่วงที่มีบันทึก (ช่วงเดียว = ใช้อัตราชนะตามต้นฉบับ)
function recordOf(stints: CoachStint[]): CoachRecord | null {
  const rec = stints.filter((s) => s.c.p);
  if (!rec.length) return null;
  const sum = (k: "p" | "w" | "d" | "l") => rec.reduce((a, s) => a + (s.c[k] ?? 0), 0);
  const p = sum("p");
  const w = sum("w");
  const pct = rec.length === 1 && rec[0].c.pct != null ? rec[0].c.pct : Math.round((w / p) * 1000) / 10;
  return { p, w, d: sum("d"), l: sum("l"), pct };
}

export function coachPeople(list: CsCoach[]): CoachPerson[] {
  const byName = new Map<string, CoachPerson>();
  list.forEach((c, i) => {
    let p = byName.get(c.name);
    if (!p) {
      p = { slug: "", name: c.name, nameEn: null, country: null, photo: null, stints: [], current: false, record: null, honours: [] };
      byName.set(c.name, p);
    }
    p.stints.push({ era: i + 1, c });
    p.nameEn ??= c.nameEn;
    p.country ??= c.country;
    p.photo ??= c.photo;
    for (const x of c.honours) if (!p.honours.includes(x)) p.honours.push(x);
  });
  const used = new Set<string>();
  const people = [...byName.values()];
  for (const p of people) {
    let slug = (p.nameEn && ascii(p.nameEn)) || `era-${p.stints[0].era}`;
    if (used.has(slug)) slug = `${slug}-${p.stints[0].era}`;
    used.add(slug);
    p.slug = slug;
    p.current = p.stints.some((s) => s.era === list.length);
    p.record = recordOf(p.stints);
  }
  return people;
}

export const coachHref = (slug: string) => `/thailand-national-team/coaches/${slug}`;
// ลิงก์ของโค้ชหนึ่งช่วง (ใช้ในรายการทุกยุค)
export const coachHrefOf = (people: CoachPerson[], c: CsCoach) => coachHref(people.find((p) => p.name === c.name)?.slug ?? "");
// ตัวอักษรแรกของชื่อ (ข้ามสระหน้า เ แ โ ใ ไ) ใช้แทนภาพของโค้ชที่ยังไม่มีภาพ
export const initialOf = (name: string) => name.match(/[ก-ฮA-Za-z]/)?.[0] ?? "?";
// ปี พ.ศ. ที่เริ่มคุมทีม (ตัวเลข 25xx ตัวแรกในช่วงเวลา)
export const startYear = (c: CsCoach) => Number(c.period.match(/25\d\d/)?.[0] ?? 0);
