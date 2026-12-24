import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { syncPlayerLogin } from "./data";
import { PLAYER_FIELDS, type PlayerField } from "./player-fields";
import { videoUrl } from "./scout-sheet";

// ฐานข้อมูลนักกีฬาแบบตาราง (ฝั่งเจ้าหน้าที่): โหลดทั้งชุด · รวมคนซ้ำ · ลบ · หาคนที่อาจซ้ำ

// ---------- คอลัมน์จากแหล่งนำเข้า (Airtable) — แก้ได้ในตาราง ----------
// ค่าที่เจ้าหน้าที่แก้เก็บใน extra.edits (null = ลบค่า) และใช้แทนต้นฉบับ · ต้นฉบับใน extra.records ไม่ถูกแตะ
// ชื่อช่องต้นฉบับ (หลายชื่อได้) → คอลัมน์ในตาราง · ค่ามาจากระเบียนแรกที่มีค่า (ปีใหม่ก่อน)
export const SOURCE_COLUMNS = [
  { key: "longlist", label: "Longlist 2026", fields: ["Longlist 2026"], bool: true },
  { key: "schoolEn", label: "School (อังกฤษ)", fields: ["School"] },
  { key: "style", label: "สไตล์ในการเล่น", fields: ["สไตล์ในการเล่น / Style of play"] },
  { key: "talent", label: "ความสามารถโดดเด่น (Talent)", fields: ["Talent / ความสามารถโดดเด่น"] },
  { key: "region", label: "ภูมิภาคที่อยู่", fields: ["Region / ภูมิภาคที่อยู่", "โซน"] },
  { key: "eventRegion", label: "Talent ID Event ที่มาตามภูมิภาค", fields: ["Talen ID Even ที่มาตามภูมิภาค"] },
  { key: "shirt", label: "เบอร์เสื้อ", fields: ["เบอร์เสื้อ"] },
  { key: "remark", label: "หมายเหตุ", fields: ["Notes / หมายเหตุ"] },
  { key: "injury", label: "Injury History", fields: ["Injury History"] },
  { key: "event2026", label: "Talent ID Event 2026", fields: ["Talent ID Event 2026"], bool: true },
  { key: "round2", label: "ผ่านคัดเลือกรอบ 2", fields: ["ผ่านคัดเลือกรอบ2"], bool: true },
  { key: "team", label: "Team", fields: ["Team ", "Team"] },
  { key: "scout1", label: "Scout 1", fields: ["Scout 1"], number: true },
  { key: "scout2", label: "Scout 2", fields: ["Scout 2"], number: true },
  { key: "scout3", label: "Scout 3", fields: ["Scout 3"], number: true },
  { key: "scout4", label: "Scout 4", fields: ["Scout 4"], number: true },
  { key: "scout5", label: "Scout 5", fields: ["Scout 5"], number: true },
  { key: "scout6", label: "Scout 6", fields: ["Scout 6"], number: true },
  { key: "rating", label: "Average Rating", fields: ["Average Rating"], number: true },
  { key: "grade", label: "GRADE", fields: ["GRADE"] },
  { key: "hudl", label: "HUDL VDO", fields: ["HUDL VDO"], link: true },
  { key: "finalist", label: "Finalist 2026", fields: ["Finallist 2026"], bool: true },
  { key: "finalist2", label: "Finalist 2026 copy", fields: ["Finallist 2026 copy"], bool: true },
  { key: "analyst", label: "Analyst Note", fields: ["Analyst Note"] },
  { key: "top44", label: "44 คน Talent ID 2026", fields: ["44 คน Talent ID 2026"], bool: true },
  { key: "campShirt", label: "เบอร์เสื้อในแคมป์", fields: ["Shirt Number at Camp / เบอร์เสื้อในแคมป์"] },
  { key: "venue", label: "สนามที่สมัคร", fields: ["สถานที่สมัครคัดเลือก"] },
] as const;
export type SourceKey = (typeof SOURCE_COLUMNS)[number]["key"];
const SCOUTS = ["scout1", "scout2", "scout3", "scout4", "scout5", "scout6"] as const satisfies readonly SourceKey[];
type SourceValue = string | number | boolean;
export const sourceColumn = (key: string) => SOURCE_COLUMNS.find((c) => c.key === key);

