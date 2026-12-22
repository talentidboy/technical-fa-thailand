import { isLevel, type AcademyLevel, type LicenceLike } from "./";

// ใบประกาศออกได้เมื่อมีระดับ + วันที่อนุมัติ + วันหมดอายุ และใบอนุญาตไม่ถูกระงับ
export function certificateReady<T extends LicenceLike>(l: T | null | undefined): l is T & { level: AcademyLevel; approvedAt: Date; expiresAt: Date } {
  return !!l && l.status !== "REVOKED" && isLevel(l.level) && !!l.approvedAt && !!l.expiresAt;
}

export const certificateHref = (licenceId: number) => `/academies/certificate/${licenceId}`;
