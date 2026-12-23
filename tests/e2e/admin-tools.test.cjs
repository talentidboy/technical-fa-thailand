// บันทึกการแก้ไข / รวมประวัติซ้ำ / ความครบถ้วนของข้อมูล / การแจ้งเตือนผู้ฝึกสอน / งานอัตโนมัติรายวัน
const ADMIN_EMAIL = "e2e-admin@test.invalid";

async function seed(ctx) {
  const q = ctx.sql;
  const coach = async (fields, licenses = []) => {
    const cols = Object.keys(fields);
    const id = (
      await q(`insert into coaches (${cols.join(",")}, updated_at) values (${cols.map((_, i) => `$${i + 1}`).join(",")}, now()) returning id`, Object.values(fields))
    )[0].id;
    for (const [type, issueDays, expireDays, cert] of licenses)
      await q(`insert into license_records (coach_id, license_type, record_type, certificate_no, issue_date, expire_date) values ($1,$2,'TRAINING',$3,$4,$5)`, [
        id,
        type,
        cert,
        ctx.thaiMidnight(issueDays),
        expireDays == null ? null : ctx.thaiMidnight(expireDays),
      ]);
    return id;
  };
  return {
    // ประวัติซ้ำ: เก่า (ไม่มีเลขบัตร) + ใหม่ (มีเลขบัตร)
    dupOld: await coach({ name_th: "สมศักดิ์", surname_th: "ซ้ำซ้อน", tel_no: "0811111111" }, [["G", -2000, -900, "Intro.0100"]]),
    dupNew: await coach({ name_th: "สมศักดิ์", surname_th: "ซ้ำซ้อน", id_number: "1100100100100", email: "dup@test.invalid" }, [["C", -300, 800, "C-25/0100"]]),
    // คนละคน (เลขบัตรไม่ตรงกัน) → รวมไม่ได้
    otherA: await coach({ name_th: "สมหมาย", surname_th: "ต่างคน", id_number: "1200000000001" }),
    otherB: await coach({ name_th: "สมหมาย", surname_th: "ต่างคน", id_number: "1300000000002" }),
    // ต่างชาติ (ไม่มีชื่อไทย)
    foreign: await coach({ name_th: "", surname_th: "", name_en: "MARCO", family_name_en: "GOCKEL", afc_id: "AFC/1/GER" }),
    // โค้ชที่มีบัญชี: ใบอนุญาตหมดใน 20 วัน (แจ้ง 30 วัน) + GK หมดใน 60 วัน (แจ้ง 90 วัน)
    // เลขใบเดียวกันอยู่ 2 ประวัติ (ขีดธรรมดา / ขีดยูนิโคด) — หน้าตรวจข้อมูลต้องจับคู่ได้ · B มีใบ G ไม่มีเลขที่
    sameA: await coach({ name_th: "ทดสอบ", surname_th: "เลขซ้ำ", afc_id: "AFC/9/THA" }, [["C", -500, 600, "C-20/0777"]]),
    sameB: await coach({ name_th: "ทดสอบ", surname_th: "เลขซ้ำสอง" }, [
      ["C", -500, 600, "C‐20/0777"],
      ["G", -900, 200, null],
    ]),
    member: await coach({ name_th: "สมใจ", surname_th: "แจ้งเตือน", tel_no: "0822222222" }, [
      ["B", -1075, 20, "B-23/0001"],
      ["GK_I", -1035, 60, "GK-23/0001"],
    ]),
  };
}

