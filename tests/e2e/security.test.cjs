// ความปลอดภัย: บัญชีโค้ชเข้าข้อมูลภายในไม่ได้ · จำกัดการเดารหัสผ่าน · หัวข้อความความปลอดภัย · กันยิงบันทึกข้อผิดพลาด
const path = require("path");
const { ROOT } = require("./harness.cjs");
const bcrypt = require(path.join(ROOT, "node_modules", "bcryptjs"));

module.exports = {
  name: "ความปลอดภัย: สิทธิ์ + จำกัดการเดารหัสผ่าน",
  async run(ctx) {
    const { check, sql, BASE, STAFF_LOGIN_KEY } = ctx;
    const STAFF_LOGIN = `/staff-access/${STAFF_LOGIN_KEY}`;
    const fetchAs = (url, token, init = {}) => fetch(`${BASE}${url}`, { redirect: "manual", ...init, headers: { ...(init.headers ?? {}), ...(token ? { cookie: `session_token=${token}` } : {}) } });

    // ===== 1) บัญชีโค้ชเข้าข้อมูลภายในไม่ได้ =====
    const coachId = (await sql(`insert into coaches (name_th, surname_th, updated_at) values ('โค้ช','ทดสอบสิทธิ์', now()) returning id`))[0].id;
    const otherId = (await sql(`insert into coaches (name_th, surname_th, updated_at) values ('คนอื่น','ทดสอบ', now()) returning id`))[0].id;
    const recordId = (await sql(`insert into license_records (coach_id, license_type, record_type, issue_date) values ($1,'C','TRAINING', now()) returning record_id`, [otherId]))[0].record_id;
    const coach = await ctx.login("COACH", { coachId });
    const staff = await ctx.login("STAFF");

    for (const url of ["/talent-id/manage", "/talent-id/manage/players", "/talent-id/manage/events", "/coaches/export", `/coaches/${otherId}/certificate/${recordId}`]) {
      const res = await fetchAs(url, coach);
      const loc = res.headers.get("location") ?? "";
      check(`โค้ชเปิด ${url} ไม่ได้ (ส่งกลับ /me)`, res.status >= 300 && res.status < 400 && loc.endsWith("/me"), `${res.status} → ${loc}`);
    }
    const staffExport = await fetchAs("/coaches/export", staff);
    check("เจ้าหน้าที่ยังส่งออกรายชื่อผู้ฝึกสอนได้", staffExport.status === 200, String(staffExport.status));

    // ===== 1b) แอดมินตั้งรหัสใหม่ให้โค้ช → เครื่องที่โค้ชล็อกอินค้างไว้หลุดทันที (กรณีบัญชีถูกขโมย) =====
    const resetCoachId = (await sql(`insert into coaches (name_th, surname_th, updated_at) values ('รีเซ็ต','รหัสผ่าน', now()) returning id`))[0].id;
    const resetCoach = await ctx.login("COACH", { coachId: resetCoachId });
    const before = await fetchAs("/me", resetCoach);
    const ap = await ctx.page(await ctx.login("ADMIN"));
    ap.on("dialog", (d) => d.accept());
    const side = ap.getByRole("navigation", { name: "เมนูศูนย์อบรมผู้ฝึกสอน" });
    await ap.goto(`${BASE}/coaches/accounts`, { waitUntil: "networkidle" });
    check("ลิงก์บัญชีเดิมพาไปรายชื่อ และไม่มีเมนูบัญชีแล้ว", new URL(ap.url()).pathname === "/coaches" && (await side.count()) > 0 && (await ap.getByRole("link", { name: "บัญชีผู้ฝึกสอน" }).count()) === 0, ap.url());
    await ap.goto(`${BASE}/coaches/${resetCoachId}`, { waitUntil: "networkidle" });
    await ap.getByRole("button", { name: "ตั้งรหัสผ่านใหม่" }).click();
    await ap.getByRole("button", { name: "บันทึกรหัสผ่านใหม่" }).click();
    let sessionsLeft = 1;
    for (let i = 0; i < 40 && sessionsLeft > 0; i++) {
      await new Promise((r) => setTimeout(r, 250));
      sessionsLeft = (await sql(`select count(*)::int n from sessions s join system_users u on u.user_id = s.user_id where u.coach_id = $1`, [resetCoachId]))[0].n;
    }
    const after = await fetchAs("/me", resetCoach);
    check(
      "แอดมินตั้งรหัสใหม่ให้โค้ช → โค้ชที่ล็อกอินค้างอยู่ถูกออกจากระบบ",
      !(before.headers.get("location") ?? "").includes("login") && sessionsLeft === 0 && (after.headers.get("location") ?? "").includes("/coach-center/login"),
      `before=${before.status} sessionsLeft=${sessionsLeft} after=${after.status} ${after.headers.get("location")}`,
    );
    // ลบบัญชีจากหน้าของแต่ละคน: ประวัติต้องยังอยู่
    const loginName = (await sql(`select email from system_users where coach_id=$1`, [resetCoachId]))[0].email;
    const found = await ap.request.get(`${BASE}/coaches?q=${encodeURIComponent(loginName)}`);
    check("ค้นหาผู้ฝึกสอนด้วยชื่อผู้ใช้ได้", (await found.text()).includes(`/coaches/${resetCoachId}`));
    await ap.getByRole("button", { name: "ลบบัญชี" }).click();
    await ap.getByText("ยังไม่มีบัญชี").first().waitFor();
    check(
      "ลบบัญชีจากหน้าของแต่ละคน → ประวัติยังอยู่",
      (await sql(`select count(*)::int n from system_users where coach_id=$1`, [resetCoachId]))[0].n === 0 && (await sql(`select count(*)::int n from coaches where id=$1`, [resetCoachId]))[0].n === 1,
    );
    await ap.close();

    // ===== 2) หัวข้อความความปลอดภัย =====
    const home = await fetchAs("/", null);
    check(
      "หัวข้อความความปลอดภัยครบ",
      home.headers.get("x-frame-options") === "SAMEORIGIN" && home.headers.get("x-content-type-options") === "nosniff" && (home.headers.get("content-security-policy") ?? "").includes("frame-ancestors"),
      [...home.headers.entries()].filter(([k]) => /frame|nosniff|content-type-options|security-policy/.test(k)).join(" | "),
    );

    // ===== 3) จำกัดการเดารหัสผ่าน: ผิด 8 ครั้ง → แม้รหัสถูกก็ถูกพัก 15 นาที =====
    const email = "lockout@test.invalid";
    await sql(`insert into system_users (email, password_hash, role) values ($1,$2,'STAFF')`, [email, await bcrypt.hash("Correct-Pass-1", 10)]);
    const p = await ctx.page(null);
    const attempt = async (password) => {
      await p.goto(`${BASE}${STAFF_LOGIN}`, { waitUntil: "networkidle", timeout: 240_000 });
      await p.locator('input[name="email"]').fill(email);
      await p.locator('input[name="password"]').fill(password);
      await Promise.all([p.waitForURL(/\?error=|\/admin$/, { timeout: 30_000 }), p.locator('form button[type="submit"]').first().click()]);
      return new URL(p.url()).searchParams.get("error");
    };
    const first = await attempt("wrong-1");
    check("รหัสผิด → แจ้งรหัสไม่ถูกต้อง", first === "1", first);
    for (let i = 2; i <= 8; i++) await attempt(`wrong-${i}`);
    const locked = await attempt("Correct-Pass-1");
    check("ผิดครบ 8 ครั้ง → รหัสถูกก็ถูกพักชั่วคราว", locked === "locked", locked);
    check("หน้าเข้าสู่ระบบแจ้งให้ลองใหม่ใน 15 นาที", (await p.locator("body").innerText()).includes("15 นาที"));
    await sql(`delete from login_attempts where email=$1`, [email]);
    const ok = await attempt("Correct-Pass-1");
    check("พ้นช่วงพัก → เข้าสู่ระบบได้ และล้างประวัติผิด", ok === null && (await sql(`select count(*)::int n from login_attempts where email=$1`, [email]))[0].n === 0, ok);

    // ===== 3b) บัญชีโค้ช / อคาเดมี / เจ้าหน้าที่ แยกทางเข้ากัน · อีเมลเดียวกันมีได้หลายประเภท · เจ้าหน้าที่เข้าได้เฉพาะลิงก์ลับ =====
    const anyCoachId = (await sql(`insert into coaches (name_th, surname_th, updated_at) values ('เข้าได้','ทุกหน้า', now()) returning id`))[0].id;
    await sql(`insert into system_users (email, password_hash, role, coach_id) values ($1,$2,'COACH',$3)`, ["anypage-coach@test.invalid", await bcrypt.hash("Coach-Pass-1", 10), anyCoachId]);
    await sql(`insert into system_users (email, password_hash, role) values ($1,$2,'STAFF')`, ["anypage-staff@test.invalid", await bcrypt.hash("Staff-Pass-1", 10)]);
    const loginAt = async (path, mail, pass) => {
      const lp = await ctx.page(null);
      await lp.goto(`${BASE}${path}`, { waitUntil: "networkidle", timeout: 240_000 });
      await lp.locator('input[name="email"]').fill(mail);
      await lp.locator('input[name="password"]').fill(pass);
      await Promise.all([lp.waitForURL((u) => u.pathname !== path || u.searchParams.has("error"), { timeout: 30_000 }), lp.locator('form button[type="submit"]').first().click()]);
      const where = new URL(lp.url());
      await lp.close();
      return where.pathname + where.search;
    };
    const coachVia = await loginAt("/coach-center/login", "anypage-coach@test.invalid", "Coach-Pass-1");
    check("โค้ชเข้าสู่ระบบจากศูนย์อบรมผู้ฝึกสอน → ไปหน้าของฉันทันที", coachVia === "/me", coachVia);
    // อีเมลเดียวกับบัญชีโค้ชสร้างเป็นบัญชีอคาเดมีได้ — แต่ละทางเข้าหาเฉพาะบัญชีประเภทของตัวเอง
    await sql(`insert into system_users (email, password_hash, role) values ($1,$2,'ACADEMY')`, ["anypage-coach@test.invalid", await bcrypt.hash("Academy-Pass-1", 10)]);
    check("อีเมลเดียวกันมีทั้งบัญชีโค้ชและบัญชีอคาเดมีได้", (await sql(`select count(*)::int n from system_users where email=$1`, ["anypage-coach@test.invalid"]))[0].n === 2);
    const coachAtAcademy = await loginAt("/academies/login", "anypage-coach@test.invalid", "Coach-Pass-1");
    check("รหัสบัญชีโค้ชใช้เข้าหน้าอคาเดมีไม่ได้ (คนละบัญชี)", coachAtAcademy === "/academies/login?error=1", coachAtAcademy);
    const coachAgain = await loginAt("/coach-center/login", "anypage-coach@test.invalid", "Coach-Pass-1");
    check("มีบัญชีอคาเดมีอีเมลเดียวกันแล้ว โค้ชยังเข้าได้ตามปกติ", coachAgain === "/me", coachAgain);
    // /login ไม่มีหน้าของตัวเองแล้ว: เครื่องทั่วไปกลับหน้าแรก (ไม่เผยลิงก์ลับ) · เครื่องที่เจ้าหน้าที่เคยเข้าระบบ (คุกกี้ staff_device) ไปหน้าเข้าสู่ระบบแอดมิน
    const loginGuest = await fetchAs("/login", null);
    const guestTo = new URL(loginGuest.headers.get("location") ?? "", BASE).pathname;
    check("/login (เครื่องทั่วไป) → หน้าแรก ไม่เผยลิงก์ลับ", loginGuest.status >= 300 && loginGuest.status < 400 && guestTo === "/", `${loginGuest.status} ${guestTo}`);
    const loginStaffDevice = await fetchAs("/login", null, { headers: { cookie: `staff_device=${STAFF_LOGIN_KEY}` } });
    const staffTo = new URL(loginStaffDevice.headers.get("location") ?? "", BASE).pathname;
    check("/login (เครื่องเจ้าหน้าที่) → หน้าเข้าสู่ระบบแอดมิน", staffTo === STAFF_LOGIN, `${loginStaffDevice.status} ${staffTo}`);
    for (const pub of ["/coach-center/login", "/academies/login"]) {
      const staffPub = await loginAt(pub, "anypage-staff@test.invalid", "Staff-Pass-1");
      check(`เจ้าหน้าที่ (รหัสถูก) เข้าจาก ${pub} ไม่ได้ → ตอบเหมือนรหัสผิด`, staffPub === `${pub}?error=1`, staffPub);
    }
    await sql(`delete from login_attempts where email=$1`, ["anypage-staff@test.invalid"]);
    const staffVia = await loginAt(STAFF_LOGIN, "anypage-staff@test.invalid", "Staff-Pass-1");
    check("เจ้าหน้าที่เข้าจากลิงก์ลับ → ไปหน้าเลือกระบบจัดการ", staffVia === "/admin", staffVia);
    const coachSecret = await loginAt(STAFF_LOGIN, "anypage-coach@test.invalid", "Coach-Pass-1");
    check("โค้ชเข้าจากลิงก์ลับไม่ได้", coachSecret === `${STAFF_LOGIN}?error=1`, coachSecret);
    const wrongKey = await fetchAs("/staff-access/not-the-key-0000000000", null);
    check("ลิงก์ลับผิด → 404 (เหมือนหน้าที่ไม่มีอยู่จริง)", wrongKey.status === 404, String(wrongKey.status));
    // "/" = หน้า FA Thailand (ทางเข้ารวม) มีปุ่มไปหน้าแรกฝ่ายเทคนิค · หน้าแรกฝ่ายเทคนิคอยู่ที่ /technical
    const faHome = await fetchAs("/", null);
    const faHomeHtml = await faHome.text();
    check("หน้า FA Thailand เปิดได้ + มีปุ่มไปฝ่ายเทคนิค", faHome.status === 200 && faHomeHtml.includes('href="/technical"') && !faHomeHtml.includes("/staff-access"));
    const upper = await fetchAs("/Technical", null);
    check("/Technical (ตัวใหญ่) → /technical", [307, 308].includes(upper.status) && new URL(upper.headers.get("location") ?? "", BASE).pathname === "/technical", `${upper.status} ${upper.headers.get("location")}`);
    const homeLinks = await (await fetchAs("/technical", null)).text();
    check("หน้าแรกไม่มีลิงก์ลับ", !homeLinks.includes("/staff-access"));
    const homeHeader = homeLinks.slice(homeLinks.indexOf("<header"), homeLinks.indexOf("</header>"));
    check("หัวหน้าแรกไม่มีปุ่มเข้าสู่ระบบ (แยกทางเข้าตามประเภทบัญชี)", homeHeader.length > 0 && !homeHeader.includes('href="/login"'));

    // ===== 4) กันยิงบันทึกข้อผิดพลาดจากหน้าเว็บ =====
    let last = 0;
    for (let i = 0; i < 32; i++) {
      const r = await fetch(`${BASE}/api/client-error`, { method: "POST", body: JSON.stringify({ message: `spam ${i} ${Math.random()}`, path: "/x" }) });
      last = r.status;
    }
    const stored = (await sql(`select count(*)::int n from error_logs where source='CLIENT' and message like 'spam %'`))[0].n;
    check("ยิงบันทึกข้อผิดพลาดรัวๆ → รับไม่เกิน 30 รายการ", last === 429 && stored <= 30, `last=${last} stored=${stored}`);
    await sql(`delete from error_logs where source='CLIENT' and message like 'spam %'`);

    // ===== 5) หมวดที่ล็อกอิน / ที่อยู่ผิด / ไฟล์สำหรับเครื่องมือค้นหา =====
    // รายการหมวดใน proxy ต้องครบทุกโฟลเดอร์ใน src/app — ไม่งั้นหมวดใหม่จะเปิดได้โดยไม่ต้องล็อกอิน
    const fs = require("fs");
    const appDir = path.join(ROOT, "src", "app");
    const dirs = (d) => fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
    const folders = [...dirs(appDir).filter((n) => !n.startsWith("(")), ...dirs(appDir).filter((n) => n.startsWith("(")).flatMap((g) => dirs(path.join(appDir, g)))];
    const known = [...fs.readFileSync(path.join(ROOT, "src", "proxy.ts"), "utf8").match(/KNOWN_SECTIONS = \[([\s\S]*?)\]/)[1].matchAll(/"([^"]*)"/g)].map((m) => m[1]);
    const missing = folders.filter((f) => !known.includes(f));
    check("proxy: รายการหมวดครบทุกโฟลเดอร์ใน src/app", missing.length === 0, missing.join(", "));
    const typo = await fetchAs("/no-such-page", null);
    check("ที่อยู่ผิด → หน้า 404 (ไม่เด้งไปหน้าเข้าสู่ระบบ)", typo.status === 404, String(typo.status));
    for (const url of ["/dashboard", "/talent-id/manage", "/academies/manage", "/settings"]) {
      const res = await fetchAs(url, null);
      check(`ยังไม่ล็อกอิน: ${url} → หน้าเข้าสู่ระบบ`, res.status >= 300 && res.status < 400 && (res.headers.get("location") ?? "").includes("/login"), String(res.status));
    }
    const robots = await fetchAs("/robots.txt", null);
    const sitemap = await fetchAs("/sitemap.xml", null);
    const sitemapText = await sitemap.text();
    check("robots.txt + sitemap.xml เปิดได้โดยไม่ต้องล็อกอิน", robots.status === 200 && (await robots.text()).includes("Sitemap:") && sitemap.status === 200 && sitemapText.includes("<urlset"));
    check("sitemap ไม่มีหน้านักเตะเยาวชน / หน้าหลังบ้าน", !/players\/|\/manage|\/portal|\/verify\//.test(sitemapText));
    const homeHtml = await (await fetchAs("/", null)).text();
    const og = homeHtml.match(/property="og:image" content="([^"]+)"/)?.[1];
    check("หน้าแรกมีภาพตัวอย่างลิงก์ (og:image)", !!og);
    const ogRes = og ? await fetchAs(new URL(og).pathname + new URL(og).search, null) : null;
    check("ภาพตัวอย่างลิงก์เปิดได้โดยไม่ต้องล็อกอิน", ogRes?.status === 200 && (ogRes.headers.get("content-type") ?? "").startsWith("image/"), String(ogRes?.status));
  },
};
