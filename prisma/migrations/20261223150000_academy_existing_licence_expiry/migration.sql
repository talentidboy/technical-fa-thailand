-- ใบอนุญาตอคาเดมีเดิมที่มีระดับและมีผลอยู่ แต่ไม่มีวันหมดอายุ → ใช้ได้ถึง 31 ธ.ค. 2027 (เวลาไทย)
-- หลังจากนั้นต้องส่งใบสมัครและได้รับอนุมัติ ไม่เช่นนั้นถือว่าหมดอายุ · ใบที่มีวันหมดอายุอยู่แล้ว / ยังไม่ระบุระดับ ไม่แตะ
UPDATE "academy_licences"
SET "expires_at" = '2027-12-30 17:00:00', "updated_at" = CURRENT_TIMESTAMP
WHERE "status" = 'ACTIVE' AND "level" IN ('BRONZE', 'SILVER', 'GOLD') AND "expires_at" IS NULL;