// ข้อความจากตาราง → ค่าที่เก็บ (ว่าง = ลบค่า)
export function parseSource(col: (typeof SOURCE_COLUMNS)[number], raw: string): { ok: true; value: SourceValue | null } | { ok: false; error: string } {
  const s = String(raw ?? "").trim();
  if ("bool" in col) {
    if (/^(1|✓|✔|true|yes|ใช่|checked)$/i.test(s)) return { ok: true, value: true };
    return /^(|0|false|no|ไม่|ไม่ใช่)$/i.test(s) ? { ok: true, value: null } : { ok: false, error: `${col.label}: ติ๊กหรือไม่ติ๊กเท่านั้น` };
  }
  if (!s) return { ok: true, value: null };
  if (s.length > 2000) return { ok: false, error: `${col.label}ยาวเกินไป` };
  if ("number" in col) {
    const n = Number(s.replace(/,/g, ""));
    return Number.isFinite(n) ? { ok: true, value: n } : { ok: false, error: `${col.label} ต้องเป็นตัวเลข` };
  }
  if ("link" in col) {
    const url = videoUrl(s);
    return url ? { ok: true, value: url } : { ok: false, error: `${col.label} ต้องเป็นลิงก์เว็บ` };
  }
  return { ok: true, value: s };
}

// บันทึกค่าลงช่องเดียว (รวมกับค่าที่แก้ไว้แล้วในคำสั่งเดียว — วางหลายช่องพร้อมกันไม่ทับกัน)
export function saveSource(ids: number[], key: SourceKey, value: SourceValue | null) {
  const edit = JSON.stringify({ [key]: value });
  return prisma.$executeRaw`
    update talent_players
    set extra = jsonb_set(case when jsonb_typeof(extra) = 'object' then extra else '{}'::jsonb end, '{edits}', coalesce(extra->'edits', '{}'::jsonb) || ${edit}::jsonb), updated_at = now()
    where id in (${Prisma.join(ids)})`;
}

// แถวของตาราง (ส่งไปหน้าจอ) — วันที่เป็นข้อความ YYYY-MM-DD
export type GridRow = {
  id: number;
  code: string;
  photo: string | null;
  firstName: string;
  lastName: string;
  nickname: string | null;
  nameEn: string | null;
  gender: string;
  dob: string | null;
  birthYear: number | null;
  position: string | null;
  position2: string | null;
  foot: string | null;
  heightCm: number | null;
  weightKg: number | null;
  club: string | null;
  school: string | null;
  province: string | null;
  phone: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  email: string | null;
  lineId: string | null;
  nationalId: string | null;
  login: boolean;
  events: number;
  watch: boolean;
  notes: string[];
  createdAt: string;
  src: Partial<Record<SourceKey, string | number | boolean>>;
};

const ROW_SELECT = {
  id: true,
  code: true,
  photoUrl: true,
  userId: true,
  createdAt: true,
  ...(Object.fromEntries(Object.keys(PLAYER_FIELDS).map((k) => [k, true])) as Record<PlayerField, true>),
  _count: { select: { entries: true } },
} satisfies Prisma.TalentPlayerSelect;
type RowRecord = Prisma.TalentPlayerGetPayload<{ select: typeof ROW_SELECT }>;

