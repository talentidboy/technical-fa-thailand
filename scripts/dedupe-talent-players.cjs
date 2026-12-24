// รวมนักกีฬาที่ซ้ำกันในฐานข้อมูล Talent ID (หลังนำเข้าจาก Airtable) — รวมเฉพาะกรณีที่มั่นใจ ที่เหลือให้เจ้าหน้าที่ตัดสินในหน้า "ตรวจข้อมูลซ้ำ"
//
// ใช้:  node scripts/dedupe-talent-players.cjs --gender F [--dry-run]
//
// มั่นใจ = ชื่อ-นามสกุลตรงกันทุกตัวอักษร และ มีหลักฐานอย่างน้อยหนึ่งอย่าง: เบอร์โทรตรงกัน · อีเมลตรงกัน · วันและเดือนเกิดตรงกัน ·
//          ปีเกิดตรงกัน (เมื่อมีวันเกิดครบไม่ถึงสองคน) — และต้องไม่มีเลขบัตรประชาชนสองเลขในกลุ่มเดียวกัน (เลขต่างกัน = คนละคน)
// คนหลัก = คนที่มีบัญชีเข้าสู่ระบบ › มีเลขบัตร › มาจากตารางปีใหม่ › กรอกข้อมูลครบกว่า · ช่องที่คนหลักว่างจะเติมจากคนที่ถูกรวม
// ข้อมูลเดิมจาก Airtable ของทุกคนรวมไว้ที่คนหลัก · Player ID ของคนที่ถูกรวมเก็บไว้ใน extra.mergedCodes
// (หลักการเดียวกับปุ่ม "รวมเป็นคนเดียว" ในหน้าจัดการ: src/lib/talent-id/players.ts → mergePlayers)
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
require(path.join(ROOT, "node_modules/dotenv")).config({ path: path.join(ROOT, ".env"), quiet: true });
const { Client } = require("pg");
const bcrypt = require("bcryptjs");

const args = process.argv.slice(2);
const GENDER = args.includes("--gender") ? String(args[args.indexOf("--gender") + 1] || "").toUpperCase() : "";
const DRY = args.includes("--dry-run");

const FILL = [
  "nickname",
  "name_en",
  "position",
  "position_2",
  "foot",
  "height_cm",
  "weight_kg",
  "club",
  "school",
  "province",
  "phone",
  "guardian_name",
  "guardian_phone",
  "email",
  "line_id",
  "photo_url",
];
const norm = (s) =>
  String(s ?? "")
    .replace(/\s+/g, "")
    .toLowerCase();
const phones = (r) =>
  [r.phone, r.guardian_phone]
    .map((x) =>
      String(x ?? "")
        .replace(/\D/g, "")
        .slice(-9),
    )
    .filter((x) => x.length === 9);
const monthDay = (d) => (d ? d.toISOString().slice(5, 10) : null);
const tableYear = (t) => Number(/\d{4}/.exec(t ?? "")?.[0] ?? 0);
const filledCount = (r) => FILL.filter((k) => r[k] != null && r[k] !== "").length + (r.dob ? 2 : 0);
const dobPassword = (d) => `${String(d.getUTCDate()).padStart(2, "0")}${String(d.getUTCMonth() + 1).padStart(2, "0")}${d.getUTCFullYear()}`;

function evidence(a, b) {
  if (a.national_id && b.national_id) return false;
  if (phones(a).some((p) => phones(b).includes(p))) return true;
  if (a.email && b.email && a.email.toLowerCase() === b.email.toLowerCase()) return true;
  if (a.dob && b.dob) return monthDay(a.dob) === monthDay(b.dob);
  return a.birth_year != null && a.birth_year === b.birth_year;
}

// รวม extra: ระเบียนต้นฉบับทุกอันของทุกคน (ปีใหม่ก่อน) · หมายเหตุที่ยังใช้ได้ · Player ID ที่ถูกรวม · คู่ที่ยืนยันว่าไม่ใช่คนเดียวกัน
function mergeExtra(keep, drops, result) {
  const all = [keep, ...drops].map((r) => r.extra ?? {});
  const seen = new Set();
  const records = all
    .flatMap((x) => x.records ?? [])
    .filter((r) => !seen.has(r.id) && seen.add(r.id))
    .map((r, i) => [r, i])
    .sort((a, b) => tableYear(b[0].table) - tableYear(a[0].table) || a[1] - b[1])
    .map(([r]) => r);
  const notes = [...new Set(all.flatMap((x) => x.notes ?? []))].filter((n) => !(result.dob && /^ไม่มีวันเกิด/.test(n)) && !(result.national_id && /^เลขบัตร/.test(n)));
  const ids = new Set([keep.id, ...drops.map((d) => d.id)]);
  const distinct = [...new Set(all.flatMap((x) => x.distinct ?? []))].filter((id) => !ids.has(id));
  const mergedCodes = [...new Set([...all.flatMap((x) => x.mergedCodes ?? []), ...drops.map((d) => d.code)])];
  const base = all.find((x) => x.source) ?? {};
  return {
    ...base,
    ...(all[0] ?? {}),
    records,
    notes,
    distinct,
    mergedCodes,
    mergedAt: new Date().toISOString(),
  };
}

