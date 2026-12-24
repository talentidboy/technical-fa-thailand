import QRCode from "qrcode";
import { prisma } from "../prisma";
import { getHighestLicense } from "../license/rank";
import { getLicenseStatus } from "../license/status";
import { formatThaiAddress } from "../geo/thai-address";
import { coachName } from "./name";
import { addressLine } from "./profile-fields";
import { getCountryByCode } from "../geo/countries";
import { GENDER_OPTIONS, LICENSE_TYPES, labelFor } from "../constants";

const formatDate = (d: Date | null | undefined) => (d ? d.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Bangkok" }) : null);

// 1100555012342 → 1 1005 55012 34 2 (เว้นวรรคแบบบัตรประชาชน)
const spacedId = (v: string | null) => {
  const d = (v ?? "").replace(/\D/g, "");
  return d.length === 13 ? [d[0], d.slice(1, 5), d.slice(5, 10), d.slice(10, 12), d[12]].join(" ") : v?.trim() || null;
};

export type CoachCardProps = NonNullable<Awaited<ReturnType<typeof getCoachCardData>>>["card"];

export async function getCoachCardData(coachId: number, origin: string) {
  const coach = await prisma.coach.findUnique({
    where: { id: coachId },
    include: { licenseRecords: true },
  });

  if (!coach) return null;

  const highest = getHighestLicense(coach.licenseRecords);
  // รหัสสุ่ม (ไม่ใช่เลขลำดับ) — คนที่สแกนบัตรใบหนึ่งเปลี่ยนเลขไปดูคนอื่นต่อไม่ได้
  const verifyUrl = `${origin}/verify/${coach.verifyToken}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    margin: 1,
    width: 360,
    color: { dark: "#031a2c", light: "#ffffff" },
  });

  const thaiId = spacedId(coach.idNumber);
  // บัตรหมดอายุพร้อมใบอนุญาตใบที่แสดงบนบัตร
  const card = {
    name: coachName(coach),
    nameEn: [coach.nameEn, coach.familyNameEn].filter(Boolean).join(" ").toUpperCase(),
    afcId: coach.afcId ?? "",
    photoUrl: coach.photoUrl,
    // ข้อมูลที่ใช้ยืนยันว่าเป็นเจ้าของบัตร (ไม่ใส่ศาสนา/สุขภาพ)
    idLabel: thaiId || !coach.passportNumber ? "เลขประจำตัวประชาชน" : "เลขหนังสือเดินทาง",
    idNumber: thaiId ?? coach.passportNumber,
    dob: formatDate(coach.dob),
    gender: coach.gender ? (labelFor(GENDER_OPTIONS, coach.gender) ?? coach.gender) : null,
    nationality: getCountryByCode(coach.nationalityCode)?.nameTh ?? coach.nationality,
    address: [addressLine(coach), formatThaiAddress(coach) ?? coach.residence].filter(Boolean).join(" ") || null,
    level: highest?.licenseType ?? null,
    levelLabel: highest ? (labelFor(LICENSE_TYPES, highest.licenseType) ?? highest.licenseType) : null,
    certificateNo: highest?.certificateNo ?? null,
    issueDate: formatDate(highest?.issueDate),
    expireDate: formatDate(highest?.expireDate),
    status: getLicenseStatus(highest?.expireDate ?? null),
    qrDataUrl,
  };

  return { coach, card };
}
