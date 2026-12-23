import { isLevel, type AcademyLevel, type LicenceLike } from "./";

// ใบประกาศออกได้เมื่อมีระดับ + วันหมดอายุ และใบอนุญาตไม่ถูกระงับ (ใบเดิมในทะเบียนที่ไม่มีวันที่อนุมัติ ออกได้โดยไม่พิมพ์วันนั้น)
export function certificateReady<T extends LicenceLike>(l: T | null | undefined): l is T & { level: AcademyLevel; expiresAt: Date } {
  return !!l && l.status !== "REVOKED" && isLevel(l.level) && !!l.expiresAt;
}

export const certificateHref = (licenceId: number) => `/academies/certificate/${licenceId}`;