(async () => {
  if (!["M", "F"].includes(GENDER)) throw new Error("ระบุเพศ: --gender F หรือ --gender M");
  const db = new Client({ connectionString: process.env.DIRECT_URL });
  await db.connect();
  const rows = (await db.query("select * from talent_players where gender = $1 order by id", [GENDER])).rows;

  // จับกลุ่มตามชื่อ-นามสกุล แล้วเชื่อมคู่ที่มีหลักฐาน (กลุ่มหนึ่งมีเลขบัตรได้ไม่เกินหนึ่งเลข)
  const byName = new Map();
  for (const r of rows) {
    const k = norm(r.first_name) + "|" + norm(r.last_name);
    byName.set(k, [...(byName.get(k) ?? []), r]);
  }
  const clusters = [];
  let leftForStaff = 0;
  for (const group of byName.values()) {
    if (group.length < 2) continue;
    const parent = group.map((_, i) => i);
    const nid = group.map((r) => r.national_id ?? null);
    const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    for (let i = 0; i < group.length; i++)
      for (let j = i + 1; j < group.length; j++) {
        if (!evidence(group[i], group[j])) continue;
        const a = find(i);
        const b = find(j);
        if (a === b) continue;
        if (nid[a] && nid[b] && nid[a] !== nid[b]) continue;
        parent[b] = a;
        nid[a] = nid[a] ?? nid[b];
      }
    const sets = new Map();
    group.forEach((r, i) => sets.set(find(i), [...(sets.get(find(i)) ?? []), r]));
    for (const s of sets.values()) if (s.length > 1) clusters.push(s);
    if (sets.size > 1) leftForStaff++;
  }

  const rank = (r) => [r.user_id ? 1 : 0, r.national_id ? 1 : 0, tableYear(r.extra?.records?.[0]?.table), filledCount(r), -r.id];
  const better = (a, b) => {
    const x = rank(a);
    const y = rank(b);
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] > y[i];
    return false;
  };
  const plan = clusters.map((c) => {
    const keep = c.reduce((best, r) => (better(r, best) ? r : best));
    return { keep, drops: c.filter((r) => r !== keep) };
  });
  console.log(
    `${GENDER === "F" ? "หญิง" : "ชาย"} ${rows.length} คน · รวมได้ ${plan.length} กลุ่ม (${plan.reduce((t, p) => t + p.drops.length, 0)} แถวที่ถูกรวม) · ชื่อซ้ำที่เหลือให้เจ้าหน้าที่ตรวจ ${leftForStaff} กลุ่ม${DRY ? " · ทดลอง (ไม่เขียนข้อมูล)" : ""}`,
  );
  if (DRY || !plan.length) return db.end();

  await db.query("begin");
  try {
    for (const { keep, drops } of plan) {
      const result = { ...keep };
      for (const d of drops) {
        for (const k of FILL) if ((result[k] == null || result[k] === "") && d[k] != null && d[k] !== "") result[k] = d[k];
        if (!result.dob && d.dob) {
          result.dob = d.dob;
          result.birth_year = d.birth_year;
        }
        if (result.birth_year == null) result.birth_year = d.birth_year;
        if (!result.national_id && d.national_id) result.national_id = d.national_id;
        if (!result.user_id && d.user_id) result.user_id = d.user_id;
        // อีเวนต์: ย้ายมาที่คนหลัก (ถ้าคนหลักอยู่ในอีเวนต์เดียวกันแล้ว รายการของคนที่ถูกรวมจะหายไปพร้อมแถว)
        await db.query("update talent_entries set player_id = $1 where player_id = $2 and event_id not in (select event_id from talent_entries where player_id = $1)", [keep.id, d.id]);
        await db.query("update talent_physical_tests set player_id = $1 where player_id = $2", [keep.id, d.id]);
        await db.query("update talent_mental_tests set player_id = $1 where player_id = $2", [keep.id, d.id]);
        await db.query("update talent_idps set player_id = $1 where player_id = $2 and season not in (select season from talent_idps where player_id = $1)", [keep.id, d.id]);
      }
      const extra = mergeExtra(keep, drops, result);
      // ปลดค่าที่ต้องไม่ซ้ำ (เลขบัตร บัญชี) ออกจากคนที่ถูกรวมก่อน แล้วลบแถว
      await db.query("delete from talent_players where id = any($1)", [drops.map((d) => d.id)]);
      const sets = [...FILL, "dob", "birth_year", "national_id", "user_id"];
      await db.query(`update talent_players set ${sets.map((k, i) => `${k} = $${i + 2}`).join(", ")}, extra = $${sets.length + 2}, updated_at = now() where id = $1`, [
        keep.id,
        ...sets.map((k) => (k === "dob" && result.dob ? result.dob.toISOString().slice(0, 10) : result[k])),
        JSON.stringify(extra),
      ]);
      // ได้เลขบัตร + วันเกิดครบจากการรวม แต่ยังไม่มีบัญชี → เปิดบัญชี (ชื่อผู้ใช้ = เลขบัตร · รหัสผ่าน = วันเกิด)
      if (result.national_id && result.dob && !result.user_id) {
        const exists = (await db.query("select user_id from system_users where email = $1 and role = 'PLAYER'", [result.national_id])).rows[0];
        if (!exists) {
          const uid = (
            await db.query("insert into system_users (email, role, password_hash) values ($1, 'PLAYER', $2) returning user_id", [result.national_id, await bcrypt.hash(dobPassword(result.dob), 10)])
          ).rows[0].user_id;
          await db.query("update talent_players set user_id = $2 where id = $1", [keep.id, uid]);
        }
      }
    }
    await db.query("commit");
  } catch (e) {
    await db.query("rollback");
    throw e;
  }
  const left = (await db.query("select count(*)::int n from talent_players where gender = $1", [GENDER])).rows[0].n;
  console.log(`รวมแล้ว · เหลือ ${left} คน`);
  await db.end();
})().catch((e) => {
  console.error("✗", e.message);
  process.exit(1);
});