function toRow(p: RowRecord, extra: { notes: string[]; src: GridRow["src"]; watch: boolean }): GridRow {
  return {
    id: p.id,
    code: p.code,
    photo: p.photoUrl,
    firstName: p.firstName,
    lastName: p.lastName,
    nickname: p.nickname,
    nameEn: p.nameEn,
    gender: p.gender,
    dob: p.dob ? p.dob.toISOString().slice(0, 10) : null,
    birthYear: p.birthYear,
    position: p.position,
    position2: p.position2,
    foot: p.foot,
    heightCm: p.heightCm,
    weightKg: p.weightKg,
    club: p.club,
    school: p.school,
    province: p.province,
    phone: p.phone,
    guardianName: p.guardianName,
    guardianPhone: p.guardianPhone,
    email: p.email,
    lineId: p.lineId,
    nationalId: p.nationalId,
    login: p.userId != null,
    events: p._count.entries,
    watch: extra.watch,
    notes: extra.notes,
    createdAt: p.createdAt.toISOString(),
    src: extra.src,
  };
}

// หมายเหตุให้ตรวจ + ค่าคอลัมน์ข้อมูลเดิม (ดึงเฉพาะช่องที่ใช้ ไม่โหลด extra ทั้งก้อน)
async function sourceInfo(where: Prisma.Sql) {
  const cols = SOURCE_COLUMNS.map((c, i) => {
    const paths = c.fields.map((f) => `jsonb_path_query_first(extra, '$.records[*].fields."${f.replace(/["'\\]/g, "")}"')`);
    return `coalesce(${paths.join(", ")}) as s${i}`;
  }).join(", ");
  const rows = await prisma.$queryRaw<({ id: number; notes: unknown; edits: Record<string, unknown> | null } & Record<string, unknown>)[]>`
    select id, case when jsonb_typeof(extra->'notes') = 'array' then extra->'notes' end as notes, extra->'edits' as edits, ${Prisma.raw(cols)}
    from talent_players where ${where}`;
  return new Map(
    rows.map((r) => {
      const src: GridRow["src"] = {};
      SOURCE_COLUMNS.forEach((c, i) => {
        let v = r.edits && c.key in r.edits ? r.edits[c.key] : r[`s${i}`];
        if (v == null || v === false || v === "") return;
        if (Array.isArray(v)) v = v.join(", ");
        if ("number" in c && typeof v === "number") v = Math.round(v * 100) / 100;
        if (typeof v === "object") return; // ค่าผิดพลาดของสูตรในต้นฉบับ
        src[c.key] = v as string | number | boolean;
      });
      // แก้คะแนน Scout 1–6 → ค่าเฉลี่ยคิดใหม่เองเหมือนสูตรใน Airtable (เว้นแต่พิมพ์ค่าเฉลี่ยทับไว้)
      if (r.edits && !("rating" in r.edits) && SCOUTS.some((k) => k in r.edits!)) {
        const list = SCOUTS.map((k) => src[k]).filter((v): v is number => typeof v === "number");
        if (list.length) src.rating = Math.round((list.reduce((a, b) => a + b, 0) / list.length) * 100) / 100;
        else delete src.rating;
      }
      return [r.id, { notes: Array.isArray(r.notes) ? r.notes.map(String) : [], src }];
    }),
  );
}

async function watchSet(ids?: number[]) {
  const rows = await prisma.talentEntry.findMany({
    where: { evaluations: { some: { watch: true } }, ...(ids ? { playerId: { in: ids } } : {}) },
    select: { playerId: true },
    distinct: ["playerId"],
  });
  return new Set(rows.map((r) => r.playerId));
}

export async function gridRows(gender: string): Promise<GridRow[]> {
  const [players, info, watch] = await Promise.all([
    prisma.talentPlayer.findMany({ where: { gender }, select: ROW_SELECT, orderBy: { code: "asc" } }),
    sourceInfo(Prisma.sql`gender = ${gender}`),
    watchSet(),
  ]);
  return players.map((p) => toRow(p, { ...(info.get(p.id) ?? { notes: [], src: {} }), watch: watch.has(p.id) }));
}

