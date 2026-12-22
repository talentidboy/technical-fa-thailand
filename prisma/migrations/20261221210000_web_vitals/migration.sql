-- ความเร็วจากผู้ใช้จริง (Core Web Vitals) — ตารางใหม่ ไม่แตะข้อมูลเดิม
CREATE TABLE "web_vitals" (
    "id" SERIAL NOT NULL,
    "path" VARCHAR(160) NOT NULL,
    "metric" VARCHAR(8) NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "rating" VARCHAR(20) NOT NULL,
    "device" VARCHAR(10) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "web_vitals_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "web_vitals_created_at_idx" ON "web_vitals"("created_at");

CREATE INDEX "web_vitals_metric_created_at_idx" ON "web_vitals"("metric", "created_at");