module.exports = {
  name: "บันทึกการแก้ไข / รวมประวัติ / ความครบถ้วน / แจ้งเตือน",
  async run(ctx) {
    const { check, sql, BASE } = ctx;
    const s = await seed(ctx);
    const admin = await ctx.login("ADMIN", { email: ADMIN_EMAIL });
    const member = await ctx.login("COACH", { coachId: s.member });
    const audits = (action, coachId) => sql("select * from audit_logs where action=$1 and ($2::int is null or coach_id=$2) order by id", [action, coachId ?? null]);

    const ad = await ctx.page(admin);
    let dialogAnswer = true;
    ad.on("dialog", (d) => (dialogAnswer ? d.accept() : d.dismiss()));

    // ===== บันทึกการแก้ไข: เพิ่ม / แก้ไข / ลบ =====
    await ad.goto(`${BASE}/coaches/${s.otherA}`, { waitUntil: "networkidle", timeout: 240_000 });
    const openAdd = () => ad.locator("summary", { hasText: "เพิ่มใบที่มีอยู่แล้ว" }).click();
    await openAdd();
    const addForm = ad.locator("form", { has: ad.getByRole("button", { name: "เพิ่มใบอนุญาต" }) });
    await addForm.locator('select[name="licenseType"]').selectOption("C");
    await addForm.locator('select[name="recordType"]').selectOption("TRAINING");
    await addForm.locator('input[name="certificateNo"]').fill("C-26/0999");
    await addForm.getByRole("button", { name: "เพิ่มใบอนุญาต" }).click();
    await ad.getByText("C-26/0999").first().waitFor({ timeout: 30_000 });
    check("บันทึก: เพิ่มใบอนุญาต", (await audits("LICENSE_CREATE", s.otherA)).length === 1);

    dialogAnswer = false; // กดยกเลิก → ต้องยังไม่ถูกลบ
    await ad.getByRole("button", { name: "ลบใบอนุญาต" }).first().click();
    await ad.waitForTimeout(1500);
    check("กดลบแล้วยกเลิก → ใบอนุญาตยังอยู่", (await sql("select count(*)::int n from license_records where coach_id=$1", [s.otherA]))[0].n === 1);
    dialogAnswer = true;
    await ad.getByRole("button", { name: "ลบใบอนุญาต" }).first().click();
    await ad.waitForTimeout(2500);
    const del = await audits("LICENSE_DELETE", s.otherA);
    check("บันทึก: ลบใบอนุญาต พร้อมสำเนาข้อมูล", del.length === 1 && del[0].details && del[0].details.certificateNo === "C-26/0999");

    // ต่างชาติแก้ข้อมูลได้ (ไม่มีชื่อไทย) + บันทึกค่าก่อน/หลัง
    await ad.goto(`${BASE}/coaches/${s.foreign}/edit`, { waitUntil: "networkidle" });
    await ad.locator('input[name="telNo"]').fill("0899999999");
    await ad.getByRole("button", { name: "บันทึกการแก้ไข" }).click();
    await ad.waitForURL(new RegExp(`/coaches/${s.foreign}$`), { timeout: 30_000 });
    const upd = await audits("COACH_UPDATE", s.foreign);
    check("แก้ข้อมูลผู้ฝึกสอนต่างชาติได้ + บันทึกค่าเดิม/ใหม่", upd.length === 1 && JSON.stringify(upd[0].details.telNo) === JSON.stringify([null, "0899999999"]), JSON.stringify(upd[0]?.details));

    await ad.goto(`${BASE}/audit`, { waitUntil: "networkidle" });
    let txt = await ad.locator("main").innerText();
    check("หน้าบันทึกการแก้ไข แสดงรายการ + ผู้ทำ", txt.includes("เพิ่มใบอนุญาต") && txt.includes("ลบใบอนุญาต") && txt.includes(ADMIN_EMAIL));

    // ===== รวมประวัติซ้ำ =====
    await ad.goto(`${BASE}/coaches/${s.otherA}?mergeWith=${s.otherB}`, { waitUntil: "networkidle" });
    await ad.getByText("เลขบัตรประชาชนไม่ตรงกัน").waitFor({ timeout: 30_000 });
    check("คนละคน (เลขบัตรไม่ตรง) → ปุ่มรวมใช้ไม่ได้", await ad.getByRole("button", { name: "ยืนยันรวมประวัติ" }).isDisabled());

    await ad.goto(`${BASE}/reports`, { waitUntil: "networkidle" });
    check("รายงาน: มีคู่ที่อาจซ้ำ + ปุ่มรวมประวัติ", (await ad.locator("main").innerText()).includes("สมศักดิ์ ซ้ำซ้อน"));
    await ad.goto(`${BASE}/coaches/${s.dupOld}?mergeWith=${s.dupNew}`, { waitUntil: "networkidle" });
    await ad.getByText("รวมประวัติผู้ฝึกสอนที่ซ้ำกัน").waitFor();
    await ad.locator("label", { hasText: `#${s.dupNew}` }).click(); // เก็บประวัติใหม่ (มีเลขบัตร)
    await ad.getByText("เก็บประวัตินี้ไว้").first().waitFor();
    await ad.waitForTimeout(1500);
    await ad.getByRole("button", { name: "ยืนยันรวมประวัติ" }).click();
    await ad.waitForURL(new RegExp(`/coaches/${s.dupNew}$`), { timeout: 30_000 });
    const kept = (await sql("select tel_no, id_number from coaches where id=$1", [s.dupNew]))[0];
    check(
      "รวมแล้ว: ประวัติเก่าถูกลบ, ใบอนุญาตย้ายมาครบ, เติมเบอร์โทรจากประวัติเก่า",
      (await sql("select count(*)::int n from coaches where id=$1", [s.dupOld]))[0].n === 0 &&
        (await sql("select count(*)::int n from license_records where coach_id=$1", [s.dupNew]))[0].n === 2 &&
        kept.tel_no === "0811111111" &&
        kept.id_number === "1100100100100",
    );
    check("บันทึก: รวมประวัติ (เก็บสำเนาประวัติที่ถูกลบ)", (await audits("COACH_MERGE", s.dupNew)).length === 1);

    // ===== 1 คน 1 ใบต่อ 1 ระดับ: เพิ่มใบ C ซ้ำให้คนที่มี C แล้ว → แจ้งในฟอร์ม ไม่บันทึก =====
    await ad.goto(`${BASE}/coaches/${s.dupNew}`, { waitUntil: "networkidle" });
    await openAdd();
    const add2 = ad.locator("form", { has: ad.getByRole("button", { name: "เพิ่มใบอนุญาต" }) });
    await add2.locator('select[name="licenseType"]').selectOption("C");
    await add2.locator('select[name="recordType"]').selectOption("TRAINING");
    await add2.getByRole("button", { name: "เพิ่มใบอนุญาต" }).click();
    check("ใบระดับเดิมซ้ำ → ข้อความเตือนในฟอร์ม", await ad.getByText(/มีใบอนุญาตระดับ C อยู่แล้ว/).waitFor({ timeout: 30_000 }).then(() => true, () => false));
    check("ใบระดับเดิมซ้ำ → ไม่ถูกบันทึก", (await sql("select count(*)::int n from license_records where coach_id=$1 and license_type='C'", [s.dupNew]))[0].n === 1);

    // ===== ตรวจข้อมูลผู้ฝึกสอน: เลขใบซ้ำ → รวมประวัติ (ใบระดับเดียวกันไม่ซ้อน) · แก้เลขที่ใบในแถว =====
    await ad.goto(`${BASE}/coaches/data-check`, { waitUntil: "networkidle" });
    check("ตรวจข้อมูล: จับเลขใบซ้ำได้แม้ขีดต่างแบบ", (await ad.locator("#duplicates").innerText()).includes("ทดสอบ เลขซ้ำสอง"));
    await ad.getByRole("link", { name: `รวมประวัติ #${s.sameB} → #${s.sameA}` }).click();
    await ad.waitForURL(new RegExp(`/coaches/${s.sameA}\\?mergeWith=${s.sameB}`));
    await ad.getByText("เก็บประวัตินี้ไว้").first().waitFor();
    await ad.waitForTimeout(1500);
    await ad.getByRole("button", { name: "ยืนยันรวมประวัติ" }).click();
    await ad.waitForURL(new RegExp(`/coaches/${s.sameA}$`), { timeout: 30_000 });
    const mergedRecs = await sql("select license_type, certificate_no from license_records where coach_id=$1 order by license_type", [s.sameA]);
    check("รวมแล้ว: ใบ C เหลือใบเดียว + ได้ใบ G มา", JSON.stringify(mergedRecs.map((r) => r.license_type)) === '["C","G"]', JSON.stringify(mergedRecs));

    await ad.goto(`${BASE}/coaches/data-check?type=G`, { waitUntil: "networkidle" });
    const row = ad.locator("#incomplete li", { hasText: "ทดสอบ เลขซ้ำ" });
    await row.locator("summary", { hasText: "แก้ไข" }).click();
    await row.locator('input[name="certificateNo"]').fill("Intro.9999");
    await row.getByRole("button", { name: "บันทึก" }).click();
    await row.getByText("บันทึกแล้ว").waitFor({ timeout: 30_000 }).catch(() => {});
    check("แก้เลขที่ใบในหน้าตรวจข้อมูล", (await sql("select certificate_no from license_records where coach_id=$1 and license_type='G'", [s.sameA]))[0]?.certificate_no === "Intro.9999");
    check("บันทึก: แก้ไขใบอนุญาต (ค่าก่อน/หลัง)", (await audits("LICENSE_UPDATE", s.sameA)).length === 1);

    // ===== ตรวจสอบใบอนุญาตแบบค้นหา (สาธารณะ ไม่ต้องล็อกอิน) — ไม่แสดงข้อมูลส่วนตัว =====
    const pub = async (q) => {
      const res = await fetch(`${BASE}/verify?q=${encodeURIComponent(q)}`, { redirect: "manual" });
      return { status: res.status, text: await res.text() };
    };
    const byName = await pub("สมศักดิ์ ซ้ำซ้อน");
    check("ค้นหาด้วยชื่อ (ไม่ต้องล็อกอิน)", byName.status === 200 && byName.text.includes("C-25/0100"), String(byName.status));
    check("ไม่แสดงเลขบัตร / เบอร์โทร", !byName.text.includes("1100100100100") && !byName.text.includes("0811111111"));
    check("ค้นหาด้วยเลขที่ใบ", (await pub("Intro.9999")).text.includes("ทดสอบ เลขซ้ำ"));
    check("ชื่อสั้นเกินไป → ไม่ค้น", (await pub("ab")).text.includes("อย่างน้อย 3 ตัวอักษร"));

    // ลิงก์ตรวจสอบใช้รหัสสุ่ม (เดาไม่ได้) · ลิงก์เลขลำดับแบบเดิมยังเปิดได้แต่แสดงแบบย่อ
    const token = (await sql("select verify_token from coaches where id=$1", [s.dupNew]))[0].verify_token;
    check("ผู้ฝึกสอนทุกคนมีรหัสตรวจสอบ 16 ตัว (รวมคนที่เพิ่มใหม่)", /^[0-9a-f]{16}$/.test(token) && (await sql("select count(*)::int n from coaches where verify_token is null"))[0].n === 0);
    check("ผลค้นหาลิงก์ไปหน้าตรวจสอบด้วยรหัสสุ่ม", byName.text.includes(`/verify/${token}`) && !byName.text.includes(`/verify/${s.dupNew}"`));
    const byToken = await fetch(`${BASE}/verify/${token}`, { redirect: "manual" });
    const tokenText = await byToken.text();
    check("เปิดด้วยรหัสสุ่ม → ข้อมูลเต็ม", byToken.status === 200 && tokenText.includes("สมศักดิ์") && !tokenText.includes("รูปแบบเดิม"));
    const legacyText = await (await fetch(`${BASE}/verify/${s.dupNew}`, { redirect: "manual" })).text();
    check("ลิงก์เลขลำดับแบบเดิม → แสดงแบบย่อ", legacyText.includes("สมศักดิ์") && legacyText.includes("รูปแบบเดิม"));

    // ===== แจ้งเตือน: งานอัตโนมัติรายวัน =====
    const noAuth = await fetch(`${BASE}/api/cron/daily`);
    check("งานอัตโนมัติ: ไม่มีรหัส → 401", noAuth.status === 401);
    const spoofed = await fetch(`${BASE}/api/cron/daily?digest=1`, { headers: { "user-agent": "vercel-cron/1.0" } });
    check("งานอัตโนมัติ: ปลอม user-agent เป็น Vercel Cron → 401", spoofed.status === 401);
    const wrongSecret = await fetch(`${BASE}/api/cron/daily`, { headers: { authorization: `Bearer ${ctx.CRON_SECRET}x` } });
    check("งานอัตโนมัติ: รหัสผิด → 401", wrongSecret.status === 401);
    const cron = async () => (await fetch(`${BASE}/api/cron/daily`, { headers: { authorization: `Bearer ${ctx.CRON_SECRET}` } })).json();
    const first = await cron();
    const notes = await sql("select type from notifications where coach_id=$1 order by type", [s.member]);
    check("แจ้งใบหมดใน 20 วัน (30 วัน) + GK หมดใน 60 วัน (90 วัน)", JSON.stringify(notes.map((n) => n.type)) === JSON.stringify(["LICENSE_EXPIRING_30", "LICENSE_EXPIRING_90"]), JSON.stringify(first));
    const second = await cron();
    check("รันซ้ำ → ไม่แจ้งซ้ำ", second.notificationsCreated === 0);

    // ===== หน้าโค้ช: กระดิ่ง + แจ้งเตือนใหม่ + ความครบถ้วน =====
    const co = await ctx.page(member, { width: 390, height: 844 });
    await co.goto(`${BASE}/me`, { waitUntil: "networkidle" });
    txt = await co.locator("body").innerText();
    check("หน้าโค้ช: แสดงแจ้งเตือนใหม่", txt.includes("การแจ้งเตือนใหม่") && txt.includes("จะหมดอายุใน 20 วัน"));
    check("กระดิ่งแสดงจำนวนที่ยังไม่อ่าน (2)", (await co.getByRole("link", { name: /การแจ้งเตือน \(2 ใหม่\)/ }).count()) === 1);
    const pct = Number((txt.match(/ข้อมูลของคุณครบ (\d+)%/) ?? [])[1]);
    check("หน้าโค้ช: แสดงความครบถ้วนของข้อมูล", pct > 0 && pct < 100, String(pct));
    await co.goto(`${BASE}/me/notifications`, { waitUntil: "networkidle" });
    await co.waitForTimeout(2000);
    check("เปิดหน้าการแจ้งเตือน → อ่านแล้วทั้งหมด", (await sql("select count(*)::int n from notifications where coach_id=$1 and read_at is null", [s.member]))[0].n === 0);

    // กรอกอีเมล + ชื่ออังกฤษ → ครบมากขึ้น
    await co.goto(`${BASE}/me/settings`, { waitUntil: "networkidle" });
    await co.locator('input[name="email"]').fill("somjai@test.invalid");
    await co.locator('input[name="nameEn"]').fill("Somjai");
    await co.locator('input[name="familyNameEn"]').fill("Jaengtuen");
    await co.getByRole("button", { name: "บันทึกข้อมูลส่วนตัว" }).click();
    await co.waitForURL(/saved=profile/, { timeout: 30_000 });
    await co.goto(`${BASE}/me`, { waitUntil: "networkidle" });
    const pct2 = Number(((await co.locator("body").innerText()).match(/ข้อมูลของคุณครบ (\d+)%/) ?? [])[1]);
    check("กรอกอีเมล/ชื่ออังกฤษแล้ว % เพิ่มขึ้น", pct2 > pct, `${pct} → ${pct2}`);
    check("บันทึกอีเมลลงประวัติโค้ช", (await sql("select email from coaches where id=$1", [s.member]))[0].email === "somjai@test.invalid");

    // แจ้งเตือนจากการต่ออายุ (แอดมินต่อให้)
    await ad.goto(`${BASE}/renewals?tab=expiring`, { waitUntil: "networkidle" });
    await ad.getByLabel("เลือก สมใจ แจ้งเตือน").first().check();
    await ad.getByRole("button", { name: "ยืนยันต่ออายุ" }).click();
    await ad.getByText(/ต่ออายุแล้ว \d+ ใบ/).waitFor({ timeout: 30_000 });
    check("ต่ออายุ → โค้ชได้รับแจ้งเตือน", (await sql("select count(*)::int n from notifications where coach_id=$1 and type='RENEWAL_APPROVED'", [s.member]))[0].n >= 1);

    // รายงาน: ความครบถ้วน
    await ad.goto(`${BASE}/reports`, { waitUntil: "networkidle" });
    check("รายงาน: ส่วนความครบถ้วนของข้อมูล", (await ad.locator("main").innerText()).includes("ความครบถ้วนของข้อมูลผู้ฝึกสอน"));

    // ลบผู้ฝึกสอน: ยกเลิกแล้วต้องยังอยู่
    dialogAnswer = false;
    await ad.goto(`${BASE}/coaches/${s.otherB}`, { waitUntil: "networkidle" });
    await ad.getByRole("button", { name: "ลบผู้ฝึกสอน" }).click();
    await ad.waitForTimeout(1500);
    check("กดลบผู้ฝึกสอนแล้วยกเลิก → ยังอยู่", (await sql("select count(*)::int n from coaches where id=$1", [s.otherB]))[0].n === 1);

    // ตั้งค่าบัญชี: แอดมินเปลี่ยนรหัสผ่านตัวเอง (ต้องใส่รหัสปัจจุบันให้ถูก) · อุปกรณ์อื่นออกจากระบบ เครื่องนี้ใช้ต่อได้
    const bcrypt = require(process.cwd() + "/node_modules/bcryptjs");
    await sql("update system_users set password_hash=$1 where email=$2", [await bcrypt.hash("old-pass-123", 10), ADMIN_EMAIL]);
    const otherDevice = await ctx.login("ADMIN", { email: `e2e-other-${Date.now()}@test.invalid` });
    const adminId = (await sql("select user_id from system_users where email=$1", [ADMIN_EMAIL]))[0].user_id;
    await sql("update sessions set user_id=$1 where session_token=$2", [adminId, otherDevice]);
    await ad.goto(`${BASE}/settings`, { waitUntil: "networkidle" });
    const pw = async (cur, next, expect) => {
      await ad.locator('[name="currentPassword"]').fill(cur);
      await ad.locator('[name="newPassword"]').fill(next);
      await ad.locator('[name="confirmPassword"]').fill(next);
      await ad.getByRole("button", { name: "เปลี่ยนรหัสผ่าน" }).click();
      return ad.getByText(expect).waitFor({ timeout: 30_000 }).then(() => true, () => false);
    };
    check("ตั้งค่า: รหัสปัจจุบันผิด → แจ้งเตือน", await pw("wrong-pass", "new-pass-456", "รหัสผ่านปัจจุบันไม่ถูกต้อง"));
    check("ตั้งค่า: เปลี่ยนรหัสผ่านสำเร็จ", await pw("old-pass-123", "new-pass-456", /เปลี่ยนรหัสผ่านเรียบร้อย/));
    const hash = (await sql("select password_hash from system_users where user_id=$1", [adminId]))[0].password_hash;
    check("รหัสใหม่ใช้ได้ + บันทึกการแก้ไข", (await bcrypt.compare("new-pass-456", hash)) && (await sql("select count(*)::int n from audit_logs where action='PASSWORD_CHANGE'"))[0].n === 1);
    check("อุปกรณ์อื่นออกจากระบบ เครื่องนี้ใช้ต่อได้", (await sql("select count(*)::int n from sessions where session_token=$1", [otherDevice]))[0].n === 0 && (await sql("select count(*)::int n from sessions where session_token=$1", [admin]))[0].n === 1);
  },
};
