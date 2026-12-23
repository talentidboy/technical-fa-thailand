-- AlterTable
ALTER TABLE "instructors" ADD COLUMN     "coach_id" INTEGER;

-- AlterTable
ALTER TABLE "course_sessions" ADD COLUMN     "confirm_days" INTEGER NOT NULL DEFAULT 3,
ADD COLUMN     "contact_line" TEXT,
ADD COLUMN     "contact_name" TEXT,
ADD COLUMN     "contact_tel" TEXT,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "documents" TEXT,
ADD COLUMN     "fee" TEXT,
ADD COLUMN     "map_url" TEXT,
ADD COLUMN     "qualifications" TEXT,
ADD COLUMN     "schedule" TEXT,
ADD COLUMN     "signers" JSONB,
ADD COLUMN     "total_hours" INTEGER;

-- AlterTable
ALTER TABLE "applications" ADD COLUMN     "confirm_deadline" TIMESTAMP(3),
ADD COLUMN     "confirm_requested_at" TIMESTAMP(3),
ADD COLUMN     "confirm_status" TEXT,
ADD COLUMN     "confirm_token" TEXT,
ADD COLUMN     "confirmed_at" TIMESTAMP(3),
ADD COLUMN     "resit_part" TEXT;

-- CreateTable
CREATE TABLE "resit_rounds" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "exam_date" TIMESTAMP(3) NOT NULL,
    "venue" TEXT,
    "note" TEXT,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resit_rounds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resit_entries" (
    "id" SERIAL NOT NULL,
    "round_id" INTEGER NOT NULL,
    "application_id" INTEGER NOT NULL,
    "part" TEXT NOT NULL,
    "result" TEXT NOT NULL DEFAULT 'PENDING',
    "note" TEXT,
    "confirm_status" TEXT NOT NULL DEFAULT 'PENDING',
    "confirm_token" TEXT NOT NULL,
    "confirmed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resit_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "resit_entries_confirm_token_key" ON "resit_entries"("confirm_token");

-- CreateIndex
CREATE INDEX "resit_entries_application_id_idx" ON "resit_entries"("application_id");

-- CreateIndex
CREATE UNIQUE INDEX "resit_entries_round_id_application_id_key" ON "resit_entries"("round_id", "application_id");

-- CreateIndex
CREATE UNIQUE INDEX "instructors_coach_id_key" ON "instructors"("coach_id");

-- CreateIndex
CREATE UNIQUE INDEX "applications_confirm_token_key" ON "applications"("confirm_token");

-- AddForeignKey
ALTER TABLE "instructors" ADD CONSTRAINT "instructors_coach_id_fkey" FOREIGN KEY ("coach_id") REFERENCES "coaches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resit_entries" ADD CONSTRAINT "resit_entries_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "resit_rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resit_entries" ADD CONSTRAINT "resit_entries_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ปิดการเข้าถึงผ่าน Supabase REST (anon key): เปิด RLS โดยไม่มี policy — เว็บอ่าน/เขียนผ่าน Prisma ฝั่งเซิร์ฟเวอร์เท่านั้น
ALTER TABLE "resit_rounds" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "resit_entries" ENABLE ROW LEVEL SECURITY;
