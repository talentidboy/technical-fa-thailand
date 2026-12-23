-- AlterTable
ALTER TABLE "coaches" ADD COLUMN     "current_club" TEXT,
ADD COLUMN     "education_field" TEXT,
ADD COLUMN     "education_level" TEXT,
ADD COLUMN     "emergency_name" TEXT,
ADD COLUMN     "emergency_relation" TEXT,
ADD COLUMN     "emergency_tel" TEXT,
ADD COLUMN     "english_reading" TEXT,
ADD COLUMN     "english_speaking" TEXT,
ADD COLUMN     "english_writing" TEXT,
ADD COLUMN     "house_no" TEXT,
ADD COLUMN     "medical_notes" TEXT,
ADD COLUMN     "moo" TEXT,
ADD COLUMN     "occupation" TEXT,
ADD COLUMN     "race" TEXT,
ADD COLUMN     "religion" TEXT,
ADD COLUMN     "road" TEXT,
ADD COLUMN     "soi" TEXT;

-- AlterTable
ALTER TABLE "applications" ADD COLUMN     "pants_size" TEXT,
ADD COLUMN     "shirt_size" TEXT;
