-- AlterTable
ALTER TABLE "talent_players" ADD COLUMN     "email" TEXT,
ADD COLUMN     "extra" JSONB,
ADD COLUMN     "line_id" TEXT,
ADD COLUMN     "national_id" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "talent_players_national_id_key" ON "talent_players"("national_id");