export async function gridRow(id: number): Promise<GridRow | null> {
  const p = await prisma.talentPlayer.findUnique({ where: { id }, select: ROW_SELECT });
  if (!p) return null;
  const [info, watch] = await Promise.all([sourceInfo(Prisma.sql`id = ${id}`), watchSet([id])]);
  return toRow(p, { ...(info.get(id) ?? { notes: [], src: {} }), watch: watch.has(id) });
}

// ---------- extra (ข้อมูลเดิม + ประวัติการรวม) ----------
type SourceRecord = { table?: string; id: string; [k: string]: unknown };
export type PlayerExtra = {
  source?: string;
  importedAt?: string;
  records?: SourceRecord[];
  notes?: string[];
  edits?: Partial<Record<SourceKey, SourceValue | null>>; // ค่าที่เจ้าหน้าที่แก้แทนต้นฉบับ
  mergedCodes?: string[];
  mergedAt?: string;
  distinct?: number[]; // id ของนักกีฬาที่เจ้าหน้าที่ยืนยันว่า "ไม่ใช่คนเดียวกัน"
  [k: string]: unknown;
};
export const readExtra = (v: unknown): PlayerExtra => (v && typeof v === "object" && !Array.isArray(v) ? (v as PlayerExtra) : {});
function sourceValue(x: PlayerExtra, c: (typeof SOURCE_COLUMNS)[number]): SourceValue | null {
  if (x.edits && c.key in x.edits) return x.edits[c.key] ?? null;
  for (const f of c.fields)
    for (const r of x.records ?? []) {
      const v = (r.fields as Record<string, unknown> | undefined)?.[f];
      if (v == null || v === "" || v === false) continue;
      return Array.isArray(v) ? v.join(", ") : typeof v === "object" ? null : (v as SourceValue);
    }
  return null;
}
const tableYear = (t?: string) => Number(/\d{4}/.exec(t ?? "")?.[0] ?? 0);

// เหมือน scripts/dedupe-talent-players.cjs → mergeExtra
function mergeExtra(keep: { id: number; extra: unknown }, drops: { id: number; code: string; extra: unknown }[], result: { dob: Date | null; nationalId: string | null }): PlayerExtra {
  const all = [keep, ...drops].map((r) => readExtra(r.extra));
  const seen = new Set<string>();
  const records = all
    .flatMap((x) => x.records ?? [])
    .filter((r) => !seen.has(r.id) && !!seen.add(r.id))
    .map((r, i) => [r, i] as const)
    .sort((a, b) => tableYear(b[0].table) - tableYear(a[0].table) || a[1] - b[1])
    .map(([r]) => r);
  const notes = [...new Set(all.flatMap((x) => x.notes ?? []))].filter((n) => !(result.dob && /^ไม่มีวันเกิด/.test(n)) && !(result.nationalId && /^เลขบัตร/.test(n)));
  const ids = new Set([keep.id, ...drops.map((d) => d.id)]);
  const distinct = [...new Set(all.flatMap((x) => x.distinct ?? []))].filter((id) => !ids.has(id));
  const mergedCodes = [...new Set([...all.flatMap((x) => x.mergedCodes ?? []), ...drops.map((d) => d.code)])];
  const base = all.find((x) => x.source) ?? {};
  // ค่าที่แก้ในตาราง: ใช้ของคนหลัก · ช่องที่คนหลักไม่มีค่าเลยเติมจากคนอื่น
  const edits: NonNullable<PlayerExtra["edits"]> = {};
  for (const c of SOURCE_COLUMNS) {
    const own = all.find((x) => sourceValue(x, c) != null);
    const x = own ?? all.find((y) => y.edits && c.key in y.edits);
    if (x && all.some((y) => y.edits && c.key in y.edits)) edits[c.key] = sourceValue(x, c);
  }
  return { ...base, ...all[0], records, ...(Object.keys(edits).length ? { edits } : {}), notes, distinct, mergedCodes, mergedAt: new Date().toISOString() };
}

const FILL: PlayerField[] = ["nickname", "nameEn", "position", "position2", "foot", "heightCm", "weightKg", "club", "school", "province", "phone", "guardianName", "guardianPhone", "email", "lineId"];

