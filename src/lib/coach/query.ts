import { Prisma } from "@/generated/prisma/client";
import { prisma } from "../prisma";
import { LICENSE_RANK_ORDER } from "../constants";
import { AGE_BUCKETS } from "./report";

export type CoachFilters = {
  gender: string;
  nationality: string;
  residence: string;
  division: string;
  position: string;
  currentLicense: string;
  afcId: "" | "yes" | "no";
  expStatus: "" | "active" | "expiring" | "expired" | "unknown";
  ageBucket: string;
  year: string;
  licenseHeld: string[];
  search: string;
};

export const EMPTY_FILTERS: CoachFilters = {
  gender: "",
  nationality: "",
  residence: "",
  division: "",
  position: "",
  currentLicense: "",
  afcId: "",
  expStatus: "",
  ageBucket: "",
  year: "",
  licenseHeld: [],
  search: "",
};

export type SortKey =
  | "afcId"
  | "name"
  | "gender"
  | "nationality"
  | "club"
  | "division"
  | "position"
  | "currentLicenseLabel"
  | "expireDate";

const SORT_COLUMNS: Record<SortKey, Prisma.Sql> = {
  afcId: Prisma.sql`b.afc_id`,
  name: Prisma.sql`b.name_th`,
  gender: Prisma.sql`b.gender`,
  nationality: Prisma.sql`b.nationality`,
  club: Prisma.sql`b.club_name`,
  division: Prisma.sql`b.division`,
  position: Prisma.sql`b.position`,
  currentLicenseLabel: Prisma.sql`b.current_license_type`,
  expireDate: Prisma.sql`b.current_expire_date`,
};

export const PAGE_SIZE = 50;

function rankOrderCase(column: Prisma.Sql) {
  const whens = LICENSE_RANK_ORDER.map(
    (type, i) => Prisma.sql`WHEN ${type} THEN ${i}`,
  );
  return Prisma.sql`CASE ${column} ${Prisma.join(whens, " ")} ELSE 999 END`;
}

function ageBucketCase(column: Prisma.Sql) {
  const whens = AGE_BUCKETS.map(
    (b) => Prisma.sql`WHEN ${column} >= ${b.min} AND ${column} < ${b.max} THEN ${b.key}`,
  );
  return Prisma.sql`CASE ${Prisma.join(whens, " ")} ELSE NULL END`;
}

// รวม current_license (ใบอนุญาตปัจจุบันตาม logic เดียวกับ getHighestLicense เดิม)
// และ current_employment (งานล่าสุด) เป็น base CTE ที่ทุก query ในไฟล์นี้ใช้ร่วมกัน
const BASE_CTE = Prisma.sql`
  WITH ranked_license AS (
    SELECT
      lr.coach_id,
      lr.license_type,
      lr.issue_date,
      lr.expire_date,
      (lr.expire_date IS NOT NULL AND lr.expire_date < now()) AS is_expired,
      ${rankOrderCase(Prisma.sql`lr.license_type`)} AS rank_order,
      bool_or(lr.expire_date IS NULL OR lr.expire_date >= now())
        OVER (PARTITION BY lr.coach_id) AS coach_has_active
    FROM license_records lr
  ),
  current_license AS (
    SELECT DISTINCT ON (coach_id) coach_id, license_type, expire_date
    FROM ranked_license
    WHERE (NOT is_expired) OR (NOT coach_has_active)
    ORDER BY coach_id, rank_order ASC, issue_date DESC NULLS LAST
  ),
  current_employment AS (
    SELECT DISTINCT ON (coach_id) coach_id, club_name, division, position
    FROM employments
    ORDER BY coach_id, created_at DESC
  ),
  filtered AS (
    SELECT
      c.id,
      c.afc_id,
      c.name_th,
      c.surname_th,
      c.name_en,
      c.family_name_en,
      c.gender,
      c.nationality,
      c.dob,
      EXTRACT(YEAR FROM age(current_date, c.dob))::int AS age,
      cl.license_type AS current_license_type,
      cl.expire_date AS current_expire_date,
      CASE
        WHEN cl.expire_date IS NULL THEN 'unknown'
        WHEN cl.expire_date < now() THEN 'expired'
        WHEN cl.expire_date < now() + interval '90 days' THEN 'expiring'
        ELSE 'active'
      END AS exp_status,
      ce.club_name,
      ce.division,
      ce.position
    FROM coaches c
    -- นับเฉพาะผู้ที่มีใบอนุญาตอย่างน้อย 1 รายการ (ทุกคนที่มีใบอนุญาตจะมีแถวใน current_license เสมอ)
    -- คนที่สมัครบัญชีอย่างเดียวแต่ยังไม่มีใบอนุญาต ไม่นับในสถิติ/รายงาน
    JOIN current_license cl ON cl.coach_id = c.id
    LEFT JOIN current_employment ce ON ce.coach_id = c.id
  )
`;

