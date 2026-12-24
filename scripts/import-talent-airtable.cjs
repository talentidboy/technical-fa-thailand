// นำเข้านักกีฬาจาก Airtable → ฐานข้อมูลนักกีฬา Talent ID (talent_players) + บัญชีเข้าสู่ระบบ (ชื่อผู้ใช้ = เลขบัตรประชาชน · รหัสผ่าน = วันเกิด ววดดปปปป ค.ศ.)
//
// ใช้:  AIRTABLE_TOKEN=pat...  node scripts/import-talent-airtable.cjs <baseId> --gender F [--dry-run] [--no-photos]
//   --dry-run   อ่านและสรุปผลอย่างเดียว ไม่เขียนฐานข้อมูล ไม่อัปโหลดรูป
//   --no-photos ไม่ดึงรูป
//
// - อ่านทุกตารางที่ชื่อขึ้นต้นด้วย "Players" (ตารางปีใหม่ก่อน) · คนเดียวกันรวมเป็นคนเดียว: เลขบัตรเดียวกัน หรือ (ตารางปีเก่า) ชื่อ + ปีเกิดตรงกันคนเดียว
// - ทุกช่องของต้นฉบับเก็บไว้ใน talent_players.extra → เจ้าหน้าที่เห็นในแฟ้มนักกีฬา (หัวข้อ "ข้อมูลเดิมจาก Airtable") · นักกีฬาไม่เห็น
// - รูป: ใช้รูปย่อ JPEG ของ Airtable (ต้นฉบับหลายรูปเป็น HEIC เปิดบนเว็บไม่ได้) อัปโหลดเก็บที่ Supabase Storage (ลิงก์ของ Airtable หมดอายุใน 2 ชม.)
// - รันซ้ำได้: คนที่นำเข้าแล้ว (จับจากรหัสระเบียน Airtable หรือเลขบัตร) จะถูกเติมช่องที่ยังว่าง + อัปเดตข้อมูลเดิมใน extra · ไม่สร้างซ้ำ · ไม่ทับรูป/บัญชีที่มีอยู่
//   คนที่เจ้าหน้าที่รวมไว้แล้วไม่ถูกแยกกลับ · คนที่เจ้าหน้าที่ลบไปแล้วจะถูกเพิ่มกลับมา (ลบในต้นฉบับด้วย ถ้าไม่ต้องการ)
// - หลังนำเข้า: node scripts/dedupe-talent-players.cjs --gender F  รวมคนที่ซ้ำกันที่มั่นใจ ที่เหลือเจ้าหน้าที่ตรวจในหน้า "ตรวจข้อมูลซ้ำ"
// - token ส่งผ่านตัวแปร AIRTABLE_TOKEN เท่านั้น ไม่ถูกบันทึกลงไฟล์ใด
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
require(path.join(ROOT, "node_modules/dotenv")).config({ path: path.join(ROOT, ".env"), quiet: true });
const { Client } = require("pg");
const bcrypt = require("bcryptjs");

