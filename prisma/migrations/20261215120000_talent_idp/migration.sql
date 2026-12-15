-- CreateTable
CREATE TABLE "talent_idps" (
    "id" SERIAL NOT NULL,
    "player_id" INTEGER NOT NULL,
    "season" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "data" JSONB NOT NULL DEFAULT '{}',
    "submitted_at" TIMESTAMP(3),
    "reviewed_at" TIMESTAMP(3),
    "reviewed_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "talent_idps_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "talent_idps_season_status_idx" ON "talent_idps"("season", "status");

-- CreateIndex
CREATE UNIQUE INDEX "talent_idps_player_id_season_key" ON "talent_idps"("player_id", "season");

-- AddForeignKey
ALTER TABLE "talent_idps" ADD CONSTRAINT "talent_idps_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "talent_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