function getConds(filters: CoachFilters): Prisma.Sql[] {
  const conds: Prisma.Sql[] = [];

  if (filters.gender) conds.push(Prisma.sql`f.gender = ${filters.gender}`);
  if (filters.nationality)
    conds.push(Prisma.sql`f.nationality = ${filters.nationality}`);
  if (filters.residence)
    conds.push(Prisma.sql`c2.residence = ${filters.residence}`);
  if (filters.division) conds.push(Prisma.sql`f.division = ${filters.division}`);
  if (filters.position) conds.push(Prisma.sql`f.position = ${filters.position}`);
  if (filters.currentLicense)
    conds.push(Prisma.sql`f.current_license_type = ${filters.currentLicense}`);
  if (filters.afcId === "yes") conds.push(Prisma.sql`f.afc_id IS NOT NULL`);
  if (filters.afcId === "no") conds.push(Prisma.sql`f.afc_id IS NULL`);
  if (filters.expStatus) conds.push(Prisma.sql`f.exp_status = ${filters.expStatus}`);
  if (filters.ageBucket)
    conds.push(Prisma.sql`${ageBucketCase(Prisma.sql`f.age`)} = ${filters.ageBucket}`);
  if (filters.year) {
    const year = Number(filters.year);
    conds.push(
      Prisma.sql`EXISTS (SELECT 1 FROM license_records lr WHERE lr.coach_id = f.id AND EXTRACT(YEAR FROM lr.issue_date) = ${year})`,
    );
  }
  for (const type of filters.licenseHeld) {
    conds.push(
      Prisma.sql`EXISTS (SELECT 1 FROM license_records lr WHERE lr.coach_id = f.id AND lr.license_type = ${type})`,
    );
  }
  const q = filters.search.trim();
  if (q) {
    const like = `%${q}%`;
    conds.push(
      Prisma.sql`(f.afc_id ILIKE ${like} OR f.name_th || ' ' || f.surname_th ILIKE ${like} OR f.name_en || ' ' || f.family_name_en ILIKE ${like} OR f.club_name ILIKE ${like})`,
    );
  }

  return conds;
}

function joinConds(conds: Prisma.Sql[]): Prisma.Sql {
  if (conds.length === 0) return Prisma.sql``;
  return Prisma.sql`WHERE ${Prisma.join(conds, " AND ")}`;
}

// ต่อจาก BASE_CTE: "base" = ผู้ฝึกสอนที่ผ่านตัวกรองแล้ว คำนวณครั้งเดียวต่อคำสั่ง แล้วทุกตัวเลข/กราฟอ่านต่อจากตรงนี้
// เดิมแต่ละกราฟเป็นคำสั่งแยก (~24 คำสั่งต่อการเปิดหน้ารายงาน) และทุกคำสั่งคำนวณใบอนุญาตปัจจุบันของทุกคนใหม่หมด
// ช่องเชื่อมต่อฐานข้อมูลมีแค่ 5 ช่อง จึงต้องต่อคิวหลายรอบ · ตอนนี้เหลือ 3 คำสั่ง
// residence/created_at อยู่ในตาราง coaches (ไม่ได้อยู่ใน filtered) จึง join กลับมาเป็น c2 ตามชื่อที่ getConds ใช้
function withBase(filters: CoachFilters): Prisma.Sql {
  return Prisma.sql`
    ${BASE_CTE},
    base AS MATERIALIZED (
      SELECT f.*, c2.residence, c2.created_at
      FROM filtered f JOIN coaches c2 ON c2.id = f.id
      ${joinConds(getConds(filters))}
    )
  `;
}

