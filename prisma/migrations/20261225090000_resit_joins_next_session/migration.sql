-- สอบซ่อมร่วมกับรุ่นถัดไป แทนการเปิดรอบแยก (ตาราง resit_entries ยังไม่มีข้อมูลตอนย้าย จึงเพิ่มคอลัมน์ NOT NULL ได้)
-- AlterTable
ALTER TABLE "resit_entries" ADD COLUMN     "approval" TEXT NOT NULL DEFAULT 'REQUESTED',
ADD COLUMN     "course_session_id" INTEGER NOT NULL,
ADD COLUMN     "message" TEXT,
ADD COLUMN     "reviewed_at" TIMESTAMP(3),
ADD COLUMN     "reviewed_by" TEXT,
ALTER COLUMN "round_id" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "resit_entries_course_session_id_application_id_key" ON "resit_entries"("course_session_id", "application_id");

-- AddForeignKey
ALTER TABLE "resit_entries" ADD CONSTRAINT "resit_entries_course_session_id_fkey" FOREIGN KEY ("course_session_id") REFERENCES "course_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
