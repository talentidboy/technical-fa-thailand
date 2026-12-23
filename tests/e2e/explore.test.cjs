// สำรวจทั้งเว็บแบบผู้ทดสอบ (ใช้เวลานาน ~25 นาที → รันเฉพาะเมื่อสั่ง: npm run test:e2e -- explore [--no-build]): เปิดทุกหน้าที่ลิงก์ถึงได้ของแต่ละบทบาท (บุคคลทั่วไป · แอดมิน · เจ้าหน้าที่ · โค้ช · อคาเดมี · นักกีฬา · สเกาต์)
// ตรวจ: สถานะ HTTP · หน้าข้อผิดพลาด · console error · รูปเสีย · ลิงก์ไปหน้าไม่พบ · บนจอโทรศัพท์ (390px) หน้าเลื่อนซ้ายขวาเกินจอ
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ERROR_TEXT = "ขออภัย เกิดข้อผิดพลาดบางอย่าง";
const NOT_FOUND_TEXT = "ไม่พบหน้าที่คุณต้องการ";
// ไม่กด: ออกจากระบบ · ไฟล์ดาวน์โหลด/ส่งออก · หน้าพิมพ์ · API
const SKIP = /logout|signout|\/api\/|\/export|download|\.(pdf|xlsx|csv|zip|png|jpe?g|webp|svg)(\?|$)|\/print|\/template|[?&]doc=|\/certificate\//i;
const PER_PATTERN = 2;
const LIMIT = 160;

const pattern = (u) => {
  const x = new URL(u);
  const p = x.pathname.replace(/\/\d+(?=\/|$)/g, "/:id").replace(/\/(TID|EV)-\d+/gi, "/:code");
  const keys = [...x.searchParams.keys()].sort().join("&");
  return keys ? `${p}?${keys}` : p;
};

async function seed(ctx) {
  const q = ctx.sql;
  const coach = (await q(`insert into coaches (name_th, surname_th, afc_id, gender, province_code, updated_at) values ('สมชาย','ทดสอบ','AFC-1','MALE','10', now()) returning id`))[0].id;
  await q(
    `insert into license_records (coach_id, license_type, record_type, certificate_no, issue_date, expire_date) values ($1,'C','TRAINING','C-25/0001', now() - interval '200 days', now() + interval '900 days')`,
    [coach],
  );
  const course = (await q(`insert into courses (course_type, license_type, title) values ('LICENSE','B','AFC B Diploma') returning id`))[0].id;
  await q(
    `insert into course_sessions (course_id, name, venue, capacity, status, start_date, end_date, application_deadline) values ($1,'รุ่นที่ 1','กรุงเทพฯ',30,'OPEN', now() + interval '30 days', now() + interval '40 days', now() + interval '10 days')`,
    [course],
  );
  const home = (await q(`insert into g15_teams (name, national_group, national_seed) values ('ทีมเอ','A',1) returning id`))[0].id;
  const away = (await q(`insert into g15_teams (name, national_group, national_seed) values ('ทีมบี','A',2) returning id`))[0].id;
  await q(`insert into g15_players (team_id, first_name_th, last_name_th, jersey_number, position) values ($1,'นักเตะ','ทดสอบ',10,'กองหน้า')`, [home]);
  await q(
    `insert into g15_matches (stage, match_no, round, match_date, home_team_id, away_team_id, status, clock_phase) values ('NATIONAL',1,'รอบแบ่งกลุ่ม', now() + interval '1 day', $1,$2,'SCHEDULED','PRE')`,
    [home, away],
  );
  const academy = await ctx.login("ACADEMY", { email: "explore-academy@test.invalid" });
  const academyId = (await q(`insert into academies (name_en, province, updated_at) values ('Explore Academy','ขอนแก่น', now()) returning id`))[0].id;
  await q(`insert into academy_members (user_id, academy_id, name, status, updated_at) select user_id, $1, 'ผู้ดูแล', 'APPROVED', now() from system_users where email='explore-academy@test.invalid'`, [
    academyId,
  ]);
  await q(`insert into academy_teams (academy_id, name, age_group, updated_at) values ($1,'U12',12, now())`, [academyId]);
  return { coach, academy };
}

// session ของผู้ใช้ที่มีอยู่แล้ว (นักกีฬา/สเกาต์ที่สร้างจากขั้นตอน Talent ID)
async function sessionFor(ctx, emailLike) {
  const u = (await ctx.sql(`select user_id from system_users where email like $1 order by user_id limit 1`, [emailLike]))[0];
  if (!u) return null;
  const token = crypto.randomBytes(24).toString("hex");
  await ctx.sql(`insert into sessions (session_token, user_id, expires_at) values ($1,$2, now() + interval '1 day')`, [token, u.user_id]);
  return token;
}