// รวมนักกีฬาหลายแถวเป็นคนเดียว: ใช้ข้อมูลของคนหลัก ช่องที่ว่างเติมจากคนอื่น · อีเวนต์ทั้งหมดย้ายมา · ข้อมูลเดิมรวมกัน
// บัญชีเข้าสู่ระบบ: ใช้ของคนหลัก (ไม่มี → ใช้ของคนที่ถูกรวม) · บัญชีที่เหลือถูกลบ
export async function mergePlayers(keepId: number, dropIds: number[]) {
  const ids = [...new Set(dropIds)].filter((id) => id !== keepId);
  if (!ids.length) throw new Error("เลือกอย่างน้อย 2 คน");
  const rows = await prisma.talentPlayer.findMany({ where: { id: { in: [keepId, ...ids] } }, include: { user: { select: { id: true, role: true } } } });
  const keep = rows.find((r) => r.id === keepId);
  const drops = rows.filter((r) => r.id !== keepId);
  if (!keep || drops.length !== ids.length) throw new Error("ไม่พบนักกีฬาบางคน (อาจถูกรวมหรือลบไปแล้ว) — โหลดหน้าใหม่");
  if (drops.some((d) => d.gender !== keep.gender)) throw new Error("รวมได้เฉพาะนักกีฬาเพศเดียวกัน");
  const nids = new Set(rows.map((r) => r.nationalId).filter(Boolean));
  if (nids.size > 1 && !keep.nationalId) throw new Error("มีเลขบัตรประชาชนต่างกันหลายเลข — เลือกคนหลักเป็นคนที่เลขบัตรถูกต้อง");

  const data: Prisma.TalentPlayerUncheckedUpdateInput = {};
  const pick = <K extends PlayerField>(k: K) => [keep, ...drops].map((r) => r[k]).find((v) => v != null && v !== "");
  for (const k of FILL) if (keep[k] == null || keep[k] === "") (data as Record<string, unknown>)[k] = pick(k) ?? null;
  const withDob = keep.dob ? keep : drops.find((d) => d.dob);
  const dob = withDob?.dob ?? null;
  if (!keep.dob && withDob) {
    data.dob = withDob.dob;
    data.birthYear = withDob.birthYear;
  } else if (keep.birthYear == null) data.birthYear = drops.find((d) => d.birthYear != null)?.birthYear ?? null;
  const nationalId = keep.nationalId ?? drops.find((d) => d.nationalId)?.nationalId ?? null;
  if (!keep.nationalId && nationalId) data.nationalId = nationalId;
  const photo = keep.photoUrl ?? drops.find((d) => d.photoUrl)?.photoUrl ?? null;
  if (!keep.photoUrl && photo) data.photoUrl = photo;
  const userId = keep.userId ?? drops.find((d) => d.userId)?.userId ?? null;
  if (!keep.userId && userId) data.userId = userId;
  const extraUsers = drops.filter((d) => d.user && d.user.id !== userId && d.user.role === "PLAYER").map((d) => d.user!.id);
  data.extra = mergeExtra(keep, drops, { dob, nationalId }) as Prisma.InputJsonValue;

  const taken = new Set((await prisma.talentEntry.findMany({ where: { playerId: keepId }, select: { eventId: true } })).map((e) => e.eventId));
  // IDP: ปีที่คนหลักยังไม่มี → ย้ายมาทั้งแผน · ปีที่มีแล้ว → เติมช่องที่ว่างจากแผนของคนที่ถูกรวม
  const idps = await prisma.talentIdp.findMany({ where: { playerId: { in: [keepId, ...ids] } }, orderBy: { updatedAt: "desc" } });
  const bySeason = new Map(idps.filter((i) => i.playerId === keepId).map((i) => [i.season, { id: i.id, data: { ...(i.data as Record<string, unknown>) }, changed: false }]));
  const idpOps = [];
  for (const i of idps.filter((x) => x.playerId !== keepId)) {
    const own = bySeason.get(i.season);
    if (!own) {
      bySeason.set(i.season, { id: i.id, data: { ...(i.data as Record<string, unknown>) }, changed: false });
      idpOps.push(prisma.talentIdp.update({ where: { id: i.id }, data: { playerId: keepId } }));
      continue;
    }
    for (const [k, v] of Object.entries(i.data as Record<string, unknown>)) {
      const cur = own.data[k];
      if ((cur == null || cur === "" || (Array.isArray(cur) && !cur.length)) && v != null && v !== "") {
        own.data[k] = v;
        own.changed = true;
      }
    }
  }
  for (const own of bySeason.values()) if (own.changed) idpOps.push(prisma.talentIdp.update({ where: { id: own.id }, data: { data: own.data as Prisma.InputJsonValue } }));
  await prisma.$transaction([
    prisma.talentEntry.updateMany({ where: { playerId: { in: ids }, eventId: { notIn: [...taken] } }, data: { playerId: keepId } }),
    ...idpOps,
    prisma.talentPhysicalTest.updateMany({ where: { playerId: { in: ids } }, data: { playerId: keepId } }),
    prisma.talentMentalTest.updateMany({ where: { playerId: { in: ids } }, data: { playerId: keepId } }),
    // ปลดค่าที่ห้ามซ้ำก่อน (เลขบัตร บัญชี) แล้วลบแถวที่ถูกรวม (อีเวนต์ที่คนหลักมีอยู่แล้วหายไปพร้อมแถว)
    prisma.talentPlayer.deleteMany({ where: { id: { in: ids } } }),
    prisma.systemUser.deleteMany({ where: { id: { in: extraUsers }, role: "PLAYER" } }),
    prisma.talentPlayer.update({ where: { id: keepId }, data }),
  ]);
  await syncPlayerLogin(keepId);
  return { keep, drops };
}

