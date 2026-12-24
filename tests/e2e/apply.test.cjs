// สมัครอบรม: สร้างบัญชี → กรอกข้อมูลส่วนตัวตามใบสมัครให้ครบ → เลือกขนาดเสื้อ/กางเกงแล้วส่ง · ข้อมูลไม่ครบสมัครไม่ได้ (ตรวจที่เซิร์ฟเวอร์)
const path = require("path");

// เลขบัตรประชาชนที่ผ่านสูตรตรวจหลักสุดท้าย
const thaiId = (d12) => d12 + ((11 - ([...d12].reduce((s, d, i) => s + Number(d) * (13 - i), 0) % 11)) % 10);

module.exports = {
  name: "สมัครอบรม: สร้างบัญชี · ข้อมูลส่วนตัวครบ · ขนาดชุด",
  async run(ctx) {
    const { check, BASE, sql, login } = ctx;
    const one = async (q, a) => (await sql(q, a))[0];
    const shot = (p, name) => p.screenshot({ path: path.join(ctx.artifactsDir, `apply-${name}.png`), fullPage: true });
    const noOverflow = async (p, name) => check(`${name}: ไม่ล้นจอ`, (await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0);

    let g = await one(`select id from courses where license_type='G' limit 1`);
    g ??= await one(`insert into courses (title, license_type) values ('G Diploma','G') returning id`);
    const sid = (await one(`insert into course_sessions (course_id, name, status, start_date, end_date, venue, capacity) values ($1,'รุ่นสมัครใหม่','OPEN',now()+interval '30 days',now()+interval '33 days','สนามทดสอบ',30) returning id`, [g.id])).id;
    const url = `${BASE}/apply/${sid}`;
    const applied = async (coachId) => (await one(`select count(*)::int n from applications where coach_id=$1`, [coachId])).n;

    // ---------- 1 สร้างบัญชี ----------
    const idNumber = thaiId("110055501234");
    const p = await ctx.page(null, { width: 390, height: 844 });
    await p.goto(url, { waitUntil: "networkidle" });
    check("หน้าสมัครของคนไม่มีบัญชี: ไม่ถามขนาดเสื้อและข้อมูลอื่นก่อน", (await p.locator('[name="shirtSize"], [name="gender"], [name="photo"]').count()) === 0);
    await shot(p, "1-account");
    await p.locator('[name="nameTh"]').fill("ใหม่");
    await p.locator('[name="surnameTh"]').fill("สมัครเรียน");
    await p.locator('[name="idNumber"]').fill(idNumber);
    await p.getByLabel("วันที่", { exact: true }).selectOption("5");
    await p.getByLabel("เดือน", { exact: true }).selectOption("3");
    await p.getByLabel("ปี พ.ศ.", { exact: true }).selectOption("1995");
    await p.locator('[name="telNo"]').fill("0812345678");
    await p.locator('[name="email"]').fill("newcoach@test.invalid");
    await p.locator('[name="password"]').fill("Password-123");
    await p.getByRole("button", { name: "สร้างบัญชีและกรอกข้อมูลต่อ" }).click();
    await p.waitForURL(/\/me\/settings\?apply=\d+/);
    const c = await one(`select id, to_char(dob,'YYYY-MM-DD') dob from coaches where id_number=$1`, [idNumber]);
    check("สร้างบัญชีแล้วไปหน้าข้อมูลส่วนตัว", !!c && c.dob === "1995-03-05", JSON.stringify(c));
    check("สร้างบัญชียังไม่ใช่การสมัคร", (await applied(c.id)) === 0);
    check("มีเลขบัตรและวันเกิดแล้ว ไม่ให้แก้เอง", (await p.locator('[name="idNumber"], [name="dob"]').count()) === 0);

    // ---------- ข้อมูลไม่ครบ ----------
    await p.goto(url, { waitUntil: "networkidle" });
    const gate = await p.locator("main").innerText();
    check("ข้อมูลไม่ครบ: ไม่มีปุ่มส่งใบสมัคร และบอกว่าขาดอะไร", (await p.getByRole("button", { name: "ส่งใบสมัคร" }).count()) === 0 && ["ศาสนา", "โรคประจำตัว", "ผู้ติดต่อกรณีฉุกเฉิน"].every((x) => gate.includes(x)));
    await noOverflow(p, "หน้าสมัคร (ข้อมูลไม่ครบ)");
    await shot(p, "2-incomplete");

    // ---------- 2 กรอกข้อมูลส่วนตัว ----------
    await p.getByRole("link", { name: "กรอกข้อมูลส่วนตัว" }).click();
    await p.waitForURL(/\/me\/settings/);
    const fill = async (o) => { for (const [k, v] of Object.entries(o)) await p.locator(`[name="${k}"]`).fill(v); };
    const save = () => p.getByRole("button", { name: "บันทึกข้อมูลส่วนตัว" }).click();
    await fill({ nameEn: "Mai", familyNameEn: "Samakrian", race: "ไทย" });
    await save();
    await p.waitForURL(/saved=profile/);
    check("บันทึกบางส่วนได้ และยังอยู่ในขั้นตอนสมัคร", p.url().includes(`apply=${sid}`) && (await one(`select name_en from coaches where id=$1`, [c.id])).name_en === "MAI");
    await p.locator('[name="gender"]').selectOption({ index: 1 });
    await p.locator('[name="religion"]').selectOption("พุทธ");
    await p.locator('[name="educationLevel"]').selectOption("BACHELOR");
    await fill({ educationField: "วิทยาศาสตร์การกีฬา", occupation: "ครู", currentClub: "โรงเรียนทดสอบ", houseNo: "88/12", moo: "4", medicalNotes: "ไม่มี", emergencyName: "แม่ สมัครเรียน", emergencyRelation: "มารดา", emergencyTel: "0899999999" });
    const pickIn = (l) => p.locator("label").filter({ has: p.getByText(`${l} *`, { exact: true }) }).locator("select");
    await pickIn("จังหวัด").selectOption({ index: 1 });
    for (const label of ["อำเภอ / เขต", "ตำบล / แขวง"]) {
      await p.waitForFunction((l) => [...document.querySelectorAll("label")].find((x) => x.innerText.startsWith(l))?.querySelectorAll("option").length > 1, label);
      await pickIn(label).selectOption({ index: 1 });
    }
    for (const [skill, level] of [["พูด", "พอใช้"], ["อ่าน", "ดี"], ["เขียน", "ปรับปรุง"]]) await p.getByRole("radiogroup", { name: `ภาษาอังกฤษ: ${skill}` }).getByRole("radio", { name: level, exact: true }).check();
    await noOverflow(p, "หน้าข้อมูลส่วนตัว (มือถือ)");
    await shot(p, "3-profile");
    // รูปถ่ายเป็นช่องสุดท้ายที่ขาด (ใส่ในฐานข้อมูลตรงๆ ไม่อัปโหลดขึ้นที่เก็บไฟล์จริง)
    await save();
    await p.getByText("ยังขาดอีก 1 เรื่อง").or(p.getByText("กรอกข้อมูลอีก 1 เรื่อง")).waitFor();
    const row = await one(`select religion, medical_notes, education_level, english_speaking, english_reading, english_writing, house_no, emergency_tel, subdistrict_code from coaches where id=$1`, [c.id]);
    check("ข้อมูลตามใบสมัครถูกบันทึกครบ", row.religion === "พุทธ" && row.medical_notes === "ไม่มี" && row.education_level === "BACHELOR" && `${row.english_speaking},${row.english_reading},${row.english_writing}` === "INTERMEDIATE,FLUENT,BEGINNER" && row.house_no === "88/12" && !!row.subdistrict_code, JSON.stringify(row));
    await sql(`update coaches set photo_url='/changsuek/coaches/anthony-hudson.webp' where id=$1`, [c.id]);
    await save();
    await p.waitForURL(/\/apply\/\d+\?ready=1/);
    check("ข้อมูลครบแล้วพากลับมาหน้าสมัคร", await p.getByRole("button", { name: "ส่งใบสมัคร" }).isVisible());

    // ---------- ตรวจที่เซิร์ฟเวอร์ ----------
    const pick = async (group, size) => p.getByRole("group", { name: group }).getByRole("radio", { name: size, exact: true }).check();
    await p.waitForLoadState("networkidle");
    await pick("ขนาดเสื้อ", "L");
    await pick("ขนาดกางเกง", "XL");
    await shot(p, "4-sizes");
    await noOverflow(p, "หน้าเลือกขนาดชุด (มือถือ)");
    await sql(`update coaches set religion=null where id=$1`, [c.id]); // หน้าเปิดค้างไว้ตอนครบ แต่ข้อมูลหายไปก่อนส่ง
    await p.getByRole("button", { name: "ส่งใบสมัคร" }).click();
    await p.getByText("กรอกข้อมูลส่วนตัวให้ครบก่อนสมัคร").waitFor();
    check("ข้อมูลไม่ครบ: เซิร์ฟเวอร์ไม่รับใบสมัคร", (await applied(c.id)) === 0);
    await sql(`update coaches set religion='พุทธ' where id=$1`, [c.id]);
    await p.goto(url, { waitUntil: "networkidle" });
    await p.evaluate(() => document.querySelectorAll('input[type="radio"]').forEach((x) => (x.required = false)));
    await p.getByRole("button", { name: "ส่งใบสมัคร" }).click();
    await p.getByText("กรุณาเลือกขนาดเสื้อและกางเกง").waitFor();
    check("ไม่เลือกขนาด: เซิร์ฟเวอร์ไม่รับใบสมัคร", (await applied(c.id)) === 0);

    // ---------- 3 ส่งใบสมัคร ----------
    await pick("ขนาดเสื้อ", "L");
    await pick("ขนาดกางเกง", "XL");
    await p.getByRole("button", { name: "ส่งใบสมัคร" }).click();
    await p.waitForURL(/\/me\/courses\?applied=1/);
    const app = await one(`select id, status, shirt_size, pants_size from applications where coach_id=$1 and course_session_id=$2`, [c.id, sid]);
    check("ส่งใบสมัครพร้อมขนาดชุดได้", app?.status === "PENDING" && app.shirt_size === "L" && app.pants_size === "XL", JSON.stringify(app));

    // ---------- โค้ชเดิมที่ยังไม่มีเลขบัตร/วันเกิด: กรอกเองได้ครั้งเดียว ----------
    const old = (await one(`insert into coaches (name_th, surname_th, tel_no, updated_at) values ('เก่า','ไม่มีเลขบัตร','0800000000',now()) returning id`)).id;
    const o = await ctx.page(await login("COACH", { coachId: old }), { width: 1440, height: 900 });
    await o.goto(`${BASE}/me/settings`, { waitUntil: "networkidle" });
    await o.locator('[name="idNumber"]').fill(idNumber);
    await o.getByRole("button", { name: "บันทึกข้อมูลส่วนตัว" }).click();
    await o.getByText("เลขนี้มีประวัติอยู่ในระบบแล้ว").waitFor();
    check("เลขบัตรซ้ำกับคนอื่น: ไม่บันทึก", (await one(`select id_number from coaches where id=$1`, [old])).id_number === null);
    await o.locator('[name="idNumber"]').fill(thaiId("110055509999"));
    await o.getByRole("button", { name: "บันทึกข้อมูลส่วนตัว" }).click();
    await o.waitForURL(/saved=profile/);
    check("กรอกเลขบัตรที่ยังว่างได้เอง แล้วช่องหายไป", (await one(`select id_number from coaches where id=$1`, [old])).id_number === thaiId("110055509999") && (await o.locator('[name="idNumber"]').count()) === 0);
    await o.goto(`${BASE}/me/settings`, { waitUntil: "networkidle" });
    await noOverflow(o, "หน้าข้อมูลส่วนตัว (จอคอม)");
    await shot(o, "profile-pc");

    // ---------- เข้าสู่ระบบแล้วกลับมาหน้าสมัคร ----------
    const guest = await ctx.page(null, { width: 1440, height: 900 });
    await guest.goto(url, { waitUntil: "networkidle" });
    await shot(guest, "account-pc");
    await guest.getByRole("main").getByRole("link", { name: "เข้าสู่ระบบ", exact: true }).click();
    await guest.waitForURL(/coach-center\/login\?next=/);
    await guest.locator('[name="email"]').fill("newcoach@test.invalid");
    await guest.locator('[name="password"]').fill("Password-123");
    await guest.locator('[name="password"]').press("Enter");
    await guest.waitForURL(new RegExp(`/apply/${sid}$`));
    const back = await guest.getByText("คุณสมัครรุ่นนี้แล้ว").waitFor({ timeout: 15_000 }).then(() => true, () => false);
    await shot(guest, "after-login");
    check("เข้าสู่ระบบแล้วกลับมาหน้าสมัคร", back);
    const evil = await ctx.page(null);
    await evil.goto(`${BASE}/coach-center/login?next=https://evil.example/apply/1`, { waitUntil: "networkidle" });
    check("ลิงก์ next ออกนอกเว็บถูกตัดทิ้ง", (await evil.locator('[name="next"]').count()) === 0);

    // ---------- สมัครบัญชีอย่างเดียว (/register) ไม่ต้องมีรุ่นอบรม ----------
    const register = async (v) => {
      const r = await ctx.page(null, { width: 1440, height: 900 });
      await r.goto(`${BASE}/register`, { waitUntil: "networkidle" });
      for (const [k, x] of Object.entries({ nameTh: "คนใหม่", surnameTh: "ไม่เคยอบรม", telNo: "0811112222", password: "Password-123", ...v })) await r.locator(`[name="${k}"]`).fill(x);
      await r.getByLabel("วันที่", { exact: true }).selectOption("5");
      await r.getByLabel("เดือน", { exact: true }).selectOption("3");
      await r.getByLabel("ปี พ.ศ.", { exact: true }).selectOption("1995");
      await r.getByRole("button", { name: "สมัครบัญชี" }).click();
      await r.waitForURL(/\/me(\?|$)|\/register\?error=/);
      return r;
    };
    const freshId = thaiId("110055507777");
    const fresh = await register({ idNumber: freshId, email: "fresh@test.invalid" });
    const made = await one(`select c.id, c.name_th, u.role::text from coaches c join system_users u on u.coach_id=c.id where c.id_number=$1`, [freshId]);
    check("คนไม่เคยอบรมสมัครบัญชีได้เลย", fresh.url().endsWith("/me?welcome=1") && made?.name_th === "คนใหม่" && made.role === "COACH", `${fresh.url()} ${JSON.stringify(made)}`);
    check("หน้าแรกบอกว่าสมัครบัญชีแล้ว", await fresh.getByText("สมัครบัญชีเรียบร้อยแล้ว").isVisible());
    await shot(fresh, "register-new");
    const again = await register({ idNumber: freshId, email: "fresh2@test.invalid" });
    check("เลขบัตรที่มีบัญชีแล้วสมัครซ้ำไม่ได้", again.url().includes("error=") && (await again.getByText("เลขบัตรประชาชนนี้มีบัญชีอยู่แล้ว").isVisible()) && (await one(`select count(*)::int n from coaches where id_number=$1`, [freshId])).n === 1);
    const pastId = thaiId("110055508888");
    const past = (await one(`insert into coaches (name_th, surname_th, name_en, id_number, tel_no, dob, updated_at) values ('เคย','อบรม','KOEI',$1,'081-111-2222','1995-03-05',now()) returning id`, [pastId])).id;
    const wrong = await register({ idNumber: pastId, telNo: "0899990000", email: "past@test.invalid" });
    check("ประวัติเดิม: เบอร์ไม่ตรงผูกบัญชีไม่ได้", wrong.url().includes("error=") && !(await one(`select 1 as x from system_users where coach_id=$1`, [past])));
    const linked = await register({ idNumber: pastId, email: "past@test.invalid" });
    const kept = await one(`select c.name_th, c.name_en, u.email from coaches c join system_users u on u.coach_id=c.id where c.id=$1`, [past]);
    check("ประวัติเดิม: ผูกบัญชีได้ ชื่อเดิมไม่หาย", linked.url().endsWith("/me") && kept?.name_th === "เคย" && kept.name_en === "KOEI", JSON.stringify(kept));

    // ---------- หลังบ้าน ----------
    const ad = await ctx.page(await login("ADMIN"), { width: 1440, height: 900 });
    await sql(`update applications set status='APPROVED' where id=$1`, [app.id]);
    await ad.goto(`${BASE}/course-sessions/${sid}?tab=applicants`, { waitUntil: "networkidle" });
    const board = await ad.locator("main").innerText();
    check("แอดมินเห็นขนาดชุดรายคน และยอดรวมที่ต้องเตรียม", board.includes("เสื้อ L · กางเกง XL") && board.includes("L 1 ตัว") && board.includes("XL 1 ตัว"));
    await shot(ad, "admin-applicants");
    await ad.goto(`${BASE}/coaches/${c.id}`, { waitUntil: "networkidle" });
    const detail = await ad.locator("main").innerText();
    check("แอดมินเห็นข้อมูลตามใบสมัคร", ["88/12", "แม่ สมัครเรียน", "โรงเรียนทดสอบ", "พูด พอใช้"].every((x) => detail.includes(x)));
    await shot(ad, "admin-coach");
    await ad.goto(`${BASE}/coaches/${c.id}/edit`, { waitUntil: "networkidle" });
    await ad.locator('[name="medicalNotes"]').fill("แพ้อาหารทะเล");
    await ad.getByRole("button", { name: "บันทึกการแก้ไข" }).click();
    await ad.waitForURL((u) => u.pathname === `/coaches/${c.id}`);
    const after = await one(`select medical_notes, emergency_name, english_reading from coaches where id=$1`, [c.id]);
    check("แอดมินแก้ไขได้ ข้อมูลอื่นไม่หาย", after.medical_notes === "แพ้อาหารทะเล" && after.emergency_name === "แม่ สมัครเรียน" && after.english_reading === "FLUENT", JSON.stringify(after));
    const logs = JSON.stringify(await sql(`select * from audit_logs`));
    check("ข้อมูลสุขภาพไม่ถูกคัดลอกลงบันทึกการแก้ไข", !logs.includes("แพ้อาหารทะเล"));
  },
};