// ภาพรวมทั้งระบบ (getHeroSummary) ไม่มีตัวกรอง อ่านจาก filtered ตรงๆ
const FROM_FILTERED = Prisma.sql`FROM filtered f JOIN coaches c2 ON c2.id = f.id`;

type Counts = { name: string | null; value: number }[];

// นับจำนวนต่อค่าใน base เป็น JSON แถวเดียว: [{ name, value }] เรียงจากมากไปน้อย (ไม่นับค่าว่าง)
function countsJson(column: Prisma.Sql, limit?: number): Prisma.Sql {
  return Prisma.sql`(
    SELECT COALESCE(json_agg(json_build_object('name', t.name, 'value', t.value) ORDER BY t.value DESC, t.name), '[]'::json)
    FROM (
      SELECT ${column} AS name, COUNT(*) AS value
      FROM base
      WHERE ${column} IS NOT NULL
      GROUP BY 1
      ORDER BY 2 DESC, 1
      ${limit ? Prisma.sql`LIMIT ${limit}` : Prisma.sql``}
    ) t
  )`;
}

export type CoachTableRow = {
  id: number;
  afcId: string | null;
  name: string;
  nameEn: string | null;
  gender: string | null;
  nationality: string | null;
  club: string | null;
  division: string | null;
  position: string | null;
  currentLicenseType: string | null;
  currentExpireDate: Date | null;
  expStatus: "active" | "expiring" | "expired" | "unknown";
};

