-- AlterTable
ALTER TABLE "academy_staff" ADD COLUMN "age_groups" TEXT,
ADD COLUMN "certificate_no" TEXT;

-- AlterTable
ALTER TABLE "academy_documents" ADD COLUMN "staff_id" INTEGER;

-- CreateIndex
CREATE INDEX "academy_documents_staff_id_idx" ON "academy_documents"("staff_id");

-- AddForeignKey
ALTER TABLE "academy_documents" ADD CONSTRAINT "academy_documents_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "academy_staff"("id") ON DELETE CASCADE ON UPDATE CASCADE;