const args = process.argv.slice(2);
const BASE = args.find((a) => /^app[A-Za-z0-9]+$/.test(a));
const GENDER = args.includes("--gender") ? String(args[args.indexOf("--gender") + 1] || "").toUpperCase() : "";
const DRY = args.includes("--dry-run");
const NO_PHOTOS = args.includes("--no-photos");
const TOKEN = process.env.AIRTABLE_TOKEN;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Airtable ----------
async function airtable(p) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`https://api.airtable.com/v0/${p}`, { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (res.status === 429 && attempt < 5) {
      await sleep(30_000);
      continue;
    }
    if (!res.ok) throw new Error(`Airtable ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return res.json();
  }
}
async function allRecords(tableId) {
  const out = [];
  let offset;
  do {
    const q = new URLSearchParams({ pageSize: "100", ...(offset ? { offset } : {}) });
    const d = await airtable(`${BASE}/${tableId}?${q}`);
    out.push(...d.records);
    offset = d.offset;
    if (offset) await sleep(220); // ไม่เกิน 5 ครั้ง/วินาที
  } while (offset);
  return out;
}

// ---------- แปลงค่า ----------
const pick = (f, ...names) => {
  for (const n of names) if (f[n] != null && f[n] !== "") return f[n];
  return null;
};
const str = (v) => (v == null ? null : String(v).trim() || null);
const digits = (v) => String(v ?? "").replace(/\D/g, "");
function isNationalId(s) {
  if (!/^\d{13}$/.test(s)) return false;
  const sum = [...s.slice(0, 12)].reduce((t, d, i) => t + Number(d) * (13 - i), 0);
  return (11 - (sum % 11)) % 10 === Number(s[12]);
}
const dobPassword = (d) => `${String(d.getUTCDate()).padStart(2, "0")}${String(d.getUTCMonth() + 1).padStart(2, "0")}${d.getUTCFullYear()}`;
const PREFIX = /^(ด\.ญ\.|ด\.ช\.|เด็กหญิง|เด็กชาย|นางสาว|น\.ส\.|นาง|นาย|Miss|Ms\.?)\s*/;
const cleanName = (s) =>
  String(s ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(PREFIX, "")
    .trim();
const nameKey = (s) => cleanName(s).replace(/\s/g, "");
// ตำแหน่ง 11 แบบตามไฟล์ (ตรงกับ src/lib/talent-id/constants.ts → POSITION_INFO)
const POSITION_NAMES = [
  ["GK", /goalkeeper|ผู้รักษาประตู/],
  ["RCB", /right cent|เซ็นเตอร์ขวา/],
  ["LCB", /left cent|เซ็นเตอร์ซ้าย/],
  ["RB", /right back|แบ็คขวา/],
  ["LB", /left back|แบ็คซ้าย/],
  ["CDM", /defensive|ตัวรับ/],
  ["CAM", /attacking|ตัวรุก/],
  ["CM", /midfielder|กองกลาง/],
  ["LW", /left wing|ปีกซ้าย/],
  ["RW", /right wing|ปีกขวา/],
  ["ST", /striker|หน้าเป้า/],
];
function position(v) {
  const s = String(v ?? "").toLowerCase();
  return POSITION_NAMES.find(([, re]) => re.test(s))?.[0] ?? null;
}
function foot(v) {
  const s = String(v ?? "").toLowerCase();
  if (/both|สอง/.test(s)) return "B";
  if (/right|ขวา/.test(s)) return "R";
  if (/left|ซ้าย/.test(s)) return "L";
  return null;
}
const inRange = (v, lo, hi) => {
  const n = Number(v);
  return v != null && v !== "" && Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n) : null;
};
const yearOf = (v) => {
  const m = /(\d{4})/.exec(String(v ?? ""));
  if (!m) return null;
  const y = Number(m[1]);
  return y > 2400 ? y - 543 : y;
};
// วันเกิดในต้นฉบับบางระเบียนพิมพ์ปีเป็น พ.ศ. (2553) หรือ พ.ศ. 2 หลัก (53 → ระบบอ่านเป็น 1953/2053)
function birthDate(raw, selectYear) {
  if (!raw) return {};
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(raw));
  if (!m) return { note: `วันเกิดในต้นฉบับ (${raw}) อ่านไม่ได้ — ไม่ได้นำเข้า` };
  let y = Number(m[1]);
  let note = null;
  let guessed = false;
  if (y >= 2000 && y <= 2022) {
    // ปกติ
  } else if (y >= 2540 && y <= 2566) {
    note = `ปีเกิดในต้นฉบับเป็น พ.ศ. ${y} → ใช้ ค.ศ. ${y - 543}`;
    y -= 543;
  } else if ((y >= 1950 && y <= 1966) || (y >= 2050 && y <= 2066)) {
    const fixed = (y % 100) + 1957;
    note = `วันเกิดในต้นฉบับ ${raw} น่าจะพิมพ์ปี พ.ศ. 2 หลัก (${y % 100}) → ใช้ ค.ศ. ${fixed} — ตรวจสอบอีกครั้ง`;
    y = fixed;
    guessed = true;
  } else return { note: `วันเกิดในต้นฉบับ (${raw}) ไม่สมเหตุผล — ไม่ได้นำเข้า` };
  const d = new Date(Date.UTC(y, Number(m[2]) - 1, Number(m[3])));
  if (d.getUTCDate() !== Number(m[3])) return { note: `วันเกิดในต้นฉบับ (${raw}) ไม่มีจริง — ไม่ได้นำเข้า` };
  if (guessed && selectYear && selectYear !== y) return { note: `วันเกิดในต้นฉบับ (${raw}) ไม่ตรงกับช่องปีเกิด (${selectYear}) — ไม่ได้นำเข้า` };
  return { dob: d, note };
}

// ระเบียน Airtable → ช่องของ talent_players
function mapRecord(f) {
  const selectYear = yearOf(pick(f, "Year of Birth / ปีเกิด"));
  const b = birthDate(pick(f, "Date of Birth / วัน เดือน ปีเกิด"), selectYear);
  const full = cleanName(pick(f, "Full Name / ชื่อจริง นามสกุล"));
  const [first, ...rest] = full.split(" ");
  const pos = position(pick(f, "1st Position / ตำแหน่งถนัด"));
  const pos2 =
    []
      .concat(pick(f, "2nd Position / ตำแหน่งรอง") ?? [])
      .map(position)
      .filter((p, i, a) => p && p !== pos && a.indexOf(p) === i)
      .join(",") || null;
  const email = str(pick(f, "Email / อีเมล์"))?.toLowerCase() ?? null;
  const nid = digits(pick(f, "ID Card Number / รหัสประจำตัวประชาชน"));
  return {
    fullKey: nameKey(full),
    nidRaw: nid,
    nidValid: isNationalId(nid) ? nid : null,
    dobNote: b.note ?? null,
    data: {
      first_name: first || "",
      last_name: rest.join(" "),
      nickname: str(pick(f, "Nickname / ชื่อเล่น")),
      name_en: str(pick(f, "English Name")),
      dob: b.dob ?? null,
      birth_year: b.dob ? b.dob.getUTCFullYear() : selectYear,
      position: pos,
      position_2: pos2,
      foot: foot(pick(f, "Strong Foot / เท้าข้างถนัด")),
      height_cm: inRange(pick(f, "Height (cm) / ส่วนสูง (ซม)"), 90, 230),
      weight_kg: inRange(pick(f, "Weight (kg) / น้ำหนัก (กิโลกรัม)"), 15, 150),
      club: str(pick(f, "Club / ต้นสังกัด")),
      school: str(pick(f, "School / โรงเรียน", "โรงเรียน", "School")),
      province: str(pick(f, "Province / จังหวัดที่เกิด")),
      phone: str(pick(f, "Phone Number / เบอร์โทรศัพท์")),
      guardian_phone: str(pick(f, "Emergency numbers / เบอร์ฉุกเฉิน", "เบอร์ฉุกเฉิน")),
      email: email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null,
      line_id: str(pick(f, "Line ID / ไอดีไลน์")),
    },
  };
}
const filled = (m) => Object.values(m.data).filter((v) => v != null && v !== "").length;

// ช่องที่เก็บใน extra: ทุกช่องที่มีค่า ยกเว้นรูป อายุ (สูตร ค่าเก่า) ลิงก์ระเบียน และเลขบัตรที่เก็บเป็นช่องหลักแล้ว
function keepFields(f, nidStored) {
  const out = {};
  for (const [k, v] of Object.entries(f)) {
    if (v == null || v === "" || v === false || (Array.isArray(v) && !v.length)) continue;
    if (/^Photo|รูปประจำตัว|^Age \//.test(k)) continue;
    if (nidStored && /ID Card Number/.test(k)) continue;
    if (Array.isArray(v) && v.every((x) => typeof x === "string" && /^rec[A-Za-z0-9]{14}$/.test(x))) continue;
    if (typeof v === "object" && !Array.isArray(v)) continue; // ค่าผิดพลาดของสูตร (#ERROR / NaN)
    out[k] = Array.isArray(v) ? v.map((x) => (typeof x === "object" ? (x.name ?? JSON.stringify(x)) : String(x).trim())) : typeof v === "string" ? v.trim() : v;
  }
  return out;
}

(async () => {
  if (!TOKEN) throw new Error("ตั้งค่า AIRTABLE_TOKEN ก่อน (Personal Access Token ของ Airtable)");
  if (!BASE) throw new Error("ระบุรหัสฐาน Airtable (app...)");
  if (!["M", "F"].includes(GENDER)) throw new Error("ระบุเพศของฐานข้อมูลนี้: --gender F หรือ --gender M");
  if (!process.env.DIRECT_URL) throw new Error("ไม่พบ DIRECT_URL ในไฟล์ .env");

  const baseName = ((await airtable("meta/bases")).bases.find((b) => b.id === BASE)?.name ?? BASE).trim();
  const tables = (await airtable(`meta/bases/${BASE}/tables`)).tables
    .filter((t) => /^Players/i.test(t.name))
    .sort((a, b) => Number(/\d{4}/.exec(b.name)?.[0] ?? 0) - Number(/\d{4}/.exec(a.name)?.[0] ?? 0));
  if (!tables.length) throw new Error("ไม่พบตาราง Players ในฐานนี้");
  console.log(`ฐาน: ${baseName} · ตาราง: ${tables.map((t) => t.name).join(" / ")}${DRY ? " · ทดลอง (ไม่เขียนข้อมูล)" : ""}`);

  // ---------- รวมระเบียนเป็นรายคน ----------
  const persons = [];
  const byNid = new Map();
  const byName = new Map(); // ชื่อ+ปีเกิด → คน (ใช้เฉพาะตารางปีเก่า)
  const stat = { records: 0, mergedDup: 0, mergedOld: 0, nidBad: 0, nidConflict: 0 };
  for (const [ti, t] of tables.entries()) {
    const recs = (await allRecords(t.id)).sort((a, b) => a.createdTime.localeCompare(b.createdTime));
    stat.records += recs.length;
    console.log(`  ${t.name}: ${recs.length} ระเบียน`);
    const mapped = recs.map((r) => ({ r, m: mapRecord(r.fields) }));
    // เลขบัตรเดียวกันแต่ชื่อต่างกันในตารางเดียวกัน = ข้อมูลผิด ไม่ใช้เลขนั้น
    const names = new Map();
    for (const { m } of mapped) if (m.nidValid) names.set(m.nidValid, (names.get(m.nidValid) ?? new Set()).add(m.fullKey));
    for (const { r, m } of mapped) {
      const conflict = m.nidValid && names.get(m.nidValid).size > 1;
      const nid = conflict ? null : m.nidValid;
      const notes = [];
      if (conflict) {
        stat.nidConflict++;
        notes.push("เลขบัตรในต้นฉบับซ้ำกับนักกีฬาชื่ออื่น — ตรวจสอบแล้วใส่เลขบัตรที่ถูกต้องในหน้าแก้ไข");
      } else if (m.nidRaw && !m.nidValid) {
        stat.nidBad++;
        notes.push(`เลขบัตรในต้นฉบับไม่ถูกต้อง (${m.nidRaw.length} หลัก) — แก้ในหน้าแก้ไขเพื่อเปิดบัญชีเข้าสู่ระบบ`);
      }
      if (m.dobNote) notes.push(m.dobNote);
      const entry = { table: t.name, id: r.id, created: r.createdTime, fields: keepFields(r.fields, !!nid), photo: (r.fields["Photo / รูปประจำตัว"] ?? [])[0] ?? null, m };
      const nk = m.fullKey && m.data.birth_year ? `${m.fullKey}|${m.data.birth_year}` : null;
      let p = nid ? byNid.get(nid) : null;
      if (p && ti === 0) stat.mergedDup++;
      else if (p) stat.mergedOld++;
      if (!p && ti > 0 && nk) {
        const cands = (byName.get(nk) ?? []).filter((x) => !nid || !x.nid);
        if (cands.length === 1) {
          p = cands[0];
          stat.mergedOld++;
        }
      }
      if (!p) {
        p = { nid: null, entries: [], notes: [] };
        persons.push(p);
        if (nk) byName.set(nk, [...(byName.get(nk) ?? []), p]);
      }
      if (nid && !p.nid) {
        p.nid = nid;
        byNid.set(nid, p);
      }
      p.entries.push(entry);
      for (const n of notes) if (!p.notes.includes(n)) p.notes.push(n);
    }
  }

  // ข้อมูลหลักของแต่ละคน: ตารางใหม่ก่อน · ในตารางเดียวกันเอาระเบียนที่กรอกครบที่สุด · ช่องที่ว่างเติมจากระเบียนอื่น
  for (const p of persons) {
    const order = [...p.entries].sort((a, b) => tables.findIndex((t) => t.name === a.table) - tables.findIndex((t) => t.name === b.table) || filled(b.m) - filled(a.m));
    p.data = { ...order[0].m.data };
    for (const e of order.slice(1)) for (const [k, v] of Object.entries(e.m.data)) if ((p.data[k] == null || p.data[k] === "") && v != null && v !== "") p.data[k] = v;
    p.photo = order.find((e) => e.photo)?.photo ?? null;
    const sameTable = p.entries.filter((e) => e.table === order[0].table).length;
    if (sameTable > 1) p.notes.push(`รวม ${sameTable} ระเบียนที่ซ้ำกันใน ${order[0].table}`);
    if (p.nid && !p.data.dob) p.notes.push("ไม่มีวันเกิด — ยังเปิดบัญชีเข้าสู่ระบบไม่ได้ (ใส่วันเกิดในหน้าแก้ไข)");
    p.extra = {
      source: `Airtable · ${baseName}`,
      importedAt: new Date().toISOString(),
      records: order.map((e) => ({ table: e.table, id: e.id, created: e.created, fields: e.fields })),
      ...(p.notes.length ? { notes: p.notes } : {}),
    };
  }

  // ---------- จับคู่กับข้อมูลที่มีอยู่ ----------
  const db = new Client({ connectionString: process.env.DIRECT_URL });
  await db.connect();
  const migrated = (await db.query("select 1 from information_schema.columns where table_name = 'talent_players' and column_name = 'national_id'")).rowCount > 0;
  if (!migrated && !DRY) throw new Error("ฐานข้อมูลยังไม่มีช่องเลขบัตรประชาชน — รัน npm run db:migrate ก่อน");
  if (!migrated) console.log("(ฐานข้อมูลยังไม่ได้ migrate — ทดลองโดยถือว่ายังไม่มีนักกีฬาจากการนำเข้า)");
  const existing = migrated ? (await db.query("select id, code, national_id, extra, photo_url, user_id from talent_players where gender = $1", [GENDER])).rows : [];
  const byRec = new Map();
  const byNidDb = new Map();
  for (const row of existing) {
    for (const r of row.extra?.records ?? []) byRec.set(r.id, row);
    if (row.national_id) byNidDb.set(row.national_id, row);
  }
  const takenNid = new Map(migrated ? (await db.query("select national_id, id from talent_players where national_id is not null")).rows.map((r) => [r.national_id, r.id]) : []);
  const users = new Map((await db.query("select email, user_id from system_users where role = 'PLAYER'")).rows.map((r) => [r.email, r.user_id]));
  const linkedUsers = new Set((await db.query("select user_id from talent_players where user_id is not null")).rows.map((r) => r.user_id));
  for (const p of persons) p.row = p.entries.map((e) => byRec.get(e.id)).find(Boolean) ?? (p.nid ? byNidDb.get(p.nid) : null) ?? null;
  // หลายคนในต้นฉบับตรงกับแถวเดียวกันในระบบ (รวมคนซ้ำไว้แล้ว — สคริปต์ dedupe หรือเจ้าหน้าที่กดรวม) → รวมเป็นคนเดียวก่อนเขียน ไม่แยกกลับ
  const sameRow = new Map();
  for (const p of persons) if (p.row) sameRow.set(p.row.id, [...(sameRow.get(p.row.id) ?? []), p]);
  for (const [first, ...rest] of sameRow.values())
    for (const q of rest) {
      for (const [k, v] of Object.entries(q.data)) if ((first.data[k] == null || first.data[k] === "") && v != null && v !== "") first.data[k] = v;
      first.extra.records.push(...q.extra.records);
      first.extra.notes = [...new Set([...(first.extra.notes ?? []), ...(q.extra.notes ?? [])])];
      first.nid = first.nid ?? q.nid;
      first.photo = first.photo ?? q.photo;
      q.skip = true;
    }
  for (let i = persons.length - 1; i >= 0; i--) if (persons[i].skip) persons.splice(i, 1);
  for (const p of persons) {
    // เลขบัตรนี้เป็นของนักกีฬาคนอื่นในระบบอยู่แล้ว → ไม่ใส่ (กันชนกัน)
    if (p.nid && takenNid.has(p.nid) && takenNid.get(p.nid) !== p.row?.id) {
      p.notes.push("เลขบัตรนี้มีนักกีฬาคนอื่นในระบบใช้อยู่แล้ว — ตรวจสอบ");
      p.nid = null;
    }
    p.wantsLogin = !!(p.nid && p.data.dob && !p.row?.user_id);
  }

  const summary = {
    ระเบียนทั้งหมด: stat.records,
    นักกีฬา: persons.length,
    เพิ่มใหม่: persons.filter((p) => !p.row).length,
    อัปเดตคนเดิม: persons.filter((p) => p.row).length,
    รวมระเบียนซ้ำในตารางใหม่: stat.mergedDup,
    รวมกับตารางปีเก่า: stat.mergedOld,
    มีเลขบัตรถูกต้อง: persons.filter((p) => p.nid).length,
    เปิดบัญชีเข้าสู่ระบบ: persons.filter((p) => p.wantsLogin).length,
    เลขบัตรผิดรูปแบบ: stat.nidBad,
    เลขบัตรซ้ำต่างชื่อ: stat.nidConflict,
    มีรูป: persons.filter((p) => p.photo).length,
    มีหมายเหตุให้ตรวจ: persons.filter((p) => p.notes.length).length,
  };
  console.table(summary);
  if (DRY) return db.end();

  // ---------- เขียนฐานข้อมูล (ทั้งชุดในธุรกรรมเดียว: พลาด = ไม่มีอะไรเปลี่ยน) ----------
  console.log("เข้ารหัสรหัสผ่าน (วันเกิด)…");
  for (const p of persons) if (p.wantsLogin) p.hash = await bcrypt.hash(dobPassword(p.data.dob), 10);
  const last = (await db.query("select code from talent_players order by id desc limit 1")).rows[0]?.code;
  let n = last ? Number(last.replace(/\D/g, "")) : 0;
  const val = (p, c) => (c === "dob" ? (p.data.dob?.toISOString().slice(0, 10) ?? null) : (p.data[c] ?? null)); // วันที่ส่งเป็น YYYY-MM-DD (ไม่ขึ้นกับเขตเวลา)
  const COLS = [
    "first_name",
    "last_name",
    "nickname",
    "name_en",
    "dob",
    "birth_year",
    "position",
    "position_2",
    "foot",
    "height_cm",
    "weight_kg",
    "club",
    "school",
    "province",
    "phone",
    "guardian_phone",
    "email",
    "line_id",
  ];
  let created = 0;
  let updated = 0;
  let accounts = 0;
  await db.query("begin");
  try {
    for (const p of persons) {
      if (p.row) {
        // คนเดิม: เติมเฉพาะช่องที่ยังว่าง (ไม่ทับที่เจ้าหน้าที่/นักกีฬาแก้แล้ว) · extra: ระเบียนเดิมที่ไม่ได้มาจากรอบนี้ยังอยู่ (เช่น ของคนที่ถูกรวม)
        // และค่าที่ระบบเขียนเอง (mergedCodes, distinct) ไม่หาย
        const fresh = new Set(p.extra.records.map((r) => r.id));
        const keepOld = (p.row.extra?.records ?? []).filter((r) => !fresh.has(r.id));
        const year = (t) => Number(/\d{4}/.exec(t ?? "")?.[0] ?? 0);
        p.extra = { ...(p.row.extra ?? {}), ...p.extra, records: [...p.extra.records, ...keepOld].sort((a, b) => year(b.table) - year(a.table)) };
        const sets = COLS.map((c, i) => `${c} = coalesce(${c}, $${i + 2})`).join(", ");
        await db.query(`update talent_players set ${sets}, national_id = coalesce(national_id, $${COLS.length + 2}), extra = $${COLS.length + 3}, updated_at = now() where id = $1`, [
          p.row.id,
          ...COLS.map((c) => val(p, c)),
          p.nid,
          JSON.stringify(p.extra),
        ]);
        p.id = p.row.id;
        p.hasPhoto = !!p.row.photo_url;
        updated++;
      } else {
        const code = `TID-${String(++n).padStart(5, "0")}`;
        const r = await db.query(
          `insert into talent_players (code, gender, ${COLS.join(", ")}, national_id, extra, updated_at) values ($1, $2, ${COLS.map((_, i) => `$${i + 3}`).join(", ")}, $${COLS.length + 3}, $${COLS.length + 4}, now()) returning id`,
          [code, GENDER, ...COLS.map((c) => val(p, c)), p.nid, JSON.stringify(p.extra)],
        );
        p.id = r.rows[0].id;
        created++;
      }
      if (p.wantsLogin) {
        let uid = users.get(p.nid);
        if (uid && linkedUsers.has(uid)) continue; // ชื่อผู้ใช้นี้ผูกกับนักกีฬาคนอื่นแล้ว
        if (!uid) {
          uid = (await db.query("insert into system_users (email, role, password_hash) values ($1, 'PLAYER', $2) returning user_id", [p.nid, p.hash])).rows[0].user_id;
          users.set(p.nid, uid);
        }
        await db.query("update talent_players set user_id = $2 where id = $1 and user_id is null", [p.id, uid]);
        linkedUsers.add(uid);
        accounts++;
      }
    }
    await db.query("commit");
  } catch (e) {
    await db.query("rollback");
    throw e;
  }
  console.log(`บันทึกแล้ว: เพิ่มใหม่ ${created} · อัปเดต ${updated} · เปิดบัญชี ${accounts}`);

  // ---------- รูป ----------
  const photos = persons.filter((p) => p.photo && !p.hasPhoto);
  if (NO_PHOTOS || !photos.length) return db.end();
  const { createClient } = require("@supabase/supabase-js");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !key) throw new Error("ไม่พบค่า Supabase ในไฟล์ .env — ข้ามรูป (รันใหม่ภายหลังได้)");
  const bucket = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key).storage.from("uploads");
  console.log(`อัปโหลดรูป ${photos.length} รูป…`);
  let ok = 0;
  const failed = [];
  for (let i = 0; i < photos.length; i += 6) {
    await Promise.all(
      photos.slice(i, i + 6).map(async (p) => {
        try {
          const a = p.photo;
          const src = a.thumbnails?.large?.url ?? (/jpeg|png|webp/.test(a.type ?? "") ? a.url : null);
          if (!src) throw new Error("ไม่มีรูปแบบที่เปิดบนเว็บได้");
          const res = await fetch(src);
          if (!res.ok) throw new Error(`ดาวน์โหลด ${res.status}`);
          const type = res.headers.get("content-type")?.split(";")[0] || "image/jpeg";
          const file = `talent-${crypto.randomUUID()}.${type === "image/png" ? "png" : "jpg"}`;
          const { error } = await bucket.upload(file, Buffer.from(await res.arrayBuffer()), { contentType: type, upsert: false });
          if (error) throw new Error(error.message);
          await db.query("update talent_players set photo_url = $2, updated_at = now() where id = $1 and photo_url is null", [p.id, bucket.getPublicUrl(file).data.publicUrl]);
          ok++;
        } catch (e) {
          failed.push(e.message);
        }
      }),
    );
    if (i === 0 && ok === 0) break; // ชุดแรกพลาดทั้งหมด (เช่น ไม่มีสิทธิ์อัปโหลด) → หยุด ไม่ต้องลองต่อ
  }
  console.log(`รูป: สำเร็จ ${ok} · ไม่สำเร็จ ${failed.length}${failed.length ? ` (เช่น ${[...new Set(failed)].slice(0, 3).join(" / ")})` : ""}`);
  await db.end();
})().catch((e) => {
  console.error("✗", e.message);
  process.exit(1);
});
