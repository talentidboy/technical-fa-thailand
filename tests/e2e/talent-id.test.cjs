// Talent ID ตั้งแต่ต้นจนจบ: เจ้าหน้าที่สร้างอีเวนต์ → นักกีฬาสมัครบัญชี + สมัครอีเวนต์ → ให้สิทธิ์ + ประกาศ → นักกีฬายืนยัน
// → แบ่งทีม (เลข 3 หลัก) + พิมพ์ → ลงทะเบียนหน้างาน → สเกาต์ (บัญชีแยก เฉพาะอีเวนต์ที่ได้รับมอบหมาย) ประเมิน → ผลประเมินไม่หลุดไปหน้านักกีฬา
const path = require("path");

module.exports = {
  name: "Talent ID: อีเวนต์ ผู้สมัคร จัดทีม ลงทะเบียน สเกาต์",
  async run(ctx) {
    const { check, sql, BASE } = ctx;
    const one = async (q, p) => (await sql(q, p))[0];
    // เลื่อนทั้งหน้าก่อนถ่าย ให้ส่วนที่โผล่เมื่อเลื่อนถึง (Reveal) แสดงครบ
    const shot = async (p, name) => {
      await p.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 500) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 90));
        }
        window.scrollTo(0, 0);
      });
      await p.waitForTimeout(1400);
      await p.screenshot({ path: path.join(ctx.artifactsDir, `talent-${name}.png`), fullPage: true });
    };
    const staff = await ctx.page(await ctx.login("STAFF"));

    // ===== 1) เจ้าหน้าที่สร้างอีเวนต์ (เปิดรับสมัครทันที) =====
    await staff.goto(`${BASE}/talent-id/manage/events/new`, { waitUntil: "networkidle", timeout: 240_000 });
    await staff.fill('input[name="name"]', "ทดสอบ Talent ID U15 ภาคกลาง");
    await staff.selectOption('select[name="gender"]', "M");
    await staff.fill('input[name="ageGroup"]', "U15");
    await staff.fill('input[name="birthYearFrom"]', "2554");
    await staff.fill('input[name="birthYearTo"]', "2555");
    await staff.fill('input[name="eventDate"]', "2027-01-20");
    await staff.fill('input[name="venue"]', "สนามทดสอบ");
    await staff.check('input[name="openNow"]');
    await staff.getByRole("button", { name: "สร้างอีเวนต์" }).click();
    await staff.waitForURL(/\/talent-id\/manage\/events\/\d+/, { timeout: 60_000 });
    const ev = await one(`select id, code, status from talent_events where name = 'ทดสอบ Talent ID U15 ภาคกลาง'`);
    check("สร้างอีเวนต์ → เปิดรับสมัคร (EV-0001)", ev && ev.status === "OPEN" && ev.code === "EV-0001", JSON.stringify(ev));
    await shot(staff, "event-overview");

    // ===== 2) นักกีฬาสมัครบัญชี → ได้ Player ID → สมัครอีเวนต์ =====
    const pl = await ctx.page(null);
    await pl.goto(`${BASE}/talent-id/register`, { waitUntil: "networkidle" });
    await pl.fill('input[name="nationalId"]', "1101700012344");
    await pl.fill('input[name="firstName"]', "ธนกฤต");
    await pl.fill('input[name="lastName"]', "ทดสอบดี");
    await pl.selectOption('select[name="gender"]', "M");
    await pl.fill('input[name="dob"]', "2011-05-01");
    await pl.selectOption('select[name="position"]', "CM");
    await pl.fill('input[name="guardianName"]', "ผู้ปกครองทดสอบ");
    await pl.fill('input[name="guardianPhone"]', "0800000000");
    await pl.check('input[name="consent"]');
    await pl.getByRole("button", { name: "สมัครและรับ Player ID" }).click();
    await pl.waitForURL(/\/talent-id\/me(\?welcome=1)?$/, { timeout: 60_000 });
    check("สมัครบัญชีนักกีฬา → ได้ Player ID TID-00001", (await pl.locator("body").innerText()).includes("TID-00001"));
    const acct = await one(`select role from system_users where email = '1101700012344'`);
    check("บัญชีนักกีฬาแยกประเภท (role PLAYER) · ชื่อผู้ใช้ = เลขบัตรประชาชน", acct?.role === "PLAYER");
    // เข้าสู่ระบบด้วยเลขบัตร (พิมพ์มีขีดได้) + วันเกิด (พิมพ์ปี พ.ศ. มี / ได้)
    const pl2 = await ctx.page(null);
    await pl2.goto(`${BASE}/talent-id/login`, { waitUntil: "networkidle" });
    await pl2.fill('input[name="username"]', "1-1017-00012-34-4");
    await pl2.fill('input[name="password"]', "01/05/2554");
    await pl2.getByRole("button", { name: "เข้าสู่ระบบ" }).click();
    await pl2.waitForURL(/\/talent-id\/me$/, { timeout: 60_000 });
    check("เข้าสู่ระบบด้วยเลขบัตรประชาชน + วันเกิด", pl2.url().endsWith("/talent-id/me"), pl2.url());
    await pl2.goto(`${BASE}/talent-id/me/events`, { waitUntil: "networkidle" });
    const evText = await pl2.locator("body").innerText();
    check("อีเวนต์อยู่ในหน้าของนักกีฬา (/talent-id/me/events)", evText.includes("ทดสอบ Talent ID U15 ภาคกลาง") && evText.includes("โปรไฟล์และ Player ID"));
    await shot(pl2, "me-events");
    await pl.goto(`${BASE}/talent-id/events/EV-0001`, { waitUntil: "networkidle" });
    check("นักกีฬาที่ล็อกอินเปิดลิงก์อีเวนต์ → อยู่ในหน้าของนักกีฬา", pl.url().includes("/talent-id/me/events/EV-0001"), pl.url());
    await pl.getByRole("button", { name: "สมัครเข้าร่วม" }).click();
    await pl.getByText("สมัครแล้ว").first().waitFor({ timeout: 30_000 });
    check("นักกีฬาสมัครอีเวนต์ได้", (await one(`select count(*)::int n from talent_entries where event_id = $1 and status = 'APPLIED'`, [ev.id])).n === 1);

    // นักกีฬาเพิ่มเติม (เพิ่มโดยเจ้าหน้าที่) สำหรับแบ่งทีม
    for (const [i, pos] of ["GK", "RB", "LCB", "ST", "CM"].entries()) {
      const pid = (
        await one(`insert into talent_players (code, gender, first_name, last_name, birth_year, position, updated_at) values ($1,'M',$2,'ทดสอบ',2011,$3, now()) returning id`, [
          `TID-0010${i}`,
          `ผู้เล่น${i}`,
          pos,
        ])
      ).id;
      await sql(`insert into talent_entries (event_id, player_id, status, source, selected_at, updated_at) values ($1,$2,'SELECTED','INVITED', now(), now())`, [ev.id, pid]);
    }

    // ===== 3) ก่อนประกาศ: นักกีฬายังไม่เห็นผล · ให้สิทธิ์ → ประกาศ → นักกีฬายืนยัน =====
    await staff.goto(`${BASE}/talent-id/manage/applicants?event=${ev.id}&status=APPLIED`, { waitUntil: "networkidle" });
    await staff.locator('input[name="entry"]').first().check();
    await staff.getByRole("button", { name: "ให้สิทธิ์ผู้ที่เลือก" }).click();
    await staff.getByText("อัปเดตรายชื่อแล้ว").waitFor({ timeout: 30_000 });
    await pl.goto(`${BASE}/talent-id/me`, { waitUntil: "networkidle" });
    check("ยังไม่ประกาศ: นักกีฬายังไม่เห็นปุ่มยืนยัน", (await pl.getByRole("button", { name: "ยืนยันสิทธิ์", exact: true }).count()) === 0);
    await sql(`update talent_events set status = 'ANNOUNCED' where id = $1`, [ev.id]);
    await pl.goto(`${BASE}/talent-id/me`, { waitUntil: "networkidle" });
    await pl.getByRole("button", { name: "ยืนยันสิทธิ์", exact: true }).click();
    await pl.waitForTimeout(1500);
    check("ประกาศแล้ว: นักกีฬากดยืนยันสิทธิ์ได้", (await one(`select e.status from talent_entries e join talent_players p on p.id = e.player_id where p.code = 'TID-00001'`)).status === "CONFIRMED");

    // ===== 4) แบ่งทีมอัตโนมัติ 2 ทีม → เลข 3 หลัก = ทีม × 100 + เบอร์ · พิมพ์ =====
    await staff.goto(`${BASE}/talent-id/manage/teams?event=${ev.id}`, { waitUntil: "networkidle" });
    await staff.fill('input[name="teamCount"]', "2");
    await staff.getByRole("button", { name: "แบ่งทีมอัตโนมัติ" }).click();
    await staff.getByText("แบ่งทีมแล้ว").waitFor({ timeout: 30_000 });
    const bibs = (await sql(`select team, shirt_no, bib from talent_entries where event_id = $1 order by bib`, [ev.id])).map((r) => r.bib);
    // เบอร์ = ตำแหน่งตามใบให้คะแนนของสมาคมฯ (1 = ผู้รักษาประตู) → ทีมที่ไม่มีผู้รักษาประตูจะไม่มีเบอร์ 1
    const spots = await sql(`select e.team, e.shirt_no, e.bib, e.day_position, p.position from talent_entries e join talent_players p on p.id = e.player_id where e.event_id = $1`, [ev.id]);
    const NO = { GK: [1], RB: [2], LB: [3], RCB: [4], LCB: [5], CDM: [6], LW: [7], CM: [8], ST: [9], CAM: [10], RW: [11] };
    check(
      "แบ่งครบ 6 คน 2 ทีม · เบอร์ตรงตำแหน่ง · เลข 3 หลักไม่ซ้ำ",
      new Set(bibs).size === 6 && bibs.includes(101) && spots.every((x) => x.bib === x.team * 100 + x.shirt_no && NO[x.day_position]?.includes(x.shirt_no)) && [1, 2].every((t) => spots.filter((x) => x.team === t).length === 3),
      JSON.stringify(spots),
    );
    await staff.goto(`${BASE}/talent-id/manage/teams?event=${ev.id}`, { waitUntil: "networkidle" });
    await shot(staff, "teams");
    await staff.goto(`${BASE}/talent-id/manage/events/${ev.id}/print?doc=slips`, { waitUntil: "networkidle" });
    check("พิมพ์ใบแจ้งทีม/เบอร์รายคน", (await staff.locator("body").innerText()).includes("ใบแจ้งทีม"));
    await shot(staff, "print-slips");
    await staff.goto(`${BASE}/talent-id/manage/events/${ev.id}/print?doc=scout`, { waitUntil: "networkidle" });
    const paper = await staff.locator("body").innerText();
    check("พิมพ์ใบให้คะแนนสเกาต์ (1 ทีม 1 หน้า ตามแบบของสมาคมฯ)", paper.includes("ทีม A") && paper.includes("ทีม B") && paper.includes("ชื่อผู้ให้คะแนน") && paper.includes("11 ตัวจริงทีมชาติ U15") && paper.includes("2011 / 2554"));
    await staff.pdf({ path: path.join(ctx.artifactsDir, "talent-scout-paper.pdf"), preferCSSPageSize: true, printBackground: true }).catch(() => {});
    await shot(staff, "print-scout");

    // ===== 5) ลงทะเบียนหน้างานด้วย Player ID =====
    await staff.goto(`${BASE}/talent-id/manage/checkin?event=${ev.id}`, { waitUntil: "networkidle" });
    await staff.fill('input[placeholder="TID-00001 หรือ 307"]', "TID-00001");
    await staff.getByRole("button", { name: "ค้นหา" }).click();
    await staff.getByRole("button", { name: "ยืนยันว่ามาถึง" }).click();
    await staff.getByText("บันทึกการมาถึงแล้ว").waitFor({ timeout: 30_000 });
    check("ลงทะเบียนหน้างาน: บันทึกการมาถึง", (await one(`select count(*)::int n from talent_entries where event_id = $1 and checked_in_at is not null`, [ev.id])).n === 1);
    await shot(staff, "checkin");

    // ===== 6) สเกาต์: เจ้าหน้าที่สร้างบัญชี + เลือกอีเวนต์ → สเกาต์เข้าสู่ระบบ (บัญชีแยก) → ประเมิน =====
    await staff.goto(`${BASE}/talent-id/manage/scouts`, { waitUntil: "networkidle" });
    const form = staff.locator("form", { hasText: "เพิ่มสเกาต์" });
    await form.locator('input[name="name"]').fill("สเกาต์ ทดสอบ");
    await form.locator('input[name="email"]').fill("scout1@test.invalid");
    await form.locator('input[name="password"]').fill("scoutpass1");
    await form.locator(`input[name="event"][value="${ev.id}"]`).check();
    await form.getByRole("button", { name: "สร้างบัญชีสเกาต์" }).click();
    await staff.getByText("สร้างบัญชีสเกาต์แล้ว").waitFor({ timeout: 30_000 });
    const other = (await one(`insert into talent_events (code, name, gender, age_group, status, updated_at) values ('EV-0099','อีเวนต์อื่น','M','U13','OPEN', now()) returning id`)).id;

    const sc = await ctx.page(null);
    await sc.goto(`${BASE}/talent-id/scout/login`, { waitUntil: "networkidle" });
    await sc.fill('input[name="email"]', "scout1@test.invalid");
    await sc.fill('input[name="password"]', "scoutpass1");
    await sc.getByRole("button", { name: "เข้าสู่ระบบ" }).click();
    await sc.waitForURL(/\/talent-id\/scout$/, { timeout: 60_000 });
    const scHome = await sc.locator("body").innerText();
    check("สเกาต์เห็นเฉพาะอีเวนต์ที่ได้รับมอบหมาย", scHome.includes("ทดสอบ Talent ID U15") && !scHome.includes("อีเวนต์อื่น"));
    await sc.goto(`${BASE}/talent-id/scout/events/${ev.id}`, { waitUntil: "networkidle" });
    await sql(`update talent_players set photo_url = null where code = 'TID-00001'`);
    await shot(sc, "scout-list");
    // ใบประเมินตามตาราง FIFA: เปิดจากการ์ดรายชื่อ (จอโทรศัพท์) → กดสัญลักษณ์ / ฟอร์ม / ศักยภาพ / คำ → พิมพ์ → บันทึกเอง
    await sc.setViewportSize({ width: 390, height: 844 });
    await sc.getByPlaceholder("พิมพ์เบอร์เสื้อ หรือชื่อ").fill("ธนกฤต");
    await sc.getByRole("button", { name: /ธนกฤต ทดสอบดี/ }).click();
    await sc.waitForURL(/\?p=\d+/);
    await sc.getByRole("radio", { name: "ร่างกาย เด่น" }).click();
    await sc.getByRole("radio", { name: "เทคนิค ดี" }).click();
    await sc.getByRole("radio", { name: "แทคติก เฉยๆ" }).click();
    await sc.getByRole("radio", { name: /^ฟอร์ม 4/ }).click();
    await sc.getByRole("radio", { name: /^ศักยภาพ A/ }).click();
    await sc.getByRole("button", { name: "น่าจับตามอง" }).click();
    await sc.getByRole("button", { name: "เป็นผู้นำ" }).click();
    await sc.getByRole("button", { name: "ไม่ย่อท้อ" }).click();
    await sc.getByLabel("Comment ความเห็น").fill("อ่านเกมดีมาก");
    await sc.getByLabel("ลิงก์คลิปวิดีโอ").fill("javascript:alert(1)");
    await sc.getByLabel("Talent พรสวรรค์ที่เห็น").click();
    check("ลิงก์คลิปที่ไม่ใช่เว็บถูกปฏิเสธ", await sc.getByText("ลิงก์ไม่ถูกต้อง").isVisible());
    await sc.getByLabel("ลิงก์คลิปวิดีโอ").fill("youtu.be/abc123");
    await sc.getByLabel("Talent พรสวรรค์ที่เห็น").fill("จ่ายบอลทะลุช่อง");
    await sc.getByText("กดครบทุกข้อหลักแล้ว").waitFor({ timeout: 10_000 });
    await sc.waitForTimeout(3500);
    const full = await one(`select v.attributes a, v.note from talent_evaluations v join system_users u on u.user_id = v.scout_id where u.email = 'scout1@test.invalid'`);
    check(
      "ใบประเมินบันทึกครบทุกช่องตามตาราง FIFA",
      full?.a?.phy === "S" && full.a.tec === "G" && full.a.tac === "N" && full.a.perf === 4 && full.a.men?.join() === "leader,resilience" && full.a.video === "https://youtu.be/abc123" && full.a.talent === "จ่ายบอลทะลุช่อง" && full.note === "อ่านเกมดีมาก",
      JSON.stringify(full),
    );
    await sc.screenshot({ path: path.join(ctx.artifactsDir, "talent-scout-sheet-mobile.png") });
    await sc.getByRole("button", { name: "เป็นผู้นำ" }).scrollIntoViewIfNeeded();
    await sc.screenshot({ path: path.join(ctx.artifactsDir, "talent-scout-sheet-mobile-2.png") });
    // เน็ตหลุด: บอกให้รู้ แล้วส่งใหม่เองเมื่อกลับมา
    await sc.context().setOffline(true);
    await sc.getByRole("radio", { name: "แทคติก เด่น" }).click();
    await sc.getByText("เน็ตหลุด กำลังลองใหม่").waitFor({ timeout: 10_000 });
    await sc.context().setOffline(false);
    await sc.getByText("บันทึกแล้ว").waitFor({ timeout: 20_000 });
    check("เน็ตหลุดแล้วกลับมา: ส่งค่าใหม่ให้เอง", (await one(`select attributes->>'tac' t from talent_evaluations`)).t === "S");
    // ปุ่มย้อนกลับของเครื่อง → รายชื่อ (ไม่ออกจากหน้า)
    await sc.goBack();
    await sc.getByPlaceholder("พิมพ์เบอร์เสื้อ หรือชื่อ").waitFor();
    check("ปุ่มย้อนกลับพากลับไปรายชื่อ", sc.url().endsWith(`/scout/events/${ev.id}`), sc.url());
    await sc.screenshot({ path: path.join(ctx.artifactsDir, "talent-scout-list-mobile.png") });
    await sc.reload({ waitUntil: "networkidle" });
    await sc.getByRole("button", { name: /ธนกฤต ทดสอบดี/ }).click();
    check("เปิดใหม่: ค่าที่กดไว้ยังอยู่", (await sc.getByRole("radio", { name: /^ศักยภาพ A/ }).getAttribute("aria-checked")) === "true" && (await sc.getByLabel("Comment ความเห็น").inputValue()) === "อ่านเกมดีมาก");
    await sc.setViewportSize({ width: 1536, height: 695 });
    await sc.waitForTimeout(500);
    await sc.screenshot({ path: path.join(ctx.artifactsDir, "talent-scout-sheet-pc.png") });
    check("จอคอม: เห็นข้อหลัก 5 ข้อครบโดยไม่ต้องเลื่อน", await sc.getByRole("radio", { name: /^ศักยภาพ A/ }).evaluate((el) => el.getBoundingClientRect().bottom < document.querySelector('nav[aria-label="เปลี่ยนนักกีฬา"]').getBoundingClientRect().top));
    // บันทึกค้าง (เน็ตช้า) ต้องไม่ทำให้เปลี่ยนคนช้า
    await sc.route("**/talent-id/scout/**", async (r) => {
      if (r.request().method() === "POST") await new Promise((ok) => setTimeout(ok, 3000));
      await r.continue();
    });
    const other1 = sc.getByRole("complementary", { name: "รายชื่อนักกีฬา" }).getByRole("button", { name: /ผู้เล่น0/ });
    await sc.getByRole("button", { name: "ไม่ย่อท้อ" }).click();
    await sc.getByRole("button", { name: "ไม่ย่อท้อ" }).click();
    await other1.click();
    check("กดเปลี่ยนคนได้ทันทีแม้กำลังบันทึก", await sc.getByRole("heading", { name: "ผู้เล่น0 ทดสอบ" }).waitFor({ timeout: 1000 }).then(() => true).catch(() => false));
    await sc.waitForTimeout(7000);
    await sc.unroute("**/talent-id/scout/**");
    const ev1 = await one(`select v.grade, v.watch from talent_evaluations v join system_users u on u.user_id = v.scout_id where u.email = 'scout1@test.invalid'`);
    check("สเกาต์ให้เกรด A + ติดดาว (บันทึกอัตโนมัติ)", ev1?.grade === "A" && ev1?.watch === true, JSON.stringify(ev1));
    await shot(sc, "scout-board");
    const notMine = await sc.goto(`${BASE}/talent-id/scout/events/${other}`);
    check("สเกาต์เปิดอีเวนต์ที่ไม่ได้รับมอบหมายไม่ได้ (404)", notMine.status() === 404, String(notMine.status()));
    const scManage = await sc.goto(`${BASE}/talent-id/manage`);
    check("สเกาต์เข้าหน้าจัดการไม่ได้", !sc.url().includes("/talent-id/manage"), `${scManage.status()} ${sc.url()}`);

    // ===== 7) ผลประเมินเป็นข้อมูลภายใน: เจ้าหน้าที่เห็น · นักกีฬาไม่เห็น =====
    await staff.goto(`${BASE}/talent-id/manage/players/TID-00001`, { waitUntil: "networkidle" });
    const stText = await staff.locator("body").innerText();
    check("แฟ้มนักกีฬา (เจ้าหน้าที่): เห็นผลประเมิน", stText.includes("เกรดเฉลี่ย A") && stText.includes("เห็นเฉพาะเจ้าหน้าที่"));
    await shot(staff, "dossier-staff");
    await pl.goto(`${BASE}/talent-id/me/profile`, { waitUntil: "networkidle" });
    const plText = await pl.locator("body").innerText();
    check(
      "แฟ้มนักกีฬา (นักกีฬา): ไม่มีผลประเมิน/ชื่อสเกาต์",
      !plText.includes("เกรดเฉลี่ย") && !plText.includes("ค่าเฉลี่ยจากสเกาต์ทุกคน") && !plText.includes("scout1@") && !plText.includes("ฟอร์มเฉลี่ย") && !plText.includes("อ่านเกมดีมาก") && plText.includes("TID-00001"),
    );
    await shot(pl, "dossier-player");
    const plManage = await pl.goto(`${BASE}/talent-id/manage`);
    check("นักกีฬาเข้าหน้าจัดการไม่ได้", !pl.url().includes("/talent-id/manage"), `${plManage.status()} ${pl.url()}`);

    // ===== 8) ประกาศสาธารณะ: ชื่อเต็ม + ทีม + เบอร์ =====
    const pub = await ctx.page(null);
    await pub.goto(`${BASE}/talent-id/events/EV-0001`, { waitUntil: "networkidle" });
    check("ประกาศรายชื่อสาธารณะ (ชื่อเต็ม)", (await pub.locator("#list").innerText()).includes("ธนกฤต ทดสอบดี"));
    await shot(pub, "event-public");
    await pub.goto(`${BASE}/talent-id`, { waitUntil: "networkidle" });
    await shot(pub, "home");
    await pub.goto(`${BASE}/talent-id/register`, { waitUntil: "networkidle" });
    await shot(pub, "register");
    await pl.goto(`${BASE}/talent-id/me`, { waitUntil: "networkidle" });
    await shot(pl, "me");
    // QR ประจำตัว: กดปุ่มแล้วเด้งขึ้น (หน้าของฉัน · แท็บล่างบนโทรศัพท์)
    await pl.getByRole("button", { name: "QR ประจำตัว" }).click();
    check("กดปุ่ม QR ประจำตัว → QR เด้งขึ้น", await pl.locator("dialog[open] [data-qr] svg").isVisible());
    await shot(pl, "me-qr");
    await pl.keyboard.press("Escape");
    await pl.setViewportSize({ width: 390, height: 844 });
    await pl.goto(`${BASE}/talent-id/me/profile`, { waitUntil: "networkidle" });
    await pl.getByRole("button", { name: "QR วันงาน" }).click();
    check("แท็บ QR วันงาน (มือถือ) → QR เด้งขึ้น", await pl.locator("dialog[open] [data-qr] svg").isVisible());
    await pl.screenshot({ path: require("path").join(ctx.artifactsDir, "talent-me-qr-mobile.png") });
    await pl.keyboard.press("Escape");
    await shot(pl, "profile-mobile");
    await pl.setViewportSize({ width: 1366, height: 900 });
    await staff.goto(`${BASE}/talent-id/manage`, { waitUntil: "networkidle" });
    await shot(staff, "dashboard");
    await staff.goto(`${BASE}/talent-id/manage/applicants?event=${ev.id}`, { waitUntil: "networkidle" });
    check("ลิงก์เดิม /manage/applicants → แท็บผู้สมัครในกล่องอีเวนต์", staff.url().includes(`/talent-id/manage/events/${ev.id}/applicants`), staff.url());
    await shot(staff, "entries");
    // อีเวนต์ = กล่อง · ข้างในกล่องมีแท็บเครื่องมือ
    await staff.goto(`${BASE}/talent-id/manage/events`, { waitUntil: "networkidle" });
    check("หน้ารวมอีเวนต์แสดงเป็นกล่อง", (await staff.locator(`a[href="/talent-id/manage/events/${ev.id}"]`).count()) > 0);
    await shot(staff, "events");
    await staff.goto(`${BASE}/talent-id/manage/events/${ev.id}`, { waitUntil: "networkidle" });
    await shot(staff, "event-box");
    await staff.goto(`${BASE}/talent-id/manage/events/${ev.id}/results`, { waitUntil: "networkidle" });
    check("แท็บผลคัดเลือกแสดงนักกีฬาที่ถูกประเมิน", (await staff.locator('input[name="player"]').count()) > 0);
    await shot(staff, "results");
    await staff.goto(`${BASE}/talent-id/manage/events/${ev.id}/checkin`, { waitUntil: "networkidle" });
    await shot(staff, "checkin-lists");
    await staff.goto(`${BASE}/talent-id/manage/events/${ev.id}/teams`, { waitUntil: "networkidle" });
    await shot(staff, "teams-summary");
    await staff.goto(`${BASE}/talent-id/manage/events/${ev.id}/print?doc=poster`, { waitUntil: "networkidle" });
    await shot(staff, "print-poster");
    const xlsx = await staff.request.get(`${BASE}/talent-id/manage/events/${ev.id}/export`);
    check("ดาวน์โหลดรายชื่อ Excel ได้", xlsx.ok() && (xlsx.headers()["content-type"] ?? "").includes("spreadsheetml"), String(xlsx.status()));
    // ===== 9) ฐานข้อมูลนักกีฬาแบบตาราง (แบบ Airtable): แก้ในช่อง · รวมคนซ้ำ · ลบ =====
    await sql(`insert into talent_players (code, gender, first_name, last_name, phone, birth_year, club, updated_at) values
      ('TID-00091', 'M', 'สมชาย', 'ซ้ำกัน', '0812345678', 2012, 'สโมสร ก', now()),
      ('TID-00092', 'M', 'สมชาย', 'ซ้ำกัน', '081-234-5678', null, null, now()),
      ('TID-00093', 'M', 'ลบได้', 'ทดสอบ', null, 2013, null, now())`);
    await staff.goto(`${BASE}/talent-id/manage/players`, { waitUntil: "networkidle" });
    const grid = staff.getByRole("grid", { name: "ฐานข้อมูลนักกีฬา" });
    check("ตารางฐานข้อมูลนักกีฬาแสดงทุกคน", (await grid.innerText()).includes("TID-00093"));
    const cell = (code, col) => grid.locator('[role="row"]', { hasText: code }).locator(`[data-col="${col}"]`);
    await cell("TID-00093", "nickname").click();
    await staff.keyboard.type("Nong");
    await staff.keyboard.press("Enter");
    await staff.waitForTimeout(1500);
    await cell("TID-00093", "dob").dblclick();
    await staff.keyboard.type("06/06/2553");
    await staff.keyboard.press("Enter");
    await staff.waitForTimeout(1500);
    await cell("TID-00093", "position").click();
    await staff.keyboard.press("Enter");
    await cell("TID-00093", "position").locator("select").selectOption("GK");
    await staff.waitForTimeout(1500);
    const edited = await one(`select nickname, to_char(dob, 'YYYY-MM-DD') dob, birth_year, position from talent_players where code = 'TID-00093'`);
    check(
      "แก้ในตาราง: พิมพ์ทับ · วันเกิด พ.ศ. → ปีเกิดตาม · เลือกตำแหน่ง",
      edited?.nickname === "Nong" && edited?.dob === "2010-06-06" && edited?.birth_year === 2010 && edited?.position === "GK",
      JSON.stringify(edited),
    );
    // ช่องจาก Airtable แก้ได้เหมือน Airtable: ติ๊ก · พิมพ์ · วางหลายช่อง · ลบ — ต้นฉบับยังอยู่
    await sql(`update talent_players set extra = '{"source":"Airtable","records":[{"id":"r0","table":"Players 2025","fields":{"1st Position / ตำแหน่งถนัด":"ปีกขวา / Right Winger"}},{"id":"r1","table":"Players 2026","fields":{"GRADE":"B","Longlist 2026":true,"1st Position / ตำแหน่งถนัด":"เซ็นเตอร์ขวา / Right Centerback","2nd Position / ตำแหน่งรอง":["เซ็นเตอร์ซ้าย / Left Centerback","เซ็นเตอร์ขวา / Right Centerback","แบ็คขวา / Right Back"]}}]}' where code = 'TID-00093'`);
    await staff.reload({ waitUntil: "networkidle" });
    await cell("TID-00093", "src.grade").click();
    await staff.keyboard.type("A+");
    await staff.keyboard.press("Enter");
    await staff.waitForTimeout(1200);
    await cell("TID-00093", "src.longlist").locator("input").click();
    await staff.waitForTimeout(1200);
    await cell("TID-00093", "src.finalist").click();
    await staff.keyboard.press("Space");
    await staff.waitForTimeout(1200);
    await cell("TID-00093", "src.rating").dblclick();
    await staff.keyboard.type("สูง");
    await staff.keyboard.press("Enter");
    check("ช่องตัวเลขจาก Airtable ไม่รับตัวหนังสือ", await staff.getByText("Average Rating ต้องเป็นตัวเลข").waitFor({ timeout: 10_000 }).then(() => true).catch(() => false));
    const air = (await one(`select extra from talent_players where code = 'TID-00093'`)).extra;
    check(
      "แก้ช่องจาก Airtable ในตาราง → ลงฐานข้อมูล · ต้นฉบับไม่หาย",
      air.edits?.grade === "A+" && air.edits?.longlist === null && air.edits?.finalist === true && air.records[1].fields.GRADE === "B",
      JSON.stringify(air),
    );
    // ตำแหน่ง 11 แบบตามไฟล์: ย้ายข้อมูล (migration) ใช้ระเบียนปีล่าสุด · ตำแหน่งรองเลือกได้หลายตำแหน่ง
    await sql(require("fs").readFileSync("prisma/migrations/20261225120000_talent_detailed_positions/migration.sql", "utf8"));
    const moved = await one(`select position, position_2 from talent_players where code = 'TID-00093'`);
    check("ย้ายตำแหน่งจากต้นฉบับปีล่าสุดเป็น 11 แบบ", moved.position === "RCB" && moved.position_2?.split(",").sort().join() === "LCB,RB", JSON.stringify(moved));
    await staff.reload({ waitUntil: "networkidle" });
    check("ตารางแสดงตำแหน่งแบบในไฟล์", (await cell("TID-00093", "position").innerText()).trim() === "เซ็นเตอร์ขวา / Right Centerback");
    await cell("TID-00093", "position2").dblclick();
    await staff.getByLabel("กองกลางตัวรับ / Defensive Midfielder").check();
    await staff.getByLabel("แบ็คขวา / Right Back").uncheck();
    await staff.getByRole("button", { name: "บันทึก", exact: true }).click();
    await staff.waitForTimeout(1200);
    check("แก้ตำแหน่งรองหลายตำแหน่งในตาราง", (await one(`select position_2 from talent_players where code = 'TID-00093'`)).position_2 === "LCB,CDM");
    check("เปิดใหม่: เห็นค่าที่แก้", (await cell("TID-00093", "src.grade").innerText()).trim() === "A+" && !(await cell("TID-00093", "src.longlist").locator("input").isChecked()) && (await cell("TID-00093", "src.finalist").locator("input").isChecked()));
    // รูปนักกีฬา: เปิดจากวงกลมหน้าชื่อ (ไม่อัปโหลดรูปจริง — ที่เก็บไฟล์เป็นของเว็บจริง)
    await sql(`update talent_players set photo_url = '/changsuek/coaches/akira-nishino.webp' where code = 'TID-00093'`);
    await staff.reload({ waitUntil: "networkidle" });
    await cell("TID-00093", "firstName").getByRole("button").click();
    await staff.getByRole("button", { name: "เปลี่ยนรูป", exact: true }).waitFor();
    await shot(staff, "player-photo");
    await staff.getByLabel("เลือกรูปนักกีฬา").setInputFiles({ name: "x.txt", mimeType: "text/plain", buffer: Buffer.from("x") });
    check("ไฟล์ที่ไม่ใช่รูป → เซิร์ฟเวอร์ไม่รับ รูปเดิมอยู่", await staff.getByRole("alert").filter({ hasText: "รองรับไฟล์รูปภาพ" }).waitFor({ timeout: 15_000 }).then(() => true).catch(() => false) && !!(await one(`select photo_url from talent_players where code = 'TID-00093'`)).photo_url);
    staff.once("dialog", (d) => d.accept());
    await staff.getByRole("button", { name: "เอารูปออก" }).click();
    await staff.getByRole("button", { name: "อัปโหลดรูป", exact: true }).waitFor({ timeout: 15_000 });
    check("เอารูปนักกีฬาออกได้", !(await one(`select photo_url from talent_players where code = 'TID-00093'`)).photo_url);
    await staff.keyboard.press("Escape");
    await cell("TID-00093", "lastName").click();
    await staff.keyboard.press("ArrowLeft");
    await staff.keyboard.press("Delete");
    await staff.waitForTimeout(1200);
    check("ช่องบังคับลบค่าไม่ได้ (ขึ้นข้อความเตือน)", (await staff.getByRole("status").innerText()).includes("ต้องไม่ว่าง"));
    await shot(staff, "players-grid");
    // เลือก 2 แถวที่ซ้ำ → หน้าต่างรวม (ดูก่อนรวม)
    await grid.locator('[role="row"]', { hasText: "TID-00091" }).getByRole("checkbox").first().click();
    await grid.locator('[role="row"]', { hasText: "TID-00092" }).getByRole("checkbox").first().click();
    await staff.getByRole("button", { name: "รวมเป็นคนเดียว" }).click();
    check("เลือก 2 แถว → หน้าต่างเทียบข้อมูลก่อนรวม", await staff.locator("dialog[open]").getByText("ผลหลังรวม").isVisible());
    await shot(staff, "players-merge");
    await staff.keyboard.press("Escape");
    // หน้าตรวจข้อมูลซ้ำ: ชื่อเหมือนกัน + เบอร์ตรงกัน → รวม
    await staff.goto(`${BASE}/talent-id/manage/players/duplicates`, { waitUntil: "networkidle" });
    check("หน้าตรวจข้อมูลซ้ำเจอคู่ชื่อเหมือนกัน", (await staff.locator("main").innerText()).includes("TID-00092"));
    await shot(staff, "duplicates");
    await staff.getByRole("button", { name: "รวม 2 แถวเป็น TID-00091" }).click();
    await staff.waitForTimeout(2500);
    const merged = await one(
      `select extra->'mergedCodes' codes, birth_year, club, (select count(*)::int from talent_players where code = 'TID-00092') gone from talent_players where code = 'TID-00091'`,
    );
    check("รวมคนซ้ำ: เหลือแถวเดียว ข้อมูลครบ จำรหัสเดิม", merged?.gone === 0 && JSON.stringify(merged.codes) === '["TID-00092"]' && merged.club === "สโมสร ก", JSON.stringify(merged));
    // ลบจากตาราง
    await staff.goto(`${BASE}/talent-id/manage/players`, { waitUntil: "networkidle" });
    await grid.locator('[role="row"]', { hasText: "TID-00093" }).getByRole("checkbox").first().click();
    await staff.getByRole("button", { name: "ลบ", exact: true }).click();
    await staff.locator("dialog[open]").getByRole("button", { name: "ลบ 1 คน" }).click();
    await staff.waitForTimeout(2500);
    check("ลบนักกีฬาจากตาราง", !(await one(`select 1 x from talent_players where code = 'TID-00093'`)));
    const mobGrid = await ctx.page(await ctx.login("STAFF"), { width: 390, height: 844 });
    await mobGrid.goto(`${BASE}/talent-id/manage/players`, { waitUntil: "networkidle" });
    await mobGrid.screenshot({ path: path.join(ctx.artifactsDir, "talent-players-grid-mobile.png") });

    // ===== เครื่องมือทดสอบ: ร่างกาย (BMI → ใส่ผล → ประมวลผล → บันทึก → หน้าสรุป) · ความกดดัน 28 ข้อ · โปรไฟล์ · หน้ารวมของเจ้าหน้าที่ =====
    await pl2.goto(`${BASE}/talent-id/me/physical`, { waitUntil: "networkidle" });
    await pl2.fill('input[name="weightKg"]', "68");
    await pl2.fill('input[name="heightCm"]', "179");
    await pl2.getByRole("button", { name: "คำนวณ BMI" }).click();
    await pl2.getByRole("status").filter({ hasText: "21.22 ปกติ" }).waitFor({ timeout: 10_000 });
    await pl2.waitForTimeout(1400);
    check("BMI: 68 กก. 179 ซม. = 21.22 ปกติ (ตัวเลขวิ่งจบตรงค่า)", (await pl2.locator("main").innerText()).includes("21.22"));
    await shot(pl2, "physical-bmi");
    await pl2.fill('input[name="sitUp"]', "999");
    await pl2.getByRole("button", { name: "ประมวลผล" }).click();
    check("ใส่ค่าเกินจริง → เตือนที่ช่อง ไม่ขึ้นผล", (await pl2.getByText("ใส่ค่า 0–120 ครั้ง").isVisible()) && (await pl2.getByRole("button", { name: "บันทึกผล" }).count()) === 0);
    for (const [k, v] of Object.entries({ sitReach: "36", sitUp: "50", pushUp: "28", longJump: "225", arrowhead: "8.02", cmj: "36.5" })) await pl2.fill(`input[name="${k}"]`, v);
    await pl2.getByRole("button", { name: "ประมวลผล" }).click();
    await pl2.getByText("ผลรายข้อและคำแนะนำ").waitFor({ timeout: 10_000 });
    check("ประมวลผลแล้วเห็นผลทันที ยังไม่บันทึก", (await one(`select count(*)::int n from talent_physical_tests`)).n === 0);
    await pl2.getByRole("button", { name: "บันทึกผล" }).click();
    await pl2.waitForURL(/\/me\/physical\/\d+$/, { timeout: 60_000 });
    await pl2.getByText("บันทึกเมื่อ").waitFor({ timeout: 30_000 });
    const sum1 = await pl2.locator("main").innerText();
    const pt = await one(`select t.cmj, t.arrowhead, t.recorded_by, p.weight_kg w, p.height_cm h from talent_physical_tests t join talent_players p on p.id = t.player_id where p.code = 'TID-00001'`);
    check("บันทึกผล → หน้าสรุป (ชื่อ เวลา จุดแข็ง ควรพัฒนา) · น้ำหนักส่วนสูงเข้าโปรไฟล์", pt.cmj === 36.5 && pt.arrowhead === 8.02 && !pt.recorded_by && pt.w === 68 && pt.h === 179 && sum1.includes("จุดแข็ง") && sum1.includes("ความอ่อนตัว · ความคล่องตัว") && sum1.includes("TID-00001"), JSON.stringify(pt));
    await pl2.waitForTimeout(1200);
    await shot(pl2, "physical-summary");
    await pl2.goto(`${BASE}/talent-id/me/mental`, { waitUntil: "networkidle" });
    await pl2.getByRole("button", { name: "เริ่มทำแบบทดสอบ" }).click();
    for (let i = 0; i < 28; i++) {
      await pl2.getByText(`ข้อ ${i + 1} จาก 28`).waitFor({ timeout: 10_000 });
      if (i === 5) await pl2.screenshot({ path: path.join(ctx.artifactsDir, "talent-mental-quiz.png") });
      await pl2.getByRole("radio", { name: ["บ่อยครั้ง", "ทุกครั้ง", "บางครั้ง"][i % 3] }).click();
    }
    await pl2.getByRole("button", { name: "บันทึกและดูผล" }).click();
    await pl2.waitForURL(/\/me\/mental\/\d+$/, { timeout: 60_000 });
    await pl2.getByText("ผล 7 ด้านและคำแนะนำ").waitFor({ timeout: 30_000 });
    check("แบบทดสอบความกดดัน: ตอบครบ 28 ข้อ → บันทึก → เห็นผล", (await one(`select array_length(answers, 1) n from talent_mental_tests`))?.n === 28);
    await shot(pl2, "mental-summary");
    await pl2.goto(`${BASE}/talent-id/me/profile`, { waitUntil: "networkidle" });
    const ability = await pl2.getByRole("region", { name: "ค่าพลัง" }).innerText();
    check("โปรไฟล์แสดงค่าพลังร่างกายและจิตใจ + ปุ่มอัปโหลดรูปของตัวเอง", ability.includes("พลังระเบิด") && ability.includes("เล่นภายใต้ความกดดัน") && (await pl2.getByRole("button", { name: /อัปโหลดรูป|เปลี่ยนรูป/ }).isVisible()));
    await shot(pl2, "profile-ability");
    const st2 = await ctx.page(await ctx.login("STAFF"));
    await st2.context().addCookies([{ name: "tid_gender", value: "M", url: BASE }]);
    const mate = await one(`select id, code from talent_players where gender = 'M' and code <> 'TID-00001' order by id limit 1`);
    await st2.goto(`${BASE}/talent-id/manage/physical/${mate.code}`, { waitUntil: "networkidle" });
    for (const [k, v] of Object.entries({ weightKg: "60", heightCm: "170", sitReach: "20", sitUp: "57", cmj: "41" })) await st2.fill(`input[name="${k}"]`, v);
    await st2.getByRole("button", { name: "ประมวลผล" }).click();
    await st2.getByRole("button", { name: "บันทึกผล" }).click();
    await st2.waitForURL(/\/physical\/TID-\d+\/\d+$/, { timeout: 60_000 });
    const byStaff = await one(`select id, recorded_by r from talent_physical_tests where player_id = $1`, [mate.id]);
    check("เจ้าหน้าที่กรอกผลให้นักกีฬา → บันทึกว่าใครกรอก", !!byStaff?.r);
    await st2.goto(`${BASE}/talent-id/manage/physical`, { waitUntil: "networkidle" });
    const board = await st2.locator("main").innerText();
    check("หน้ารวมร่างกาย: กราฟ + ตารางทุกคน", board.includes("ทั้งกลุ่มอยู่ระดับไหน") && board.includes("TID-00001") && board.includes(mate.code));
    await shot(st2, "physical-admin");
    await st2.getByRole("link", { name: /^พลังระเบิด/ }).click();
    await st2.waitForURL(/sort=cmj/, { timeout: 30_000 });
    await st2.waitForFunction((c) => document.querySelector("tbody tr")?.textContent.includes(c), mate.code, { timeout: 30_000 });
    check("กดหัวตาราง → เรียงคนที่ดีที่สุดขึ้นก่อน", true);
    await st2.goto(`${BASE}/talent-id/manage/mental`, { waitUntil: "networkidle" });
    check("หน้ารวมความกดดัน", await st2.getByRole("row", { name: /TID-00001/ }).first().waitFor({ timeout: 30_000 }).then(() => true));
    await shot(st2, "mental-admin");
    const theirs = await pl2.goto(`${BASE}/talent-id/me/physical/${byStaff.id}`);
    check("นักกีฬาเปิดผลของคนอื่นไม่ได้", theirs.status() === 404 || !(await pl2.locator("body").innerText()).includes(mate.code), String(theirs.status()));
    await pl2.goto(`${BASE}/talent-id/manage/physical`, { waitUntil: "networkidle" });
    check("นักกีฬาเข้าหน้ารวมของเจ้าหน้าที่ไม่ได้", !pl2.url().includes("/manage/physical"), pl2.url());
    const mobTest = await ctx.page(await ctx.login("STAFF"), { width: 390, height: 844 });
    await mobTest.context().addCookies([{ name: "tid_gender", value: "M", url: BASE }]);
    for (const [u, n] of [["manage/physical", "physical-admin-mobile"], ["manage/players/TID-00001", "ability-mobile"], ["manage/physical/TID-00001", "physical-form-mobile"]]) {
      await mobTest.goto(`${BASE}/talent-id/${u}`, { waitUntil: "networkidle" });
      const over = await mobTest.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      check(`มือถือไม่ล้นจอ: ${n}`, over <= 1, String(over));
      await shot(mobTest, n);
    }

    // ===== IDP: นักกีฬากรอก 4 ขั้น เฉพาะส่วน IDP (ไม่ถามข้อมูลส่วนตัวซ้ำ · บันทึกทุกขั้น) → ส่งให้โค้ช → โค้ชประเมิน วางแผน ตรวจแล้ว → พิมพ์ / PDF / Excel =====
    await pl2.goto(`${BASE}/talent-id/me`, { waitUntil: "networkidle" });
    check("เมนูเครื่องมือของนักกีฬามี IDP", (await pl2.locator("aside").innerText()).includes("IDP แผนพัฒนาตัวเอง"));
    await pl2.goto(`${BASE}/talent-id/me/idp`, { waitUntil: "networkidle" });
    const personal = await pl2.locator('[name="club"], [name="height_cm"], [name="age_group"], [name="primary_role"], [name="father_height"], [name="education"]').count();
    check("แบบฟอร์ม IDP ของนักกีฬาไม่ถามข้อมูลส่วนตัวซ้ำ (เริ่มที่รู้จักตัวเอง)", personal === 0 && (await pl2.locator('textarea[name="about_yourself"]').isVisible()), String(personal));
    await shot(pl2, "idp-player-step1");
    const nextStep = async (waitFor) => {
      await pl2.getByRole("button", { name: /^ถัดไป/ }).click();
      await pl2.locator(waitFor).waitFor({ state: "visible", timeout: 30_000 });
    };
    await pl2.fill('textarea[name="about_yourself"]', "เป็นคนมุ่งมั่น ชอบดูฟุตบอล");
    await nextStep('textarea[name="goal_short"]');
    await pl2.fill('textarea[name="goal_short"]', "ติดตัวจริงในแคมป์");
    await nextStep('input[name="strength1"]');
    await pl2.fill('input[name="strength1"]', "ส่งบอลแม่น");
    await pl2.fill('textarea[name="ball_keep"]', "มองหาเพื่อนก่อนรับบอล");
    await shot(pl2, "idp-player-step4");
    await nextStep("text=ตรวจคำตอบก่อนส่งให้โค้ช");
    await pl2.getByRole("button", { name: "ส่งให้โค้ช" }).click();
    const notYet = pl2.getByRole("alert").filter({ hasText: "ยังส่งไม่ได้" });
    await notYet.waitFor({ timeout: 30_000 });
    check("ส่งไม่ได้ถ้ายังไม่กรอกจุดที่ต้องพัฒนา", (await notYet.innerText()).includes("จุดที่ต้องพัฒนา"));
    await pl2.getByRole("button", { name: "ย้อนกลับ" }).click();
    await pl2.locator('input[name="improve1"]').waitFor({ state: "visible" });
    await pl2.fill('input[name="improve1"]', "ยิงไกล");
    await nextStep("text=ตรวจคำตอบก่อนส่งให้โค้ช");
    await pl2.getByRole("button", { name: "ส่งให้โค้ช" }).click();
    await pl2.getByRole("status").filter({ hasText: "ส่งให้โค้ชแล้ว" }).waitFor({ timeout: 30_000 });
    const sent = await one(
      `select i.status, i.season, i.data->>'about_yourself' about, i.data->>'goal_short' goal, i.data->>'improve1' imp, i.data->>'ball_keep' keep from talent_idps i join talent_players p on p.id = i.player_id where p.code = 'TID-00001'`,
    );
    check(
      "นักกีฬาส่ง IDP: คำตอบทุกขั้นถูกบันทึก",
      sent?.status === "SUBMITTED" && sent.about === "เป็นคนมุ่งมั่น ชอบดูฟุตบอล" && sent.goal === "ติดตัวจริงในแคมป์" && sent.imp === "ยิงไกล" && sent.keep === "มองหาเพื่อนก่อนรับบอล",
      JSON.stringify(sent),
    );
    const season = sent?.season;
    const coach = await ctx.page(await ctx.login("STAFF"));
    await coach.goto(`${BASE}/talent-id/manage/idp`, { waitUntil: "networkidle" });
    const list = await coach.locator("main").innerText();
    check("หน้ารวม IDP ของเจ้าหน้าที่: เห็นนักกีฬาที่ส่งแล้ว", list.includes("TID-00001") && list.includes("รอโค้ชตรวจ"));
    await coach.goto(`${BASE}/talent-id/manage/idp?event=${ev.id}`, { waitUntil: "networkidle" });
    check("เลือกอีเวนต์ → เห็นคนที่ยังไม่เริ่มด้วย", (await coach.locator("main").innerText()).includes("ยังไม่เริ่ม"));
    await shot(coach, "idp-list");
    await coach.goto(`${BASE}/talent-id/manage/idp/TID-00001`, { waitUntil: "networkidle" });
    await coach.getByRole("button", { name: "ประเมินของโค้ช" }).click();
    await coach.locator("label", { has: coach.locator('input[name="eval_ball_rating"][value="โดดเด่นสม่ำเสมอ"]') }).click();
    await coach.fill('textarea[name="eval_ball_comments"]', "ตัดสินใจเร็ว");
    await coach.fill('textarea[name="coach_notes"]', "บันทึกลับของโค้ช");
    await shot(coach, "idp-coach");
    await coach.getByRole("button", { name: "ข้อมูลในทีมและร่างกาย" }).click();
    await coach.selectOption('select[name="primary_role"]', "CM · กองกลาง");
    await coach.fill('input[name="father_height"]', "175");
    await coach.fill('input[name="mother_height"]', "161");
    await coach.fill('input[name="phys_cmj"]', "35.5");
    await coach.getByRole("button", { name: "แผนพัฒนา", exact: true }).click();
    await coach.selectOption('select[name="idp1_area"]', "เมื่อมีบอล");
    await coach.fill('input[name="idp1_focus"]', "ส่งบอลทะลุแนว");
    await coach.fill('textarea[name="idp1_action"]', "ฝึกส่งบอลยาว 50 ครั้งต่อวัน");
    await coach.fill('input[name="idp1_kpi"]', "สำเร็จ 70%");
    await coach.getByRole("button", { name: "บันทึกและตรวจแล้ว" }).click();
    await coach.getByRole("status").filter({ hasText: "ตรวจแล้ว" }).waitFor({ timeout: 30_000 });
    const reviewed = await one(
      `select status, reviewed_by, data->>'eval_ball_rating' r, data->>'phys_cmj' cmj, data->>'idp1_focus' focus, data->>'coach_notes' notes, data->>'about_yourself' about from talent_idps where season = $1`,
      [season],
    );
    check(
      "โค้ชบันทึกและตรวจแล้ว: ระดับ ผลทดสอบ แผน บันทึกส่วนตัว (คำตอบนักกีฬายังอยู่)",
      reviewed?.status === "REVIEWED" && reviewed.reviewed_by && reviewed.r === "โดดเด่นสม่ำเสมอ" && reviewed.cmj === "35.5" && reviewed.focus === "ส่งบอลทะลุแนว" && reviewed.notes === "บันทึกลับของโค้ช" && reviewed.about === "เป็นคนมุ่งมั่น ชอบดูฟุตบอล",
      JSON.stringify(reviewed),
    );
    await coach.goto(`${BASE}/talent-id/manage/idp/print?season=${season}&p=TID-00001`, { waitUntil: "networkidle" });
    const doc = await coach.locator("main").innerText();
    check(
      "เอกสารพิมพ์ฝั่งโค้ช: คำตอบ + ส่วนสูงคาดการณ์ + ระดับ + แผน + ผลทดสอบ · ไม่มีบันทึกส่วนตัว",
      doc.includes("ธนกฤต ทดสอบดี") && doc.includes("~174.5") && doc.includes("ส่งบอลทะลุแนว") && doc.includes("โดดเด่นสม่ำเสมอ") && doc.includes("35.5") && !doc.includes("บันทึกลับของโค้ช"),
    );
    check("ชื่อหน้า = ชื่อไฟล์ PDF", (await coach.title()).startsWith(`IDP ${season} TID-00001`), await coach.title());
    await shot(coach, "idp-print");
    const idpXlsx = await coach.request.get(`${BASE}/talent-id/manage/idp/export?season=${season}&p=TID-00001`);
    const ExcelJS = require("exceljs");
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await idpXlsx.body());
    const ws = wb.worksheets[0];
    const heads = ws.getRow(1).values;
    const rowVals = ws.getRow(2).values;
    check(
      "Excel: 1 แถวต่อคน ทุกช่อง",
      idpXlsx.status() === 200 && ws.rowCount === 2 && rowVals[heads.indexOf("ตำแหน่งหลัก")] === "CM · กองกลาง" && rowVals[heads.indexOf("CMJ (ซม.)")] === 35.5,
      `${idpXlsx.status()} ${ws.rowCount}`,
    );
    await pl2.goto(`${BASE}/talent-id/me/idp`, { waitUntil: "networkidle" });
    const mine = await pl2.locator("main").innerText();
    check(
      "นักกีฬาเห็นแผนจากโค้ชหลังตรวจ · ไม่เห็นระดับ/บันทึกของโค้ช · แก้ไม่ได้",
      mine.includes("โค้ชตรวจแล้ว") && mine.includes("ส่งบอลทะลุแนว") && !mine.includes("โดดเด่นสม่ำเสมอ") && !mine.includes("บันทึกลับของโค้ช") && (await pl2.locator('textarea[name="about_yourself"]').count()) === 0,
    );
    await shot(pl2, "idp-player-reviewed");
    await pl2.goto(`${BASE}/talent-id/manage/idp`, { waitUntil: "networkidle" });
    check("บัญชีนักกีฬาเข้าหน้า IDP ของเจ้าหน้าที่ไม่ได้", !pl2.url().includes("/talent-id/manage/idp"), pl2.url());
    const xlsxPlayer = await pl2.request.get(`${BASE}/talent-id/manage/idp/export?season=${season}`, { maxRedirects: 0 });
    check("บัญชีนักกีฬาดาวน์โหลด Excel IDP ไม่ได้", xlsxPlayer.status() !== 200, String(xlsxPlayer.status()));
    // แอดมินลบ IDP จากหน้ารวม (ติ๊กเลือก → ลบที่เลือก → ยืนยัน)
    await coach.goto(`${BASE}/talent-id/manage/idp?season=${season}`, { waitUntil: "networkidle" });
    await coach.locator('input[name="p"][value="TID-00001"]').check();
    coach.once("dialog", (d) => d.accept());
    await coach.getByRole("button", { name: "ลบที่เลือก" }).click();
    await coach.getByRole("status").filter({ hasText: "ลบ IDP ปี" }).waitFor({ timeout: 30_000 });
    const left = await one(`select count(*)::int n from talent_idps`);
    const logged = await one(`select count(*)::int n from audit_logs where action = 'TALENT_IDP_DELETE'`);
    check("แอดมินลบ IDP ที่เลือกจากหน้ารวมได้ (บันทึกประวัติ)", left.n === 0 && logged.n === 1, `${left.n} ${logged.n}`);

    const mobStaff = await ctx.page(await ctx.login("STAFF"), { width: 390, height: 844 });
    await mobStaff.goto(`${BASE}/talent-id/manage/events`, { waitUntil: "networkidle" });
    await shot(mobStaff, "events-mobile");
    await mobStaff.goto(`${BASE}/talent-id/manage/events/${ev.id}`, { waitUntil: "networkidle" });
    await shot(mobStaff, "event-box-mobile");
    const mob = await ctx.page(null, { width: 390, height: 844 });
    await mob.goto(`${BASE}/talent-id`, { waitUntil: "networkidle" });
    await shot(mob, "home-mobile");
  },
};
