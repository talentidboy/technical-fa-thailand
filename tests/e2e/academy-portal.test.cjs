// Academy Licensing ระยะ 2: แผนที่ทำเนียบ → อคาเดมีสมัครเอง/ขอสิทธิ์ → พอร์ทัล (บุคลากร ทีม ผู้เล่น ใบสมัคร เอกสาร)
// → แอดมินตรวจ ส่งกลับแก้ → อคาเดมีส่งใหม่ → อนุมัติออกใบอนุญาต · สิทธิ์เข้าถึงเอกสาร · บัญชีอคาเดมีแยกจากระบบหลัก
const fs = require("fs");
const path = require("path");

async function until(fn, timeout = 20_000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await fn()) return true;
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

module.exports = {
  name: "Academy Licensing: พอร์ทัลอคาเดมี + ตรวจใบสมัคร + แผนที่",
  async run(ctx) {
    const { check, sql, BASE } = ctx;
    const one = async (q, p) => (await sql(q, p))[0];
    const day = (d) => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10);

    // ข้อความผลลัพธ์ของ ResultForm (ไม่นับผลของการกดครั้งก่อน)
    const submit = async (form, button) => {
      await form.evaluate((f) => f.querySelectorAll('[role="status"], [role="alert"]').forEach((el) => el.setAttribute("data-old", "1")));
      await (typeof button === "string" ? form.getByRole("button", { name: button, exact: true }) : button).click();
      return form
        .locator('[role="status"]:not([data-old]), [role="alert"]:not([data-old])')
        .filter({ hasNotText: "กำลังบันทึก" })
        .first()
        .innerText({ timeout: 30_000 })
        .catch(() => "ไม่มีผลลัพธ์");
    };
    const formWith = (page, button) => page.locator("form", { has: page.getByRole("button", { name: button, exact: true }) });
    const cookieOf = async (page) => (await page.context().cookies()).find((c) => c.name === "session_token")?.value;
    const fetchAs = (url, token) => fetch(`${BASE}${url}`, { redirect: "manual", headers: token ? { cookie: `session_token=${token}` } : {} });

    // ===== ข้อมูลตั้งต้น: อคาเดมีในทะเบียน + ผู้ฝึกสอนในฐานข้อมูลใบอนุญาต =====
    const goldId = (await one(`insert into academies (name_en, name_th, province, contact_name, phone, updated_at) values ('Existing Gold Academy','โกลด์ อคาเดมี','เชียงใหม่','คุณลับ','0899999999', now()) returning id`)).id;
    await sql(`insert into academy_licences (academy_id, level, status, approved_at, updated_at) values ($1,'GOLD','ACTIVE', now() - interval '30 days', now())`, [goldId]);
    const bkkId = (await one(`insert into academies (name_en, province, updated_at) values ('Bangkok Bronze Academy','กรุงเทพมหานคร', now()) returning id`)).id;
    await sql(`insert into academy_licences (academy_id, level, status, approved_at, updated_at) values ($1,'BRONZE','ACTIVE', now() - interval '10 days', now())`, [bkkId]);
    const coachA = (await one(`insert into coaches (afc_id, name_th, surname_th, updated_at) values ('AFC-E2E-1','สมชาย','ใจดี', now()) returning id`)).id;
    await sql(`insert into license_records (coach_id, license_type, record_type, certificate_no, expire_date) values ($1,'A','COURSE','A-0001', now() + interval '1 year')`, [coachA]);
    const coachB = (await one(`insert into coaches (name_th, surname_th, updated_at) values ('สมหญิง','รักบอล', now()) returning id`)).id;
    await sql(`insert into license_records (coach_id, license_type, record_type, certificate_no, expire_date) values ($1,'B','COURSE','CERT-B-77', now() + interval '1 year')`, [coachB]);

    // ฐานข้อมูลเก็บเลข Intro ไม่มีปีท้าย แต่ใบเซอร์พิมพ์ INTRO.4791/2024
    const coachC = (await one(`insert into coaches (name_th, surname_th, updated_at) values ('สมศักดิ์','อินโทร', now()) returning id`)).id;
    await sql(`insert into license_records (coach_id, license_type, record_type, certificate_no) values ($1,'G','COURSE','Intro.4791')`, [coachC]);
    await sql(`insert into talent_players (code, gender, first_name, last_name, updated_at) values ('TID-90001','M','ก้องภพ','ดาวรุ่ง', now())`);

    // ===== 1) หน้าแรก: แผนที่ประเทศไทย =====
    const pub = await ctx.page(null);
    await pub.goto(`${BASE}/academies`, { waitUntil: "networkidle", timeout: 240_000 });
    check("แผนที่: ครบ 77 จังหวัด", (await pub.locator("svg path[data-code]").count()) === 77);
    check("แผนที่: จังหวัดที่มีอคาเดมีกดได้", (await pub.locator('svg path[role="button"]').count()) === 2);
    await pub.locator('svg path[aria-label^="เชียงใหม่"]').hover();
    check("ชี้จังหวัด → ป้ายบอกจำนวน", await until(async () => /เชียงใหม่[\s\S]*1 อคาเดมี/.test(await pub.getByRole("tooltip").innerText().catch(() => "")), 5000));
    await pub.locator('svg path[aria-label^="เชียงใหม่"]').click();
    check("คลิกจังหวัด → รายชื่ออคาเดมีในจังหวัด", await until(async () => (await pub.getByRole("link", { name: /Existing Gold Academy/ }).count()) >= 2, 5000));
    check("แผนที่ซูมเข้า", await until(async () => (await pub.locator("svg g").first().getAttribute("style"))?.includes("scale(") && !(await pub.locator("svg g").first().getAttribute("style")).includes("scale(1)"), 3000));
    await pub.screenshot({ path: path.join(ctx.artifactsDir, "academies-map-selected.png") });
    await pub.getByRole("button", { name: "ทั้งประเทศ" }).click();
    check("ปิดแผ่นรายชื่อ → กลับทั้งประเทศ", await until(async () => (await pub.locator('section[aria-label^="อคาเดมีใน"]').count()) === 0, 3000));
    await pub.getByRole("button", { name: "อันดับจังหวัด" }).click();
    await pub.getByRole("button", { name: /^\d+\s*กรุงเทพมหานคร/ }).click();
    check("ปุ่มอันดับจังหวัด → เลือกจังหวัดจากอันดับ", await until(async () => (await pub.getByRole("link", { name: /Bangkok Bronze Academy/ }).count()) >= 2, 5000));
    await pub.keyboard.press("Escape");
    await pub.getByRole("button", { name: "เกี่ยวกับโครงการ" }).click();
    check("ปุ่มเกี่ยวกับโครงการ → เปิดกล่องข้อมูล", await pub.getByRole("dialog").getByText("Academy Licensing คืออะไร", { exact: false }).first().isVisible());
    await pub.keyboard.press("Escape");
    check("กด Esc ปิดกล่องข้อมูล", (await pub.getByRole("dialog").count()) === 0);
    await pub.getByRole("button", { name: /^Bronze/ }).click();
    check("กรองระดับบนแผนที่ (Bronze → กดได้ 1 จังหวัด)", await until(async () => (await pub.locator('svg path[role="button"]').count()) === 1, 3000));
    const top = pub.locator("header");
    check(
      "หัวเว็บมีปุ่มเข้าสู่ระบบ / สมัครอคาเดมี + หน้าแรกมีลิงก์ยื่นขอใบอนุญาต",
      (await top.getByRole("link", { name: "เข้าสู่ระบบ", exact: true }).count()) === 1 &&
        (await top.getByRole("link", { name: "สมัครอคาเดมี", exact: true }).count()) === 1 &&
        (await pub.locator("#map").getByRole("link", { name: "ยื่นขอใบอนุญาต" }).count()) === 1,
    );
    check("ข้อมูลติดต่อไม่หลุดไปกับข้อมูลแผนที่", !(await pub.content()).includes("0899999999") && !(await pub.content()).includes("คุณลับ"));

    // ===== 2) อคาเดมีใหม่สมัครเอง → เริ่มใช้งานพอร์ทัลได้ทันที =====
    const ac = await ctx.page(null, undefined, { welcome: true });
    ac.on("dialog", (d) => d.accept());
    await ac.goto(`${BASE}/academies/register`, { waitUntil: "networkidle", timeout: 240_000 });
    const reg = formWith(ac, "สมัครบัญชี");
    await reg.locator('[name="nameEn"]').fill("New Star Academy");
    await reg.locator('[name="nameTh"]').fill("นิวสตาร์ อคาเดมี");
    await reg.locator('select[name="province"]').selectOption("ขอนแก่น");
    await reg.locator('[name="address"]').fill("สนามกีฬากลาง");
    await reg.locator('[name="name"]').fill("คุณนิว ผู้ดูแล");
    await reg.locator('[name="phone"]').fill("0870000001");
    await reg.locator('[name="email"]').fill("NewStar@Test.invalid");
    await reg.locator('[name="password"]').fill("newstar-pass");
    await reg.locator('[name="password2"]').fill("newstar-wrong");
    await reg.locator('[name="consent"]').check();
    check("สมัคร: รหัสผ่านยืนยันไม่ตรง → แจ้งเตือน", (await submit(reg, "สมัครบัญชี")).includes("ไม่ตรงกัน"));
    await reg.locator('[name="password2"]').fill("newstar-pass");
    await reg.getByRole("button", { name: "สมัครบัญชี" }).click();
    await ac.waitForURL(/\/academies\/portal$/, { timeout: 60_000 });
    const newStar = await one(`select a.id, m.status, u.role from academies a join academy_members m on m.academy_id=a.id join system_users u on u.user_id=m.user_id where a.name_en='New Star Academy'`);
    check("สมัครอคาเดมีใหม่: บัญชี ACADEMY + อนุมัติทันที + อีเมลตัวเล็ก", newStar?.status === "APPROVED" && newStar?.role === "ACADEMY" && !!(await one(`select 1 from system_users where email='newstar@test.invalid'`)));
    const nsId = newStar.id;

    // หน้าต่างแนะนำครั้งแรก: ไม่มีปุ่มปิด · Esc ไม่ปิด · ย้อนกลับ/ถัดไป · หน้าสุดท้าย "รับทราบ" แล้วไม่ขึ้นอีก
    const welcome = ac.getByRole("dialog");
    await welcome.waitFor({ timeout: 30_000 });
    check(
      "สมัครใหม่ → ขึ้นหน้าต่างแนะนำ บอกว่ายังไม่ได้สมัครใบอนุญาต (ไม่มีปุ่มปิด)",
      (await welcome.innerText()).includes("ยังไม่ได้สมัครใบอนุญาต") && (await welcome.getByRole("button", { name: /ปิด/ }).count()) === 0,
    );
    await ac.keyboard.press("Escape");
    check("กด Esc ไม่ปิดหน้าต่างแนะนำ", await welcome.isVisible());
    await welcome.getByRole("button", { name: "ถัดไป" }).click();
    check("หน้า 2: ใบอนุญาตคืออะไร", (await welcome.innerText()).includes("ใบอนุญาตอคาเดมีคืออะไร"));
    await welcome.getByRole("button", { name: "ย้อนกลับ" }).click();
    check("ย้อนกลับได้", (await welcome.innerText()).includes("ยินดีต้อนรับ"));
    let pages = 2;
    while ((await welcome.getByRole("button", { name: "ถัดไป", exact: true }).count()) > 0 && pages < 12) {
      await welcome.getByRole("button", { name: "ถัดไป", exact: true }).click();
      pages++;
    }
    check("หน้าสุดท้าย: มีปุ่มรับทราบ (คำแนะนำหลายหน้า)", pages >= 6 && (await welcome.getByRole("button", { name: "รับทราบ" }).count()) === 1, `${pages} หน้า`);
    await welcome.getByRole("button", { name: "รับทราบ" }).click();
    await ac.reload({ waitUntil: "networkidle" });
    check("รับทราบแล้ว → ไม่ขึ้นอีก", (await ac.getByRole("dialog").count()) === 0);
    await ac.getByRole("button", { name: "คำแนะนำ" }).click();
    check("ปุ่มคำแนะนำ → เปิดอ่านอีกครั้งได้ (มีปุ่มปิด)", (await ac.getByRole("dialog").count()) === 1 && (await ac.getByRole("button", { name: "ปิดคำแนะนำ" }).count()) === 1);
    await ac.getByRole("button", { name: "ปิดคำแนะนำ" }).click();
    check("ปิดคำแนะนำได้", (await ac.getByRole("dialog").count()) === 0);
    const acToken = await cookieOf(ac);

    // บัญชีอคาเดมีเข้าระบบหลักไม่ได้
    for (const url of ["/dashboard", "/coaches", `/coaches/${coachA}`, "/academies/manage"]) {
      const res = await fetchAs(url, acToken);
      const loc = res.headers.get("location") ?? "";
      check(`บัญชีอคาเดมีเข้า ${url} ไม่ได้`, res.status >= 300 && res.status < 400 && !loc.includes(url === "/academies/manage" ? "/academies/manage" : url), `${res.status} → ${loc}`);
    }
    const pubBefore = await (await fetchAs("/academies", null)).text();
    check("ยังไม่มีใบอนุญาต → ไม่ขึ้นทำเนียบสาธารณะ", !pubBefore.includes("New Star Academy"));

    // ===== 3) พอร์ทัล: ข้อมูล / บุคลากร / ทีม / ผู้เล่น =====
    await ac.goto(`${BASE}/academies/portal/profile`, { waitUntil: "networkidle" });
    check("ยังไม่มีโลโก้ → ช่องโลโก้บังคับกรอก", await ac.locator('input[name="logo"]').evaluate((el) => el.required));
    await sql(`update academies set logo_url=$2 where id=$1`, [nsId, "/changsuek/crest.webp"]);
    await ac.reload({ waitUntil: "networkidle" });
    const profile = formWith(ac, "บันทึกข้อมูล");
    await profile.locator('[name="website"]').fill("https://newstar.example");
    await profile.locator('[name="parentClub"]').fill("Khon Kaen FC");
    check("แก้ไขข้อมูลอคาเดมี", (await submit(profile, "บันทึกข้อมูล")).includes("บันทึกแล้ว") && (await one(`select parent_club from academies where id=$1`, [nsId])).parent_club === "Khon Kaen FC");

    await ac.goto(`${BASE}/academies/portal/staff`, { waitUntil: "networkidle" });
    const ADD = "บันทึกรายชื่อ";
    const openAdd = async (label) => {
      const box = ac.locator("details", { has: ac.locator("summary", { hasText: label }) }).last();
      if (!(await box.evaluate((d) => d.open))) await box.locator("summary").first().click();
      return box.locator("form");
    };
    let staffForm = await openAdd("เพิ่มส่วนบริหาร");
    await staffForm.locator('select[name="role"]').selectOption("HEAD");
    await staffForm.locator('[name="coachRef"]').fill("AFC-E2E-1");
    const s1 = await submit(staffForm, ADD);
    const head = await one(`select name, coach_id from academy_staff where academy_id=$1 and role='HEAD'`, [nsId]);
    check("เพิ่มหัวหน้าอคาเดมีด้วย AFC ID → ผูกผู้ฝึกสอน + ใช้ชื่อจากฐานข้อมูล", head?.coach_id === coachA && head?.name.includes("สมชาย"), `${s1} ${JSON.stringify(head)}`);
    staffForm = await openAdd("เพิ่มผู้ฝึกสอน");
    await staffForm.locator('select[name="role"]').selectOption("COACH");
    await staffForm.locator('[name="coachRef"]').fill("cert-b-77");
    await staffForm.locator('[name="ageGroups"][value="12"]').check();
    await submit(staffForm, ADD);
    check("บันทึกรุ่นอายุที่ผู้ฝึกสอนดูแล", (await one(`select age_groups from academy_staff where academy_id=$1 and role='COACH'`, [nsId]))?.age_groups === "12");
    check("เพิ่มผู้ฝึกสอนด้วยเลขที่ใบอนุญาต (ไม่สนตัวพิมพ์)", (await one(`select coach_id from academy_staff where academy_id=$1 and role='COACH'`, [nsId]))?.coach_id === coachB);
    await staffForm.locator('select[name="role"]').selectOption("COACH");
    await staffForm.locator('[name="coachRef"]').fill("NOT-A-COACH");
    check("AFC ID ที่ไม่มีในระบบ → แจ้งว่าไม่พบ + บอกให้แนบใบเซอร์", /ไม่พบผู้ฝึกสอน.*ใบเซอร์/.test(await submit(staffForm, ADD)));
    await staffForm.locator('[name="name"]').fill("โค้ชมีใบเซอร์");
    await staffForm.locator('select[name="licence"]').selectOption("G");
    await staffForm.locator('[name="certificate"]').setInputFiles({ name: "ใบเซอร์.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n% cert\n") });
    const s3 = await submit(staffForm, ADD);
    const claimed = await one(`select s.coach_id, s.certificate_no, count(d.id)::int docs from academy_staff s left join academy_documents d on d.staff_id=s.id where s.academy_id=$1 and s.name='โค้ชมีใบเซอร์' group by s.id`, [nsId]);
    check("ไม่พบในฐานข้อมูลแต่แนบใบเซอร์ → เพิ่มได้ รอสมาคมฯ ตรวจ", claimed?.certificate_no === "NOT-A-COACH" && claimed?.docs === 1 && claimed?.coach_id === null, `${s3} ${JSON.stringify(claimed)}`);
    await staffForm.locator('select[name="role"]').selectOption("ASSISTANT");
    await staffForm.locator('[name="coachRef"]').fill("INTRO.4791/2024");
    const s4 = await submit(staffForm, ADD);
    check("เลขใบเซอร์ INTRO.4791/2024 → จับคู่กับ Intro.4791 ในฐานข้อมูล", (await one(`select coach_id from academy_staff where academy_id=$1 and role='ASSISTANT'`, [nsId]))?.coach_id === coachC, s4);
    await ac.reload({ waitUntil: "networkidle" });
    check("หน้าบุคลากรแสดงใบอนุญาตที่ยืนยันแล้ว", (await ac.getByText("AFC A").count()) > 0 && (await ac.getByText("AFC B").count()) > 0);

    await ac.goto(`${BASE}/academies/portal/teams`, { waitUntil: "networkidle" });
    const teamForm = formWith(ac, "เพิ่มทีม");
    await teamForm.locator('select[name="ageGroup"]').selectOption("12");
    await submit(teamForm, "เพิ่มทีม");
    const teamId = (await one(`select id from academy_teams where academy_id=$1`, [nsId]))?.id;
    check("เพิ่มทีม U12 (ชื่อทีมตั้งอัตโนมัติ)", !!teamId && (await one(`select name from academy_teams where id=$1`, [teamId])).name === "U12");
    // ลบทีมได้จากหน้ารวมทีม โดยไม่กระทบทีมอื่น
    const spare = (await one(`insert into academy_teams (academy_id, name, age_group, gender, updated_at) values ($1, 'U8 ทดสอบลบ', 8, 'GIRLS', now()) returning id`, [nsId])).id;
    await ac.goto(`${BASE}/academies/portal/teams`, { waitUntil: "networkidle" });
    await ac.getByRole("button", { name: "ลบทีม U8 ทดสอบลบ" }).click();
    await ac.getByRole("button", { name: "ลบทีม U8 ทดสอบลบ" }).waitFor({ state: "detached" });
    check("ลบทีมจากหน้ารวมทีมได้ ทีมอื่นยังอยู่", !(await one(`select 1 from academy_teams where id=$1`, [spare])) && !!(await one(`select 1 from academy_teams where id=$1`, [teamId])));
    await ac.goto(`${BASE}/academies/portal/teams/${teamId}`, { waitUntil: "networkidle" });
    check("ก่อนยืนยันความยินยอม: ยังไม่มีฟอร์มกรอกผู้เล่น", (await ac.getByRole("button", { name: "เพิ่มผู้เล่น" }).count()) === 0);
    const consent = formWith(ac, "ยืนยัน");
    await consent.locator('[name="consent"]').check();
    await submit(consent, "ยืนยัน");
    check("ยืนยันความยินยอม PDPA (บันทึกผู้ยืนยัน)", (await one(`select player_consent_by from academies where id=$1`, [nsId])).player_consent_by === "newstar@test.invalid");
    await ac.reload({ waitUntil: "networkidle" });
    const playerForm = formWith(ac, "เพิ่มผู้เล่น");
    await playerForm.locator('[name="firstName"]').fill("เด็กชายเอ");
    await playerForm.locator('[name="lastName"]').fill("ทดสอบ");
    await playerForm.locator('select[name="position"]').selectOption("GK");
    await playerForm.locator('[name="birthDate"]').fill(day(ctx.thaiMidnight(10)));
    check("วันเกิดในอนาคต → แจ้งเตือน", (await submit(playerForm, "เพิ่มผู้เล่น")).includes("อนาคต"));
    await playerForm.locator('[name="birthDate"]').fill("2014-05-01");
    await playerForm.locator('[name="shirtNo"]').fill("1");
    check("เพิ่มผู้เล่น", (await submit(playerForm, "เพิ่มผู้เล่น")).includes("เพิ่มผู้เล่นแล้ว"));
    // ผู้เล่นที่เหลือให้ครบเกณฑ์ U12 (12 คน · ผู้รักษาประตู 2)
    for (let i = 2; i <= 12; i++) {
      await sql(`insert into academy_players (team_id, first_name, last_name, position, shirt_no, updated_at) values ($1,$2,'ทดสอบ',$3,$4, now())`, [teamId, `ผู้เล่น${i}`, i === 2 ? "GK" : "MF", i]);
    }
    await ac.goto(`${BASE}/academies/portal`, { waitUntil: "networkidle" });
    const readiness = ac.locator("section", { hasText: "ความพร้อมตามเกณฑ์" });
    check("ภาพรวม: เกณฑ์อัตโนมัติผ่านระดับ Bronze ครบ 3 ข้อ (เกณฑ์ 2025)", (await readiness.locator("tbody tr").evaluateAll((rows) => rows.filter((r) => r.querySelectorAll("td")[1]?.querySelector('[aria-label="ผ่าน"]')).length)) === 3);

    // ===== 4) ใบสมัคร + แนบเอกสาร =====
    await ac.goto(`${BASE}/academies/portal/applications`, { waitUntil: "networkidle" });
    await ac.locator('input[name="level"][value="BRONZE"]').check({ force: true });
    await ac.getByRole("button", { name: "เริ่มใบสมัคร" }).click();
    await ac.waitForURL(/\/academies\/portal\/applications\/\d+$/, { timeout: 60_000 });
    const appId = Number(new URL(ac.url()).pathname.split("/").pop());
    const evidence = await sql(`select id, criterion from academy_evidence where application_id=$1 order by id`, [appId]);
    check("เริ่มใบสมัคร Bronze (ขอใหม่) พร้อมรายการเกณฑ์", evidence.length > 10 && (await one(`select kind from academy_applications where id=$1`, [appId])).kind === "NEW", `${evidence.length} ข้อ`);
    const appUrl = `${BASE}/academies/portal/applications/${appId}`;
    const topicUrl = (code) => `${appUrl}/topic/${code.split(".").slice(0, 2).join(".")}`;
    check("หน้ารวมใบสมัคร: แยกหมวดใหญ่ + ไทล์หัวข้อ + เปอร์เซ็นต์", (await ac.locator("main").innerText()).includes("หมวดที่ 1") && (await ac.getByRole("link", { name: /การบริหาร/ }).count()) >= 1 && (await ac.locator("main").innerText()).includes("%"));
    await ac.goto(topicUrl("1.1.3"), { waitUntil: "networkidle" });
    check("ข้อที่ระบบตรวจได้แสดงผลตรวจอัตโนมัติ", (await ac.locator('[id="c-1.1.3"]').innerText()).includes("ระบบตรวจจากข้อมูลบุคลากร"));
    await ac.goto(appUrl, { waitUntil: "networkidle" });
    // เลือกเหรียญ: ระดับที่ยื่นอยู่ → หน้ากรอก + บอกว่ากรอกถึงไหน · ระดับอื่น → ดูข้อที่ต้องกรอก
    const snap = async (name) => {
      await ac.setViewportSize({ width: 1536, height: 695 });
      await ac.screenshot({ path: path.join(ctx.artifactsDir, `academy-${name}.png`), fullPage: true });
    };
    await ac.goto(`${BASE}/academies/portal`, { waitUntil: "networkidle" });
    const medals = ac.getByRole("navigation", { name: "เลือกระดับใบอนุญาต" });
    check("ภาพรวม: เหรียญ Bronze บอกความคืบหน้าและเปิดหน้ากรอก", /กรอกแล้ว \d+\/\d+ ข้อ/.test(await medals.innerText()) && (await medals.getByRole("link", { name: /Bronze/ }).getAttribute("href")) === `/academies/portal/applications/${appId}`, await medals.innerText());
    await snap("levels-overview");
    await medals.getByRole("link", { name: /Gold/ }).click();
    await ac.waitForURL(/applications\/level\/gold$/);
    await ac.getByRole("heading", { name: /ข้อที่ต้องกรอก ระดับ Gold/ }).waitFor();
    const goldText = await ac.locator("main").innerText();
    check("เหรียญ Gold → เห็นข้อที่ต้องกรอก + บอกว่าใบ Bronze ที่เริ่มไว้ยังอยู่", goldText.includes("ปรัชญาในการทำอคาเดมี") && goldText.includes("ใบสมัคร Bronze ที่เริ่มไว้ยังอยู่ครบ"));
    await snap("level-gold");
    // เปลี่ยนใจ: เริ่มระดับอื่นเพิ่มได้ ใบเดิมยังอยู่ · กดระดับที่เริ่มแล้วซ้ำ = เปิดใบเดิม ไม่สร้างใหม่
    const apps = () => sql(`select id, level, status from academy_applications where academy_id=$1 order by id`, [nsId]);
    const staleGold = await ac.context().newPage();
    await staleGold.goto(`${BASE}/academies/portal/applications/level/gold`, { waitUntil: "networkidle" });
    await ac.getByRole("button", { name: /เริ่มใบสมัคร Gold/ }).click();
    await ac.waitForURL(/\/academies\/portal\/applications\/\d+$/, { timeout: 60_000 });
    const goldAppId = Number(new URL(ac.url()).pathname.split("/").pop());
    await staleGold.getByRole("button", { name: /เริ่มใบสมัคร Gold/ }).click();
    await staleGold.waitForURL(new RegExp(`/applications/${goldAppId}$`), { timeout: 60_000 });
    await staleGold.close();
    check("เริ่ม Gold เพิ่มได้ ใบ Bronze ยังอยู่ และไม่มีใบซ้ำ", (await apps()).map((a) => `${a.id}:${a.level}:${a.status}`).join() === `${appId}:BRONZE:DRAFT,${goldAppId}:GOLD:DRAFT`, JSON.stringify(await apps()));
    await ac.goto(`${BASE}/academies/portal/applications`, { waitUntil: "networkidle" });
    check("หน้าใบสมัคร: เหลือให้เริ่มเฉพาะ Silver + เปิดต่อได้ทั้งสองใบ", (await ac.locator('input[name="level"]').evaluateAll((x) => x.map((e) => e.value).join())) === "SILVER" && (await medals.locator(`a[href$="/applications/${appId}"], a[href$="/applications/${goldAppId}"]`).count()) === 2);
    await snap("applications-several");
    await ac.goto(topicUrl("1.1.2"), { waitUntil: "networkidle" });
    const boxes = await Promise.all(["title", "firstName", "lastName"].map((k) => ac.locator(`[id="c-1.1.2"] [name="f_${k}"]`).boundingBox()));
    check("ข้อ 1.1.2: คำนำหน้า ชื่อ นามสกุล อยู่บรรทัดเดียวกัน ช่องคำนำหน้าแคบสุด", boxes.every((b) => Math.abs(b.y - boxes[0].y) < 3) && boxes[0].width < boxes[2].width && boxes[0].width < boxes[1].width, JSON.stringify(boxes));
    await snap("owner-name");
    await ac.goto(`${BASE}/academies/portal/teams`, { waitUntil: "networkidle" });
    await snap("teams");
    await ac.goto(appUrl, { waitUntil: "networkidle" });
    const AUTO = ["1.1.3", "1.3.1", "1.6.1", "1.6.2"];
    const manual = evidence.filter((e) => !AUTO.includes(e.criterion));
    const sendBtn = ac.getByRole("button", { name: "ส่งใบสมัคร" });
    check("ยังกรอกไม่ครบ → ปุ่มส่งใช้ไม่ได้ + บอกว่าต้องครบ 100%", (await sendBtn.isDisabled()) && (await ac.locator("main").innerText()).includes("ต้องกรอกให้ครบ 100%"));
    // เปิดปุ่มเองแล้วกดส่ง → ฝั่งเซิร์ฟเวอร์ก็ไม่รับ
    await sendBtn.evaluate((b) => (b.disabled = false));
    const sendBar = ac.locator("section", { has: sendBtn });
    const notReady = await submit(sendBar.locator("form").last(), "ส่งใบสมัคร");
    check("ส่งทั้งที่ยังไม่ครบ → เซิร์ฟเวอร์ไม่รับ + บอกข้อที่ขาด", notReady.includes("ต้องกรอกให้ครบทุกข้อ") && notReady.includes("1.1.1"), notReady);

    // ข้อแบบกรอกข้อมูล (1.1.1): ช่องเฉพาะของข้อ · ตรวจช่วงตัวเลข · บันทึกบางส่วนได้แต่ยังไม่นับว่าครบ
    await ac.goto(topicUrl("1.1.1"), { waitUntil: "networkidle" });
    const basic = ac.locator('[id="c-1.1.1"]');
    const basicForm = basic.locator("form").last();
    check(
      "ข้อแบบกรอกข้อมูล: ป้ายรูปแบบ + ช่องเฉพาะของข้อ (ไม่มีช่องแนบไฟล์)",
      (await basic.innerText()).includes("กรอกข้อมูล") && (await basic.locator('[name="f_founded"]').count()) === 1 && (await basic.locator('select[name="f_legal"]').count()) === 1 && (await basic.locator('input[type="file"]').count()) === 0,
    );
    await basic.locator('[name="f_founded"]').fill("1990");
    check("ปีนอกช่วง → ช่องไม่ผ่านการตรวจ", !(await basic.locator('[name="f_founded"]').evaluate((el) => el.checkValidity())));
    await basic.locator('[name="f_founded"]').fill("2555");
    check("บันทึกบางส่วนได้", (await submit(basicForm, "บันทึกข้อ 1.1.1")).includes("บันทึกแล้ว"));
    check("ยังไม่ครบ → บอกช่องที่ขาด", (await basic.innerText()).includes("ยังขาด") && (await basic.innerText()).includes("สถานะของอคาเดมี"));
    await basic.locator('select[name="f_legal"]').selectOption({ index: 1 });
    await basic.locator('[name="f_venue"]').fill("สนามกีฬากลางจังหวัด");
    await basic.locator('[name="f_summary"]').fill("อคาเดมีเยาวชน รุ่น U10–U14");
    await submit(basicForm, "บันทึกข้อ 1.1.1");
    const saved = JSON.parse((await one(`select note from academy_evidence where application_id=$1 and criterion='1.1.1'`, [appId])).note);
    check("บันทึกคำตอบตามช่อง (ตัวเลข / ตัวเลือก / ข้อความ)", saved.a.founded === "2555" && saved.a.venue === "สนามกีฬากลางจังหวัด" && !!saved.a.legal, JSON.stringify(saved));
    check("กรอกครบ → ป้ายครบแล้ว", (await basic.innerText()).includes("ครบแล้ว"));

    // ข้อแบบแนบไฟล์ (1.4.1 งบประมาณ): ต้องมีไฟล์ · ชนิดไฟล์ที่ไม่รองรับ → แจ้งเตือน
    const first = evidence.find((e) => e.criterion === "1.4.1");
    await ac.goto(topicUrl(first.criterion), { waitUntil: "networkidle" });
    const budget = ac.locator(`[id="c-${first.criterion}"]`);
    const firstForm = budget.locator("form").last();
    check("ข้อแบบแนบไฟล์: บอกเอกสารที่ต้องแนบ", (await budget.innerText()).includes("ต้องแนบ") && (await budget.innerText()).includes("แนบไฟล์"));
    await firstForm.locator('[name="note"]').fill("มีแผนงบประมาณประจำปี");
    check("ไม่แนบไฟล์ → ยังไม่ครบ", (await submit(firstForm, `บันทึกข้อ ${first.criterion}`)).includes("บันทึกแล้ว") && (await budget.innerText()).includes("ยังขาด: ไฟล์แนบ"));
    await firstForm.locator('input[type="file"]').setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("x") });
    check("ไฟล์ชนิดที่ไม่รองรับ → แจ้งเตือน", (await submit(firstForm, `บันทึกข้อ ${first.criterion}`)).includes("รองรับไฟล์"));
    await firstForm.locator('input[type="file"]').setInputFiles({ name: "งบประมาณ 2569.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n% e2e budget\n") });
    check("แนบเอกสาร PDF", (await submit(firstForm, `บันทึกข้อ ${first.criterion}`)).includes("บันทึกแล้ว"));
    const doc = await one(`select id, file_key from academy_documents where evidence_id=$1`, [first.id]);
    check("บันทึกเอกสารพร้อมคำอธิบาย", !!doc && (await one(`select note from academy_evidence where id=$1`, [first.id])).note === "มีแผนงบประมาณประจำปี");

    // ข้อที่เหลือ: กรอกผ่านหน้าจอทุกหัวข้อ (ทุกชนิดช่อง + แนบไฟล์) จนครบ 100%
    const pdf = { name: "หลักฐาน.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n% e2e\n") };
    const saveFails = [];
    const shot = async (name, full = true) => {
      await ac.setViewportSize({ width: 1536, height: 695 });
      await ac.evaluate(() => window.scrollTo(0, 0));
      await ac.screenshot({ path: path.join(ctx.artifactsDir, `academy-${name}.png`), fullPage: full });
    };
    // รายการหลายแถว: กรอกทุกช่องที่ยังว่างของทุกแถว
    const fillRows = async (form) => {
      const cells = form.locator("[data-row] [data-col]");
      for (let k = 0; k < (await cells.count()); k++) {
        const cell = cells.nth(k);
        if ((await cell.innerText()).includes("ไม่บังคับ")) continue;
        if (await cell.locator("select").count()) await cell.locator("select").selectOption({ index: 1 });
        else if (await cell.locator('input[type="file"]').count()) {
          await cell.locator('input[type="file"]').setInputFiles(pdf);
          await cell.locator("a").waitFor({ timeout: 30_000 });
        } else if (await cell.locator("button[aria-pressed]").count()) {
          await cell.locator("button[aria-pressed]").nth(0).click();
          await cell.locator("button[aria-pressed]").nth(2).click();
        } else if (await cell.locator('input[type="date"]').count()) await cell.locator("input").fill("2026-01-15");
        else if (!(await cell.locator("input").inputValue())) await cell.locator("input").fill((await cell.locator('input[type="number"]').count()) ? "90" : "ทดสอบ");
      }
    };
    for (const code of [...new Set(manual.map((e) => e.criterion.split(".").slice(0, 2).join(".")))]) {
      await ac.goto(topicUrl(code), { waitUntil: "networkidle" });
      const arts = ac.locator('article[id^="c-"]');
      for (let i = 0; i < (await arts.count()); i++) {
        const art = arts.nth(i);
        const cid = (await art.getAttribute("id")).slice(2);
        if (AUTO.includes(cid) || (await art.innerText()).includes("ครบแล้ว")) continue;
        const form = art.locator("form").last();
        await form.evaluate((f) => {
          const groups = new Set();
          for (const el of f.querySelectorAll('[name^="f_"]')) {
            if (el.type === "checkbox" || el.type === "radio") {
              if (!groups.has(el.name)) {
                el.checked = true;
                groups.add(el.name);
              }
            } else if (el.tagName === "SELECT") el.selectedIndex = 1;
            else if (el.type === "number") el.value = Number(el.min) > 0 ? el.min : "1";
            else if (el.type === "email") el.value = "contact@test.invalid";
            else if (el.type === "date") el.value = "2026-01-15";
            else if (el.type !== "hidden") el.value = "ทดสอบ";
          }
        });
        if (cid === "1.5.1") await form.getByRole("button", { name: "เพิ่มสนาม" }).click();
        if (cid === "2.8.1") {
          const row = form.locator("[data-row]").first();
          await row.locator('[data-col="name"] input').fill("คนอื่น");
          await row.locator('[data-col="tid"] input').fill("tid-90001");
          await row.locator('[data-col="level"] select').selectOption({ index: 1 });
          check("Talent ID ชื่อไม่ตรง → ไม่รับ", (await submit(form, "บันทึกข้อ 2.8.1")).includes("ไม่พบ Talent ID"));
          await row.locator('[data-col="name"] input').fill("ก้องภพ ดาวรุ่ง");
        } else await fillRows(form);
        if (await form.locator('input[name="files"]').count()) await form.locator('input[name="files"]').setInputFiles(pdf);
        const r = await submit(form, `บันทึกข้อ ${cid}`);
        if (!r.includes("บันทึกแล้ว")) saveFails.push(`${cid}: ${r}`);
      }
      if (["1.1", "1.2", "1.5", "2.6", "2.7", "3.1"].includes(code)) await shot(`topic-${code}`);
    }
    check("กรอกทุกข้อผ่านหน้าจอได้ (ทุกชนิดช่อง)", saveFails.length === 0, saveFails.join(" | "));
    await ac.goto(appUrl, { waitUntil: "networkidle" });
    await shot("application");
    const noteOf = async (code) => JSON.parse((await one(`select note from academy_evidence where application_id=$1 and criterion=$2`, [appId, code])).note).a;
    check("เพิ่มสนาม → บันทึกแยก 2 สนาม", (await noteOf("1.5.1")).pitches?.length === 2);
    const helpers = (await noteOf("1.2.1")).people;
    const card = helpers?.[0]?.idCard;
    check("รูปบัตรประชาชนแนบอยู่ในแถว · คนนอกเปิดไม่ได้", !!card?.id && (await fetchAs(`/academies/docs/${card.id}`, acToken)).status === 200 && (await fetchAs(`/academies/docs/${card.id}`, null)).status === 404);
    await ac.goto(`${BASE}/academies/portal`, { waitUntil: "networkidle" });
    await shot("overview");
    await ac.goto(`${BASE}/academies/portal/staff`, { waitUntil: "networkidle" });
    await shot("staff");
    await openAdd("เพิ่มผู้ฝึกสอน");
    await shot("staff-form");
    await ac.setViewportSize({ width: 390, height: 844 });
    await ac.goto(appUrl, { waitUntil: "networkidle" });
    await ac.screenshot({ path: path.join(ctx.artifactsDir, "academy-application-mobile.png") });
    check("มือถือ: ไม่ล้นจอ", await ac.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await ac.setViewportSize({ width: 1280, height: 900 });
    await ac.goto(appUrl, { waitUntil: "networkidle" });
    check("กรอกครบทุกข้อ → 100% + ปุ่มส่งใช้ได้", (await ac.locator("main").innerText()).includes("100%") && !(await ac.getByRole("button", { name: "ส่งใบสมัคร" }).isDisabled()));

    // ===== ใบระดับอื่น: ข้อมูลเดิมจากใบ Bronze มาให้ แก้/ลบได้ + ช่องใหม่ตามฟีดแบ็ก =====
    const goldTopic = (code) => `${BASE}/academies/portal/applications/${goldAppId}/topic/${code}`;
    const goldArt = (code) => ac.locator(`[id="c-${code}"]`);
    const goldNote = async (code) => JSON.parse((await one(`select note from academy_evidence where application_id=$1 and criterion=$2`, [goldAppId, code])).note).a;
    await ac.goto(goldTopic("1.1"), { waitUntil: "networkidle" });
    check(
      "ใบใหม่: ขึ้นข้อมูลเดิม (ปีที่ก่อตั้ง สถานะ สถานที่ฝึก) + บอกให้ตรวจแล้วบันทึก",
      (await goldArt("1.1.1").locator('[name="f_founded"]').inputValue()) === "2555" &&
        !!(await goldArt("1.1.1").locator('[name="f_legal"]').inputValue()) &&
        (await goldArt("1.1.1").locator('[name="f_venue"]').inputValue()) === "สนามกีฬากลางจังหวัด" &&
        (await goldArt("1.1.1").innerText()).includes("นำข้อมูลเดิม") &&
        !(await goldArt("1.1.1").innerText()).includes("ยังขาด"),
    );
    await shot("gold-1.1");
    await goldArt("1.1.1").locator('[name="f_venue"]').fill("");
    await goldArt("1.1.1").locator('[name="f_founded"]').fill("2560");
    await submit(goldArt("1.1.1").locator("form").last(), "บันทึกข้อ 1.1.1");
    await ac.reload({ waitUntil: "networkidle" });
    check("แก้และลบข้อมูลเดิมได้ (ค่าที่ลบไม่กลับมา · ใบเดิมไม่เปลี่ยน)", (await goldArt("1.1.1").locator('[name="f_venue"]').inputValue()) === "" && (await goldNote("1.1.1")).founded === "2560" && (await noteOf("1.1.1")).founded === "2555");
    check("1.1.4 แนบไฟล์แทนการกรอกได้", (await goldArt("1.1.4").locator('input[type="file"]').count()) === 1);
    await ac.goto(goldTopic("1.2"), { waitUntil: "networkidle" });
    check("1.2.3 ไม่มีช่องคำอธิบาย", (await goldArt("1.2.3").locator("textarea").count()) === 0 && (await goldArt("1.2.3").locator('input[type="file"]').count()) === 1);
    check("รูปบัตรประชาชนของใบเดิมไม่ถูกนำมาใช้ซ้ำ", (await goldArt("1.2.1").locator('a[href^="/academies/docs/"]').count()) === 0);
    await ac.goto(goldTopic("2.1"), { waitUntil: "networkidle" });
    check("2.1.1 แบ่งเป็น 3 ช่วงอายุ", (await goldArt("2.1.1").locator('[name="f_ages"]').count()) === 3 && (await goldArt("2.1.1").innerText()).includes("Grassroots"));
    await ac.goto(goldTopic("2.6"), { waitUntil: "networkidle" });
    for (const v of ["1RM", "RPE"]) await goldArt("2.6.2").locator(`input[value^="${v}"]`).check();
    await goldArt("2.6.2").locator('input[name="files"]').setInputFiles(pdf);
    await submit(goldArt("2.6.2").locator("form").last(), "บันทึกข้อ 2.6.2");
    check("2.6.2 เลือกแบบทดสอบได้หลายข้อ + แนบตัวอย่าง → ครบ", (await goldNote("2.6.2")).tests.length === 2 && (await goldArt("2.6.2").innerText()).includes("ครบแล้ว"));
    const fit = goldArt("2.6.3");
    await fit.locator('[name="f_freq"]').selectOption({ index: 1 });
    await fit.locator('[data-col="name"] input').fill("Yo-Yo test");
    await fit.locator('[data-col="age"] select').selectOption("U13");
    await submit(fit.locator("form").last(), "บันทึกข้อ 2.6.3");
    check("2.6.3 รายการทดสอบ + รุ่นอายุที่เริ่มใช้ · ยังต้องแนบตัวอย่างผล", JSON.stringify((await goldNote("2.6.3")).testList) === '[{"name":"Yo-Yo test","age":"U13"}]' && (await fit.innerText()).includes("ยังขาด: ไฟล์แนบ"));
    await fit.locator('input[name="files"]').setInputFiles(pdf);
    await submit(fit.locator("form").last(), "บันทึกข้อ 2.6.3");
    await shot("gold-2.6");
    check("2.6.3 แนบตัวอย่างผลแล้ว → ครบ", (await fit.innerText()).includes("ครบแล้ว"));
    await ac.goto(goldTopic("1.3"), { waitUntil: "networkidle" });
    const dev = await goldArt("1.3.3").innerText();
    check("1.3.4 มีคำอธิบาย", (await goldArt("1.3.4").innerText()).includes("ศึกษาดูงานหรือฝึกงาน"));
    await ac.goto(goldTopic("2.4"), { waitUntil: "networkidle" });
    const play = goldArt("2.4.3");
    await play.locator('[name="f_everyone"][value="ใช่"]').check();
    await play.locator('[name="f_share"]').fill("50");
    await play.locator('[name="f_guide"]').fill("หมุนเวียนผู้เล่นทุกเกม");
    await submit(play.locator("form").last(), "บันทึกข้อ 2.4.3");
    const share = await goldNote("2.4.3");
    check("2.4.3 ทุกคนได้ลงเล่น + เปอร์เซ็นต์เวลาลงเล่น → ครบ", share.everyone === "ใช่" && share.share === "50" && (await play.innerText()).includes("ครบแล้ว"));
    await shot("gold-2.4");
    check("1.3.3 ชื่อหัวข้อใหม่ + คำอธิบาย", dev.includes("เส้นทางในอาชีพ") && dev.includes("การพัฒนาศักยภาพของเจ้าหน้าที่") && !dev.includes("กิจกรรมการพัฒนา"));
    await ac.goto(goldTopic("1.5"), { waitUntil: "networkidle" });
    check("1.5.3 / 1.5.4 แนบรูปได้", (await goldArt("1.5.3").locator('input[name="files"]').count()) === 1 && (await goldArt("1.5.4").locator('input[name="files"]').count()) === 1);
    await ac.goto(goldTopic("2.7"), { waitUntil: "networkidle" });
    const order = await goldArt("2.7.1").locator('[name^="f_"]').evaluateAll((els) => els.map((e) => e.name).join());
    check("2.7.1 ประเมินผู้เล่นก่อน แล้วนโยบายปล่อยตัว · 2.7.2 แนบตัวอย่างได้", order === "f_playerFreq,f_playerMethod,f_policy,f_approver,f_approverRole" && (await goldArt("2.7.2").locator('input[type="file"]').count()) === 1, order);
    await shot("gold-2.7");
    await ac.goto(goldTopic("3.1"), { waitUntil: "networkidle" });
    const med = goldArt("3.1.3");
    await med.locator('[name="f_support"]').first().check();
    await med.locator('[name="f_hospital"]').fill("โรงพยาบาลศูนย์");
    await med.locator('[name="f_distance"]').fill("2.5");
    await submit(med.locator("form").last(), "บันทึกข้อ 3.1.3");
    check("3.1.3 กรอกระยะทางไปโรงพยาบาล (ทศนิยมได้)", (await goldNote("3.1.3")).distance === "2.5");
    const inj = goldArt("3.1.4");
    const injFile = inj.locator('input[name="files"]');
    const hiddenFirst = !(await injFile.isVisible());
    await inj.getByText("มี FIFA 11+", { exact: true }).click();
    await submit(inj.locator("form").last(), "บันทึกข้อ 3.1.4");
    check("3.1.4 เลือก FIFA 11+ → ครบโดยไม่ต้องแนบไฟล์", hiddenFirst && !(await injFile.isVisible()) && (await inj.innerText()).includes("ครบแล้ว"));
    await inj.getByText("มี ของอคาเดมี", { exact: true }).click();
    const shown = await injFile.isVisible();
    await submit(inj.locator("form").last(), "บันทึกข้อ 3.1.4");
    check("3.1.4 เลือกของอคาเดมี → ช่องแนบเอกสารขึ้นและบังคับ", shown && (await inj.innerText()).includes("ยังขาด: ไฟล์แนบ"));
    await shot("gold-3.1");
    await ac.goto(goldTopic("3.2"), { waitUntil: "networkidle" });
    const psy = goldArt("3.2.1");
    const psyName = psy.locator('[name="f_psychologistName"]');
    await psy.locator('[name="f_topicsOther"]').fill("การหายใจ");
    const nameHidden = !(await psyName.isVisible());
    await psy.locator('[name="f_psychologist"][value="มี"]').check();
    await submit(psy.locator("form").last(), "บันทึกข้อ 3.2.1");
    check("3.2.1 มีนักจิตวิทยา → ต้องระบุชื่อ", nameHidden && (await psyName.isVisible()) && /ยังขาด:.*ชื่อนักจิตวิทยาด้านกีฬา/.test(await psy.innerText()));
    await psyName.fill("ทดสอบ ใจดี");
    await submit(psy.locator("form").last(), "บันทึกข้อ 3.2.1");
    const named = await goldNote("3.2.1");
    await shot("gold-3.2");
    await psy.locator('[name="f_psychologist"][value="ไม่มี"]').check();
    await submit(psy.locator("form").last(), "บันทึกข้อ 3.2.1");
    const none = await goldNote("3.2.1");
    check("3.2.1 ช่องทักษะอื่น ๆ + ชื่อ · เลือกไม่มี → ไม่เก็บชื่อ", named.topicsOther === "การหายใจ" && named.psychologistName === "ทดสอบ ใจดี" && none.psychologist === "ไม่มี" && !none.psychologistName);
    check("3.2.1 เลือกหัวข้อด้านจิตใจ 9 ข้อ", (await goldArt("3.2.1").locator('[name="f_topics"]').count()) === 9);
    await ac.goto(goldTopic("3.5"), { waitUntil: "networkidle" });
    const act = goldArt("3.5.3");
    await act.locator('[data-col="name"] input').fill("Grassroots Day");
    await act.locator('[data-col="date"] input').fill("2026-05-15");
    await submit(act.locator("form").last(), "บันทึกข้อ 3.5.3");
    check("3.5.3 กิจกรรม + วันที่ เป็นรายการ", JSON.stringify((await goldNote("3.5.3")).activities) === '[{"name":"Grassroots Day","date":"2026-05-15"}]' && (await act.innerText()).includes("ครบแล้ว"));
    await ac.goto(goldTopic("3.6"), { waitUntil: "networkidle" });
    check("3.6.2 มีคำอธิบายใต้หัวข้อ", (await goldArt("3.6.2").innerText()).includes("จรรยาบรรณในการทำงาน"));
    await shot("gold-3.6");

    // คนเดียวกันหลายหน้าที่ นับเป็น 1 คน (เกณฑ์ Silver ต้องมีผู้ฝึกสอน 2 คน)
    const dupId = (await one(`insert into academies (name_en, name_th, updated_at) values ('Duplicate Staff Academy','ซ้ำ', now()) returning id`)).id;
    await sql(`insert into academy_staff (academy_id, name, role, licence, coach_id, updated_at) values ($1,'นายสมชาย ใจดี','HEAD','A',$2,now()), ($1,'สมชาย  ใจดี','COACH','A',$2,now()), ($1,'สมชาย ใจดี','ADMIN','G',null,now())`, [dupId, coachA]);
    const dupApp = (await one(`insert into academy_applications (academy_id, kind, level, status, submitted_at, updated_at) values ($1,'NEW','SILVER','SUBMITTED',now(),now()) returning id`, [dupId])).id;
    await sql(`insert into academy_evidence (application_id, criterion, updated_at) values ($1,'1.3.1',now()), ($1,'1.1.3',now())`, [dupApp]);
    const dupPage = await ctx.page(await ctx.login("ADMIN"));
    await dupPage.goto(`${BASE}/academies/manage/applications/${dupApp}?topic=all`, { waitUntil: "networkidle", timeout: 240_000 });
    const dupText = await dupPage.locator("main").innerText();
    check("ชื่อซ้ำ 3 หน้าที่ → นับ 1 คน และข้อ 1.3.1 ยังไม่ครบ (1/2)", dupText.includes("บุคลากร (1 คน)") && dupText.includes("ขึ้นไป 1/2 คน"), dupText.match(/ขึ้นไป \d\/\d คน/g)?.join());
    await dupPage.setViewportSize({ width: 1536, height: 695 });
    await dupPage.screenshot({ path: path.join(ctx.artifactsDir, "academy-review-duplicate.png"), fullPage: true });
    await dupPage.close();
    await sql(`delete from academies where id=$1`, [dupId]);

    // สิทธิ์เปิดเอกสาร: เจ้าของ + แอดมินเท่านั้น
    const docRes = await fetchAs(`/academies/docs/${doc.id}`, acToken);
    check("อคาเดมีเจ้าของเปิดเอกสารได้", docRes.status === 200 && (await docRes.text()).includes("e2e budget"));
    check("ไม่ล็อกอิน → เปิดเอกสารไม่ได้ (404)", (await fetchAs(`/academies/docs/${doc.id}`, null)).status === 404);
    const coachToken = await ctx.login("COACH", { coachId: coachB });
    check("โค้ช → เปิดเอกสารอคาเดมีไม่ได้ (404)", (await fetchAs(`/academies/docs/${doc.id}`, coachToken)).status === 404);

    await ac.goto(appUrl, { waitUntil: "networkidle" });
    await ac.getByRole("button", { name: "ส่งใบสมัคร" }).click();
    check("ส่งใบสมัคร → รอตรวจ", await until(async () => (await one(`select status from academy_applications where id=$1`, [appId])).status === "SUBMITTED"));
    // ส่งได้ทีละใบ: ใบ Gold ส่งซ้อนไม่ได้ระหว่างสมาคมฯ ตรวจ Bronze แต่ยังกรอกต่อได้
    await ac.goto(`${BASE}/academies/portal/applications/${goldAppId}`, { waitUntil: "networkidle" });
    const goldSend = ac.getByRole("button", { name: "ส่งใบสมัคร" });
    await goldSend.evaluate((b) => (b.disabled = false));
    const second = await submit(ac.locator("section", { has: goldSend }).locator("form").last(), "ส่งใบสมัคร");
    check("ส่งซ้อนระหว่างรอตรวจไม่ได้ + ใบ Gold ยังเป็นฉบับร่าง", second.includes("กำลังตรวจใบสมัคร Bronze") && (await one(`select status from academy_applications where id=$1`, [goldAppId])).status === "DRAFT", second);
    await ac.goto(appUrl, { waitUntil: "networkidle" });
    check("ระหว่างรอตรวจแก้ไขไม่ได้", (await ac.locator("textarea").count()) === 0);

    // ===== 5) ขอสิทธิ์ดูแลอคาเดมีที่มีในทะเบียน → รออนุมัติ =====
    const claim = await ctx.page(null);
    await claim.goto(`${BASE}/academies/register`, { waitUntil: "networkidle" });
    await claim.getByRole("radio", { name: /มีในทะเบียนแล้ว/ }).click();
    const claimForm = formWith(claim, "สมัครบัญชี");
    await claimForm.getByPlaceholder("พิมพ์ชื่ออคาเดมีอย่างน้อย 2 ตัวอักษร").fill("existing gold");
    await claimForm.getByRole("button", { name: /Existing Gold Academy/ }).click();
    await claimForm.locator('[name="note"]').fill("เป็นผู้อำนวยการอคาเดมี");
    await claimForm.locator('[name="name"]').fill("คุณโกลด์");
    await claimForm.locator('[name="email"]').fill("gold-owner@test.invalid");
    await claimForm.locator('[name="password"]').fill("gold-pass-1");
    await claimForm.locator('[name="password2"]').fill("gold-pass-1");
    await claimForm.locator('[name="consent"]').check();
    await claimForm.getByRole("button", { name: "สมัครบัญชี" }).click();
    await claim.waitForURL(/\/academies\/portal$/, { timeout: 60_000 });
    check("ขอสิทธิ์ดูแล → หน้ารออนุมัติ", await claim.locator("main").getByText("รอสมาคมฯ อนุมัติ").first().waitFor({ timeout: 30_000 }).then(() => true, () => false));
    check("ขอสิทธิ์ดูแล: สถานะรออนุมัติ", (await one(`select status from academy_members where academy_id=$1`, [goldId]))?.status === "PENDING");
    await claim.goto(`${BASE}/academies/portal/staff`, { waitUntil: "networkidle" });
    check("รออนุมัติ → เข้าหน้าบุคลากรไม่ได้", new URL(claim.url()).pathname === "/academies/portal");
    const claimToken = await cookieOf(claim);
    check("อคาเดมีอื่น → เปิดเอกสารไม่ได้ (404)", (await fetchAs(`/academies/docs/${doc.id}`, claimToken)).status === 404);

    // ===== 6) แอดมิน: อนุมัติสิทธิ์ + สร้างบัญชีให้อคาเดมี =====
    const adminToken = await ctx.login("ADMIN");
    const ad = await ctx.page(adminToken);
    ad.on("dialog", (d) => d.accept());
    check("แอดมินเปิดเอกสารได้", (await fetchAs(`/academies/docs/${doc.id}`, adminToken)).status === 200);
    // คำขอสิทธิ์ดูแลอยู่ในคิวงานหน้าภาพรวม → กดไปแท็บ "บัญชีผู้ดูแล" ของอคาเดมีนั้น
    await ad.goto(`${BASE}/academies/manage`, { waitUntil: "networkidle", timeout: 240_000 });
    check("แท็บจัดการแสดงจำนวนงานรอ", /1\s*$/.test(await ad.getByRole("navigation", { name: "เมนูจัดการ" }).getByRole("link", { name: /ใบสมัคร/ }).innerText()));
    check("เมนูซ้ายไม่มีหน้าบัญชีอคาเดมีแยก", !(await ad.getByRole("navigation", { name: "เมนูจัดการ" }).innerText()).includes("บัญชีอคาเดมี"));
    await ad.locator("#queue li", { hasText: "gold-owner@test.invalid" }).getByRole("link", { name: "ตรวจคำขอ" }).click();
    await ad.waitForURL(new RegExp(`/academies/manage/${goldId}\\?tab=accounts`), { timeout: 60_000 }).catch(() => {});
    check("คิวงาน → แท็บบัญชีผู้ดูแลของอคาเดมีนั้น", ad.url().includes(`/academies/manage/${goldId}?tab=accounts`), ad.url());
    const pendingItem = ad.locator("li", { hasText: "gold-owner@test.invalid" });
    check("คำขอสิทธิ์แสดงข้อความถึงสมาคมฯ", (await pendingItem.innerText()).includes("เป็นผู้อำนวยการอคาเดมี"));
    await pendingItem.getByRole("button", { name: "อนุมัติสิทธิ์" }).click();
    check("อนุมัติสิทธิ์ดูแล", await until(async () => (await one(`select status from academy_members where academy_id=$1`, [goldId])).status === "APPROVED"));
    check("แจ้งเตือนอคาเดมีเมื่อได้รับสิทธิ์", !!(await one(`select 1 from academy_notices where academy_id=$1`, [goldId])));
    await claim.goto(`${BASE}/academies/portal/staff`, { waitUntil: "networkidle" });
    check("หลังอนุมัติ → เข้าพอร์ทัลได้", new URL(claim.url()).pathname === "/academies/portal/staff");

    // สร้างบัญชีจากแท็บบัญชีผู้ดูแลของอคาเดมี (ยังไม่มีบัญชี → ฟอร์มเปิดไว้ให้แล้ว)
    await ad.goto(`${BASE}/academies/manage/${bkkId}?tab=accounts`, { waitUntil: "networkidle" });
    const create = formWith(ad, "สร้างบัญชี");
    await create.locator('[name="name"]').fill("คุณบางกอก");
    await create.locator('[name="email"]').fill("bkk@test.invalid");
    await create.locator('[name="password"]').fill("bkk-pass-01");
    check("แอดมินสร้างบัญชีให้อคาเดมี", (await submit(create, "สร้างบัญชี")).includes("สร้างบัญชีแล้ว") && (await one(`select status from academy_members where academy_id=$1`, [bkkId]))?.status === "APPROVED");
    const bkkItem = ad.locator("li", { hasText: "bkk@test.invalid" });
    await bkkItem.locator("summary", { hasText: "ตั้งรหัสผ่านใหม่" }).click();
    const reset = bkkItem.locator("form", { has: ad.getByRole("button", { name: /บันทึกรหัสผ่าน/ }) });
    await reset.locator('[name="password"]').fill("bkk-pass-02");
    await submit(reset, ad.getByRole("button", { name: /บันทึกรหัสผ่าน/ }));
    // เข้าสู่ระบบด้วยรหัสใหม่ผ่านหน้าเข้าสู่ระบบอคาเดมี
    const bkk = await ctx.page(null);
    await bkk.goto(`${BASE}/academies/login`, { waitUntil: "networkidle" });
    await bkk.locator('[name="email"]').fill("bkk@test.invalid");
    await bkk.locator('[name="password"]').fill("bkk-pass-01");
    await bkk.getByRole("button", { name: "เข้าสู่ระบบ" }).click();
    await bkk.waitForURL(/error=1/, { timeout: 30_000 }).catch(() => {});
    check("รหัสเดิมใช้ไม่ได้หลังตั้งใหม่", bkk.url().includes("error=1"));
    await bkk.locator('[name="email"]').fill("bkk@test.invalid");
    await bkk.locator('[name="password"]').fill("bkk-pass-02");
    await bkk.getByRole("button", { name: "แสดงรหัสผ่าน" }).click();
    check("ปุ่มแสดงรหัสผ่าน", (await bkk.locator('[name="password"]').getAttribute("type")) === "text");
    await bkk.screenshot({ path: path.join(ctx.artifactsDir, "academy-login.png") });
    await bkk.getByRole("button", { name: "เข้าสู่ระบบ" }).click();
    await bkk.waitForURL(/\/academies\/portal$/, { timeout: 30_000 }).catch(() => {});
    // พอร์ทัลมีโครงหน้าตอนรอโหลด (loading.tsx) — ที่อยู่เปลี่ยนก่อน เนื้อหาตามมา รอชื่ออคาเดมีขึ้นก่อนตรวจ
    await bkk.locator("main").getByText(/BANGKOK BRONZE ACADEMY/i).first().waitFor({ timeout: 15_000 }).catch(() => {});
    check("เข้าสู่ระบบอคาเดมีด้วยรหัสใหม่ → พอร์ทัล", new URL(bkk.url()).pathname === "/academies/portal" && (await bkk.locator("main").innerText()).toUpperCase().includes("BANGKOK BRONZE ACADEMY"));

    // ลบบัญชีอคาเดมี (ผู้ดูแลระบบ) — อคาเดมียังอยู่ · บัญชีที่ลบเข้าพอร์ทัลไม่ได้
    const bkkToken = await cookieOf(bkk);
    await ad.goto(`${BASE}/academies/manage/${bkkId}?tab=accounts`, { waitUntil: "networkidle" });
    await ad.getByRole("button", { name: "ลบบัญชี bkk@test.invalid" }).click();
    check("ลบบัญชีอคาเดมี → ผู้ใช้หาย อคาเดมียังอยู่", (await until(async () => !(await one(`select 1 from system_users where email='bkk@test.invalid'`)))) && !!(await one(`select 1 from academies where id=$1`, [bkkId])));
    check("บัญชีที่ถูกลบเข้าพอร์ทัลไม่ได้", ((await fetchAs("/academies/portal", bkkToken)).headers.get("location") ?? "").includes("/academies/login"));

    // ===== 7) แอดมินตรวจใบสมัคร: ส่งกลับให้แก้ =====
    await ad.goto(`${BASE}/academies/manage/applications`, { waitUntil: "networkidle" });
    await ad.getByRole("link", { name: /New Star Academy/ }).click();
    await ad.waitForURL(new RegExp(`/academies/manage/applications/${appId}$`));
    // หน้าตรวจแสดงทีละหัวข้อ — ดูทุกข้อในหน้าเดียวเพื่อหาข้อที่ต้องการ
    await ad.goto(`${BASE}/academies/manage/applications/${appId}?topic=all`, { waitUntil: "networkidle" });
    check("หน้าตรวจ: เห็นเอกสาร + บุคลากรที่ยืนยันใบอนุญาต", (await ad.getByRole("link", { name: /งบประมาณ 2569\.pdf/ }).count()) === 1 && (await ad.locator("aside").filter({ hasText: "AFC A" }).count()) === 1);
    const basicReview = await ad.locator('[id="c-1.1.1"]').innerText();
    check("หน้าตรวจ: เห็นคำตอบรายช่องของข้อแบบกรอกข้อมูล", basicReview.includes("ปีที่ก่อตั้ง") && basicReview.includes("พ.ศ. 2555") && basicReview.includes("สนามกีฬากลางจังหวัด"), basicReview.slice(0, 300));
    const target = manual[1];
    const article = ad.locator(`[id="c-${target.criterion}"]`);
    await article.getByText("ต้องแก้ไข", { exact: true }).click();
    check("ทำเครื่องหมาย “ต้องแก้ไข” โดยไม่ใส่เหตุผล → แจ้งเตือน", (await submit(article.locator("form"), ad.getByRole("button", { name: `บันทึกผลข้อ ${target.criterion}` }))).includes("กรุณาระบุ"));
    await article.locator('[name="reviewNote"]').fill("ขอสำเนาสัญญาจ้างที่ลงนามแล้ว");
    await submit(article.locator("form"), ad.getByRole("button", { name: `บันทึกผลข้อ ${target.criterion}` }));
    check("บันทึกผลตรวจรายข้อ", (await one(`select status, reviewed_by from academy_evidence where id=$1`, [target.id])).status === "FIX");
    await ad.locator("summary", { hasText: "อนุมัติและออกใบอนุญาต" }).click();
    check("ยังมีข้อไม่ผ่าน → อนุมัติไม่ได้", (await submit(formWith(ad, "อนุมัติ"), "อนุมัติ")).includes("ยังมี"));
    await ad.locator("summary", { hasText: "ส่งกลับให้แก้ไข" }).click();
    const fix = formWith(ad, "ส่งกลับให้แก้ไข");
    await fix.locator('[name="note"]').fill("แก้ไข 1 ข้อแล้วส่งใหม่");
    await submit(fix, "ส่งกลับให้แก้ไข");
    check("ส่งกลับให้แก้ไข + แจ้งเตือนอคาเดมี", (await one(`select status from academy_applications where id=$1`, [appId])).status === "NEEDS_FIX" && !!(await one(`select 1 from academy_notices where academy_id=$1 and title like '%ต้องแก้ไข%'`, [nsId])));
    check("แจ้งเตือนบอกสิ่งที่ต้องแก้รายข้อ", (await one(`select body from academy_notices where academy_id=$1 and title like '%ต้องแก้ไข%'`, [nsId])).body.includes(`ข้อ ${target.criterion}: ขอสำเนาสัญญาจ้างที่ลงนามแล้ว`));
    await ad.reload({ waitUntil: "networkidle" });
    await ad.getByRole("button", { name: "ดึงกลับมาตรวจต่อ" }).click();
    check("ดึงใบสมัครที่ส่งกลับให้แก้ กลับมาตรวจต่อได้", await until(async () => (await one(`select status from academy_applications where id=$1`, [appId])).status === "SUBMITTED"));
    await sql(`update academy_applications set status='NEEDS_FIX' where id=$1`, [appId]);

    // ===== 8) อคาเดมีแก้แล้วส่งใหม่ =====
    await ac.goto(topicUrl(target.criterion), { waitUntil: "networkidle" });
    const fixArticle = ac.locator(`[id="c-${target.criterion}"]`);
    check("อคาเดมีเห็นความเห็นจากสมาคมฯ", (await fixArticle.innerText()).includes("ขอสำเนาสัญญาจ้างที่ลงนามแล้ว"));
    await fixArticle.locator('[name="f_purpose"]').fill("แก้ไขจุดประสงค์ตามที่สมาคมฯ แนะนำ");
    await submit(fixArticle.locator("form").last(), `บันทึกข้อ ${target.criterion}`);
    await ac.goto(appUrl, { waitUntil: "networkidle" });
    check("หน้ารวม: หัวข้อที่ต้องแก้แสดงป้ายต้องแก้ไข", (await ac.locator("main").innerText()).includes("ต้องแก้ไข"));
    await ac.getByRole("button", { name: "ส่งฉบับแก้ไข" }).click();
    check("ส่งฉบับแก้ไข → รอตรวจ + ข้อที่แก้กลับไปรอตรวจ", await until(async () => (await one(`select a.status, e.status ev from academy_applications a join academy_evidence e on e.application_id=a.id where e.id=$1`, [target.id]))?.ev === "PENDING"));

    // ===== 9) แอดมินผ่านทุกข้อ → อนุมัติ → ออกใบอนุญาต =====
    await ad.reload({ waitUntil: "networkidle" });
    await ad.getByRole("button", { name: /ผ่านทุกข้อที่ยังรอตรวจ/ }).click();
    check("ผ่านทุกข้อที่รอตรวจ", await until(async () => (await one(`select count(*)::int n from academy_evidence where application_id=$1 and status<>'PASS'`, [appId])).n === 0));
    await ad.reload({ waitUntil: "networkidle" });
    const approve = formWith(ad, "อนุมัติ");
    await approve.locator('[name="licenceNo"]').fill("FAT-B-0001");
    await approve.getByRole("button", { name: "อนุมัติ", exact: true }).click();
    check("อนุมัติ → ออกใบอนุญาต Bronze", await until(async () => (await one(`select level, status, licence_no from academy_licences where academy_id=$1`, [nsId]))?.licence_no === "FAT-B-0001"));
    check("ใบสมัครอนุมัติแล้ว + ผูกใบอนุญาต", !!(await one(`select 1 from academy_applications where id=$1 and status='APPROVED' and licence_id is not null`, [appId])));
    const dates = await one(`select to_char(approved_at + interval '7 hours', 'YYYY') y, to_char(expires_at + interval '7 hours', 'YYYY-MM-DD') e from academy_licences where academy_id=$1`, [nsId]);
    check("ไม่ใส่วันหมดอายุ → 31 ธ.ค. ของปีที่อนุมัติ", dates.e === `${dates.y}-12-31`, JSON.stringify(dates));
    const certId = (await one(`select id from academy_licences where academy_id=$1`, [nsId])).id;
    const cert = async (p) => {
      const r = await p.request.get(`${BASE}/academies/certificate/${certId}`);
      return { status: r.status(), pdf: (await r.body()).subarray(0, 5).toString() === "%PDF-" };
    };
    await sql(`update academy_licences set licence_no='FAT-B-2026-0001' where id=$1`, [certId]);
    fs.writeFileSync(path.join(ctx.artifactsDir, "academy-certificate-number.pdf"), await (await ac.request.get(`${BASE}/academies/certificate/${certId}`)).body());
    const [certOwner, certAdmin, certPublic] = [await cert(ac), await cert(ad), await cert(pub)];
    check("ใบประกาศ PDF: อคาเดมีเจ้าของและแอดมินเปิดได้", certOwner.pdf && certAdmin.pdf, JSON.stringify([certOwner, certAdmin]));
    check("ใบประกาศ PDF: คนทั่วไปได้ 404", certPublic.status === 404, certPublic.status);
    await ac.goto(`${BASE}/academies/portal`, { waitUntil: "networkidle" });
    check("พอร์ทัลมีปุ่มใบประกาศ", (await ac.locator(`a[href="/academies/certificate/${certId}"]`).count()) === 1);
    await ac.screenshot({ path: path.join(ctx.artifactsDir, "academy-certificate-button.png") });
    // ใบเดิมในทะเบียน: ไม่มีวันที่อนุมัติก็ออกใบได้ (ไม่พิมพ์วันนั้น)
    const orig = await one(`select approved_at::text a, expires_at::text e from academy_licences where id=$1`, [certId]);
    await sql(`update academy_licences set approved_at=null, expires_at='2027-12-30 17:00:00' where id=$1`, [certId]);
    const old = await ac.request.get(`${BASE}/academies/certificate/${certId}`);
    fs.writeFileSync(path.join(ctx.artifactsDir, "academy-certificate-no-approval.pdf"), await old.body());
    check("ใบเดิมไม่มีวันที่อนุมัติ → ออกใบประกาศได้", old.status() === 200);
    await ac.reload({ waitUntil: "networkidle" });
    check("พอร์ทัลบอกว่าต้องส่งใบสมัครก่อนวันหมดอายุ หรือมีใบสมัครค้างอยู่", /31 ธ\.ค\. 2570/.test(await ac.locator("main").innerText()));
    await sql(`update academy_licences set approved_at=$2::timestamp, expires_at=$3::timestamp where id=$1`, [certId, orig.a, orig.e]);
    await sql(`update academy_licences set status='REVOKED' where id=$1`, [certId]);
    check("ใบอนุญาตถูกระงับ → เปิดใบประกาศไม่ได้", (await cert(ac)).status === 404);
    await sql(`update academy_licences set status='ACTIVE' where id=$1`, [certId]);
    check("แจ้งเตือนอคาเดมี: ได้รับใบอนุญาต", !!(await one(`select 1 from academy_notices where academy_id=$1 and title like '%ยินดีด้วย%'`, [nsId])));
    await pub.goto(`${BASE}/academies?province=${encodeURIComponent("ขอนแก่น")}#directory`, { waitUntil: "networkidle" });
    check("อนุมัติแล้วขึ้นทำเนียบสาธารณะ", (await pub.locator("#directory").innerText()).includes("New Star Academy"));
    check("แผนที่นับขอนแก่นแล้ว", (await pub.locator('svg path[aria-label^="ขอนแก่น"]').count()) === 1);

    // ===== 10) อคาเดมีเห็นผล + แจ้งเตือน =====
    await ac.goto(`${BASE}/academies/portal`, { waitUntil: "networkidle" });
    const dash = await ac.locator("main").innerText();
    check("พอร์ทัล: แสดงใบอนุญาต Bronze + แจ้งเตือนล่าสุด", dash.includes("Bronze") && dash.includes("ยินดีด้วย"));
    await ac.screenshot({ path: path.join(ctx.artifactsDir, "academy-portal.png"), fullPage: true });
    await ac.goto(`${BASE}/academies/portal/notices`, { waitUntil: "networkidle" });
    check("เปิดหน้าการแจ้งเตือน → อ่านแล้ว", await until(async () => (await one(`select count(*)::int n from academy_notices where academy_id=$1 and read_at is null`, [nsId])).n === 0));

    // ===== 11) หลังบ้าน: ข้อมูลพอร์ทัลในหน้าอคาเดมี + ห้ามลบอคาเดมีที่มีข้อมูลพอร์ทัล =====
    const tabText = async (tab) => {
      await ad.goto(`${BASE}/academies/manage/${nsId}?tab=${tab}`, { waitUntil: "networkidle" });
      return ad.locator("main").innerText();
    };
    check("แท็บบัญชีผู้ดูแล", (await tabText("accounts")).includes("newstar@test.invalid"));
    check("แท็บใบสมัคร", (await tabText("applications")).includes("อนุมัติแล้ว"));
    check("แท็บใบอนุญาต: ใบจากการอนุมัติ", (await tabText("licences")).includes("FAT-B-2026-0001"));
    const people = await tabText("people");
    check("แท็บบุคลากรและทีม", people.includes("สมชาย") && people.includes("U12"));
    await ad.locator("summary", { hasText: "U12" }).click();
    check("แอดมินเห็นรายชื่อผู้เล่น", (await ad.getByText("เด็กชายเอ ทดสอบ").count()) === 1);
    await ad.goto(`${BASE}/academies/manage/${nsId}?tab=info&delete=1`, { waitUntil: "networkidle" });
    const delRes = await submit(ad.locator("form", { has: ad.getByRole("button", { name: "ลบอคาเดมี" }) }), ad.getByRole("button", { name: "ลบอคาเดมี" }));
    check("ลบอคาเดมีที่มีข้อมูลพอร์ทัล: ต้องพิมพ์ชื่อยืนยันก่อน", delRes.includes("พิมพ์ชื่ออคาเดมี") && !!(await one(`select 1 from academies where id=$1`, [nsId])));
    await ad.goto(`${BASE}/academies/manage/applications/${appId}`, { waitUntil: "networkidle" });
    await ad.screenshot({ path: path.join(ctx.artifactsDir, "academy-review.png"), fullPage: true });

    // ===== 12) ออกจากระบบ + มือถือ =====
    await ac.getByRole("button", { name: /ออกจากระบบ/ }).click().catch(async () => {
      await ac.goto(`${BASE}/academies/portal`);
      await ac.getByRole("button", { name: /ออกจากระบบ/ }).click();
    });
    await ac.waitForURL(/\/academies$/, { timeout: 30_000 }).catch(() => {});
    const after = await fetchAs("/academies/portal", acToken);
    check("ออกจากระบบ → session ใช้ไม่ได้", (after.headers.get("location") ?? "").includes("/academies/login"), `${after.status} ${after.headers.get("location")}`);

    const mobile = await ctx.page(null, { width: 390, height: 844 });
    await mobile.goto(`${BASE}/academies`, { waitUntil: "networkidle" });
    const overflow = await mobile.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check("มือถือ: หน้าแผนที่ไม่ล้นแนวนอน", overflow <= 0, `${overflow}px`);
    await mobile.screenshot({ path: path.join(ctx.artifactsDir, "academies-map-mobile.png"), fullPage: true });
    const mPortal = await ctx.page(claimToken, { width: 390, height: 844 });
    await mPortal.goto(`${BASE}/academies/portal`, { waitUntil: "networkidle" });
    const mOverflow = await mPortal.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check("มือถือ: พอร์ทัลไม่ล้นแนวนอน", mOverflow <= 0, `${mOverflow}px`);
    await pub.goto(`${BASE}/academies`, { waitUntil: "networkidle" });
    await pub.screenshot({ path: path.join(ctx.artifactsDir, "academies-map.png") });

    // ===== 13) ลบอคาเดมีที่มีข้อมูลพอร์ทัล (พิมพ์ชื่อยืนยัน) → ลบบัญชี ใบสมัคร เอกสาร ทีม ผู้เล่น ไปด้วย =====
    const docCount = async () => (await one(`select count(*)::int n from academy_documents where academy_id=$1`, [nsId])).n;
    check("ก่อนลบ: มีเอกสารของอคาเดมี", (await docCount()) > 0);
    await ad.goto(`${BASE}/academies/manage/${nsId}?tab=info&delete=1`, { waitUntil: "networkidle" });
    await ad.locator('[name="confirmName"]').fill("New Star Academy");
    await ad.getByRole("button", { name: "ลบอคาเดมี" }).click();
    await ad.waitForURL(/\/academies\/manage\/academies$/, { timeout: 30_000 }).catch(() => {});
    check("ลบอคาเดมีที่มีข้อมูลพอร์ทัล (ผู้ดูแลระบบ)", !(await one(`select 1 from academies where id=$1`, [nsId])));
    check("ลบแล้ว: บัญชีผู้ดูแล ใบสมัคร ทีม ผู้เล่น เอกสาร หายหมด", !(await one(`select 1 from system_users where email='newstar@test.invalid'`)) && !(await one(`select 1 from academy_applications where academy_id=$1`, [nsId])) && !(await one(`select 1 from academy_players where team_id=$1`, [teamId])) && (await docCount()) === 0);
    check("ลบแล้ว: บันทึกไม่เก็บข้อมูลผู้เล่น", !JSON.stringify((await one(`select details from audit_logs where action='ACADEMY_DELETE' order by id desc limit 1`)).details).includes("เด็กชายเอ"));

    const errors = await sql("select count(*)::int n from error_logs where source='SERVER'");
    check("ไม่มี error ฝั่งเซิร์ฟเวอร์", errors[0].n === 0, JSON.stringify(await sql("select path, message from error_logs limit 3")));
  },
};