// ลบนักกีฬา + บัญชีเข้าสู่ระบบของเขา (อีเวนต์ คะแนนสเกาต์ หายไปด้วย)
export async function deletePlayers(ids: number[]) {
  const rows = await prisma.talentPlayer.findMany({ where: { id: { in: ids } }, select: { id: true, code: true, firstName: true, lastName: true, userId: true } });
  const users = rows.map((r) => r.userId).filter((v): v is number => v != null);
  await prisma.$transaction([prisma.talentPlayer.deleteMany({ where: { id: { in: rows.map((r) => r.id) } } }), prisma.systemUser.deleteMany({ where: { id: { in: users }, role: "PLAYER" } })]);
  return rows;
}

// ยืนยันว่าไม่ใช่คนเดียวกัน (ไม่แสดงในหน้าตรวจข้อมูลซ้ำอีก)
export async function markDistinct(ids: number[]) {
  const rows = await prisma.talentPlayer.findMany({ where: { id: { in: ids } }, select: { id: true, extra: true } });
  await prisma.$transaction(
    rows.map((r) => {
      const x = readExtra(r.extra);
      const distinct = [...new Set([...(x.distinct ?? []), ...ids.filter((id) => id !== r.id)])];
      return prisma.talentPlayer.update({ where: { id: r.id }, data: { extra: { ...x, distinct } as Prisma.InputJsonValue } });
    }),
  );
}

// ---------- หาคนที่อาจซ้ำกัน ----------
// คู่ที่น่าสงสัย (ไม่นับคู่ที่มีเลขบัตรทั้งคู่ — เลขต่างกัน = คนละคน · คู่ที่ยืนยันแล้วว่าไม่ใช่):
//   ชื่อ-นามสกุลเหมือนกัน · ชื่อ-นามสกุลต่างกันไม่เกิน 2 ตัวอักษรและปีเกิดห่างไม่เกิน 1 ปี · ชื่อเหมือนกันและเบอร์โทร/อีเมลตรงกัน · นามสกุลเหมือนกันและวันเกิดตรงกัน
export type DupReason = "name" | "similar" | "contact" | "family";
export const DUP_REASONS: Record<DupReason, string> = {
  name: "ชื่อ-นามสกุลเหมือนกัน",
  similar: "ชื่อสะกดใกล้กัน ปีเกิดใกล้กัน",
  contact: "ชื่อเหมือนกัน เบอร์โทรหรืออีเมลตรงกัน",
  family: "นามสกุลและวันเกิดตรงกัน (อาจเป็นแฝด)",
};