export async function getCoachPage(
  filters: CoachFilters,
  sortKey: SortKey,
  sortAsc: boolean,
  page: number,
): Promise<{ rows: CoachTableRow[]; total: number; pageCount: number }> {
  const sortCol = SORT_COLUMNS[sortKey] ?? SORT_COLUMNS.name;
  const dir = sortAsc ? Prisma.sql`ASC` : Prisma.sql`DESC`;
  const offset = page * PAGE_SIZE;

  // ยอดรวมทั้งหมดมากับทุกแถว (COUNT(*) OVER () นับก่อนตัดหน้า) ไม่ต้องยิงคำสั่งนับแยก
  const rows = await prisma.$queryRaw<
    {
      id: number;
      afc_id: string | null;
      name_th: string;
      surname_th: string;
      name_en: string | null;
      family_name_en: string | null;
      gender: string | null;
      nationality: string | null;
      club_name: string | null;
      division: string | null;
      position: string | null;
      current_license_type: string | null;
      current_expire_date: Date | null;
      exp_status: "active" | "expiring" | "expired" | "unknown";
      total: bigint;
    }[]
  >(Prisma.sql`
    ${withBase(filters)}
    SELECT b.id, b.afc_id, b.name_th, b.surname_th, b.name_en, b.family_name_en,
           b.gender, b.nationality, b.club_name, b.division, b.position,
           b.current_license_type, b.current_expire_date, b.exp_status,
           COUNT(*) OVER () AS total
    FROM base b
    ORDER BY ${sortCol} ${dir} NULLS LAST
    LIMIT ${PAGE_SIZE} OFFSET ${offset}
  `);

  let total = Number(rows[0]?.total ?? 0);
  // เลยหน้าสุดท้าย (เช่น ลิงก์เก่าหลังกรองแคบลง) ไม่มีแถวให้อ่านยอดรวม → นับแยก
  if (rows.length === 0 && offset > 0) {
    const countRows = await prisma.$queryRaw<{ count: bigint }[]>(Prisma.sql`
      ${withBase(filters)}
      SELECT COUNT(*)::bigint AS count FROM base
    `);
    total = Number(countRows[0]?.count ?? 0);
  }

  return {
    rows: rows.map((r) => ({
      id: r.id,
      afcId: r.afc_id,
      name: `${r.name_th} ${r.surname_th}`.trim(),
      nameEn: [r.name_en, r.family_name_en].filter(Boolean).join(" ") || null,
      gender: r.gender,
      nationality: r.nationality,
      club: r.club_name,
      division: r.division,
      position: r.position,
      currentLicenseType: r.current_license_type,
      currentExpireDate: r.current_expire_date,
      expStatus: r.exp_status,
    })),
    total,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

type Bucket = { name: string; value: number }[];
// เหมือน Bucket แต่มี key (ค่าดิบ) แนบไว้ด้วย ไว้ผูกสีตาม entity ไม่ใช่ตามตำแหน่ง
type KeyedBucket = { key: string; name: string; value: number }[];

export type CoachAggregates = {
  total: number;
  withAfc: number;
  thaiCount: number;
  male: number;
  female: number;
  avgAge: number | null;
  noLicenseCount: number;
  genderChart: KeyedBucket;
  afcChart: KeyedBucket;
  expiryChart: KeyedBucket;
  nationalityChart: Bucket;
  ageChart: Bucket;
  divisionChart: Bucket;
  positionChart: Bucket;
  clubChart: Bucket;
  residenceChart: Bucket;
  licenseDistChart: KeyedBucket;
  levelUpChart: Bucket;
  trend: { data: Record<string, number | string>[]; licenseTypes: string[] };
  expiryForecast: Bucket;
  genderByLicense: {
    data: Record<string, number | string>[];
    genders: { key: string; label: string }[];
  };
  registrationTrend: Bucket;
};

const toBucket = (rows: Counts): Bucket => rows.map((r) => ({ name: r.name ?? "", value: Number(r.value) }));

export async function getCoachAggregates(
  filters: CoachFilters,
): Promise<CoachAggregates> {
  // แนวโน้มรายปี: ถ้าเลือก "เคยถือใบอนุญาต" ไว้ นับเฉพาะใบประเภทที่เลือก
  const heldOnly = filters.licenseHeld.length
    ? Prisma.sql`AND lr.license_type IN (${Prisma.join(filters.licenseHeld)})`
    : Prisma.sql``;

  // ทุกตัวเลขและกราฟในคำสั่งเดียว — แต่ละคอลัมน์เป็น JSON ของกราฟหนึ่งตัว
  const [agg] = await prisma.$queryRaw<
    {
      kpi: {
        total: number;
        with_afc: number;
        thai: number;
        male: number;
        female: number;
        avg_age: number | null;
        no_license: number;
      } | null;
      gender: Counts;
      nationality: Counts;
      division: Counts;
      position: Counts;
      club: Counts;
      residence: Counts;
      license_dist: Counts;
      expiry: Counts;
      age: Counts;
      level_up: { year: number; value: number }[];
      trend: { year: number; type: string; value: number }[];
      expiry_forecast: { ym: string; value: number }[];
      gender_license: { type: string; gender: string; value: number }[];
      registration: { year: number; value: number }[];
    }[]
  >(Prisma.sql`
    ${withBase(filters)}
    SELECT
      (SELECT json_build_object(
        'total', COUNT(*),
        'with_afc', COUNT(*) FILTER (WHERE b.afc_id IS NOT NULL),
        'thai', COUNT(*) FILTER (WHERE b.nationality = 'ไทย'),
        'male', COUNT(*) FILTER (WHERE b.gender = 'MALE'),
        'female', COUNT(*) FILTER (WHERE b.gender = 'FEMALE'),
        'avg_age', AVG(b.age)::numeric(10,1),
        -- NOT IN (ค้นตารางใบอนุญาตครั้งเดียวแล้วเทียบ) แทน NOT EXISTS ที่ค้นทั้งตารางซ้ำทีละคน
        -- (ไม่มี index ที่ coach_id → 8,000+ รอบ ใช้ ~3.2 วินาที เป็นตัวการหลักที่หน้ารายงานค้าง) · coach_id ไม่มีค่าว่าง ผลจึงเท่าเดิม
        'no_license', COUNT(*) FILTER (
          WHERE b.id NOT IN (SELECT lr3.coach_id FROM license_records lr3)
        )
      ) FROM base b) AS kpi,
      ${countsJson(Prisma.sql`gender`)} AS gender,
      ${countsJson(Prisma.sql`nationality`)} AS nationality,
      ${countsJson(Prisma.sql`division`)} AS division,
      ${countsJson(Prisma.sql`position`, 10)} AS position,
      ${countsJson(Prisma.sql`club_name`, 10)} AS club,
      ${countsJson(Prisma.sql`residence`, 10)} AS residence,
      ${countsJson(Prisma.sql`current_license_type`)} AS license_dist,
      (SELECT COALESCE(json_agg(json_build_object('name', t.name, 'value', t.value)), '[]'::json)
        FROM (SELECT exp_status AS name, COUNT(*) AS value FROM base GROUP BY 1) t) AS expiry,
      (SELECT COALESCE(json_agg(json_build_object('name', t.name, 'value', t.value)), '[]'::json)
        FROM (SELECT ${ageBucketCase(Prisma.sql`age`)} AS name, COUNT(*) AS value FROM base GROUP BY 1) t) AS age,
      (SELECT COALESCE(json_agg(json_build_object('year', t.year, 'value', t.value) ORDER BY t.year), '[]'::json)
        FROM (
          SELECT EXTRACT(YEAR FROM lr.issue_date)::int AS year, COUNT(*) AS value
          FROM license_records lr JOIN base b ON b.id = lr.coach_id
          WHERE lr.is_level_up = true AND lr.issue_date IS NOT NULL
          GROUP BY 1
        ) t) AS level_up,
      (SELECT COALESCE(json_agg(json_build_object('year', t.year, 'type', t.type, 'value', t.value) ORDER BY t.year, t.type), '[]'::json)
        FROM (
          SELECT EXTRACT(YEAR FROM lr.issue_date)::int AS year, lr.license_type AS type, COUNT(*) AS value
          FROM license_records lr JOIN base b ON b.id = lr.coach_id
          WHERE lr.issue_date IS NOT NULL ${heldOnly}
          GROUP BY 1, 2
        ) t) AS trend,
      -- ใบอนุญาตปัจจุบันที่จะหมดอายุใน 12 เดือนข้างหน้า แยกตามเดือน (สำหรับวางแผนต่ออายุ)
      (SELECT COALESCE(json_agg(json_build_object('ym', t.ym, 'value', t.value) ORDER BY t.ym), '[]'::json)
        FROM (
          SELECT to_char(date_trunc('month', current_expire_date), 'YYYY-MM') AS ym, COUNT(*) AS value
          FROM base
          WHERE current_expire_date BETWEEN now() AND now() + interval '12 months'
          GROUP BY 1
        ) t) AS expiry_forecast,
      -- สัดส่วนระดับใบอนุญาตปัจจุบัน แยกตามเพศ
      (SELECT COALESCE(json_agg(json_build_object('type', t.type, 'gender', t.gender, 'value', t.value)), '[]'::json)
        FROM (
          SELECT current_license_type AS type, gender, COUNT(*) AS value
          FROM base
          WHERE current_license_type IS NOT NULL AND gender IS NOT NULL
          GROUP BY 1, 2
        ) t) AS gender_license,
      -- จำนวนผู้ฝึกสอนใหม่ที่ถูกเพิ่มเข้าระบบต่อปี
      (SELECT COALESCE(json_agg(json_build_object('year', t.year, 'value', t.value) ORDER BY t.year), '[]'::json)
        FROM (
          SELECT EXTRACT(YEAR FROM created_at)::int AS year, COUNT(*) AS value
          FROM base
          GROUP BY 1
        ) t) AS registration
  `);

  const kpi = agg?.kpi;
  const total = Number(kpi?.total ?? 0);
  const withAfc = Number(kpi?.with_afc ?? 0);

  const genderRaw = toBucket(agg?.gender ?? []);
  const nationalityRaw = toBucket(agg?.nationality ?? []);
  const divisionChart = toBucket(agg?.division ?? []);
  const positionRaw = toBucket(agg?.position ?? []);
  const clubRaw = toBucket(agg?.club ?? []);
  const residenceRaw = toBucket(agg?.residence ?? []);
  const licenseDistRaw = toBucket(agg?.license_dist ?? []);
  const expiryRaw = agg?.expiry ?? [];
  const ageRaw = agg?.age ?? [];
  const levelUpRaw = agg?.level_up ?? [];
  const trendRaw = agg?.trend ?? [];
  const expiryForecastRaw = agg?.expiry_forecast ?? [];
  const genderLicenseRaw = agg?.gender_license ?? [];
  const registrationRaw = agg?.registration ?? [];

  const nationalityChart = (() => {
    const top = nationalityRaw.slice(0, 8);
    const restTotal = nationalityRaw.slice(8).reduce((s, d) => s + d.value, 0);
    return restTotal > 0 ? [...top, { name: "อื่นๆ", value: restTotal }] : top;
  })();

  // ลำดับคงที่ (ไม่ใช่เรียงตามจำนวน) เพื่อให้สีผูกกับหมวดหมู่เดิมเสมอ ไม่สลับตามตัวกรอง
  const GENDER_ORDER = ["MALE", "FEMALE", "OTHER"];
  const GENDER_LABELS: Record<string, string> = { MALE: "ชาย", FEMALE: "หญิง", OTHER: "อื่นๆ" };
  const genderMap = new Map(genderRaw.map((r) => [r.name, r.value]));
  const genderChart = GENDER_ORDER.filter((g) => genderMap.has(g)).map((g) => ({
    key: g,
    name: GENDER_LABELS[g] ?? g,
    value: genderMap.get(g) ?? 0,
  }));

  const EXP_ORDER = ["active", "expiring", "expired", "unknown"];
  const EXP_LABELS: Record<string, string> = {
    active: "ใช้งานได้",
    expiring: "ใกล้หมดอายุ",
    expired: "หมดอายุแล้ว",
    unknown: "ไม่มีวันหมดอายุ",
  };
  const expiryMap = new Map(expiryRaw.map((r) => [r.name, Number(r.value)]));
  const expiryChart = EXP_ORDER.filter((k) => expiryMap.has(k)).map((k) => ({
    key: k,
    name: EXP_LABELS[k] ?? k,
    value: expiryMap.get(k) ?? 0,
  }));

  const LICENSE_TYPE_ORDER = ["G", "C", "B", "A", "PRO", "ELITE_YOUTH", "GK", "VDO"];
  const licenseDistMap = new Map(licenseDistRaw.map((r) => [r.name, r.value]));
  const licenseDistChart = LICENSE_TYPE_ORDER.filter((t) => licenseDistMap.has(t)).map(
    (t) => ({
      key: t,
      name: t,
      value: licenseDistMap.get(t) ?? 0,
    }),
  );
  const ageChart = ageRaw
    .filter((r) => r.name)
    .map((r) => ({ name: r.name as string, value: Number(r.value) }))
    .sort(
      (a, b) =>
        AGE_BUCKETS.findIndex((b2) => b2.key === a.name) -
        AGE_BUCKETS.findIndex((b2) => b2.key === b.name),
    );
  const levelUpChart = levelUpRaw
    .map((r) => ({ name: String(r.year), value: Number(r.value) }))
    .sort((a, b) => Number(a.name) - Number(b.name));

  const typesToShow = filters.licenseHeld.length
    ? filters.licenseHeld
    : Array.from(new Set(trendRaw.map((r) => r.type)));
  const years = Array.from(new Set(trendRaw.map((r) => r.year))).sort((a, b) => a - b);
  const trendData = years.map((year) => {
    const row: Record<string, number | string> = { year: String(year) };
    typesToShow.forEach((t) => {
      row[t] = Number(
        trendRaw.find((r) => r.year === year && r.type === t)?.value ?? 0,
      );
    });
    return row;
  });

  // แปลง "YYYY-MM" เป็นป้ายเดือนภาษาไทยแบบย่อ เช่น "ม.ค. 69"
  const expiryForecast = expiryForecastRaw.map((r) => {
    const [y, m] = r.ym.split("-").map(Number);
    const label = new Date(y, m - 1, 1).toLocaleDateString("th-TH", {
      month: "short",
      year: "2-digit",
    });
    return { name: label, value: Number(r.value) };
  });

  const GENDER_LABELS2: Record<string, string> = { MALE: "ชาย", FEMALE: "หญิง", OTHER: "อื่นๆ" };
  const gendersPresent = Array.from(new Set(genderLicenseRaw.map((r) => r.gender)));
  const gendersOrdered = ["MALE", "FEMALE", "OTHER"].filter((g) =>
    gendersPresent.includes(g),
  );
  const genderByLicenseData = LICENSE_TYPE_ORDER.filter((t) =>
    genderLicenseRaw.some((r) => r.type === t),
  ).map((t) => {
    const row: Record<string, number | string> = { name: t };
    gendersOrdered.forEach((g) => {
      row[g] = Number(
        genderLicenseRaw.find((r) => r.type === t && r.gender === g)?.value ?? 0,
      );
    });
    return row;
  });

  const registrationTrend = registrationRaw
    .map((r) => ({ name: String(r.year), value: Number(r.value) }))
    .sort((a, b) => Number(a.name) - Number(b.name));

  return {
    total,
    withAfc,
    thaiCount: Number(kpi?.thai ?? 0),
    male: Number(kpi?.male ?? 0),
    female: Number(kpi?.female ?? 0),
    avgAge: kpi?.avg_age != null ? Number(kpi.avg_age) : null,
    noLicenseCount: Number(kpi?.no_license ?? 0),
    genderChart,
    afcChart: [
      { key: "yes", name: "มี ID AFC", value: withAfc },
      { key: "no", name: "ยังไม่มี ID", value: total - withAfc },
    ],
    expiryChart,
    nationalityChart,
    ageChart,
    divisionChart,
    positionChart: positionRaw,
    clubChart: clubRaw,
    residenceChart: residenceRaw,
    licenseDistChart,
    levelUpChart,
    trend: { data: trendData, licenseTypes: typesToShow },
    expiryForecast,
    genderByLicense: {
      data: genderByLicenseData,
      genders: gendersOrdered.map((g) => ({ key: g, label: GENDER_LABELS2[g] ?? g })),
    },
    registrationTrend,
  };
}

export type FilterOptions = {
  gender: [string, number][];
  nationality: [string, number][];
  residence: [string, number][];
  division: [string, number][];
  position: [string, number][];
  currentLicense: [string, number][];
  years: number[];
};

// ตัวเลือกใน dropdown คำนวณจากข้อมูลทั้งหมด (ไม่ขึ้นกับตัวกรองปัจจุบัน) เหมือนพฤติกรรมเดิม — คำสั่งเดียว
export async function getFilterOptions(): Promise<FilterOptions> {
  const [row] = await prisma.$queryRaw<
    {
      gender: Counts;
      nationality: Counts;
      residence: Counts;
      division: Counts;
      position: Counts;
      current_license: Counts;
      years: number[];
    }[]
  >(Prisma.sql`
    ${withBase(EMPTY_FILTERS)}
    SELECT
      ${countsJson(Prisma.sql`gender`)} AS gender,
      ${countsJson(Prisma.sql`nationality`)} AS nationality,
      ${countsJson(Prisma.sql`residence`)} AS residence,
      ${countsJson(Prisma.sql`division`)} AS division,
      ${countsJson(Prisma.sql`position`)} AS position,
      ${countsJson(Prisma.sql`current_license_type`)} AS current_license,
      (SELECT COALESCE(json_agg(y.year ORDER BY y.year DESC), '[]'::json)
        FROM (
          SELECT DISTINCT EXTRACT(YEAR FROM issue_date)::int AS year
          FROM license_records WHERE issue_date IS NOT NULL
        ) y) AS years
  `);
  const toPairs = (rows: Counts | undefined): [string, number][] =>
    toBucket(rows ?? []).map((d) => [d.name, d.value]);
  return {
    gender: toPairs(row?.gender),
    nationality: toPairs(row?.nationality),
    residence: toPairs(row?.residence),
    division: toPairs(row?.division),
    position: toPairs(row?.position),
    currentLicense: toPairs(row?.current_license),
    years: (row?.years ?? []).map(Number),
  };
}

export type HeroSummary = {
  total: number;
  withAfc: number;
  clubsCovered: number;
  latestYear: number | null;
  trainedLatestYear: number;
  pyramid: { tier: string; count: number }[];
  sideCounts: { tier: string; count: number }[];
};

// ภาพรวมทั้งระบบสำหรับ DashboardHero — ไม่ขึ้นกับตัวกรองของตาราง (ตามพฤติกรรมเดิม)
export async function getHeroSummary(
  coreTiers: string[],
  sideTiers: string[],
): Promise<HeroSummary> {
  const [totals, pyramidRaw, latestYearRow] = await Promise.all([
    prisma.$queryRaw<{ total: bigint; with_afc: bigint; clubs: bigint }[]>(Prisma.sql`
      ${BASE_CTE}
      SELECT
        COUNT(*)::bigint AS total,
        COUNT(*) FILTER (WHERE f.afc_id IS NOT NULL)::bigint AS with_afc,
        COUNT(DISTINCT f.club_name)::bigint AS clubs
      ${FROM_FILTERED}
    `),
    prisma.$queryRaw<{ tier: string; count: bigint }[]>(Prisma.sql`
      ${BASE_CTE}
      SELECT f.current_license_type AS tier, COUNT(*)::bigint AS count
      ${FROM_FILTERED}
      WHERE f.current_license_type IS NOT NULL
      GROUP BY f.current_license_type
    `),
    // ปีล่าสุดที่มีการอบรมจริง — ไม่นับวันที่ออกในอนาคต (พิมพ์ปีผิด เช่น 2058 เคยทำให้การ์ดขึ้น "จบอบรมในปี 2058")
    prisma.$queryRaw<{ year: number | null }[]>(Prisma.sql`
      SELECT MAX(EXTRACT(YEAR FROM issue_date))::int AS year
      FROM license_records WHERE issue_date IS NOT NULL AND issue_date <= now()
    `),
  ]);

  const latestYear = latestYearRow[0]?.year ?? null;
  let trainedLatestYear = 0;
  if (latestYear != null) {
    const rows = await prisma.$queryRaw<{ count: bigint }[]>(Prisma.sql`
      SELECT COUNT(DISTINCT coach_id)::bigint AS count
      FROM license_records
      WHERE EXTRACT(YEAR FROM issue_date) = ${latestYear}
    `);
    trainedLatestYear = Number(rows[0]?.count ?? 0);
  }

  const pyramidMap = new Map(pyramidRaw.map((r) => [r.tier, Number(r.count)]));
  return {
    total: Number(totals[0]?.total ?? 0),
    withAfc: Number(totals[0]?.with_afc ?? 0),
    clubsCovered: Number(totals[0]?.clubs ?? 0),
    latestYear,
    trainedLatestYear,
    pyramid: coreTiers.map((tier) => ({ tier, count: pyramidMap.get(tier) ?? 0 })),
    // ใบอนุญาตเฉพาะทาง = ทุกระดับที่ไม่อยู่ในลำดับหลัก (รวมประเภทที่ไม่อยู่ในรายการค่าคงที่ เช่น GK_I, SC_I)
    sideCounts: [
      ...sideTiers.map((tier) => ({ tier, count: pyramidMap.get(tier) ?? 0 })),
      ...pyramidRaw
        .filter((r) => !coreTiers.includes(r.tier) && !sideTiers.includes(r.tier))
        .map((r) => ({ tier: r.tier, count: Number(r.count) })),
    ]
      .filter((d) => d.count > 0)
      .sort((a, b) => b.count - a.count),
  };
}
