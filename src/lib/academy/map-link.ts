// ตำแหน่งบน Google Maps ที่ผู้ใช้วาง: ลิงก์แชร์ (maps.app.goo.gl / google.com/maps) หรือพิกัด "ละติจูด, ลองจิจูด"

const HOSTS = /^(maps\.app\.goo\.gl|goo\.gl|(www\.|maps\.)?google\.(com|co\.th))$/i;

// พิกัดที่อ่านได้จากข้อความ (ใช้แสดงแผนที่ตัวอย่าง) — ลิงก์แบบสั้นไม่มีพิกัด → null
export function mapPoint(raw: string): [number, number] | null {
  const s = raw.trim();
  const m =
    s.match(/^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/) ??
    s.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/) ??
    s.match(/[?&](?:q|query|ll)=(-?\d{1,2}\.\d+)(?:,|%2C)\s*(-?\d{1,3}\.\d+)/i) ??
    s.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lat, lng] : null;
}

// ลิงก์ที่กดเปิดได้ — รับเฉพาะ https ของ Google Maps หรือพิกัด อย่างอื่น → null
export function mapHref(raw: string): string | null {
  const s = raw.trim();
  if (/^-?\d/.test(s)) {
    const p = mapPoint(s);
    return p ? `https://www.google.com/maps/search/?api=1&query=${p[0]},${p[1]}` : null;
  }
  try {
    const u = new URL(s);
    if (u.protocol !== "https:" || !HOSTS.test(u.hostname)) return null;
    if (/google\./i.test(u.hostname) && !u.hostname.startsWith("maps.") && !u.pathname.startsWith("/maps")) return null;
    return u.href;
  } catch {
    return null;
  }
}
