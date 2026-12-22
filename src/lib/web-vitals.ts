// ค่าที่ใช้ร่วมกันระหว่างตัวส่ง (เบราว์เซอร์) กับตัวรับ (/api/web-vitals)
export const VITAL_METRICS = ["LCP", "INP", "CLS", "FCP", "TTFB"] as const;
export const VITAL_RATINGS = ["good", "needs-improvement", "poor"] as const;
export const VITAL_DEVICES = ["mobile", "desktop"] as const;
export type VitalSample = { path: string; metric: (typeof VITAL_METRICS)[number]; value: number; rating: (typeof VITAL_RATINGS)[number]; device: (typeof VITAL_DEVICES)[number] };

// ที่อยู่หน้า → รูปแบบหน้า: ตัด query/hash · ส่วนที่เป็นตัวเลข หรือรหัสยาวที่มีตัวเลขปน → ":id" (ไม่เก็บรหัสเฉพาะคน/เฉพาะเอกสาร)
export function vitalPath(pathname: string) {
  const clean = pathname.split(/[?#]/)[0] || "/";
  const parts = clean.split("/").map((seg) => {
    let s = seg;
    try {
      s = decodeURIComponent(seg);
    } catch {
      /* ใช้ค่าเดิม */
    }
    return /^\d+$/.test(s) || (s.length >= 12 && /\d/.test(s) && /^[\w-]+$/.test(s)) ? ":id" : s;
  });
  return parts.join("/").slice(0, 160) || "/";
}
