// ผู้สนับสนุนอย่างเป็นทางการของสมาคมฯ (แถบโลโก้ท้ายทุกหน้า · หน้า /sponsors)
// ภาพ 800×350 ใน public/sponsor-logos — ไม่ใช้ public/sponsors เพราะ /sponsors เป็นหมวดใน proxy ผู้ชมจะถูกเด้งไปหน้าเข้าสู่ระบบแทนภาพ
// tier "main" = แถวบน (โลโก้ใหญ่) · "partner" = แถวล่าง — ลำดับตามที่แสดง เพิ่ม/ลบได้ที่นี่
export type Sponsor = { name: string; logo: string; tier: "main" | "partner" };

export const SPONSORS: Sponsor[] = [
  { name: "BYD", logo: "/sponsor-logos/byd.webp", tier: "main" },
  { name: "Chang", logo: "/sponsor-logos/chang.webp", tier: "main" },
  { name: "BG Sports", logo: "/sponsor-logos/bg-sports.webp", tier: "partner" },
  { name: "Samitivej", logo: "/sponsor-logos/samitivej.webp", tier: "partner" },
  { name: "Molten", logo: "/sponsor-logos/molten.webp", tier: "partner" },
  { name: "Warrix", logo: "/sponsor-logos/warrix.webp", tier: "partner" },
  { name: "Daikin", logo: "/sponsor-logos/daikin.webp", tier: "partner" },
  { name: "Muang Thai Insurance", logo: "/sponsor-logos/muang-thai.webp", tier: "partner" },
  { name: "AirAsia", logo: "/sponsor-logos/airasia.webp", tier: "partner" },
  { name: "Thairath TV 32", logo: "/sponsor-logos/thairath-tv.webp", tier: "partner" },
  { name: "TrueVisions NOW", logo: "/sponsor-logos/true.webp", tier: "partner" },
];
