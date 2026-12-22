-- ลืมรหัสผ่าน: คำขอรหัส OTP ทางอีเมล — ตารางใหม่ ไม่แตะข้อมูลเดิม
CREATE TABLE "password_resets" (
    "id" SERIAL NOT NULL,
    "token_hash" TEXT NOT NULL,
    "audience" VARCHAR(20) NOT NULL,
    "identifier" VARCHAR(200) NOT NULL,
    "user_id" INTEGER,
    "code_hash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "ip" TEXT,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "verified_at" TIMESTAMP(3),
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_resets_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "password_resets_token_hash_key" ON "password_resets"("token_hash");
CREATE INDEX "password_resets_identifier_created_at_idx" ON "password_resets"("identifier", "created_at");
CREATE INDEX "password_resets_user_id_created_at_idx" ON "password_resets"("user_id", "created_at");
CREATE INDEX "password_resets_ip_created_at_idx" ON "password_resets"("ip", "created_at");

ALTER TABLE "password_resets" ADD CONSTRAINT "password_resets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "system_users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "password_resets" ENABLE ROW LEVEL SECURITY;
