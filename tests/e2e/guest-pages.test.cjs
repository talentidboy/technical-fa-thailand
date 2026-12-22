// หน้าที่สร้างไว้ล่วงหน้าสำหรับผู้ชมทั่วไป (src/lib/guest-pages.ts): ล็อกอินแล้วต้องได้หน้าของตัวเอง ออกจากระบบแล้วกลับเป็นหน้าทั่วไป
// ชุดทดสอบปกติปิดหน้าเหล่านี้ไว้ — รันไฟล์นี้ด้วย TEST_GUEST_PAGES=1:  TEST_GUEST_PAGES=1 npm run test:e2e -- guest-pages
const bcrypt = require("bcryptjs");

module.exports = {
  name: "หน้าสำหรับผู้ชมทั่วไป (สร้างไว้ล่วงหน้า)",
  async run({ BASE, STAFF_LOGIN_KEY, sql, check, page }) {
    if (!process.env.TEST_GUEST_PAGES) return check("ข้าม (ไม่ได้ตั้ง TEST_GUEST_PAGES)", true);
    await sql("insert into system_users (email, role, password_hash) values ('guest-e2e@test.invalid','ADMIN',$1)", [await bcrypt.hash("Guest-Pass-1", 10)]);
    const cc = async (path, cookie) => (await fetch(`${BASE}${path}`, { redirect: "manual", headers: cookie ? { cookie } : {} })).headers.get("cache-control") ?? "";
    check("ผู้ชมทั่วไปได้หน้าที่เก็บไว้", (await cc("/training-centre")).includes("s-maxage"));
    check("มีคุกกี้ล็อกอิน → หน้าสด ไม่ถูกเก็บ", (await cc("/training-centre", "session_token=x")).includes("no-store"));
    check("มีตัวกรอง → หน้าสด", (await cc("/g15-womens-series/teams?stage=REGIONAL")).includes("no-store"));
    const direct = await fetch(`${BASE}/guest/technical`, { redirect: "manual" });
    check("เปิด /guest/... ตรงๆ → ที่อยู่จริง", direct.status === 308 && (direct.headers.get("location") ?? "").endsWith("/technical"));

    const p = await page(null);
    const manage = p.locator('a[href="/training-centre/manage"]');
    // เปลี่ยนหน้าแบบคลิกลิงก์ในเว็บ (ไม่โหลดใหม่ทั้งหน้า) — จุดที่หน้าเก่าอาจค้างในเบราว์เซอร์
    const push = async (path) => {
      await p.evaluate((x) => window.next.router.push(x), path);
      await p.waitForURL(`${BASE}${path}`);
      await p.waitForLoadState("networkidle");
    };
    await p.goto(`${BASE}/training-centre`, { waitUntil: "networkidle" });
    check("ผู้ชมทั่วไปไม่เห็นปุ่มจัดการ", (await manage.count()) === 0);
    await push(`/staff-access/${STAFF_LOGIN_KEY}`);
    await p.locator('input[name="email"]').fill("guest-e2e@test.invalid");
    await p.locator('input[name="password"]').fill("Guest-Pass-1");
    await p.locator('input[name="password"]').press("Enter");
    await p.waitForURL((u) => !u.pathname.startsWith("/staff-access"));
    await push("/training-centre");
    check("ล็อกอินแล้วเปลี่ยนหน้า → เห็นปุ่มจัดการ", (await manage.count()) > 0);
    await p.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
    await p.getByRole("button", { name: /ออกจากระบบ/ }).first().click();
    await p.waitForURL((u) => !u.pathname.startsWith("/dashboard"));
    await push("/training-centre");
    check("ออกจากระบบแล้ว → ไม่เห็นปุ่มจัดการ", (await manage.count()) === 0);
    await p.context().close();
  },
};
