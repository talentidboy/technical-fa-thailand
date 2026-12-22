// หน้าสาธารณะที่ผู้ชมไม่ได้ล็อกอินเห็นเหมือนกันทุกคน → proxy.ts ส่งไปหน้าคู่ใน src/app/guest/ ที่สร้างไว้ล่วงหน้า (ที่อยู่บนเบราว์เซอร์ไม่เปลี่ยน)
// หน้าคู่ใช้โค้ดหน้าเดิมทั้งหมด แค่ตั้ง force-static: อ่านคุกกี้ได้ค่าว่าง = ผู้ชมทั่วไป · ข้อมูลใหม่เมื่อ updateTag("g15"/"public") หรือครบเวลา revalidate
// มีคุกกี้ล็อกอิน หรือมีตัวกรองในที่อยู่ (?stage= ?q=) → หน้าเดิมที่สร้างสดทุกครั้ง
// ไม่รวมหน้าที่ขึ้นกับเวลาปัจจุบัน (ผลสด นับถอยหลัง: หน้าแรก G15 · การแข่งขัน · ตารางคะแนน · รางวัล · หน้าทีม) — หน้าที่เก็บไว้จะแสดงเวลา/สถานะเก่า
// เพิ่มหน้า: ข้อมูลต้องอ่านผ่าน g15Db/publicDb และ action ที่แก้ข้อมูลต้องเรียก updateTag แท็กนั้น
export const GUEST_PREFIX = "/guest";

const GUEST_PAGES = new Set([
  "/technical",
  "/play-and-learn",
  "/training-centre",
  "/academies",
  "/g15-womens-series/gallery",
  "/g15-womens-series/stats",
  "/g15-womens-series/stadium",
  "/g15-womens-series/teams",
]);

export const hasGuestPage = (pathname: string) => GUEST_PAGES.has(pathname) || /^\/g15-womens-series\/players\/\d+$/.test(pathname);

// ที่อยู่ที่ผู้ชมเห็นจริง — ตอนสร้างหน้าล่วงหน้า usePathname() ได้ /guest/... แต่บนเบราว์เซอร์ได้ที่อยู่จริง ต้องให้ตรงกัน
export const publicPath = (pathname: string) => (pathname.startsWith(`${GUEST_PREFIX}/`) ? pathname.slice(GUEST_PREFIX.length) : pathname);
