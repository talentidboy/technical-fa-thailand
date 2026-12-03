-- Talent ID ใหม่: นักกีฬา (Player ID ถาวร) · อีเวนต์ · รายชื่อในอีเวนต์ (สมัคร/เรียกตัว/ทีม/เลข 3 หลัก/ลงทะเบียน) · ผลประเมินสเกาต์ (ข้อมูลภายใน) · สเกาต์ + สเกาต์ประจำอีเวนต์
-- เพิ่มตารางใหม่อย่างเดียว ไม่แก้ตารางเดิม
-- CreateTable
CREATE TABLE "talent_players" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "user_id" INTEGER,
    "gender" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "nickname" TEXT,
    "name_en" TEXT,
    "dob" DATE,
    "birth_year" INTEGER,
    "position" TEXT,
    "position_2" TEXT,
    "foot" TEXT,
    "height_cm" INTEGER,
    "weight_kg" INTEGER,
    "club" TEXT,
    "school" TEXT,
    "province" TEXT,
    "phone" TEXT,
    "guardian_name" TEXT,
    "guardian_phone" TEXT,
    "photo_url" TEXT,
    "qr_token" TEXT NOT NULL DEFAULT substr(replace((gen_random_uuid())::text, '-'::text, ''::text), 1, 20),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "talent_players_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "talent_events" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'TALENT_ID',
    "gender" TEXT NOT NULL,
    "age_group" TEXT NOT NULL,
    "birth_year_from" INTEGER,
    "birth_year_to" INTEGER,
    "event_date" DATE,
    "session" TEXT NOT NULL DEFAULT 'MORNING',
    "venue" TEXT,
    "reg_mode" TEXT NOT NULL DEFAULT 'APPLY',
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "reg_close_at" TIMESTAMP(3),
    "capacity" INTEGER,
    "description" TEXT,
    "team_count" INTEGER NOT NULL DEFAULT 4,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "talent_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "talent_entries" (
    "id" SERIAL NOT NULL,
    "event_id" INTEGER NOT NULL,
    "player_id" INTEGER NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'APPLIED',
    "status" TEXT NOT NULL DEFAULT 'APPLIED',
    "bib" INTEGER,
    "team" INTEGER,
    "shirt_no" INTEGER,
    "day_position" TEXT,
    "checked_in_at" TIMESTAMP(3),
    "selected_at" TIMESTAMP(3),
    "responded_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "talent_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "talent_evaluations" (
    "id" SERIAL NOT NULL,
    "entry_id" INTEGER NOT NULL,
    "scout_id" INTEGER NOT NULL,
    "grade" TEXT,
    "watch" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,
    "attributes" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "talent_evaluations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "talent_scouts" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "talent_scouts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "talent_event_scouts" (
    "event_id" INTEGER NOT NULL,
    "scout_id" INTEGER NOT NULL,

    CONSTRAINT "talent_event_scouts_pkey" PRIMARY KEY ("event_id","scout_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "talent_players_code_key" ON "talent_players"("code");

-- CreateIndex
CREATE UNIQUE INDEX "talent_players_user_id_key" ON "talent_players"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "talent_players_qr_token_key" ON "talent_players"("qr_token");

-- CreateIndex
CREATE INDEX "talent_players_gender_idx" ON "talent_players"("gender");

-- CreateIndex
CREATE UNIQUE INDEX "talent_events_code_key" ON "talent_events"("code");

-- CreateIndex
CREATE INDEX "talent_events_gender_status_idx" ON "talent_events"("gender", "status");

-- CreateIndex
CREATE INDEX "talent_entries_player_id_idx" ON "talent_entries"("player_id");

-- CreateIndex
CREATE UNIQUE INDEX "talent_entries_event_id_player_id_key" ON "talent_entries"("event_id", "player_id");

-- CreateIndex
CREATE UNIQUE INDEX "talent_entries_event_id_bib_key" ON "talent_entries"("event_id", "bib");

-- CreateIndex
CREATE UNIQUE INDEX "talent_evaluations_entry_id_scout_id_key" ON "talent_evaluations"("entry_id", "scout_id");

-- CreateIndex
CREATE UNIQUE INDEX "talent_scouts_user_id_key" ON "talent_scouts"("user_id");

-- AddForeignKey
ALTER TABLE "talent_players" ADD CONSTRAINT "talent_players_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "system_users"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "talent_entries" ADD CONSTRAINT "talent_entries_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "talent_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "talent_entries" ADD CONSTRAINT "talent_entries_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "talent_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "talent_evaluations" ADD CONSTRAINT "talent_evaluations_entry_id_fkey" FOREIGN KEY ("entry_id") REFERENCES "talent_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "talent_evaluations" ADD CONSTRAINT "talent_evaluations_scout_id_fkey" FOREIGN KEY ("scout_id") REFERENCES "system_users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "talent_scouts" ADD CONSTRAINT "talent_scouts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "system_users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "talent_event_scouts" ADD CONSTRAINT "talent_event_scouts_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "talent_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "talent_event_scouts" ADD CONSTRAINT "talent_event_scouts_scout_id_fkey" FOREIGN KEY ("scout_id") REFERENCES "talent_scouts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

