-- ผลทดสอบสมรรถภาพร่างกาย + แบบทดสอบความกดดัน (เพิ่มตารางใหม่เท่านั้น ไม่แตะข้อมูลเดิม)
CREATE TABLE "talent_physical_tests" (
    "id" SERIAL NOT NULL,
    "player_id" INTEGER NOT NULL,
    "weight_kg" DOUBLE PRECISION NOT NULL,
    "height_cm" DOUBLE PRECISION NOT NULL,
    "sit_reach" DOUBLE PRECISION,
    "sit_up" DOUBLE PRECISION,
    "push_up" DOUBLE PRECISION,
    "long_jump" DOUBLE PRECISION,
    "arrowhead" DOUBLE PRECISION,
    "cmj" DOUBLE PRECISION,
    "recorded_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "talent_physical_tests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "talent_mental_tests" (
    "id" SERIAL NOT NULL,
    "player_id" INTEGER NOT NULL,
    "answers" INTEGER[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "talent_mental_tests_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "talent_physical_tests_player_id_created_at_idx" ON "talent_physical_tests"("player_id", "created_at");
CREATE INDEX "talent_mental_tests_player_id_created_at_idx" ON "talent_mental_tests"("player_id", "created_at");

ALTER TABLE "talent_physical_tests" ADD CONSTRAINT "talent_physical_tests_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "talent_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "talent_mental_tests" ADD CONSTRAINT "talent_mental_tests_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "talent_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ข้อมูลสุขภาพและจิตใจของเยาวชน: ปิดการอ่านผ่าน API สาธารณะของ Supabase (เว็บอ่านผ่านเซิร์ฟเวอร์เท่านั้น)
ALTER TABLE "talent_physical_tests" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "talent_mental_tests" ENABLE ROW LEVEL SECURITY;
