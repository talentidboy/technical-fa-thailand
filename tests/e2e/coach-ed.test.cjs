// ศูนย์อบรมผู้ฝึกสอน (หลังบ้านใหม่): ภาพรวมงานที่รอทำ → บันทึกผลผ่าน/ไม่ผ่านรายคน (ออกใบอนุญาต + วิทยากรหลัก)
// → ประเมินวิทยากร (เจ้าหน้าที่ + ผู้เข้าอบรม) → จัดสรรวิทยากร → พอร์ทัลวิทยากร (ลงชื่อสนใจ) → ลายเซ็นผ่านลิงก์
// ภาพหน้าจอเก็บไว้ที่ tests/e2e/.artifacts/coach-ed-*.png
const path = require("path");

const ERROR_TEXT = "ขออภัย เกิดข้อผิดพลาดบางอย่าง";
const COACHES = [
  ["สมชาย", "ใจดี", "SOMCHAI", "JAIDEE"],
  ["ธนากร", "พึ่งบุญ", "THANAKORN", "PHUENGBOON"],
  ["อนุชา", "แสงทอง", "ANUCHA", "SAENGTHONG"],
  ["กิตติพัฒน์", "วงศ์ใหญ่", "KITTIPAT", "WONGYAI"],
  ["ศุภชัย", "มณีรัตน์", "SUPACHAI", "MANEERAT"],
  ["พงศกร", "ทองดี", "PONGSAKORN", "THONGDEE"],
  ["วีระพงษ์", "ศรีวงศ์", "WEERAPONG", "SRIWONG"],
  ["ชัยวัฒน์", "บุญเรือง", "CHAIWAT", "BOONRUANG"],
  ["ณัฐพล", "อินทร์แก้ว", "NATTAPHON", "INKAEW"],
];

