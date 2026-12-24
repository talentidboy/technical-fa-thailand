// ผู้ใช้งานระบบ: เพิ่มบัญชี กำหนดส่วนที่เข้าได้ แก้สิทธิ์ ระงับ ลบ — และตรวจว่าสิทธิ์บังคับใช้จริงทั้งหน้าเว็บ ไฟล์ส่งออก และคำสั่งบันทึก
const path = require("path");

module.exports = {
  name: "ผู้ใช้งานระบบและสิทธิ์เข้าแต่ละส่วน",
  run: async (ctx) => {
  const { BASE, sql, login, check, STAFF_LOGIN_KEY } = ctx;
  const one = async (q, p) => (await sql(q, p))[0];
  const ad = await ctx.page(await login("ADMIN", { email: "boss@test.invalid" }), { width: 1536, height: 695 });
  ad.on("dialog", (d) => d.accept());
  const shot = (p, name) => p.screenshot({ path: path.join(ctx.artifactsDir, `users-${name}.png`), fullPage: true });

  // ===== 1) เพิ่มบัญชีเจ้าหน้าที่ พร้อมเลือกส่วน =====
  await ad.goto(`${BASE}/users/new`, { waitUntil: "networkidle" });
  await ad.locator('[name="name"]').fill("สมหญิง ทดสอบ");
  await ad.locator('[name="email"]').fill("staff1@test.invalid");
  await ad.locator('[name="password"]').fill("first-pass-1");
  const submit = ad.locator("form", { has: ad.locator('[name="email"]') }).getByRole("button", { name: "เพิ่มผู้ใช้งาน" });
  await submit.click();
  await ad.getByRole("alert").filter({ hasText: "อย่างน้อย 1 ส่วน" }).waitFor();
  check("ไม่เลือกส่วนเลย → ไม่ให้บันทึก", !(await one(`select 1 from system_users where email='staff1@test.invalid'`)));
  await ad.locator('[name="area_academy"][value="manage"]').check({ force: true });
  await ad.locator('[name="area_coach"][value="view"]').check({ force: true });
  await shot(ad, "new");
  await submit.click();
  await ad.waitForURL(`${BASE}/users`);
  const u = await one(`select user_id, permissions, role from system_users where email='staff1@test.invalid'`);
  check("เพิ่มเจ้าหน้าที่ + เก็บสิทธิ์", u?.role === "STAFF" && u.permissions === "coach,academy", JSON.stringify(u));

  // ===== 2) เข้าสู่ระบบจริง → เห็นและเข้าได้เฉพาะส่วนที่ให้ =====
  const st = await ctx.page(null, { width: 1536, height: 695 });
  await st.goto(`${BASE}/staff-access/${STAFF_LOGIN_KEY}`, { waitUntil: "networkidle" });
  await st.locator('[name="email"]').fill("staff1@test.invalid");
  await st.locator('[name="password"]').fill("first-pass-1");
  await st.locator('button[type="submit"]').first().click();
  await st.waitForURL(`${BASE}/admin`);
  const hrefs = await st.locator("main ul a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  check("หน้าเลือกระบบมีเฉพาะส่วนที่ได้สิทธิ์", hrefs.sort().join() === "/academies/manage,/dashboard", hrefs.join());

  // ที่อยู่จริงหลังเปิดหน้า (ถูกพาไปไหน)
  const land = async (p, url) => {
    await p.goto(`${BASE}${url}`, { waitUntil: "domcontentloaded" });
    await p.waitForLoadState("networkidle");
    return new URL(p.url()).pathname;
  };
  for (const url of ["/dashboard", "/coaches", "/instructors", "/reports", "/academies/manage", "/academies/manage/licences"]) check(`เข้าได้: ${url}`, (await land(st, url)) === url);
  for (const url of ["/course-sessions/1", "/renewals", "/signatures", "/coaches/accounts", "/requests", "/users", "/users/new", `/users/${u.user_id}`, "/audit", "/errors", "/g15-womens-series/manage", "/g15-womens-series/manage/awards", "/talent-id/manage", "/talent-id/manage/players", "/play-and-learn/manage", "/training-centre/manage", "/calendar", "/fa-admin", "/fa-admin/news"]) {
    const at = await land(st, url);
    if (url === "/course-sessions/1") continue; // ดูรุ่นอบรมได้ (สิทธิ์ดูข้อมูล) — ไม่มีรุ่นนี้ในฐานทดสอบ
    check(`เข้าไม่ได้: ${url}`, at !== url, at);
  }
  await st.goto(`${BASE}/talent-id/manage/players`, { waitUntil: "networkidle" });
  check("ถูกปฏิเสธ → บอกเหตุผล", (await st.locator('main [role="alert"]').innerText()).includes("ไม่มีสิทธิ์เข้า “Talent ID”"));

  // เปิดหน้าย่อยตรง ๆ แบบเปลี่ยนหน้าภายในเว็บ (ข้าม layout) ก็ต้องไม่ได้ข้อมูล
  await sql(`insert into talent_players (code, first_name, last_name, gender, dob, updated_at) values ('TID-00001','ลับเฉพาะ','ทดสอบ','F','2012-01-01', now())`);
  const rsc = await st.request.get(`${BASE}/talent-id/manage/players`, { headers: { RSC: "1" }, maxRedirects: 0 });
  check("ขอข้อมูลหน้าโดยตรง → ไม่มีชื่อนักกีฬาหลุดออกมา", !(await rsc.text()).includes("ลับเฉพาะ"), String(rsc.status()));
  const seen = await (await ctx.page(await login("ADMIN"))).request.get(`${BASE}/talent-id/manage/players?g=F`);
  check("(ตัวเทียบ) ผู้ดูแลระบบเปิดหน้าเดียวกันได้", seen.status() === 200);
  for (const [url, ok] of [["/coaches/export", true], ["/reports/export", true], ["/academies/manage/export", true], ["/coaches/import/template", false], ["/talent-id/manage/idp/export", false], ["/signatures/preview", false]]) {
    const r = await st.request.get(`${BASE}${url}`, { maxRedirects: 0 });
    const file = r.status() === 200 && !(r.headers()["content-type"] ?? "").includes("text/html");
    check(`ไฟล์ ${url} → ${ok ? "ได้" : "ไม่ได้"}`, file === ok, String(r.status()));
  }

  // ===== 3) แก้สิทธิ์ → มีผลทันทีโดยไม่ต้องเข้าสู่ระบบใหม่ =====
  await ad.goto(`${BASE}/users/${u.user_id}`, { waitUntil: "networkidle" });
  const edit = ad.locator("form", { has: ad.locator('[name="email"]') });
  await ad.locator('[name="area_coach"][value="manage"]').check({ force: true });
  await ad.locator('[name="area_calendar"][value="manage"]').check({ force: true });
  await ad.locator('[name="area_fa-site"][value="manage"]').check({ force: true });
  await edit.getByRole("button", { name: "บันทึก", exact: true }).click();
  await edit.getByRole("status").filter({ hasText: "มีผลทันที" }).waitFor();
  await shot(ad, "edit");
  for (const url of ["/renewals", "/signatures", "/requests", "/calendar", "/fa-admin", "/fa-admin/news"]) check(`ให้สิทธิ์เพิ่ม → เข้าได้ทันที: ${url}`, (await land(st, url)) === url);
  check("จัดการผู้ฝึกสอนได้ แต่ยังดูบันทึกการแก้ไขไม่ได้", (await land(st, "/audit")) !== "/audit" && (await land(st, "/fa-admin/users")) !== "/fa-admin/users");

  // เปิดฟอร์มค้างไว้แล้วถูกถอนสิทธิ์ → กดบันทึกต้องไม่สำเร็จ
  await st.goto(`${BASE}/academies/manage/academies/new`, { waitUntil: "networkidle" });
  await st.locator('[name="nameEn"]').fill("Should Not Exist FC");
  await sql(`update system_users set permissions='calendar' where user_id=$1`, [u.user_id]);
  await st.getByRole("button", { name: "เพิ่มอคาเดมี" }).click();
  await st.waitForTimeout(4000);
  check("ถอนสิทธิ์ระหว่างเปิดฟอร์มค้าง → บันทึกไม่ได้", !(await one(`select 1 from academies where name_en='Should Not Exist FC'`)));

  // ===== 4) อีเมลซ้ำ · บัญชีเดิม · บัญชีตัวเอง =====
  await ad.goto(`${BASE}/users/new`, { waitUntil: "networkidle" });
  await ad.locator('[name="email"]').fill("STAFF1@test.invalid");
  await ad.locator('[name="password"]').fill("first-pass-1");
  await ad.locator('[name="role"][value="ADMIN"]').check();
  check("เลือกผู้ดูแลระบบ → ไม่ต้องเลือกส่วน", !(await ad.locator('[name="area_coach"]').first().locator("xpath=ancestor::fieldset").isVisible()));
  await submit.click();
  await ad.getByRole("alert").filter({ hasText: "มีบัญชีเจ้าหน้าที่อยู่แล้ว" }).waitFor();
  check("อีเมลซ้ำ → แจ้งเตือน", Number((await one(`select count(*) n from system_users where email='staff1@test.invalid'`)).n) === 1);
  const old = await ctx.page(await login("STAFF", { email: "old@test.invalid" }));
  check("บัญชีเจ้าหน้าที่เดิม (ยังไม่กำหนดสิทธิ์) เข้าได้เท่าเดิม", (await land(old, "/talent-id/manage")).startsWith("/talent-id/manage") && (await land(old, "/coaches")) === "/coaches" && (await land(old, "/renewals")) !== "/renewals" && (await land(old, "/fa-admin")) !== "/fa-admin");
  const boss = (await one(`select user_id from system_users where email='boss@test.invalid'`)).user_id;
  await ad.goto(`${BASE}/users/${boss}`, { waitUntil: "networkidle" });
  check("บัญชีตัวเอง: ไม่มีปุ่มระงับ/ลบ", (await ad.getByRole("button", { name: /ระงับบัญชี|ลบบัญชี/ }).count()) === 0);
  await ad.locator('[name="role"][value="STAFF"]').check();
  await ad.locator('[name="area_calendar"][value="manage"]').check({ force: true });
  await edit.getByRole("button", { name: "บันทึก", exact: true }).click();
  await ad.getByRole("alert").filter({ hasText: "ลดสิทธิ์บัญชีของตัวเองไม่ได้" }).waitFor();
  check("ลดสิทธิ์ตัวเองไม่ได้", (await one(`select role from system_users where user_id=$1`, [boss])).role === "ADMIN");

  // ===== 5) ตาราง + กรองตามส่วน · ระงับ · ลบ =====
  await ad.goto(`${BASE}/users`, { waitUntil: "networkidle" });
  await shot(ad, "list");
  await ad.goto(`${BASE}/users?area=academy`, { waitUntil: "networkidle" });
  await shot(ad, "filter");
  const rows = await ad.getByRole("table").innerText();
  check("กรองตามส่วน: เห็นเฉพาะคนที่เข้าได้", rows.includes("old@test.invalid") && !rows.includes("staff1@test.invalid"));
  await ad.goto(`${BASE}/users/${u.user_id}`, { waitUntil: "networkidle" });
  await ad.getByRole("button", { name: "ระงับบัญชี" }).click();
  await ad.getByRole("button", { name: "เปิดใช้บัญชี" }).waitFor();
  check("ระงับ → ออกจากระบบทันที", (await land(st, "/admin")) !== "/admin");
  await ad.getByRole("button", { name: "ลบบัญชี" }).click();
  await ad.waitForURL(`${BASE}/users`);
  check("ลบบัญชี + มีบันทึกการแก้ไข", !(await one(`select 1 from system_users where user_id=$1`, [u.user_id])) && Number((await one(`select count(*) n from audit_logs where action='STAFF_USER'`)).n) === 4);
  },
};
