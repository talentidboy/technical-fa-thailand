import QRCode from "qrcode";
import { prisma } from "../prisma";
import { getHighestLicense } from "../license/rank";
import { getLicenseStatus } from "../license/status";
import { formatThaiAddress } from "../geo/thai-address";
import { coachName } from "./name";
import { LICENSE_TYPES, labelFor } from "../constants";

const formatDate = (d: Date | null | undefined) => (d ? d.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Bangkok" }) : null);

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

  // บัตรหมดอายุพร้อมใบอนุญาตใบที่แสดงบนบัตร
  const card = {
    name: coachName(coach),
    nameEn: [coach.nameEn, coach.familyNameEn].filter(Boolean).join(" ").toUpperCase(),
    afcId: coach.afcId ?? "",
    photoUrl: coach.photoUrl,
    residence: formatThaiAddress(coach) ?? coach.residence ?? "",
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