module.exports = {
  name: "สำรวจทั้งเว็บ: ทุกหน้าที่ลิงก์ถึงได้ · จอคอม + จอโทรศัพท์",
  async run(ctx) {
    const { check, BASE } = ctx;
    if (!process.argv.slice(2).some((a) => a.includes("explore"))) {
      check("ข้าม (รันเฉพาะเมื่อสั่ง npm run test:e2e -- explore)", true);
      return;
    }
    // ข้อมูลจริงของ Talent ID ผ่านหน้าเว็บ (อีเวนต์ · นักกีฬา · ทีม · สเกาต์ · ผลประเมิน)
    console.log("  … สร้างข้อมูล Talent ID ผ่านหน้าเว็บ");
    await require("./talent-id.test.cjs").run(ctx);
    const s = await seed(ctx);

    const roles = [
      {
        who: "บุคคลทั่วไป",
        token: null,
        start: [
          "/",
          "/technical",
          "/talent-id",
          "/thailand-national-team",
          "/g15-womens-series",
          "/academies",
          "/play-and-learn",
          "/grassroots-football",
          "/training-centre",
          "/coach-center",
          "/verify",
          "/news",
          "/courses",
        ],
      },
      { who: "แอดมิน", token: await ctx.login("ADMIN"), start: ["/admin", "/dashboard", "/talent-id/manage", "/academies/manage", "/play-and-learn/manage", "/g15-womens-series/manage"] },
      { who: "เจ้าหน้าที่", token: await ctx.login("STAFF"), start: ["/admin", "/dashboard", "/talent-id/manage"] },
      { who: "โค้ช", token: await ctx.login("COACH", { coachId: s.coach }), start: ["/me"] },
      { who: "อคาเดมี", token: s.academy, start: ["/academies/portal"] },
      { who: "นักกีฬา", token: await sessionFor(ctx, "1101700012344"), start: ["/talent-id/me", "/talent-id"] },
      { who: "สเกาต์", token: await sessionFor(ctx, "scout%"), start: ["/talent-id/scout"] },
    ];

    const OUT = process.env.EXPLORE_OUT || path.join(ctx.artifactsDir, "explore.jsonl");
    const read = () =>
      fs.existsSync(OUT)
        ? fs
            .readFileSync(OUT, "utf8")
            .split(/\r?\n/)
            .filter(Boolean)
            .map((l) => JSON.parse(l))
        : [];
    const log = (o) => fs.appendFileSync(OUT, JSON.stringify(o) + "\n");
    const doneRoles = new Set(
      read()
        .filter((o) => o.t === "done")
        .map((o) => o.who),
    );
    const phoneDone = new Set();
    const issue = (kind, who, url, detail = "") => log({ t: "issue", kind, who, url: url.replace(BASE, ""), detail });

    // EXPLORE_ROLES=แอดมิน,โค้ช → สำรวจเฉพาะบทบาทนั้น (แบ่งรันพร้อมกันหลายเครื่องทดสอบ)
    const only = process.env.EXPLORE_ROLES?.split(",");
    for (const r of roles.filter((x) => !only || only.includes(x.who))) {
      if (doneRoles.has(r.who)) {
        console.log(`  … ข้าม ${r.who} (สำรวจแล้ว)`);
        continue;
      }
      console.log(`  … สำรวจในบทบาท ${r.who}`);
      if (r.who !== "บุคคลทั่วไป" && !r.token) {
        issue("setup", r.who, "-", "สร้าง session ไม่ได้");
        continue;
      }
      const desk = await ctx.page(r.token);
      const phone = await ctx.page(r.token, { width: 390, height: 844 });
      const consoleErrors = [];
      desk.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
      const seen = new Set();
      const perPattern = new Map();
      const queue = r.start.map((u) => ({ url: BASE + u, from: "(start)" }));
      let n = 0;
      while (queue.length && n < LIMIT) {
        const { url, from } = queue.shift();
        const clean = url.split("#")[0];
        if (seen.has(clean)) continue;
        seen.add(clean);
        const pat = pattern(clean);
        const c = perPattern.get(pat) ?? 0;
        if (c >= PER_PATTERN) continue;
        perPattern.set(pat, c + 1);
        n++;
        consoleErrors.length = 0;
        let status = 0;
        try {
          const res = await desk.goto(clean, { waitUntil: "domcontentloaded", timeout: 90_000 });
          status = res ? res.status() : 0;
          await desk.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => {});
        } catch (e) {
          issue("โหลดไม่ขึ้น", r.who, clean, e.message.split("\n")[0]);
          continue;
        }
        const body = await desk
          .locator("body")
          .innerText()
          .catch(() => "");
        log({ t: "page", who: r.who, url: clean.replace(BASE, ""), status });
        if (status >= 500 || body.includes(ERROR_TEXT)) issue("หน้าข้อผิดพลาด", r.who, clean, `${status} · ลิงก์จาก ${from}`);
        else if (status === 404 || body.includes(NOT_FOUND_TEXT)) issue("ลิงก์ไปหน้าไม่พบ", r.who, clean, `ลิงก์จาก ${from}`);
        else if (status >= 400) issue(`HTTP ${status}`, r.who, clean, `ลิงก์จาก ${from}`);
        if (consoleErrors.length) issue("console error", r.who, clean, [...new Set(consoleErrors)].slice(0, 2).join(" | ").slice(0, 300));
        const broken = await desk
          .evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.loading !== "lazy" && i.currentSrc).map((i) => i.currentSrc.slice(0, 120)))
          .catch(() => []);
        if (broken.length) issue("รูปเสีย", r.who, clean, broken.slice(0, 3).join(", "));

        // จอโทรศัพท์: หน้ากว้างเกินจอ → ต้องเลื่อนซ้ายขวา (ตรวจครั้งเดียวต่อรูปแบบหน้า)
        const finalUrl = desk.url();
        if (status < 400 && !phoneDone.has(pat)) {
          phoneDone.add(pat);
          try {
            await phone.goto(finalUrl, { waitUntil: "domcontentloaded", timeout: 90_000 });
            await phone.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => {});
            const over = await phone.evaluate(() => {
              const w = document.documentElement.clientWidth;
              if (document.documentElement.scrollWidth <= w + 1) return null;
              // ตัวที่ล้นจอ (ไม่นับที่อยู่ในกล่องเลื่อนแนวนอนของตัวเอง)
              const inScroller = (el) => {
                for (let p = el.parentElement; p; p = p.parentElement) {
                  const o = getComputedStyle(p).overflowX;
                  if (o === "auto" || o === "scroll" || o === "hidden" || o === "clip") return true;
                }
                return false;
              };
              const bad = [...document.querySelectorAll("body *")].filter((el) => {
                const b = el.getBoundingClientRect();
                return b.width > 0 && b.right > w + 1 && !inScroller(el);
              });
              const name = (el) => `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}.${String(el.className).split(" ").slice(0, 3).join(".")}`;
              return { width: document.documentElement.scrollWidth, el: bad.slice(0, 2).map(name).join(" , ") };
            });
            if (over) issue("โทรศัพท์: หน้ากว้างเกินจอ", r.who, finalUrl, `กว้าง ${over.width}px · ${over.el}`.slice(0, 300));
          } catch (e) {
            issue("โทรศัพท์: โหลดไม่ขึ้น", r.who, finalUrl, e.message.split("\n")[0]);
          }
        }

        // ลิงก์ภายในเว็บในหน้านี้ → คิว
        const links = await desk
          .evaluate(() =>
            [...document.querySelectorAll("a[href]")].map((a) => {
              try {
                return new URL(a.getAttribute("href"), location.href).href;
              } catch {
                return "";
              }
            }),
          )
          .catch(() => []);
        for (const href of links) {
          if (typeof href !== "string" || !href.startsWith(BASE)) continue;
          if (SKIP.test(href)) continue;
          const h = href.split("#")[0];
          if (!seen.has(h)) queue.push({ url: h, from: clean.replace(BASE, "") });
        }
      }
      log({ t: "done", who: r.who, n });
      check(`${r.who}: สำรวจ ${n} หน้า`, n > 0);
      await desk.context().close();
      await phone.context().close();
    }

    const all = read();
    const report = { pages: all.filter((o) => o.t === "page"), issues: all.filter((o) => o.t === "issue") };
    const by = {};
    for (const i of report.issues) (by[i.kind] ??= []).push(i);
    for (const [kind, list] of Object.entries(by))
      check(
        `${kind}: ${list.length} จุด`,
        false,
        list
          .slice(0, 6)
          .map((i) => `${i.who} ${i.url}${i.detail ? ` (${i.detail})` : ""}`)
          .join(" ; "),
      );
    check(`รวมเปิด ${report.pages.length} หน้า · ปัญหา ${report.issues.length} จุด`, report.issues.length === 0);
  },
};