async function seed(q, instructorEmail) {
  const coaches = [];
  for (const [i, [th, sur, en, fam]] of COACHES.entries()) {
    const id = (
      await q(`insert into coaches (name_th, surname_th, name_en, family_name_en, afc_id, gender, updated_at) values ($1,$2,$3,$4,$5,'MALE', now()) returning id`, [th, sur, en, fam, `AFC-ED-${i}`])
    )[0].id;
    await q(`insert into license_records (coach_id, license_type, record_type, certificate_no, issue_date, expire_date) values ($1,'G','TRAINING',$2, now() - interval '400 days', now() + interval '700 days')`, [id, `G-24/${String(i + 1).padStart(4, "0")}`]);
    coaches.push(id);
  }
  const courseC = (await q(`insert into courses (course_type, license_type, title) values ('LICENSE','C','AFC C Diploma') returning id`))[0].id;
  const courseB = (await q(`insert into courses (course_type, license_type, title) values ('LICENSE','B','AFC B Diploma') returning id`))[0].id;
  const session = (sql) => q(sql).then((r) => r[0].id);
  const s1 = await session(
    `insert into course_sessions (course_id, name, venue, capacity, status, start_date, end_date, instructors_needed) values (${courseC},'รุ่นที่ 1/2570','ศูนย์ฝึกฟุตบอลแห่งชาติ หนองจอก',30,'CLOSED', now() - interval '20 days', now() - interval '10 days', 2) returning id`,
  );
  const s2 = await session(
    `insert into course_sessions (course_id, name, venue, capacity, status, start_date, end_date, application_deadline, instructors_needed) values (${courseB},'รุ่นที่ 2/2570','สนามกีฬาจังหวัดขอนแก่น',24,'OPEN', now() + interval '20 days', now() + interval '30 days', now() + interval '10 days', 3) returning id`,
  );
  const s3 = await session(
    `insert into course_sessions (course_id, name, venue, capacity, status, start_date, end_date, application_deadline) values (${courseC},'รุ่นที่ 3/2570','สนามกีฬากลางจังหวัดเชียงใหม่',30,'OPEN', now() + interval '45 days', now() + interval '55 days', now() + interval '30 days') returning id`,
  );
  const inst = async (name, level, extra = "") =>
    (await q(`insert into instructors (name, max_level, affiliation, teaches_core${extra ? ", user_id" : ""}, updated_at) values ($1,$2,'สมาคมกีฬาฟุตบอลแห่งประเทศไทย', true${extra ? `, (select user_id from system_users where email='${extra}')` : ""}, now()) returning id`, [name, level]))[0].id;
  const i1 = await inst("ณัฐวุฒิ ศรีสุข", "A", instructorEmail);
  const i2 = await inst("ประเสริฐ ทองมา", "PRO");
  const i3 = await inst("วรรณา แก้วใส", "B");
  const i4 = await inst("ธีรพงษ์ บุญมี", "A");
  const link = (s, i, status, role, interested) =>
    q(`insert into course_session_instructors (session_id, instructor_id, status, role, interest_note, interested_at) values ($1,$2,$3,$4,$5,$6)`, [s, i, status, role, interested ? "สะดวกทุกวัน" : null, interested ? new Date() : null]);
  await link(s1, i1, "ASSIGNED", "LEAD", false);
  await link(s1, i2, "ASSIGNED", "ASSISTANT", false);
  await link(s2, i1, "INTERESTED", "ASSISTANT", true);
  await link(s2, i3, "INTERESTED", "ASSISTANT", true);
  await link(s2, i4, "ASSIGNED", "LEAD", false);
  for (const c of coaches.slice(0, 6)) await q(`insert into applications (coach_id, course_session_id, status) values ($1,$2,'APPROVED')`, [c, s1]);
  for (const c of coaches.slice(6)) await q(`insert into applications (coach_id, course_session_id, status) values ($1,$2,'PENDING')`, [c, s2]);
  const sig = (
    await q(
      `insert into certificate_signatures (slot, title, name, name_th, effective_from, sign_token, sign_token_expires_at, created_by, updated_at) values (2,'General Secretary','Mr. Test Signer','นายทดสอบ ลายเซ็น', now(), 'e2e-sign-token-abcdefghijkl', now() + interval '7 days', 'e2e', now()) returning id`,
    )
  )[0].id;
  return { coaches, s1, s2, s3, i1, i2, i3, i4, sig };
}

