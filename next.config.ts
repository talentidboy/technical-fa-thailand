import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // รหัสเวอร์ชันของการ deploy (ต้องตรงกับ src/lib/deployment.ts) — หน้าที่เปิดค้างไว้จากเวอร์ชันเก่า
  // จะถูกโหลดใหม่ทั้งหน้าอัตโนมัติเมื่อเปลี่ยนหน้า แทนการเรียก Server Action ที่ไม่มีแล้วจนกดบันทึกไม่ได้
  deploymentId: process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || undefined,
  turbopack: {
    root: path.resolve(__dirname),
  },
  // geothai อ่านไฟล์ข้อมูล (geo.json ฯลฯ) ด้วย fs.readFileSync แบบคำนวณ path เอง
  // ทำให้ตัว file tracer ของ Vercel ตามไม่เจอและไม่รวมไฟล์เหล่านี้เข้าไปใน serverless bundle โดยอัตโนมัติ — ต้องบังคับรวมเอง
  outputFileTracingIncludes: {
    "/*": ["./node_modules/geothai/dist/data/**/*"],
    // แบบใบประกาศ AFC + โลโก้ + ฟอนต์ ที่อ่านด้วย fs ตอนสร้าง PDF ใบประกาศ
    "/me/certificate/**": ["./src/assets/certificates/**/*", "./node_modules/@fontsource/noto-sans-thai/files/*.woff"],
    "/coaches/**": ["./src/assets/certificates/**/*", "./node_modules/@fontsource/noto-sans-thai/files/*.woff"],
    "/academies/certificate/**": ["./src/assets/certificates/**/*", "./node_modules/@fontsource/noto-sans-thai/files/*.woff"],
    "/course-sessions/**": ["./src/assets/certificates/**/*", "./node_modules/@fontsource/noto-sans-thai/files/*.woff"],
  },
  // อัปโหลดรูปผ่าน Server Action (โลโก้ทีม/รูปนักกีฬา G15 ฯลฯ) — ค่าเริ่มต้น 1MB เล็กเกินสำหรับรูปถ่ายจากมือถือ
  // ตั้งไว้ 4MB (ต่ำกว่าขีดจำกัด request body 4.5MB ของ Vercel Functions)
  experimental: {
    // เว็บทดสอบ E2E หลายตัวใช้ build เดียวกันพร้อมกัน: ห้ามเขียนหน้าที่แคชลงดิสก์ (ข้อมูลคนละ schema จะปนกัน) · เว็บจริงใช้ค่าปกติ
    isrFlushToDisk: !process.env.TEST_DB_SCHEMA,
    serverActions: {
      bodySizeLimit: "4mb",
    },
  },
  // หัวข้อความด้านความปลอดภัยของทุกหน้า: ห้ามเว็บอื่นฝังหน้าเราใน iframe (กันหลอกกด) · บังคับ HTTPS ·
  // ห้ามเบราว์เซอร์เดาชนิดไฟล์ · ไม่ส่งที่อยู่เต็มไปเว็บอื่น · ปิดกล้อง/ไมค์/ตำแหน่งที่เว็บไม่ได้ใช้
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        ],
      },
    ];
  },
  // เว็บทีมชาติไทยย้ายจาก /chang-suek มาที่ /thailand-national-team (2026-12-21) — ลิงก์เก่าทุกหน้าพาไปหน้าเดียวกันที่ที่อยู่ใหม่
  // (ช่วงสั้นๆ วันเดียวกันเคยใช้ /thailand-national-football-team — พาไปที่อยู่ใหม่ด้วย)
  // หน้าสถิติเอาออกแล้ว (2026-12-05) — ลิงก์เก่าพาไปหน้าหลัก
  async redirects() {
    const nt = "/thailand-national-team";
    return [
      { source: "/chang-suek/stats", destination: nt, permanent: false },
      { source: "/chang-suek", destination: nt, permanent: true },
      { source: "/chang-suek/:path*", destination: `${nt}/:path*`, permanent: true },
      { source: "/thailand-national-football-team", destination: nt, permanent: true },
      { source: "/thailand-national-football-team/:path*", destination: `${nt}/:path*`, permanent: true },
    ];
  },
  images: {
    // รูปที่ย่อแล้วเก็บไว้ 31 วัน (ค่าเริ่มต้น 4 ชม. แล้วย่อใหม่) — ไฟล์อัปโหลดชื่อสุ่มไม่ซ้ำ เปลี่ยนรูป = ที่อยู่ใหม่เสมอ
    minimumCacheTTL: 2_678_400,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "rgqahrqwxwhaechiodzf.supabase.co",
      },
    ],
  },
};

export default nextConfig;
