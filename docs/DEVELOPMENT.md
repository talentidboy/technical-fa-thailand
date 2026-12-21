# คู่มือพัฒนาและดูแลระบบ FA Thailand Technical

## ก่อนขึ้นเว็บทุกครั้ง (push ไป master = Vercel deploy ทันที)

```bash
npm run check      # lint + typecheck
npm run test:e2e   # ชุดทดสอบเต็ม (~5 นาที) — ต้องผ่านทั้งหมด
npm run build      # build ให้ผ่านก่อน
```

- ห้าม deploy ระหว่างมีแมตช์ G15 กำลังแข่งสด (`clock_phase` เป็น FIRST_HALF / HALF_TIME / SECOND_HALF / PENALTIES)
- GitHub Actions (`.github/workflows/ci.yml`) รัน lint + typecheck + build ทุกครั้งที่ push
  ชุดทดสอบ E2E บน GitHub จะทำงานเมื่อตั้ง secrets `DATABASE_URL` และ `DIRECT_URL` ใน
  GitHub → Settings → Secrets and variables → Actions

## โครงสร้างโฟลเดอร์โค้ด

- `src/app/` — หน้าเว็บตาม URL (ชื่อโฟลเดอร์ = ที่อยู่หน้าเว็บ ย้ายไม่ได้ ไม่งั้นลิงก์เปลี่ยน) · ส่วนประกอบที่ใช้หน้าเดียววางไว้ข้างหน้านั้นได้
  - `src/app/(fa)/` = เว็บสมาคมฯ (FA Thailand): หน้าแรก `/` + หมวดละหน้า (`/highlights` `/news` `/competitions` `/jersey` `/fifa-congress` `/about` `/documents` `/sponsors` `/contact`) ใช้หัว/ท้ายเว็บชุดเดียวกัน · เนื้อหาคงที่อยู่ที่ `src/lib/fa-home.ts`
  - `src/app/technical/` (`/technical`) = หน้าแรกฝ่ายเทคนิค · หมวดย่อยของฝ่ายเทคนิคอยู่ที่อยู่เดิม (`/coach-center` `/academies` ฯลฯ)
  - หมวดใหม่ใน `src/app` ต้องเพิ่มใน `KNOWN_SECTIONS` (และ `PUBLIC_PATHS` ถ้าเปิดได้โดยไม่ต้องล็อกอิน) ใน `src/proxy.ts`
  - ปุ่ม/ลิงก์ "หน้าแรก" ในระบบฝ่ายเทคนิคทุกจุดชี้ไป `/technical` (ไม่ใช่ `/`)
- `src/components/<หมวด>/` — ส่วนประกอบหน้าจอแยกตามหมวดงาน: `academy` `admin` `coach` `course` `g15` `home` `news` `play-and-learn` `renewal` `report` `talent-id` `training`
  - `ui/` ชิ้นส่วนกลางที่ใช้หลายหมวด (Modal ฟอร์ม ช่องกรอกภาษาไทย ปุ่มหน้าแรก) · `brand/` โลโก้ · `maps/` แผนที่จังหวัด · `typefaces/` ตัวอักษร (`display.ts` = Kanit หัวข้อทั้งเว็บ)
- `src/lib/<หมวด>/` — ตรรกะและข้อมูล (ไม่มีหน้าจอ) แยกตามหมวด: `academy` `auth` `coach` `course` `g15` `geo` `license` `news` `talent-id`
  - ไฟล์หลักของหมวดคือ `index.ts` (import `@/lib/academy`, `@/lib/auth`, `@/lib/g15` ได้ตรงๆ)
  - ไฟล์ที่ใช้ทั้งระบบอยู่ชั้นบนสุดของ `src/lib/` (prisma, cached-db, audit, email, seo, upload, constants ฯลฯ)
- ไฟล์ใหม่: วางในโฟลเดอร์หมวดที่ตรงกัน — อย่าวางไฟล์ลอยไว้ชั้นบนสุดของ `src/components/`

## ชุดทดสอบ E2E (`tests/e2e/`)

- `npm run test:e2e` สร้าง schema ทดสอบแยก (`e2e_test`) → เปิดเว็บโหมด dev ที่ชี้ไปที่นั่น → รันทุกไฟล์ `*.test.cjs` → ลบ schema ทิ้ง **ไม่แตะข้อมูลจริง**
- รันเฉพาะบางไฟล์: `npm run test:e2e -- renewal` · เก็บ schema ไว้ดู: `-- --keep`
- เพิ่มฟีเจอร์ใหม่ → เพิ่มไฟล์ `xxx.test.cjs` (ดูตัวอย่าง `renewal.test.cjs`) และเพิ่มหน้าใหม่ลงรายการใน `smoke.test.cjs`

## เปลี่ยนโครงสร้างฐานข้อมูล (ใช้ migration — เลิกใช้ `db push` กับฐานข้อมูลจริง)

1. แก้ `prisma/schema.prisma`
2. สร้างไฟล์ migration จากความต่างระหว่างฐานข้อมูลจริงกับ schema (อ่านอย่างเดียว):
   ```bash
   mkdir prisma/migrations/YYYYMMDDHHMMSS_ชื่อ
   npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script -o prisma/migrations/YYYYMMDDHHMMSS_ชื่อ/migration.sql
   ```
