import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { GUEST_PREFIX, hasGuestPage, publicPath } from "@/lib/guest-pages";

const PUBLIC_PATHS = [
  "/",
  // หน้าแรกฝ่ายเทคนิค — "/" คือหน้า FA Thailand (ทางเข้ารวมของสมาคมฯ) ที่มีปุ่มมาที่นี่
  "/technical",
  "/login",
  "/register",
  "/setup",
  "/courses",
  "/play-and-learn",
  "/coach-center",
  "/coach-center/login",
  "/verify",
  "/news",
  // หมวดของเว็บสมาคมฯ (src/app/(fa)) — เปิดได้โดยไม่ต้องล็อกอิน
  "/highlights",
  "/thailand-national-team",
  "/jersey",
  "/fifa-congress",
  "/about",
  "/organization",
  "/documents",
  "/sponsors",
  "/contact",
];

// โฟลเดอร์ระดับบนสุดทุกอันใน src/app (รวมในกลุ่ม (admin)) + ไฟล์ใน public — หมวดเหล่านี้ใช้กฎ "ต้องล็อกอินเว้นแต่ระบุว่าเป็นหน้าสาธารณะ"
// ที่อยู่ที่ไม่ขึ้นต้นด้วยหมวดเหล่านี้ไม่มีหน้าอยู่จริง → ปล่อยให้ขึ้นหน้า 404 (ชุดทดสอบ security ตรวจว่ารายการนี้ครบตามโฟลเดอร์จริง)
// เพิ่มหมวดใหม่ใน src/app ต้องเพิ่มชื่อที่นี่ด้วย ไม่งั้นหน้าใหม่จะเปิดได้โดยไม่ต้องล็อกอิน
export const KNOWN_SECTIONS = [
  "",
  "about",
  "academies",
  "admin",
  "api",
  "apply",
  "audit",
  "calendar",
  "coach-center",
  "coaches",
  "contact",
  "course-sessions",
  "courses",
  "dashboard",
  "documents",
  "errors",
  "fa-admin",
  "fifa-congress",
  "forgot-password",
  "g15",
  "g15-womens-series",
  "grassroots-football",
  "guest",
  "highlights",
  "instructor",
  "instructors",
  "jersey",
  "login",
  "me",
  "news",
  "organization",
  "play-and-learn",
  "register",
  "renewals",
  "reports",
  "requests",
  "settings",
  "setup",
  "sign",
  "signatures",
  "sponsors",
  "staff-access",
  "talent-id",
  "technical",
  "thailand-national-team",
  "training-centre",
  "users",
  "verify",
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // พิมพ์ตัวใหญ่ (/Technical, /TECHNICAL) → ที่อยู่จริงตัวเล็ก แทนที่จะขึ้น "ไม่พบหน้านี้"
  if (pathname.toLowerCase() === "/technical" && pathname !== "/technical") {
    return NextResponse.redirect(new URL("/technical", request.url), 308);
  }

  // หน้าฉบับผู้ชมทั่วไป (lib/guest-pages.ts) เป็นที่อยู่ภายใน — พิมพ์ตรงๆ พากลับไปที่อยู่จริง
  if (pathname === GUEST_PREFIX || pathname.startsWith(`${GUEST_PREFIX}/`)) {
    return NextResponse.redirect(new URL(pathname === GUEST_PREFIX ? "/" : publicPath(pathname), request.url), 308);
  }

  // ไม่ได้ล็อกอิน + ไม่มีตัวกรอง → หน้าที่สร้างไว้ล่วงหน้า (ชุดทดสอบเขียนฐานข้อมูลตรงแล้วเปิดดูทันที จึงใช้หน้าสดเสมอ ยกเว้นตั้ง TEST_GUEST_PAGES)
  if (
    hasGuestPage(pathname) &&
    (request.method === "GET" || request.method === "HEAD") &&
    !request.nextUrl.search &&
    !request.cookies.has("session_token") &&
    (!process.env.TEST_DB_SCHEMA || process.env.TEST_GUEST_PAGES)
  ) {
    return NextResponse.rewrite(new URL(`${GUEST_PREFIX}${pathname}`, request.url));
  }

  // หน้าย่อยสาธารณะของ G15 (ไม่รวม /g15-womens-series/manage ซึ่งต้องล็อกอิน)
  const G15_PUBLIC_PATHS = [
    "/g15-womens-series",
    "/g15-womens-series/matches",
    "/g15-womens-series/standings",
    "/g15-womens-series/stats",
    "/g15-womens-series/teams",
    "/g15-womens-series/stadium",
    "/g15-womens-series/gallery",
    "/g15-womens-series/awards",
  ];

  const isPublic =
    PUBLIC_PATHS.includes(pathname) ||
    pathname.startsWith("/verify/") ||
    // หน้าสมัครอบรมของแต่ละรุ่น — คนที่ยังไม่มีบัญชีสมัคร + สร้างบัญชีได้ในฟอร์มเดียว
    pathname.startsWith("/apply/") ||
    pathname.startsWith("/news/") ||
    // ฟุตบอลทีมชาติไทย (ทีมชาติไทยทุกชุด) — หน้าทีม /thailand-national-team/<ทีม> ทำเนียบโค้ช เครดิต
    pathname.startsWith("/thailand-national-team/") ||
    // Talent ID: หน้าแรก · หน้าอีเวนต์ · สมัคร/เข้าสู่ระบบนักกีฬา · เข้าสู่ระบบสเกาต์ (/talent-id/manage · /talent-id/me · /talent-id/scout ต้องล็อกอิน)
    pathname === "/talent-id" ||
    pathname.startsWith("/talent-id/events/") ||
    pathname === "/talent-id/login" ||
    pathname === "/talent-id/register" ||
    pathname === "/talent-id/scout/login" ||
    // พอร์ทัลวิทยากร: หน้าเข้าสู่ระบบเปิดได้ (หน้าอื่นใน /instructor ตรวจบัญชีวิทยากรเอง)
    pathname === "/instructor/login" ||
    // ลิงก์ให้เจ้าของลายเซ็นเซ็นเองบนมือถือ (/sign/<รหัสสุ่ม> · รหัสผิด/หมดอายุ = ไม่พบหน้า)
    pathname.startsWith("/sign/") ||
    // หน้าเข้าสู่ระบบเจ้าหน้าที่ (ลิงก์ลับ) — key ผิดหน้าเพจตอบ 404 เอง (lib/auth/staff-login.ts)
    pathname.startsWith("/staff-access/") ||
    // หลังบ้านเว็บ FA Thailand: หน้าเข้าสู่ระบบ
    pathname === "/fa-admin/login" ||
    // ลืมรหัสผ่าน (ขอรหัส OTP ทางอีเมล)
    pathname.startsWith("/forgot-password/") ||
    G15_PUBLIC_PATHS.includes(pathname) ||
    pathname.startsWith("/g15-womens-series/teams/") ||
    pathname.startsWith("/g15-womens-series/matches/") ||
    pathname.startsWith("/g15-womens-series/players/") ||
    // ทำเนียบอคาเดมี (Academy Licensing) — หน้าจัดการ /academies/manage ต้องล็อกอิน
    pathname === "/academies" ||
    (pathname.startsWith("/academies/") && !pathname.startsWith("/academies/manage")) ||
    // ฟุตบอลรากหญ้า + ศูนย์ข้อมูลและบทความด้านเทคนิค (/training-centre) อ่านได้ทุกคน — หน้าจัดการบทความ /training-centre/manage ต้องล็อกอิน
    pathname === "/grassroots-football" ||
    pathname === "/training-centre" ||
    (pathname.startsWith("/training-centre/") && !pathname.startsWith("/training-centre/manage")) ||
    // ไฟล์ภาพสาธารณะของ G15 ใน public/g15 (เช่น แผนผังสนาม) — ไม่งั้นผู้ชมที่ไม่ได้ล็อกอินจะถูกเด้งไปหน้าเข้าสู่ระบบแทนภาพ
    pathname.startsWith("/g15/") ||
    pathname === "/api/g15/version" ||
    // รายการค้นหาของเว็บสมาคมฯ / ทีมชาติ (ข้อมูลเดียวกับที่หน้าสาธารณะแสดงอยู่แล้ว) — โหลดเมื่อเปิดช่องค้นหา
    pathname === "/api/search/fa" ||
    pathname === "/api/search/nt" ||
    // หน้าแจ้งข้อผิดพลาดส่งรายละเอียดมาบันทึก / เช็กเวอร์ชันเว็บ — ต้องใช้ได้แม้ยังไม่ล็อกอิน
    pathname === "/api/client-error" ||
    // ค่าความเร็วจากผู้ใช้จริง (ไม่มีข้อมูลส่วนตัว) — ส่งได้จากทุกหน้า รวมหน้าที่ไม่ต้องล็อกอิน
    pathname === "/api/web-vitals" ||
    pathname === "/api/deploy-id" ||
    // งานอัตโนมัติรายวัน (ตรวจสิทธิ์ด้วย CRON_SECRET ในตัว route เอง)
    pathname === "/api/cron/daily" ||
    pathname === "/api/cron/sync-matches" ||
    // สำหรับเครื่องมือค้นหา (ภาพตัวอย่างลิงก์ /og/*.jpg ผ่านกฎ "หมวดที่ไม่มีหน้า" ด้านล่าง)
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    // พิมพ์ที่อยู่ผิด (หมวดที่ไม่มีในเว็บ) → ให้ขึ้นหน้า "ไม่พบหน้านี้" แทนการเด้งไปหน้าเข้าสู่ระบบ
    !KNOWN_SECTIONS.includes(pathname.split("/")[1] ?? "");

  if (isPublic) return NextResponse.next();

  if (!request.cookies.has("session_token")) {
    // เส้นทางของผู้ฝึกสอน (/me และย่อยๆ) ให้เด้งไปหน้าเข้าสู่ระบบของผู้ฝึกสอนโดยเฉพาะ แยกจากผู้ดูแลระบบ/เจ้าหน้าที่
    // หน้าของนักกีฬา Talent ID → หน้าเข้าสู่ระบบนักกีฬา
    // หลังบ้านเว็บ FA Thailand ไม่ใช้หน้า /login ของฝ่ายเทคนิค
    const loginPath = pathname === "/fa-admin" || pathname.startsWith("/fa-admin/") ? "/fa-admin/login" : pathname === "/me" || pathname.startsWith("/me/") ? "/coach-center/login" : pathname.startsWith("/talent-id/me") ? "/talent-id/login" : pathname.startsWith("/talent-id/scout") ? "/talent-id/scout/login" : pathname.startsWith("/instructor") && !pathname.startsWith("/instructors") ? "/instructor/login" : "/login";
    return NextResponse.redirect(new URL(loginPath, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|uploads).*)"],
};
