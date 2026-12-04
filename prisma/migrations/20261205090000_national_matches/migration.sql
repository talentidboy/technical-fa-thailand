-- ผลและโปรแกรมทีมชาติจาก API-Football — เพิ่มตารางใหม่ตารางเดียว ไม่แก้ตารางเดิม
-- เขียนแบบรันซ้ำได้ (IF NOT EXISTS) เผื่อรันเองใน Supabase SQL Editor แล้วค่อยรัน prisma migrate deploy ตามหลัง
CREATE TABLE IF NOT EXISTS "national_matches" (
    "fixture_id" BIGINT NOT NULL,
    "category" TEXT NOT NULL,
    "league_name" TEXT NOT NULL,
    "round_name" TEXT NOT NULL,
    "match_date" TIMESTAMPTZ(6) NOT NULL,
    "status_short" TEXT NOT NULL,
    "home_team_name" TEXT NOT NULL,
    "home_team_logo" TEXT,
    "home_goals" INTEGER,
    "home_winner" BOOLEAN,
    "away_team_name" TEXT NOT NULL,
    "away_team_logo" TEXT,
    "away_goals" INTEGER,
    "away_winner" BOOLEAN,
    "aggregate_score" TEXT,
    "timeline" JSONB,
    "lineups" JSONB,
    "statistics" JSONB,
    "is_detail_synced" BOOLEAN NOT NULL DEFAULT false,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "home_team_id" INTEGER NOT NULL,
    "away_team_id" INTEGER NOT NULL,
    "league_id" INTEGER NOT NULL,
    "season" INTEGER NOT NULL,
    "round_raw" TEXT NOT NULL,
    "venue_name" TEXT,
    "venue_city" TEXT,
    "referee" TEXT,
    "home_penalty" INTEGER,
    "away_penalty" INTEGER,

    CONSTRAINT "national_matches_pkey" PRIMARY KEY ("fixture_id"),
    CONSTRAINT "national_matches_category_check" CHECK ("category" IN ('men', 'women'))
);

CREATE INDEX IF NOT EXISTS "national_matches_category_match_date_idx" ON "national_matches"("category", "match_date");

-- ปิดการเข้าถึงผ่าน Supabase REST (anon key): เปิด RLS โดยไม่มี policy — เว็บอ่าน/เขียนผ่าน Prisma ฝั่งเซิร์ฟเวอร์เท่านั้น
ALTER TABLE "national_matches" ENABLE ROW LEVEL SECURITY;