const norm = (s?: string | null) =>
  String(s ?? "")
    .replace(/\s+/g, "")
    .toLowerCase();
const phones = (r: { phone: string | null; guardianPhone: string | null }) =>
  [r.phone, r.guardianPhone]
    .map((x) =>
      String(x ?? "")
        .replace(/\D/g, "")
        .slice(-9),
    )
    .filter((x) => x.length === 9);
function editDistance(a: string, b: string, limit: number) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > limit) return limit + 1;
    prev = cur;
  }
  return prev[b.length];
}

export async function duplicateGroups(gender: string) {
  const rows = await prisma.talentPlayer.findMany({
    where: { gender },
    select: { ...ROW_SELECT, extra: true },
    orderBy: { code: "asc" },
  });
  const people = rows.map((r) => {
    const x = readExtra(r.extra);
    return {
      r,
      full: norm(r.firstName) + norm(r.lastName),
      first: norm(r.firstName),
      last: norm(r.lastName),
      ph: phones(r),
      distinct: new Set(x.distinct ?? []),
      tables: [...new Set((x.records ?? []).map((t) => t.table ?? ""))].filter(Boolean),
    };
  });
  const parent = people.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const reasons = new Map<number, Set<DupReason>>();
  for (let i = 0; i < people.length; i++) {
    const a = people[i];
    for (let j = i + 1; j < people.length; j++) {
      const b = people[j];
      if ((a.r.nationalId && b.r.nationalId) || a.distinct.has(b.r.id) || b.distinct.has(a.r.id)) continue;
      let why: DupReason | null = null;
      if (a.full === b.full) why = "name";
      else if (a.first === b.first && (a.ph.some((p) => b.ph.includes(p)) || (a.r.email && a.r.email === b.r.email))) why = "contact";
      else if (a.last === b.last && a.r.dob && b.r.dob && a.r.dob.getTime() === b.r.dob.getTime()) why = "family";
      else if ((a.r.birthYear == null || b.r.birthYear == null || Math.abs(a.r.birthYear - b.r.birthYear) <= 1) && a.full.length >= 6 && editDistance(a.full, b.full, 2) <= 2) why = "similar";
      if (!why) continue;
      const x = find(i);
      const y = find(j);
      if (x !== y) parent[y] = x;
      const root = find(i);
      reasons.set(root, new Set([...(reasons.get(root) ?? []), ...(reasons.get(y) ?? []), why]));
    }
  }
  const groups = new Map<number, typeof people>();
  people.forEach((p, i) => groups.set(find(i), [...(groups.get(find(i)) ?? []), p]));
  const watch = await watchSet(rows.map((r) => r.id));
  const order: DupReason[] = ["name", "contact", "family", "similar"];
  return [...groups.entries()]
    .filter(([, g]) => g.length > 1)
    .map(([root, g]) => {
      const why = order.filter((r) => [...reasons.entries()].some(([k, set]) => find(k) === root && set.has(r)));
      return {
        reasons: why,
        players: g.map((p) => ({ ...toRow(p.r, { notes: readExtra(p.r.extra).notes ?? [], src: {}, watch: watch.has(p.r.id) }), tables: p.tables })),
      };
    })
    .sort((a, b) => order.indexOf(a.reasons[0]) - order.indexOf(b.reasons[0]) || a.players[0].code.localeCompare(b.players[0].code));
}
export type DupGroup = Awaited<ReturnType<typeof duplicateGroups>>[number];
