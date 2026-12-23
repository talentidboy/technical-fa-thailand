// รุ่นอบรมตั้งแต่ต้นจนจบ: เปิดรุ่น (รายละเอียด + วิทยากร) → คัดเลือก → ยืนยันเข้าร่วมทางอีเมล → ผ่าน/โปร/เฟรม/ตก → สอบซ่อม → เลือกลายเซ็น
// + ผู้ฝึกสอนที่ถูกดึงมาเป็นวิทยากรเห็นเมนูงานวิทยากรในหน้าผู้ฝึกสอน
const path = require("path");
const fs = require("fs");

const NAMES = ["มานะ", "ปิติ", "ชูใจ", "วีระ", "สมคิด"];

module.exports = {
  name: "รุ่นอบรมครบวงจร: เปิดรุ่น · คัดคน · ยืนยัน · โปร/เฟรม · สอบซ่อม · ลายเซ็น",
  async run(ctx) {
    const { check, BASE, sql, login } = ctx;
    const one = async (q, a) => (await sql(q, a))[0];
    const shot = (p, name) => p.screenshot({ path: path.join(ctx.artifactsDir, `course-flow-${name}.png`), fullPage: true });
    const outbox = path.join(ctx.artifactsDir, "outbox", ctx.SCHEMA);
    fs.rmSync(outbox, { recursive: true, force: true });
    const mails = () => (fs.existsSync(outbox) ? fs.readdirSync(outbox).sort().map((f) => JSON.parse(fs.readFileSync(path.join(outbox, f), "utf8"))) : []);
    const waitMail = async (to, words) => {
      for (let i = 0; i < 40; i++) {
        const m = mails().filter((x) => x.to === to && x.subject.includes(words)).at(-1);
        if (m) return m;
        await new Promise((r) => setTimeout(r, 500));
      }
      return null;
    };
    const until = async (q, a, ok) => {
      for (let i = 0; i < 40; i++) {
        const row = await one(q, a);
        if (row && ok(row)) return row;
        await new Promise((r) => setTimeout(r, 500));
      }
      return one(q, a);
    };
    const linkIn = (m) => (m?.html.match(/\/apply\/confirm\/[\w-]+/) ?? [])[0];

    const coaches = [];
    for (const [i, n] of NAMES.entries()) {
      const id = (await one(`insert into coaches (name_th, surname_th, name_en, family_name_en, id_number, email, updated_at) values ($1,'ทดสอบ',$2,'TEST',$3,$4,now()) returning id`, [n, `NAME${i}`, `110000000${1000 + i}`, `coach${i}@test.invalid`])).id;
      await sql(`insert into license_records (coach_id, license_type, record_type, certificate_no, issue_date, expire_date) values ($1,'G','TRAINING',$2, now() - interval '400 days', now() + interval '700 days')`, [id, `G-24/010${i}`]);
      coaches.push(id);
    }
    const teacher = (await one(`insert into coaches (name_th, surname_th, name_en, family_name_en, email, updated_at) values ('ครูดี','สอนเก่ง','KRUDEE','SONKENG','teacher@test.invalid',now()) returning id`)).id;
    const ad = await ctx.page(await login("ADMIN"), { width: 1440, height: 900 });
    ad.on("dialog", (d) => d.accept());

    // ---------- ดึงผู้ฝึกสอนมาเป็นวิทยากร ----------
    const teacherToken = await login("COACH", { coachId: teacher });
    const t = await ctx.page(teacherToken, { width: 1280, height: 900 });
    await t.goto(`${BASE}/me`, { waitUntil: "networkidle" });
    check("ผู้ฝึกสอนทั่วไปไม่เห็นเมนูงานวิทยากร", (await t.getByRole("link", { name: "งานวิทยากร" }).count()) === 0);
    await t.goto(`${BASE}/me/teaching`, { waitUntil: "networkidle" });
    check("ผู้ฝึกสอนทั่วไปเปิดหน้างานวิทยากรไม่ได้", new URL(t.url()).pathname === "/me", t.url());
    await ad.goto(`${BASE}/instructors`, { waitUntil: "networkidle" });
    await shot(ad, "instructors");
    await ad.getByRole("button", { name: "ดึงจากรายชื่อผู้ฝึกสอน" }).click();
    await ad.locator("dialog[open]").getByLabel("ค้นหาผู้ฝึกสอน").fill("ครูดี");
    await ad.getByRole("button", { name: "ตั้งเป็นวิทยากร" }).click();
    await ad.waitForURL(/\/instructors\/\d+/);
    const inst = await one(`select id, name from instructors where coach_id=$1`, [teacher]);
    check("ดึงผู้ฝึกสอนมาเป็นวิทยากรได้", !!inst, JSON.stringify(inst));
    await ad.waitForLoadState("networkidle");
    await shot(ad, "instructor-linked");

    // ---------- เปิดรุ่น ----------
    const day = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
    await ad.goto(`${BASE}/course-sessions/new`, { waitUntil: "networkidle" });
    await ad.locator('[name="name"]').fill("รุ่นทดสอบ 1");
    await ad.locator('[name="mapUrl"]').fill("https://maps.example.com/a");
    await ad.locator('[name="startDate"]').fill(day(20));
    await ad.locator('[name="endDate"]').fill(day(25));
    await ad.locator('[name="venue"]').fill("สนามหนองจอก");
    await ad.locator('[name="fee"]').fill("5,000 บาท");
    await ad.locator('textarea[name="description"]').fill("เรียนหลักการสอนเด็ก\nภาคสนาม 3 วัน");
    await ad.getByLabel("เพิ่มวิทยากร").selectOption(String(inst.id));
    await shot(ad, "new-session");
    await ad.getByRole("button", { name: "เปิดรับสมัครรุ่นนี้" }).click();
    await ad.waitForURL(/\/course-sessions\/\d+/);
    const sid = (await one(`select id from course_sessions where name='รุ่นทดสอบ 1'`)).id;
    const link = await one(`select status, role from course_session_instructors where session_id=$1`, [sid]);
    check("เปิดรุ่นพร้อมวิทยากรหลัก", link?.status === "ASSIGNED" && link.role === "LEAD", JSON.stringify(link));
    const assigned = await waitMail("teacher@test.invalid", "ได้รับมอบหมาย");
    check("วิทยากรได้รับอีเมลมอบหมาย", assigned?.html.includes("/me/teaching"));
    await t.goto(`${BASE}/me`, { waitUntil: "networkidle" });
    check("วิทยากรเห็นเมนูงานวิทยากรในหน้าผู้ฝึกสอน", (await t.getByRole("navigation").getByRole("link", { name: "งานวิทยากร" }).count()) === 1);
    await t.goto(`${BASE}/me/teaching`, { waitUntil: "networkidle" });
    check("หน้างานวิทยากรแสดงรุ่นที่สอน", (await t.locator("main").innerText()).includes("รุ่นทดสอบ 1"));
    await shot(t, "teaching");
    const pub = await ctx.page(null, { width: 390, height: 844 });
    await pub.goto(`${BASE}/apply/${sid}`, { waitUntil: "networkidle" });
    const pubText = await pub.locator("body").innerText();
    check("หน้าสมัครแสดงรายละเอียดและวิทยากร", ["ครูดี สอนเก่ง", "5,000 บาท", "ภาคสนาม 3 วัน"].every((x) => pubText.includes(x)));
    await shot(pub, "apply");

    // แก้ไขรุ่น: ค่าเดิมอยู่ครบ
    await ad.goto(`${BASE}/course-sessions/${sid}/edit`, { waitUntil: "networkidle" });
    check("หน้าแก้ไข: ค่าเดิมอยู่ครบ", (await ad.locator('[name="fee"]').inputValue()) === "5,000 บาท");
    await ad.locator('[name="totalHours"]').fill("48");
    await ad.getByRole("button", { name: "บันทึก", exact: true }).click();
    await ad.waitForURL(/saved=1/);
    check("แก้ไขรุ่นได้", (await one(`select total_hours from course_sessions where id=$1`, [sid])).total_hours === 48);

    // ---------- คัดเลือก + ยืนยัน ----------
    const apps = [];
    for (const c of coaches) apps.push((await one(`insert into applications (coach_id, course_session_id, status) values ($1,$2,'PENDING') returning id`, [c, sid])).id);
    await ad.goto(`${BASE}/course-sessions/${sid}?tab=applicants`, { waitUntil: "networkidle" });
    const boxes = ad.locator('main input[type="checkbox"]');
    for (let i = 0; i < (await boxes.count()); i++) await boxes.nth(i).check({ force: true });
    await ad.getByRole("button", { name: /^อนุมัติ/ }).last().click();
    const ok = await until(`select count(*)::int n from applications where course_session_id=$1 and status='APPROVED' and confirm_status='PENDING'`, [sid], (r) => r.n === 5);
    check("อนุมัติ 5 คน → รอยืนยันทุกคน", ok.n === 5, String(ok.n));
    const m0 = await waitMail("coach0@test.invalid", "กรุณายืนยันเข้าร่วม");
    check("ผู้สมัครได้รับอีเมลพร้อมลิงก์ยืนยัน", !!linkIn(m0) && m0.html.includes("สนามหนองจอก"));
    const url0 = BASE + linkIn(m0);
    await pub.goto(url0, { waitUntil: "networkidle" });
    check("เปิดลิงก์เฉยๆ ไม่นับว่ายืนยัน", (await one(`select confirm_status from applications where id=$1`, [apps[0]])).confirm_status === "PENDING");
    await shot(pub, "confirm");
    await pub.locator('[name="idTail"]').fill("9999");
    await pub.getByRole("button", { name: "ยืนยัน มาได้" }).click();
    await pub.getByRole("alert").filter({ hasText: "4 ตัวท้ายไม่ตรง" }).waitFor();
    check("เลขบัตรผิด → ยืนยันไม่ได้", (await one(`select confirm_status from applications where id=$1`, [apps[0]])).confirm_status === "PENDING");
    await pub.locator('[name="idTail"]').fill("1000");
    await pub.getByRole("button", { name: "ยืนยัน มาได้" }).click();
    await pub.getByText("ยืนยันเข้าร่วมแล้ว").waitFor();
    check("ยืนยันเข้าร่วมได้", (await one(`select confirm_status from applications where id=$1`, [apps[0]])).confirm_status === "CONFIRMED");
    const m4 = await waitMail("coach4@test.invalid", "กรุณายืนยันเข้าร่วม");
    await pub.goto(BASE + linkIn(m4), { waitUntil: "networkidle" });
    await pub.locator('[name="idTail"]').fill("1004");
    await pub.getByRole("button", { name: "มาไม่ได้" }).click();
    await pub.getByText("รับทราบว่ามาไม่ได้").waitFor();
    const declined = await one(`select status, confirm_status from applications where id=$1`, [apps[4]]);
    check("ตอบว่ามาไม่ได้ → คืนที่นั่ง", declined.status === "CANCELLED" && declined.confirm_status === "DECLINED", JSON.stringify(declined));
    const bad = await pub.goto(`${BASE}/apply/confirm/not-a-real-token`, { waitUntil: "networkidle" });
    check("ลิงก์มั่ว → ไม่พบหน้า", bad.status() === 404);
    // ผู้ฝึกสอนที่เข้าสู่ระบบแล้วยืนยันจากหน้าของตัวเอง (ไม่ถามเลขบัตร)
    const c1 = await ctx.page(await login("COACH", { coachId: coaches[1] }), { width: 390, height: 844 });
    await c1.goto(`${BASE}/me/courses`, { waitUntil: "networkidle" });
    await c1.getByRole("link", { name: "ยืนยันว่ามาได้หรือไม่" }).click();
    await c1.getByRole("button", { name: "ยืนยัน มาได้" }).click();
    await c1.getByText("ยืนยันเข้าร่วมแล้ว").waitFor();
    check("เข้าสู่ระบบแล้วยืนยันได้เลย", (await one(`select confirm_status from applications where id=$1`, [apps[1]])).confirm_status === "CONFIRMED");
    await ad.goto(`${BASE}/course-sessions/${sid}?tab=applicants`, { waitUntil: "networkidle" });
    await shot(ad, "applicants");
    await ad.getByRole("button", { name: "ยืนยันแทน" }).first().click();
    const staffOk = await until(`select count(*)::int n from applications where course_session_id=$1 and confirm_status='CONFIRMED'`, [sid], (r) => r.n === 3);
    check("เจ้าหน้าที่ยืนยันแทนได้", staffOk.n === 3, String(staffOk.n));

    // ---------- ผล: ผ่าน / โปร / เฟรม / ตก ----------
    await sql(`update course_sessions set start_date=now()-interval '10 days', end_date=now()-interval '2 days' where id=$1`, [sid]);
    await ad.goto(`${BASE}/course-sessions/${sid}?tab=results`, { waitUntil: "networkidle" });
    for (const [i, v] of ["ผ่าน", "โปร", "เฟรม", "ตก"].entries()) await ad.getByRole("radiogroup", { name: `ผลการอบรม ${NAMES[i]} ทดสอบ` }).getByRole("radio", { name: v, exact: true }).click();
    await shot(ad, "results");
    await ad.getByRole("button", { name: "ยืนยันผล + ออกใบอนุญาต" }).click();
    await ad.waitForURL(/done=/);
    const res = await sql(`select status, resit_part, license_record_id from applications where course_session_id=$1 order by id`, [sid]);
    check("ผล: ผ่าน/โปร/เฟรม/ตก", JSON.stringify(res.slice(0, 4).map((r) => [r.status, r.resit_part])) === JSON.stringify([["PASSED", null], ["RESIT", "WRITTEN"], ["RESIT", "PRACTICAL"], ["FAILED", null]]), JSON.stringify(res));
    check("โปร/เฟรม ยังไม่ได้ใบอนุญาต", !!res[0].license_record_id && res.slice(1).every((r) => !r.license_record_id));

    // ---------- สอบซ่อม ----------
    await ad.goto(`${BASE}/course-sessions/resits`, { waitUntil: "networkidle" });
    check("สอบซ่อม: รอนัด 2 คน", (await ad.locator("main").innerText()).includes("รอนัดสอบซ่อม 2 คน"));
    await ad.locator('[name="date"]').fill(day(7));
    await ad.locator('[name="venue"]').fill("ห้องสอบ A");
    await shot(ad, "resits");
    await ad.getByRole("button", { name: "เปิดรอบสอบซ่อม" }).click();
    await ad.waitForURL(/\/resits\/\d+/);
    await ad.waitForLoadState("networkidle");
    const rid = Number(new URL(ad.url()).pathname.split("/").pop());
    const mr = await waitMail("coach1@test.invalid", "สอบซ่อม");
    const m2 = await waitMail("coach2@test.invalid", "นัดสอบซ่อม");
    check("ผู้สอบซ่อมได้รับอีเมลนัดสอบ", !!linkIn(m2) && m2.html.includes("ห้องสอบ A") && !!mr);
    await pub.goto(BASE + linkIn(m2), { waitUntil: "networkidle" });
    await shot(pub, "resit-confirm");
    await pub.locator('[name="idTail"]').fill("1002");
    await pub.getByRole("button", { name: "ยืนยัน มาได้" }).click();
    await pub.getByText("ยืนยันเข้าร่วมแล้ว").waitFor();
    check("ยืนยันมาสอบซ่อมได้", (await one(`select confirm_status from resit_entries where application_id=$1`, [apps[2]])).confirm_status === "CONFIRMED");
    await ad.reload({ waitUntil: "networkidle" });
    await shot(ad, "resit-round");
    await sql(`update resit_rounds set exam_date=now()-interval '1 hour' where id=$1`, [rid]);
    await ad.reload({ waitUntil: "networkidle" });
    await ad.getByRole("radiogroup", { name: `ผลสอบซ่อม ${NAMES[1]} ทดสอบ` }).getByRole("radio", { name: "ผ่าน", exact: true }).click();
    await ad.getByRole("radiogroup", { name: `ผลสอบซ่อม ${NAMES[2]} ทดสอบ` }).getByRole("radio", { name: "ซ่อมอีก" }).click();
    await shot(ad, "resit-grading");
    await ad.getByRole("button", { name: "บันทึกผลสอบซ่อม" }).click();
    const lic = await until(`select a.status, l.certificate_no, l.instructor_id from applications a left join license_records l on l.record_id=a.license_record_id where a.id=$1`, [apps[1]], (r) => r.status === "PASSED");
    check("สอบซ่อมผ่าน → ได้ใบอนุญาตพร้อมวิทยากรหลัก", lic.status === "PASSED" && !!lic.certificate_no && lic.instructor_id === inst.id, JSON.stringify(lic));
    const nos = await sql(`select l.certificate_no from license_records l where l.license_type='C'`);
    check("เลขที่ใบไม่ซ้ำกับรอบปกติ", nos.length === 2 && new Set(nos.map((x) => x.certificate_no)).size === 2, JSON.stringify(nos));
    check("ซ่อมอีก → กลับไปรอนัด", (await one(`select status from applications where id=$1`, [apps[2]])).status === "RESIT" && (await one(`select status from resit_rounds where id=$1`, [rid])).status === "COMPLETED");
    await ad.goto(`${BASE}/course-sessions/resits`, { waitUntil: "networkidle" });
    check("หน้าสอบซ่อม: เหลือรอนัด 1 คน", (await ad.locator("main").innerText()).includes("รอนัดสอบซ่อม 1 คน"));

    // ---------- เลือกลายเซ็นของรุ่น ----------
    await ad.goto(`${BASE}/course-sessions/${sid}?tab=certificates`, { waitUntil: "networkidle" });
    const pdf = async () => (await ad.request.get(`${BASE}/course-sessions/${sid}/certificates`)).body();
    const before = await pdf();
    await ad.locator('[name="slot1"]').selectOption("d3");
    await ad.locator('[name="slot3"]').selectOption("d3");
    await ad.getByRole("button", { name: "ใช้ลายเซ็นชุดนี้" }).click();
    await ad.getByRole("alert").filter({ hasText: "ซ้ำหลายช่อง" }).waitFor();
    await ad.locator('[name="slot3"]').selectOption("d1");
    await ad.getByRole("button", { name: "ใช้ลายเซ็นชุดนี้" }).click();
    const sig = await until(`select signers from course_sessions where id=$1`, [sid], (r) => r.signers);
    check("บันทึกลายเซ็นของรุ่น", sig.signers?.["1"] === "d3" && sig.signers?.["3"] === "d1", JSON.stringify(sig));
    await ad.reload({ waitUntil: "networkidle" });
    const srcs = await ad.locator("main img[src*='/signatures/image/']").evaluateAll((els) => els.map((e) => e.getAttribute("src")));
    check("หน้าใบประกาศแสดงลายเซ็นที่เลือก", srcs[0]?.includes("default-3") && srcs[2]?.includes("default-1"), JSON.stringify(srcs));
    const after = await pdf();
    check("ใบประกาศทั้งรุ่นยังเป็น PDF และเปลี่ยนตามลายเซ็น", after.subarray(0, 4).toString() === "%PDF" && !before.equals(after));
    fs.writeFileSync(path.join(ctx.artifactsDir, "course-flow-certificates.pdf"), after);
    await shot(ad, "certificates");

    // ---------- สิทธิ์ ----------
    const viewer = await ctx.page(await login("COACH", { coachId: coaches[3] }));
    for (const u of ["/course-sessions/resits", "/course-sessions/new", `/course-sessions/${sid}/edit`]) {
      await viewer.goto(BASE + u, { waitUntil: "networkidle" });
      check(`ผู้ฝึกสอนเข้าไม่ได้: ${u}`, !new URL(viewer.url()).pathname.startsWith("/course-sessions"), viewer.url());
    }
    check("เข้าหน้าโดยไม่มีสิทธิ์ ไม่ขึ้นเป็นข้อผิดพลาดของระบบ", (await one(`select count(*)::int n from error_logs`)).n === 0);
    for (const [u, name] of [["/dashboard", "dashboard"], ["/course-sessions", "sessions"], ["/audit", "audit"], ["/errors", "errors"], ["/dashboard/web-vitals", "web-vitals"], ["/admin", "hub"], ["/users", "users"]]) {
      await ad.goto(BASE + u, { waitUntil: "networkidle" });
      await shot(ad, name);
    }

    // ---------- หน้าผู้ฝึกสอนและหลังบ้าน: จอใหญ่/มือถือ เปิดได้ ไม่ล้นจอ ----------
    await sql(`insert into course_sessions (course_id, name, status, start_date, end_date, venue, capacity, application_deadline) select id, 'รุ่นเปิดรับ', 'OPEN', now()+interval '40 days', now()+interval '50 days', 'สนามกีฬาจังหวัดขอนแก่น', 24, now()+interval '20 days' from courses where license_type in ('C','B')`);
    await sql(`update license_records set expire_date=now()+interval '40 days' where coach_id=$1 and license_type='C'`, [coaches[0]]);
    await sql(`insert into license_records (coach_id, license_type, record_type, certificate_no, issue_date, expire_date) values ($1,'A','TRAINING','A-24/0001', now() - interval '900 days', now() + interval '300 days')`, [teacher]);
    const tokens = { pass: await login("COACH", { coachId: coaches[0] }), resit: await login("COACH", { coachId: coaches[2] }), teacher: teacherToken, admin: await login("ADMIN"), guest: null };
    const openId = (await one(`select s.id from course_sessions s join courses c on c.id=s.course_id where s.name='รุ่นเปิดรับ' order by s.id limit 1`)).id;
    const VIEWS = [
      ["pass", "/me", "me"],
      ["resit", "/me", "me-resit"],
      ["resit", "/me/courses", "me-courses"],
      ["teacher", "/me", "me-teacher"],
      ["teacher", "/me/teaching", "me-teaching"],
      ["pass", "/me/settings", "me-settings"],
      ["pass", "/me/notifications", "me-notifications"],
      ["pass", "/me/card", "me-card"],
      ["guest", "/coach-center", "coach-center"],
      ["guest", "/coach-center/login", "coach-login"],
      ["guest", "/instructor/login", "instructor-login"],
      ["guest", "/register", "register"],
      ["guest", `/apply/${openId}`, "apply-new"],
      ["admin", "/coaches", "adm-coaches"],
      ["admin", `/coaches/${coaches[0]}`, "adm-coach"],
      ["admin", `/coaches/${coaches[0]}/edit`, "adm-coach-edit"],
      ["admin", `/instructors/${inst.id}`, "adm-instructor"],
      ["admin", `/course-sessions/${sid}?tab=results`, "adm-session"],
      ["admin", "/renewals?tab=expiring", "adm-renewals"],
      ["admin", "/reports", "adm-reports"],
      ["admin", "/coaches/data-check", "adm-data-check"],
      ["admin", "/requests", "adm-requests"],
    ];
    for (const [size, view] of [["pc", { width: 1536, height: 695 }], ["mb", { width: 390, height: 844 }]]) {
      const pages = {};
      for (const [who, url, name] of VIEWS) {
        const p = (pages[who] ??= await ctx.page(tokens[who], view));
        await p.goto(BASE + url, { waitUntil: "networkidle" });
        const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        check(`${name} (${size}): เปิดได้ ไม่ล้นจอ`, over <= 0 && !(await p.locator("body").innerText()).includes("เกิดข้อผิดพลาด"), `ล้น ${over}px`);
        await shot(p, `${size}-${name}`);
      }
    }

    // ---------- บัตรประจำตัว: โลโก้ + วันหมดอายุตรงกับใบอนุญาต + บันทึกเป็นรูปได้ ----------
    await sql(`update coaches set afc_id='AFC-TEST-01', photo_url='/g15/player-profile-banner-v2-sm.webp' where id=$1`, [teacher]);
    const cp = await ctx.page(teacherToken);
    await cp.goto(`${BASE}/me/card`, { waitUntil: "networkidle" });
    // ฐานข้อมูลเก็บเวลา UTC ไม่มีเขตเวลา → ให้ฐานข้อมูลส่งเป็น ISO (Z) ไม่ให้ pg ตีความเป็นเวลาเครื่อง
    const exp = (await one(`select to_char(expire_date, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') d from license_records where coach_id=$1`, [teacher])).d;
    const expTh = new Date(exp).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Bangkok" });
    const cardText = await cp.locator("main").innerText();
    check("บัตรแสดงวันหมดอายุตรงกับใบอนุญาต", cardText.includes("บัตรหมดอายุ") && cardText.includes(expTh), expTh);
    check("บัตรมีโลโก้ FA Thailand", await cp.locator('main img[alt="FA Thailand"]').isVisible());
    const [dl] = await Promise.all([cp.waitForEvent("download"), cp.getByRole("button", { name: "บันทึกรูปภาพ" }).click()]);
    await dl.saveAs(path.join(ctx.artifactsDir, "course-flow-card-download.png"));
    await sql(`update license_records set expire_date=now()-interval '5 days' where coach_id=$1`, [teacher]);
    await cp.reload({ waitUntil: "networkidle" });
    check("บัตรหมดอายุแล้วขึ้นชัดเจน", (await cp.locator("main").innerText()).includes("บัตรหมดอายุแล้ว"));
    await shot(cp, "card-expired");
  },
};