3. อ่าน SQL ให้แน่ใจว่าไม่มีการลบคอลัมน์/ตารางที่มีข้อมูล
4. `npm run db:backup` → `npm run db:migrate` (= `prisma migrate deploy`) → `npx prisma generate`
5. ตรวจว่าไม่เหลือความต่าง: `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma` ต้องได้ "No difference detected"

## สำรองข้อมูล

- `npm run db:backup` → ไฟล์ `backups/backup-YYYYMMDDHHMM.json.gz` (ทุกตาราง) — **มีข้อมูลส่วนบุคคล ห้าม commit/แชร์**
- ทำทุกครั้งก่อนแก้ข้อมูลจำนวนมาก หรือก่อน migration
- ควรเปิด Backup อัตโนมัติของ Supabase ด้วย (แพ็กเกจ Pro มีสำรองรายวัน)

## เมื่อระบบมีปัญหา

- หน้า **บันทึกข้อผิดพลาด** (`/errors`, แอดมินเท่านั้น) — ทุก error ฝั่งเซิร์ฟเวอร์ (`src/instrumentation.ts`) และทุกครั้งที่ผู้ใช้เห็นหน้าแจ้งข้อผิดพลาด (`src/app/error.tsx`) ถูกบันทึกพร้อมหน้า/เวลา/จำนวนครั้ง
- ผู้ใช้แจ้ง "รหัสอ้างอิง" จากหน้าแจ้งข้อผิดพลาด → ค้นใน `/errors`
- แจ้งเตือนทางอีเมล: ตั้ง `ERROR_ALERT_EMAIL` ใน Vercel (ใช้ Resend ตัวเดียวกับระบบอีเมล)

## กันปัญหาที่เคยเจอ

| ปัญหา | ระบบกันไว้ที่ |
|---|---|
| หน้าที่เปิดค้างตอน deploy กดบันทึกไม่ได้ | `deploymentId` ใน `next.config.ts` + แถบ "ระบบอัปเดตแล้ว" (`src/instrumentation-client.ts`) + โหลดใหม่อัตโนมัติใน `error.tsx` |
| รูปจากมือถือใหญ่เกินขีดจำกัด 4MB | ย่อรูปอัตโนมัติก่อนอัปโหลดทุกฟอร์ม (`src/lib/image-shrink.ts`) |
| ลิงก์ผิด (`/coaches/abc`) ขึ้น error | `parseId()` (`src/lib/route-id.ts`) → ตอบหน้า "ไม่พบ" |
| ผู้ฝึกสอนต่างชาติชื่อว่างเปล่า | ใช้ `coachName()` (`src/lib/coach/name.ts`) ทุกที่ที่แสดงชื่อ |
| build ล้มเพราะต่อฐานข้อมูลไม่ได้ชั่วคราว | หน้าที่อ่านฐานข้อมูลใช้ `await connection()` ไม่ prerender ตอน build |

## ผลการแข่งขันทีมชาติ (API-Football) — ปิดไว้ชั่วคราว

- **เอาหน้า `/thailand-national-football-team/match-center` และงาน cron ออกจากเว็บแล้ว (5 ธ.ค. 2569)** เพราะข้อมูลจากแพ็กเกจฟรียังไม่ครบ/ไม่ใช่ปัจจุบัน
  โค้ดดึงข้อมูล หน้าจอ และตาราง `national_matches` (มีข้อมูลฤดูกาล 2024 ค้างอยู่) ยังเก็บไว้
  เปิดใหม่: `git revert` commit ที่ชื่อ "Match center: take the page down" แล้ว push
- ตาราง `national_matches` (migration `20261205090000_national_matches`) · ตรรกะ `src/lib/match-center/` · หน้าจอ `src/components/match-center/`
- (ตอนเปิดใช้) Vercel Cron เรียก `/api/cron/sync-matches` ทุกวัน 20:00 UTC (03:00 น. ไทย) — ใช้ 4 คำขอ + รายละเอียดนัดที่จบแล้วไม่เกิน 6 นัดต่อรอบ
- ตัวแปรสภาพแวดล้อม: `API_FOOTBALL_KEY` (จาก dashboard.api-football.com ไม่ใช่ RapidAPI) · `CRON_SECRET` (ตัวเดียวกับงานรายวัน) ·
  `API_FOOTBALL_SEASON` (ไม่บังคับ เช่น `2024` ใช้ทดสอบกับคีย์ฟรีที่เรียกฤดูกาลปัจจุบันไม่ได้ — ลบออกเมื่อใช้แพ็กเกจเสียเงิน)
- สั่งดึงเอง: `curl -H "Authorization: Bearer <CRON_SECRET>" https://<โดเมน>/api/cron/sync-matches`
- รหัสทีมอยู่ที่ `THAI_TEAMS` ใน `src/lib/match-center/sync.ts` (ชาย 1564 · หญิง 1735 — ตรวจจาก /teams?search=thailand แล้ว) — ถ้ารหัสผิด ผล sync จะแจ้ง "ไม่ใช่ทีมชาติไทย"
- ชื่อรายการ/รอบ/ประเทศภาษาไทยอยู่ที่ `src/lib/match-center/thai.ts` · ชื่อนักเตะ สนาม ผู้ตัดสิน แสดงตามที่ API ส่งมา (อังกฤษ)
