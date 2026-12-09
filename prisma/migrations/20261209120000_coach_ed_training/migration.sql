-- AlterTable
ALTER TABLE "applications" ADD COLUMN     "result_note" TEXT;

-- AlterTable
ALTER TABLE "course_sessions" ADD COLUMN     "instructors_needed" INTEGER;

-- AlterTable
ALTER TABLE "instructors" ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "user_id" INTEGER;

-- CreateTable
CREATE TABLE "course_session_instructors" (
    "id" SERIAL NOT NULL,
    "session_id" INTEGER NOT NULL,
    "instructor_id" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'INTERESTED',
    "role" TEXT NOT NULL DEFAULT 'ASSISTANT',
    "interest_note" TEXT,
    "interested_at" TIMESTAMP(3),
    "decided_at" TIMESTAMP(3),
    "decided_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "course_session_instructors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "instructor_evaluations" (
    "id" SERIAL NOT NULL,
    "session_id" INTEGER NOT NULL,
    "instructor_id" INTEGER NOT NULL,
    "source" TEXT NOT NULL,
    "application_id" INTEGER,
    "evaluator" TEXT,
    "knowledge" INTEGER NOT NULL,
    "delivery" INTEGER NOT NULL,
    "preparation" INTEGER NOT NULL,
    "engagement" INTEGER NOT NULL,
    "overall" INTEGER NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "instructor_evaluations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "certificate_signatures" (
    "id" SERIAL NOT NULL,
    "slot" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "name_th" TEXT,
    "image_data" TEXT,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "sign_token" TEXT,
    "sign_token_expires_at" TIMESTAMP(3),
    "signed_at" TIMESTAMP(3),
    "signed_via" TEXT,
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "certificate_signatures_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "course_session_instructors_instructor_id_idx" ON "course_session_instructors"("instructor_id");

-- CreateIndex
CREATE UNIQUE INDEX "course_session_instructors_session_id_instructor_id_key" ON "course_session_instructors"("session_id", "instructor_id");

-- CreateIndex
CREATE INDEX "instructor_evaluations_instructor_id_idx" ON "instructor_evaluations"("instructor_id");

-- CreateIndex
CREATE UNIQUE INDEX "instructor_evaluations_session_id_instructor_id_application_key" ON "instructor_evaluations"("session_id", "instructor_id", "application_id");

-- CreateIndex
CREATE UNIQUE INDEX "certificate_signatures_sign_token_key" ON "certificate_signatures"("sign_token");

-- CreateIndex
CREATE INDEX "certificate_signatures_slot_effective_from_idx" ON "certificate_signatures"("slot", "effective_from");

-- CreateIndex
CREATE UNIQUE INDEX "instructors_user_id_key" ON "instructors"("user_id");

-- AddForeignKey
ALTER TABLE "instructors" ADD CONSTRAINT "instructors_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "system_users"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_session_instructors" ADD CONSTRAINT "course_session_instructors_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "course_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_session_instructors" ADD CONSTRAINT "course_session_instructors_instructor_id_fkey" FOREIGN KEY ("instructor_id") REFERENCES "instructors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "instructor_evaluations" ADD CONSTRAINT "instructor_evaluations_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "course_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "instructor_evaluations" ADD CONSTRAINT "instructor_evaluations_instructor_id_fkey" FOREIGN KEY ("instructor_id") REFERENCES "instructors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "instructor_evaluations" ADD CONSTRAINT "instructor_evaluations_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
