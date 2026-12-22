// ลืมรหัสผ่าน: ขอรหัส OTP ทางอีเมล → ใส่รหัส → ตั้งรหัสใหม่ · ไม่บอกว่ามีบัญชีหรือไม่ · จำกัดการเดา/การขอ
const fs = require("fs");
const path = require("path");
const { ROOT, SCHEMA } = require("./harness.cjs");
const bcrypt = require(path.join(ROOT, "node_modules", "bcryptjs"));

module.exports = {
  name: "ลืมรหัสผ่านด้วย OTP ทางอีเมล",
  async run(ctx) {
    const { BASE, sql, check, STAFF_LOGIN_KEY } = ctx;
    const box = path.join(ctx.artifactsDir, "outbox", SCHEMA);
    fs.rmSync(box, { recursive: true, force: true });
    const mails = (to) => (fs.existsSync(box) ? fs.readdirSync(box).sort().map((f) => JSON.parse(fs.readFileSync(path.join(box, f), "utf8"))).filter((m) => m.to === to) : []);
    const waitMail = async (to, n = 1) => {
      for (let i = 0; i < 40 && mails(to).length < n; i++) await new Promise((r) => setTimeout(r, 250));
      return mails(to);
    };
    const codeOf = (m) => m.html.match(/>(\d{6})</)[1];
    const hash = await bcrypt.hash("old-pass-123", 10);
    const add = async (email, role, coachId = null, active = true) => (await sql(`insert into system_users (email, password_hash, role, coach_id, is_active) values ($1,$2,$3,$4,$5) returning user_id`, [email, hash, role, coachId, active]))[0].user_id;
    const coach = async (email) => (await sql(`insert into coaches (name_th, surname_th, email, updated_at) values ('โค้ช','ลืมรหัส',$1, now()) returning id`, [email]))[0].id;
    const age = () => sql(`update password_resets set created_at = created_at - interval '61 seconds'`);
    const page = () => ctx.page(null, { width: 390, height: 844 });
    const alert = (p, text) => p.locator('main [role="alert"]').filter({ hasText: text }).waitFor({ timeout: 20_000 });
    const ask = async (p, url, id) => {
      await p.goto(`${BASE}${url}`, { waitUntil: "networkidle" });
      await p.locator('[name="identifier"]').fill(id);
      await p.getByRole("button", { name: "ส่งรหัส", exact: true }).click();
    };
    const enter = async (p, code) => {
      await p.locator('[name="code"]').fill(code);
      await p.getByRole("button", { name: "ยืนยันรหัส" }).click();
    };
    const setPass = async (p, a, b = a) => {
      await p.locator('[name="newPassword"]').fill(a);
      await p.locator('[name="confirmPassword"]').fill(b);
      await p.getByRole("button", { name: "บันทึกรหัสผ่านใหม่" }).click();
    };
    const shot = (p, n) => p.screenshot({ path: path.join(ctx.artifactsDir, `forgot-${n}.png`), fullPage: true });

    // ===== 1) อคาเดมี: ครบทุกขั้น =====
    const uid = await add("club@test.invalid", "ACADEMY");
    await sql(`insert into sessions (session_token, user_id, expires_at) values ('stolen',$1, now() + interval '1 day')`, [uid]);
    const p = await page();
    await p.goto(`${BASE}/academies/login`, { waitUntil: "networkidle" });
    await p.getByRole("link", { name: "ลืมรหัสผ่าน?" }).click();
    await p.waitForURL(`${BASE}/forgot-password/academy`);
    await shot(p, "1");
    await ask(p, "/forgot-password/academy", " Club@Test.invalid ");
    await p.locator('[name="code"]').waitFor();
    await shot(p, "2");
    const [m] = await waitMail("club@test.invalid");
    const code = codeOf(m);
    const row = (await sql(`select * from password_resets where user_id=$1`, [uid]))[0];
    check("ได้อีเมลรหัส 6 หลัก · ฐานข้อมูลไม่เก็บรหัสตัวจริง", !!code && !JSON.stringify(row).includes(`"${code}"`));
    const wrong = code === "111111" ? "222222" : "111111";
    await enter(p, wrong);
    await alert(p, "ลองได้อีก 4 ครั้ง");
    await p.reload({ waitUntil: "networkidle" });
    check("โหลดหน้าใหม่ → ยังอยู่ขั้นใส่รหัส", await p.locator('[name="code"]').isVisible());
    const thief = await page();
    await thief.goto(`${BASE}/forgot-password/academy`, { waitUntil: "networkidle" });
    check("เครื่องอื่นเปิดหน้าเดียวกัน → เริ่มจากขั้นแรก", await thief.locator('[name="identifier"]').isVisible());
    await enter(p, [...code].map((d) => String.fromCharCode(0x0e50 + Number(d))).join(""));
    await p.locator('[name="newPassword"]').waitFor();
    check("รหัสถูก (พิมพ์เลขไทยก็ได้) → ตั้งรหัสใหม่", true);
    await setPass(p, "new-pass-456", "new-pass-457");
    await alert(p, "ไม่ตรงกัน");
    await shot(p, "3");
    await sql(`insert into login_attempts (email) select 'club@test.invalid' from generate_series(1,8)`);
    await setPass(p, "new-pass-456");
    await p.getByRole("heading", { name: "เปลี่ยนรหัสผ่านแล้ว" }).waitFor();
    await shot(p, "4");
    check("เครื่องที่ล็อกอินค้างไว้หลุดทั้งหมด", Number((await sql(`select count(*) n from sessions where user_id=$1`, [uid]))[0].n) === 0);
    check("แจ้งทางอีเมลว่ารหัสถูกเปลี่ยน", (await waitMail("club@test.invalid", 2)).some((x) => x.subject.includes("ถูกเปลี่ยนแล้ว")));
    check("มีบันทึกการแก้ไข", Number((await sql(`select count(*) n from audit_logs where action='ACCOUNT_RESET' and actor_email='club@test.invalid'`))[0].n) === 1);
    await p.getByRole("link", { name: "เข้าสู่ระบบ", exact: true }).click();
    await p.waitForURL(`${BASE}/academies/login`);
    await p.locator('[name="email"]').fill("club@test.invalid");
    await p.locator('[name="password"]').fill("new-pass-456");
    await p.locator('form button[type="submit"]').click();
    await p.waitForFunction(() => location.pathname !== "/academies/login" || location.search, null, { timeout: 20_000 });
    check("เข้าด้วยรหัสใหม่ได้ (แม้เคยใส่ผิดจนถูกพัก)", !p.url().includes("/academies/login"), p.url());
    check("รหัสผ่านเดิมใช้ไม่ได้แล้ว", !(await bcrypt.compare("old-pass-123", (await sql(`select password_hash h from system_users where user_id=$1`, [uid]))[0].h)));

    // ===== 2) ไม่มีบัญชี / ถูกระงับ → หน้าตอบเหมือนกัน ไม่ส่งอีเมล · ผิด 5 ครั้งต้องขอใหม่ =====
    await add("off@test.invalid", "ACADEMY", null, false);
    const texts = [];
    for (const id of ["nobody@test.invalid", "off@test.invalid"]) {
      const q = await page();
      await ask(q, "/forgot-password/academy", id);
      await q.locator('[name="code"]').waitFor();
      texts.push((await q.locator("main").innerText()).replace(id, "X").replace(/\d+ วินาที/, ""));
      if (id.startsWith("nobody")) {
        for (const left of [4, 3, 2, 1]) {
          await enter(q, "000000");
          await alert(q, `อีก ${left} ครั้ง`);
        }
        await enter(q, "000000");
        await alert(q, "ผิดครบ 5 ครั้ง");
      }
      await q.close();
    }
    check("ไม่มีบัญชี/ถูกระงับ → ข้อความเหมือนกัน และไม่ส่งอีเมล", texts[0] === texts[1] && !mails("nobody@test.invalid").length && !mails("off@test.invalid").length);

    // ===== 3) บัญชีจริง: ผิด 5 ครั้ง → รหัสถูกก็ใช้ไม่ได้ · ขอถี่ไม่ได้ · หมดอายุ =====
    const st = await add("staff@test.invalid", "STAFF");
    const s = await page();
    await ask(s, "/forgot-password/fa", "staff@test.invalid");
    await s.locator('[name="code"]').waitFor();
    await new Promise((r) => setTimeout(r, 1500));
    check("เจ้าหน้าที่ฝ่ายเทคนิคขอจากหน้าสาธารณะ → ไม่ส่งรหัส", mails("staff@test.invalid").length === 0);
    check("หน้าของเจ้าหน้าที่: กุญแจผิด/กลุ่มมั่ว → 404", (await s.request.get(`${BASE}/staff-access/wrong-key-000000/forgot`)).status() === 404 && (await s.request.get(`${BASE}/forgot-password/staff`)).status() === 404 && (await s.request.get(`${BASE}/forgot-password/player`)).status() === 404);
    const staffUrl = `/staff-access/${STAFF_LOGIN_KEY}/forgot`;
    await ask(s, staffUrl, "staff@test.invalid");
    await s.locator('[name="code"]').waitFor();
    const real = codeOf((await waitMail("staff@test.invalid"))[0]);
    for (let i = 0; i < 5; i++) {
      await enter(s, real === "000000" ? "000001" : "000000");
      await alert(s, i < 4 ? `อีก ${4 - i} ครั้ง` : "ผิดครบ 5 ครั้ง");
    }
    check("ผิดครบ 5 ครั้ง → กลับไปขอรหัสใหม่", await s.locator('[name="identifier"]').isVisible());
    await s.getByRole("button", { name: "ส่งรหัส", exact: true }).click();
    await alert(s, "กรุณารออีก");
    check("ขอซ้ำทันที → ให้รอ", mails("staff@test.invalid").length === 1);
    await age();
    await ask(s, staffUrl, "staff@test.invalid");
    await s.locator('[name="code"]').waitFor();
    const second = codeOf((await waitMail("staff@test.invalid", 2))[1]);
    await sql(`update password_resets set expires_at = now() - interval '1 minute' where user_id=$1`, [st]);
    await enter(s, second);
    await alert(s, "หมดอายุ");
    check("รหัสหมดอายุ → ใช้ไม่ได้", true);
    await age();
    await ask(s, staffUrl, "staff@test.invalid");
    await s.locator('[name="code"]').waitFor();
    const third = codeOf((await waitMail("staff@test.invalid", 3))[2]);
    await age();
    const s2 = await page();
    await ask(s2, staffUrl, "staff@test.invalid");
    await alert(s2, "15 นาที");
    check("ขอเกิน 3 ครั้งใน 15 นาที → ให้รอ", mails("staff@test.invalid").length === 3);
    await enter(s, third);
    await setPass(s, "staff-new-789");
    await s.getByRole("heading", { name: "เปลี่ยนรหัสผ่านแล้ว" }).waitFor();
    check("เจ้าหน้าที่ตั้งรหัสใหม่ได้", await bcrypt.compare("staff-new-789", (await sql(`select password_hash h from system_users where user_id=$1`, [st]))[0].h));

    // ===== 4) ผู้ฝึกสอนที่ใช้ Username: ส่งไปอีเมลในประวัติ · กรอกอีเมลนั้นแทนก็ได้ · อีเมลซ้ำหลายคนไม่เดา =====
    await add("coach.user1", "COACH", await coach("Coach1@test.invalid"));
    const c = await page();
    await ask(c, "/forgot-password/coach", "coach.user1");
    await c.locator('[name="code"]').waitFor();
    check("Username → ส่งไปอีเมลในประวัติ", (await waitMail("Coach1@test.invalid")).length === 1);
    await age();
    await ask(await page(), "/forgot-password/coach", "coach1@test.invalid");
    check("กรอกอีเมลในประวัติแทน Username ได้", (await waitMail("coach1@test.invalid")).length === 1);
    await add("coach.user2", "COACH", await coach("same@test.invalid"));
    await add("coach.user3", "COACH", await coach("same@test.invalid"));
    const d = await page();
    await ask(d, "/forgot-password/coach", "same@test.invalid");
    await d.locator('[name="code"]').waitFor();
    await new Promise((r) => setTimeout(r, 1500));
    check("อีเมลเดียวกันหลายคน → ไม่ส่ง (ไม่เดาว่าเป็นใคร)", mails("same@test.invalid").length === 0);

    // ===== 5) ขอรหัสอีกครั้งจากหน้าใส่รหัส =====
    await add("teach@test.invalid", "INSTRUCTOR");
    const r = await page();
    await r.clock.install();
    await ask(r, "/forgot-password/instructor", "teach@test.invalid");
    await r.locator('[name="code"]').waitFor();
    const first = codeOf((await waitMail("teach@test.invalid"))[0]);
    await age();
    await r.clock.runFor(62_000);
    await r.getByRole("button", { name: "ส่งรหัสอีกครั้ง" }).click();
    await r.locator('main [role="status"]').filter({ hasText: "ส่งรหัสใหม่แล้ว" }).waitFor();
    const again = codeOf((await waitMail("teach@test.invalid", 2))[1]);
    if (first !== again) {
      await enter(r, first);
      await alert(r, "ไม่ถูกต้อง");
    }
    await enter(r, again);
    await r.locator('[name="newPassword"]').waitFor();
    check("ส่งรหัสอีกครั้ง → ใช้รหัสล่าสุดได้ รหัสเก่าใช้ไม่ได้", true);

    for (const url of ["/coach-center/login", "/instructor/login", "/fa-admin/login", "/talent-id/scout/login", `/staff-access/${STAFF_LOGIN_KEY}`]) {
      const h = await (await r.request.get(`${BASE}${url}`)).text();
      check(`มีลิงก์ลืมรหัสผ่าน: ${url.replace(STAFF_LOGIN_KEY, "…")}`, /forgot-password\/|\/forgot"/.test(h));
    }
  },
};