module.exports = {
  name: "ศูนย์อบรมผู้ฝึกสอน: รุ่นอบรม 5 ขั้น · วิทยากร · ประเมิน · ลายเซ็น",
  async run(ctx) {
    const { check, BASE, sql } = ctx;
    const shot = (p, name) => p.screenshot({ path: path.join(ctx.artifactsDir, `coach-ed-${name}.png`), fullPage: true });
    const noError = async (p, label) => check(`${label}: เปิดได้ไม่ error`, !(await p.locator("body").innerText()).includes(ERROR_TEXT));
    const instructorEmail = "e2e-instructor-portal@test.invalid";
    const instructorToken = await ctx.login("INSTRUCTOR", { email: instructorEmail });
    const s = await seed(sql, instructorEmail);
    const admin = await ctx.login("ADMIN");
    const p = await ctx.page(admin, { width: 1440, height: 900 });
    p.on("dialog", (d) => d.accept());

    // ---------- ภาพรวม: งานที่รอทำ ----------
    await p.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
    await noError(p, "ภาพรวม");
    const dash = await p.locator("main").innerText();
    check("ภาพรวม: ผู้สมัครรออนุมัติ", dash.includes("ผู้สมัครรออนุมัติ 3 คน"));
    check("ภาพรวม: รุ่นที่อบรมจบรอบันทึกผล", dash.includes("อบรมจบแล้ว รอบันทึกผล 6 คน"));
    check("ภาพรวม: วิทยากรลงชื่อรอจัดสรร", dash.includes("วิทยากรลงชื่อรอจัดสรร 2 คน"));
    check("ภาพรวม: ลายเซ็นรอเจ้าของเซ็น", dash.includes("ลายเซ็นใบประกาศรอเจ้าของเซ็น 1 รายการ"));
    await shot(p, "dashboard");

    await p.goto(`${BASE}/course-sessions`, { waitUntil: "networkidle" });
    await noError(p, "รายการรุ่น");
    check("รายการรุ่น: แยกกลุ่มมีงานต้องทำ", (await p.locator("main").innerText()).includes("มีงานต้องทำ"));
    await shot(p, "sessions");

    // ---------- ขั้น 3: ผลการอบรมรายคน ----------
    await p.goto(`${BASE}/course-sessions/${s.s1}`, { waitUntil: "networkidle" });
    check("รุ่นที่อบรมจบ: เปิดที่ขั้นผลการอบรมเอง", (await p.locator("main").innerText()).includes("รอผล 6 คน"));
    await p.getByRole("button", { name: "ผ่านทุกคน" }).click();
    const failName = `${COACHES[5][0]} ${COACHES[5][1]}`;
    await p.getByRole("radiogroup", { name: `ผลการอบรม ${failName}` }).getByRole("radio", { name: "ไม่ผ่าน" }).click();
    await p.getByPlaceholder("เหตุผลที่ไม่ผ่าน (ผู้ฝึกสอนเห็นในหน้าของตัวเอง)").fill("ขาดเรียนเกินกำหนด 2 วัน");
    await shot(p, "results");
    await p.getByRole("button", { name: "ยืนยันผล + ออกใบอนุญาต" }).click();
    await p.waitForURL(/done=/, { timeout: 60_000 });
    await p.waitForLoadState("networkidle");
    const passed = await sql(
      `select a.status, a.result_note, l.instructor_id, l.certificate_no from applications a left join license_records l on l.record_id = a.license_record_id where a.course_session_id = $1 order by a.id`,
      [s.s1],
    );
    check("ผลการอบรม: ผ่าน 5 คนได้ใบอนุญาต", passed.filter((r) => r.status === "PASSED" && r.certificate_no).length === 5, JSON.stringify(passed.map((r) => r.status)));
    check("ผลการอบรม: ใบอนุญาตบันทึกวิทยากรหลัก", passed.filter((r) => r.status === "PASSED").every((r) => r.instructor_id === s.i1));
    check("ผลการอบรม: ไม่ผ่าน 1 คนพร้อมเหตุผล", passed.some((r) => r.status === "FAILED" && r.result_note === "ขาดเรียนเกินกำหนด 2 วัน"));
    check("ผลการอบรม: ครบทุกคน = จบรุ่น", (await sql(`select status from course_sessions where id=$1`, [s.s1]))[0].status === "COMPLETED");
    await shot(p, "results-done");

    // ---------- ขั้น 4: ใบประกาศ ----------
    await p.goto(`${BASE}/course-sessions/${s.s1}?tab=certificates`, { waitUntil: "networkidle" });
    await noError(p, "ใบประกาศ");
    const sigImgs = await p.locator("main img[src^='/signatures/image/']").evaluateAll((imgs) => imgs.map((i) => i.naturalWidth));
    check("ใบประกาศ: แสดงลายเซ็น 3 ช่อง", sigImgs.length === 3 && sigImgs.every((w) => w > 0), JSON.stringify(sigImgs));
    await shot(p, "certificates");
    const batch = await p.request.get(`${BASE}/course-sessions/${s.s1}/certificates`);
    check("ใบประกาศทั้งรุ่น: ได้ไฟล์ PDF", batch.ok() && (batch.headers()["content-type"] ?? "").includes("pdf"), String(batch.status()));

    // ---------- ขั้น 5: ประเมินวิทยากร (เจ้าหน้าที่) ----------
    await p.goto(`${BASE}/course-sessions/${s.s1}?tab=evaluation`, { waitUntil: "networkidle" });
    await p.getByRole("button", { name: "ประเมิน ณัฐวุฒิ ศรีสุข" }).click();
    const dlg = p.locator("dialog[open]");
    for (const k of ["knowledge", "delivery", "preparation", "engagement", "overall"]) await dlg.locator(`input[name=${k}][value="4"]`).check({ force: true });
    await dlg.locator("textarea[name=comment]").fill("อธิบายชัดเจน ใช้ตัวอย่างจากเกมจริง");
    await dlg.getByRole("button", { name: "ส่งแบบประเมิน" }).click();
    await dlg.getByText("บันทึกผลประเมินแล้ว").waitFor();
    check("เจ้าหน้าที่ประเมินวิทยากรได้", (await sql(`select count(*)::int n from instructor_evaluations where source='STAFF' and instructor_id=$1`, [s.i1]))[0].n === 1);
    await p.keyboard.press("Escape");
    await p.reload({ waitUntil: "networkidle" });
    await shot(p, "evaluation");

    // ---------- ผู้เข้าอบรมประเมินวิทยากร ----------
    const coach = await ctx.login("COACH", { coachId: s.coaches[0] });
    const m = await ctx.page(coach, { width: 390, height: 844 });
    await m.goto(`${BASE}/me/courses`, { waitUntil: "networkidle" });
    await noError(m, "หน้าสมัครอบรมของผู้ฝึกสอน");
    check("ผู้เข้าอบรม: เห็นส่วนประเมินวิทยากร", (await m.locator("main").innerText()).includes("ประเมินวิทยากร"));
    await m.locator("details", { hasText: "ณัฐวุฒิ ศรีสุข" }).locator("summary").click();
    const form = m.locator("details[open]");
    for (const k of ["knowledge", "delivery", "preparation", "engagement", "overall"]) await form.locator(`input[name=${k}][value="5"]`).check({ force: true });
    await shot(m, "participant-eval");
    await form.getByRole("button", { name: "ส่งแบบประเมิน" }).click();
    await form.getByText("บันทึกผลประเมินแล้ว").waitFor();
    const pe = await sql(`select application_id from instructor_evaluations where source='PARTICIPANT' and instructor_id=$1`, [s.i1]);
    check("ผู้เข้าอบรมประเมินวิทยากรได้ (ผูกกับใบสมัคร)", pe.length === 1 && pe[0].application_id != null);
    // ผู้ไม่ผ่านเห็นเหตุผล
    const failedCoach = await ctx.login("COACH", { coachId: s.coaches[5] });
    const fm = await ctx.page(failedCoach, { width: 390, height: 844 });
    await fm.goto(`${BASE}/me/courses`, { waitUntil: "networkidle" });
    check("ผู้ไม่ผ่านเห็นเหตุผลในหน้าของตัวเอง", (await fm.locator("main").innerText()).includes("ขาดเรียนเกินกำหนด 2 วัน"));

    // ---------- จัดสรรวิทยากร ----------
    await p.goto(`${BASE}/course-sessions/${s.s2}?tab=instructors`, { waitUntil: "networkidle" });
    await noError(p, "วิทยากรของรุ่น");
    await shot(p, "session-instructors");
    await p.locator("li", { hasText: "วรรณา แก้วใส" }).getByRole("button", { name: "มอบหมาย" }).click();
    await p.waitForLoadState("networkidle");
    await p.waitForTimeout(1500);
    check("มอบหมายวิทยากรได้", (await sql(`select status from course_session_instructors where session_id=$1 and instructor_id=$2`, [s.s2, s.i3]))[0].status === "ASSIGNED");

    for (const [url, name] of [
      ["/instructors/allocation", "allocation"],
      ["/instructors", "instructors"],
      [`/instructors/${s.i1}`, "instructor-detail"],
      ["/instructors/evaluations", "evaluations"],
      ["/signatures", "signatures"],
    ]) {
      await p.goto(BASE + url, { waitUntil: "networkidle" });
      await noError(p, url);
      await shot(p, name);
    }
    await p.goto(`${BASE}/instructors/${s.i1}`, { waitUntil: "networkidle" });
    check("สถิติวิทยากร: สอนแล้ว 1 รุ่น ผู้เข้าอบรม 6 คน", /รุ่นที่สอนแล้ว\s*1/.test(await p.locator("main").innerText()) && (await p.locator("main").innerText()).includes("ผ่าน 5 · ไม่ผ่าน 1"));

    // ---------- พอร์ทัลวิทยากร ----------
    const ip = await ctx.page(instructorToken, { width: 1280, height: 900 });
    await ip.goto(`${BASE}/instructor`, { waitUntil: "networkidle" });
    await noError(ip, "พอร์ทัลวิทยากร");
    await shot(ip, "instructor-portal");
    const s3Card = ip.locator("li", { hasText: "รุ่นที่ 3/2570" });
    await s3Card.getByRole("button", { name: "ลงชื่อสนใจสอน" }).click();
    await s3Card.getByText("ลงชื่อแล้ว รอจัดสรร").waitFor();
    check("วิทยากรลงชื่อสนใจรุ่นได้", (await sql(`select status from course_session_instructors where session_id=$1 and instructor_id=$2`, [s.s3, s.i1]))[0]?.status === "INTERESTED");
    const blocked = await (await ctx.page(instructorToken)).goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
    check("บัญชีวิทยากรเข้าหลังบ้านไม่ได้", !new URL(blocked.url()).pathname.startsWith("/dashboard"), blocked.url());
    const loginPage = await ctx.page(null, { width: 390, height: 844 });
    await loginPage.goto(`${BASE}/instructor/login`, { waitUntil: "networkidle" });
    await shot(loginPage, "instructor-login");

    // ---------- ลายเซ็น: เจ้าของเซ็นเองผ่านลิงก์ (มือถือ) ----------
    const sp = await ctx.page(null, { width: 390, height: 844 });
    await sp.goto(`${BASE}/sign/e2e-sign-token-abcdefghijkl`, { waitUntil: "networkidle" });
    await noError(sp, "หน้าเซ็นลายเซ็น");
    const box = await sp.getByLabel("ช่องเซ็นชื่อ").boundingBox();
    await sp.mouse.move(box.x + 30, box.y + box.height * 0.6);
    await sp.mouse.down();
    for (let i = 1; i <= 20; i++) await sp.mouse.move(box.x + 30 + i * 12, box.y + box.height * (0.6 - Math.sin(i / 3) * 0.25));
    await sp.mouse.up();
    await sp.locator("input[name=confirm]").check();
    await shot(sp, "sign-link");
    await sp.getByRole("button", { name: "บันทึกลายเซ็น" }).click();
    await sp.getByText("บันทึกลายเซ็นแล้ว").waitFor();
    const sigRow = (await sql(`select image_data is not null as has, sign_token, signed_via from certificate_signatures where id=$1`, [s.sig]))[0];
    check("เจ้าของเซ็นผ่านลิงก์ได้ ลิงก์ใช้ครั้งเดียว", sigRow.has && sigRow.sign_token === null && sigRow.signed_via === "LINK", JSON.stringify(sigRow));
    const again = await sp.goto(`${BASE}/sign/e2e-sign-token-abcdefghijkl`, { waitUntil: "networkidle" });
    check("ลิงก์เซ็นที่ใช้แล้วเปิดไม่ได้", again.status() === 404, String(again.status()));
    const img = await p.request.get(`${BASE}/signatures/image/${s.sig}`);
    check("แอดมินเปิดรูปลายเซ็นได้", img.ok() && img.headers()["content-type"] === "image/png", String(img.status()));
    const anon = await fetch(`${BASE}/signatures/image/default-1`, { redirect: "manual" });
    check("คนทั่วไปเปิดรูปลายเซ็นไม่ได้", anon.status !== 200, String(anon.status));
    const preview = await p.request.get(`${BASE}/signatures/preview`);
    check("ใบประกาศตัวอย่าง (ลายเซ็น) เป็น PDF", preview.ok() && (preview.headers()["content-type"] ?? "").includes("pdf"), String(preview.status()));
  },
};
