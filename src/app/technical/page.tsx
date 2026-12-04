import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
// อ่านผ่านตัวเก็บผลซ้ำ (60 วินาที) — หน้าแรกเป็นหน้าที่คนเข้าเยอะที่สุด
import { minuteNow, publicDb as prisma } from "@/lib/cached-db";
import { getCurrentUser } from "@/lib/auth";
import { showPublicly } from "@/lib/academy";
import { ThailandMap } from "@/components/academy/ThailandMap";
import academyTheme from "@/components/academy/public.module.css";
import { loadAcademies } from "@/lib/academy/data";
import { COVER_URL } from "@/lib/brand";
import { getGrassroots } from "@/lib/grassroots";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { NewsSection } from "@/components/news/NewsSection";
import { toNewsItem } from "@/lib/news";
import { ProvinceMap, provinceName } from "@/components/maps/ProvinceMap";
import { HomeHeader } from "@/components/home/HomeHeader";
import { DEPARTMENTS, departmentHref, type Department } from "@/components/home/departments";
import tile from "@/components/home/showcase.module.css";
import { Reveal } from "@/components/g15/Reveal";
import { display } from "@/components/typefaces/display";
import styles from "./home.module.css";
import { ArrowDown, ArrowRight, Lock, Mail, MapPin } from "lucide-react";
import { pageMeta } from "@/lib/seo";
import { OfficialPartners } from "@/components/OfficialPartners";

export const metadata = pageMeta({ description: "ฝ่ายเทคนิค สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์ — พัฒนาผู้ฝึกสอน อคาเดมี และนักฟุตบอลเยาวชนไทย", path: "/technical" });

const h = display.className;
const TZ = { timeZone: "Asia/Bangkok" } as const;
const day = (d: Date) => d.toLocaleDateString("th-TH", { ...TZ, day: "numeric", month: "short", year: "2-digit" });

// แผนที่ผู้ฝึกสอน: ค่าขั้นต่ำของแต่ละช่วงสี (น้ำเงินสีเดียว อ่อน → เข้ม)
const COACH_BINS = [1, 10, 30, 75, 200];
const COACH_COLORS = ["#c3cee4", "#8fa3cf", "#5a76b5", "#2c4a8f", "#0b1f44"];

// สีเน้นของแต่ละหมวด (เส้นใต้ชื่อ + ปุ่มลูกศรบนการ์ด)
const ACCENT: Record<string, string> = {
  coach: "#e3bb63",
  g15: "#a78bfa",
  academy: "#d9b45a",
  play: "#f472b6",
  grassroots: "#4ade80",
  talent: "#facc15",
  data: "#60a5fa",
};

// การ์ดหมวดงานแบบ bento: ขนาดตามความสำคัญ (คอม 4 คอลัมน์ × 3 แถว · มือถือ 2 คอลัมน์ เรียงตำแหน่งแบบเดียวกัน)
const SPAN: Record<string, string> = {
  coach: "col-span-2 lg:row-span-2",
  g15: "col-span-2",
  data: "col-span-2",
};

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user?.role === "COACH") redirect("/me");
  const isStaff = user?.role === "ADMIN" || user?.role === "STAFF";
  // ปัดเป็นนาที: เงื่อนไขที่มีเวลาจะเหมือนกันทั้งนาที → ตัวเก็บผลซ้ำ (publicDb) ใช้ผลเดิมได้
  const now = minuteNow();

  const [announcements, events, coachTotal, academies, g15Teams, g15Played, byProvince, articleAreas] = await Promise.all([
    prisma.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 4 }),
    isStaff ? prisma.event.findMany({ where: { endDate: { gte: now } }, orderBy: { startDate: "asc" }, take: 6 }) : Promise.resolve([]),
    // นิยามเดียวทุกหน้า (หน้าแรก · ศูนย์อบรม · แดชบอร์ด) = ผู้ฝึกสอนที่มีใบอนุญาตอย่างน้อย 1 ใบ — เดิมแต่ละหน้านับต่างกัน (8,121 / 8,118 / 8,115)
    prisma.coach.count({ where: { licenseRecords: { some: {} } } }),
    loadAcademies(now, prisma),
    prisma.g15Team.count(),
    prisma.g15Match.count({ where: { status: "FINISHED" } }),
    prisma.coach.groupBy({ by: ["provinceCode"], where: { provinceCode: { not: null }, licenseRecords: { some: {} } }, _count: { _all: true } }),
    prisma.trainingArticle.groupBy({ by: ["area"], _count: { _all: true } }),
  ]);
  // สถิติฟุตบอลรากหญ้าปีล่าสุด
  const grassroots = getGrassroots().report;
  const publicAcademies = academies.filter((a) => showPublicly(a.active, a.state));
  const academyCount = publicAcademies.length;
  const loggedIn = !!user;
  const dept = Object.fromEntries(DEPARTMENTS.map((d) => [d.key, { href: departmentHref(d, loggedIn), locked: !d.public && !loggedIn }]));
  const articleTotal = articleAreas.reduce((n, a) => n + a._count._all, 0);
  // ตัวเลขเด่นบนการ์ดหมวดงาน
  const tileExtra: Record<string, string> = {
    coach: `${coachTotal.toLocaleString("en-US")} ผู้ฝึกสอนที่มีใบอนุญาต`,
    g15: `${g15Teams} ทีม · ${g15Played} นัด`,
    academy: `${academyCount} อคาเดมีที่ได้รับการรับรอง`,
    play: "เด็กหญิงวัย 5–8 ปี",
    grassroots: `${grassroots.players.total.toLocaleString("en-US")} นักฟุตบอล ปี ${grassroots.year}`,
    talent: "สำหรับเจ้าหน้าที่",
    data: articleTotal ? `${articleTotal} บทความ` : "The Game · Practice · Environment",
  };
  const provinceValues = Object.fromEntries(byProvince.map((r) => [Number(r.provinceCode), r._count._all]));
  const mappedCoaches = byProvince.reduce((n, r) => n + r._count._all, 0);
  const topProvinces = byProvince
    .map((r) => ({ code: Number(r.provinceCode), n: r._count._all }))
    .sort((a, b) => b.n - a.n)
    .slice(0, 8)
    .map((r) => ({ ...r, name: provinceName(r.code) }));

  const headerUser = user
    ? { email: user.email, roleLabel: user.role === "ADMIN" ? "ผู้ดูแลระบบ" : "เจ้าหน้าที่", isAdmin: user.role === "ADMIN", isStaff }
    : null;
  const headerEvents = events.map((e) => ({
    id: e.id,
    title: e.title,
    color: e.color,
    when: day(e.startDate) + (e.endDate.getTime() !== e.startDate.getTime() ? ` – ${day(e.endDate)}` : ""),
  }));
  const newsItems = announcements.map(toNewsItem);

  return (
    <div className="min-h-screen bg-[#f5f4f0] text-slate-900">
      <HomeHeader user={headerUser} events={headerEvents} />

      {/* ===== ฮีโร่: ภาพอาคารสมาคมเต็มจอ (ภาพเดียว เปิดหน้าได้เร็ว) · ชื่อเว็บใหญ่ชิดล่างซ้าย · ขอบล่างโค้งวางบนพื้นหน้า ===== */}
      <section className="relative isolate flex min-h-[88svh] overflow-hidden rounded-b-4xl bg-[#04223a] text-white sm:rounded-b-[3rem] lg:min-h-svh">
        <Image src={COVER_URL} alt="สำนักงานสมาคมกีฬาฟุตบอลแห่งประเทศไทย" fill priority sizes="100vw" className={`-z-30 object-cover object-[62%_40%] ${styles.kenburns}`} />
        {/* ซ้ายเข้มให้อ่านข้อความ · ขวาโปร่งให้เห็นป้ายอาคาร · บนเข้มเล็กน้อยให้เมนูอ่านง่าย · ล่างเข้มรองชื่อเว็บ */}
        <div className="absolute inset-0 -z-20 bg-linear-to-r from-[#04223a] via-[#04223a]/65 to-[#04223a]/5" />
        <div className="absolute inset-0 -z-20 bg-linear-to-t from-[#04223a] via-[#04223a]/25 via-45% to-[#04223a]/55" />
        {/* แสงทองจางๆ มุมล่างซ้าย ใต้ชื่อเว็บ */}
        <div className="absolute -bottom-48 -left-32 -z-10 h-120 w-120 rounded-full bg-amber-400/15 blur-3xl sm:h-160 sm:w-160" />

        <div className="mx-auto flex w-full max-w-7xl flex-col justify-end px-4 pb-10 pt-32 sm:px-6 sm:pb-14 lg:pb-16">
          <p className={`${styles.rise} flex items-center gap-3 text-[13px] font-medium leading-relaxed text-white/75 sm:text-sm`} style={{ animationDelay: "40ms" }}>
            <span className="h-px w-8 flex-none bg-amber-300 sm:w-12" />
            ฝ่ายเทคนิค สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์
          </p>
          <h1 className={`${h} mt-4 text-[3.4rem] font-semibold leading-[0.92] tracking-tight sm:mt-6 sm:text-8xl xl:text-[8.5rem]`}>
            <span className={`${styles.rise} block`} style={{ animationDelay: "100ms" }}>
              FA Thailand
            </span>
            <span className={`${styles.rise} block text-amber-300`} style={{ animationDelay: "160ms" }}>
              Technical
            </span>
          </h1>

          {/* แถวล่าง: คำอธิบาย + ปุ่ม · ขวาสุด (จอใหญ่) เส้นชวนเลื่อนลง */}
          <div className="mt-8 flex items-end justify-between gap-8 border-t border-white/15 pt-6 sm:mt-12 sm:pt-8">
            <div className={`${styles.rise} flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-10`} style={{ animationDelay: "220ms" }}>
              <p className="max-w-sm text-lg font-semibold leading-snug sm:text-xl">พัฒนาผู้ฝึกสอน อคาเดมี และนักฟุตบอลเยาวชนไทย</p>
              <div className="flex flex-wrap gap-2.5 sm:gap-3">
                <a href="#departments" className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full bg-amber-400 px-5 text-[13px] font-semibold text-[#073c5e] shadow-[0_12px_30px_-12px_rgb(251_191_36/0.7)] transition-colors hover:bg-amber-300 sm:min-h-12 sm:px-7 sm:text-sm">
                  สำรวจหมวดงาน
                  <ArrowDown className="h-4 w-4" />
                </a>
                <Link href="/coach-center#courses" className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full bg-white/10 px-5 text-[13px] font-semibold text-white ring-1 ring-white/30 backdrop-blur-md transition-colors hover:bg-white/20 sm:min-h-12 sm:px-7 sm:text-sm">
                  หลักสูตรอบรมผู้ฝึกสอน
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
            <a href="#departments" aria-label="เลื่อนลงไปที่หมวดงาน" className={`${styles.rise} hidden flex-none items-center gap-4 text-sm font-medium text-white/60 transition-colors hover:text-white lg:flex`} style={{ animationDelay: "300ms" }}>
              เลื่อนลงเพื่อสำรวจ
              <span className="relative h-14 w-px overflow-hidden bg-white/20">
                <span className={`${styles.scrollCue} absolute inset-x-0 top-0 h-1/3 bg-amber-300`} />
              </span>
            </a>
          </div>
        </div>
      </section>

      {/* ===== หมวดงาน: การ์ดภาพแบบ bento — ทางเข้าหมวดงานจุดเดียวบนหน้าแรก ===== */}
      <section id="departments" className="scroll-mt-20 px-4 pb-16 pt-16 sm:px-6 sm:pb-24 sm:pt-24 lg:pt-28">
        <span id="categories" className="sr-only" />
        <div className="mx-auto max-w-7xl">
          <Reveal className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
            <div>
              <h2 className={`${h} whitespace-nowrap text-[1.9rem] font-semibold leading-tight text-[#073c5e] sm:text-6xl`}>
                ทุกงานเทคนิค
                <br />
                ในที่เดียว
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-slate-500">
              {DEPARTMENTS.length} หมวดงานของฝ่ายเทคนิค เลือกหมวดที่ต้องการได้เลย — หมวดที่มีรูปกุญแจสำหรับเจ้าหน้าที่ ต้องเข้าสู่ระบบก่อนใช้งาน
            </p>
          </Reveal>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-12 sm:gap-5 lg:auto-rows-76 lg:grid-cols-4">
            {DEPARTMENTS.map((d, i) => (
              <Reveal key={d.key} delay={i * 70} className={`h-full lg:min-h-0 ${d.key === "coach" ? "min-h-84 sm:min-h-104" : "min-h-50 sm:min-h-76"} ${SPAN[d.key] ?? ""}`}>
                <DepartmentTile d={d} href={dept[d.key].href} locked={dept[d.key].locked} big={d.key === "coach"} extra={tileExtra[d.key]} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ===== อคาเดมีทั่วประเทศ: แผนที่เดียวกับหน้าอคาเดมี (กรองระดับ · แตะจังหวัดดูรายชื่อ) ===== */}
      <section className="bg-white px-4 py-14 sm:px-6 sm:py-24">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] lg:gap-14">
          <div className={`${academyTheme.theme} rounded-3xl`}>
            <ThailandMap academies={publicAcademies.map((a) => ({ id: a.id, nameEn: a.nameEn, nameTh: a.nameTh, province: a.province, level: a.level }))} />
          </div>
          <Reveal>
            <h2 className={`${h} text-xl font-semibold text-[#073c5e] sm:text-5xl`}>อคาเดมีทั่วประเทศ</h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-500">
              อคาเดมีที่ได้รับการรับรอง {academyCount.toLocaleString("en-US")} แห่ง — แตะจังหวัดบนแผนที่เพื่อดูรายชื่อ หรือกรองเฉพาะระดับ Gold · Silver · Bronze จากแถบด้านบนของแผนที่
            </p>
            <Link href="/academies#directory" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#073c5e] px-5 text-sm font-semibold text-white hover:bg-[#0a4a73]">
              ดูทำเนียบอคาเดมีทั้งหมด
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ===== ผู้ฝึกสอนทั่วประเทศ ===== */}
      <section className="border-t border-slate-100 bg-white px-4 py-14 sm:px-6 sm:py-24">
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] items-center gap-4 sm:gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
          <Reveal>
            <h2 className={`${h} whitespace-nowrap text-xl font-semibold text-[#073c5e] sm:text-5xl`}>ผู้ฝึกสอนทั่วประเทศ</h2>
            <p className="mt-3 max-w-xl text-[11px] leading-relaxed text-slate-500 sm:mt-4 sm:text-sm">
              จำนวนผู้ฝึกสอนตามจังหวัดที่ระบุไว้ในระบบ ({mappedCoaches.toLocaleString("en-US")} จาก {coachTotal.toLocaleString("en-US")} คน) — ข้อมูลจังหวัดจะครบขึ้นเมื่อผู้ฝึกสอนอัปเดตข้อมูลของตนเอง
            </p>
            {topProvinces.length > 0 && (
              <ol className="mt-5 space-y-2 sm:mt-10 sm:space-y-3.5">
                {topProvinces.map((p, i) => (
                  <li key={p.code} className="grid grid-cols-[0.9rem_minmax(0,1fr)_2.5rem] items-center gap-2 text-xs sm:grid-cols-[1.5rem_8rem_minmax(0,1fr)_3.5rem] sm:gap-3 sm:text-sm">
                    <span className={`${h} text-right tabular-nums ${i < 3 ? "font-semibold text-amber-600" : "text-slate-400"}`}>{i + 1}</span>
                    <span className="truncate font-medium text-slate-800">{p.name}</span>
                    <span className="hidden h-2 overflow-hidden rounded-full bg-slate-100 sm:block">
                      <span className="block h-full rounded-full bg-[#073c5e]" style={{ width: `${(p.n / topProvinces[0].n) * 100}%` }} />
                    </span>
                    <span className="text-right font-semibold tabular-nums text-slate-900">{p.n.toLocaleString("en-US")}</span>
                  </li>
                ))}
              </ol>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-500 sm:mt-8 sm:text-xs" aria-label="คำอธิบายสีแผนที่">
              <span>ผู้ฝึกสอนต่อจังหวัด</span>
              <span className="flex">
                {[{ l: "0", c: "#e6e8ee" }, ...COACH_BINS.map((b, i) => ({ l: i === COACH_BINS.length - 1 ? `${b}+` : String(b), c: COACH_COLORS[i] }))].map((b) => (
                  <span key={b.l} className="flex w-5 flex-col items-center gap-1 sm:w-8">
                    <span className="h-2 w-full" style={{ background: b.c }} />
                    <span className="tabular-nums">{b.l}</span>
                  </span>
                ))}
              </span>
            </div>
          </Reveal>
          <Reveal delay={120} className="mx-auto w-full max-w-sm">
            <ProvinceMap values={provinceValues} bins={COACH_BINS} colors={COACH_COLORS} unit="คน" title={`แผนที่จำนวนผู้ฝึกสอนตามจังหวัด ${mappedCoaches} คน`} />
          </Reveal>
        </div>
      </section>

      <NewsSection items={newsItems} />

      <OfficialPartners />

      {/* ===== ท้ายเว็บ ===== */}
      <footer id="contact" className="bg-[#04223a] text-white/70">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-8 px-4 py-12 sm:grid-cols-3 sm:gap-10 sm:px-6 sm:py-16 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="col-span-2 sm:col-span-3 lg:col-span-1">
            <BrandLogo tone="white" className="h-11 sm:h-14" />
            <p className="mt-5 max-w-sm text-sm leading-relaxed">ฝ่ายเทคนิค สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์</p>
            <p className="mt-4 flex items-center gap-2 text-sm">
              <Mail className="h-4 w-4" />
              technical@fathailand.org
            </p>
            <p className="mt-2 flex items-center gap-2 text-sm">
              <MapPin className="h-4 w-4" />
              กรุงเทพมหานคร ประเทศไทย
            </p>
          </div>
          <FooterCol title="หมวดงาน" links={DEPARTMENTS.slice(0, 4).map((d) => ({ href: departmentHref(d, loggedIn), label: d.title }))} />
          <FooterCol
            title="ผู้ฝึกสอน"
            links={[
              { href: "/coach-center#courses", label: "หลักสูตรอบรม" },
              { href: "/coach-center", label: "ศูนย์อบรมผู้ฝึกสอน" },
              { href: "/coach-center/login", label: "เข้าสู่ระบบผู้ฝึกสอน" },
              { href: "/verify", label: "ตรวจสอบใบอนุญาตผู้ฝึกสอน" },
            ]}
          />
          <FooterCol
            title="อื่นๆ"
            links={[
              { href: "/academies", label: "ทำเนียบอคาเดมี" },
              { href: "/g15-womens-series", label: "G15 Women's Series" },
              { href: "/technical#news", label: "ข่าวประกาศ" },
              { href: "/", label: "หน้าหลัก FA Thailand" },
            ]}
          />
        </div>
        <div className="border-t border-white/10">
          <p className="mx-auto max-w-7xl px-4 py-6 text-xs text-white/45 sm:px-6">© {now.getFullYear()} FA Thailand Technical · สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์</p>
        </div>
      </footer>
    </div>
  );
}

// การ์ดหมวดงาน: ภาพเต็มช่วงบนไล่กลืนลงพื้นสีประจำหมวด · โลโก้วางคร่อมรอยต่อ · ตัวอักษรอยู่บนพื้นสีทึบเสมอ (อ่านง่ายทุกการ์ด)
// ชี้แล้ว: การ์ดยกขึ้น · ภาพซูมช้าๆ · เส้นสีประจำหมวดยืดออก · ปุ่มลูกศรเติมสีและหมุนชี้ขึ้น
function DepartmentTile({ d, href, locked, big, extra }: { d: Department; href: string; locked: boolean; big?: boolean; extra?: string }) {
  const Icon = d.icon;
  return (
    <Link
      href={href}
      style={{ "--tile": d.hex, "--accent": ACCENT[d.key] } as React.CSSProperties}
      className={`${tile.tile} group relative flex h-full flex-col overflow-hidden rounded-3xl bg-(--tile) text-white shadow-[0_24px_48px_-30px_rgb(0_0_0/0.7)] ring-1 ring-black/10 transition-[transform,box-shadow] duration-500 hover:-translate-y-1.5 hover:shadow-[0_36px_60px_-30px_rgb(0_0_0/0.75)]`}
    >
      <div className="relative min-h-20 flex-1 overflow-hidden sm:min-h-28">
        {d.image ? (
          <Image
            src={d.image}
            alt=""
            fill
            sizes={big ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"}
            placeholder={typeof d.image === "string" ? "empty" : "blur"}
            style={d.imagePosition ? { objectPosition: d.imagePosition } : undefined}
            className="object-cover transition-transform duration-1200 ease-out group-hover:scale-110"
          />
        ) : (
          <Icon className="absolute -right-6 -top-6 h-36 w-36 text-white/10" />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-(--tile) via-transparent to-black/30" />
        {locked && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-[11px] font-medium sm:right-4 sm:top-4 sm:px-2 sm:py-1 sm:text-[11px]">
            <Lock className="h-3 w-3" />
            เจ้าหน้าที่
          </span>
        )}
      </div>
      <div className={`relative ${big ? "px-5 pb-5 sm:px-8 sm:pb-8" : "px-3.5 pb-3.5 sm:px-5 sm:pb-5"}`}>
        {/* โลโก้คร่อมรอยต่อภาพกับพื้นสี */}
        <span className={`absolute -top-6 flex h-12 items-center justify-center rounded-xl bg-white px-2 shadow-lg ring-4 ring-(--tile) sm:-top-7 sm:h-14 sm:px-2.5 ${big ? "left-5 sm:left-8" : "left-3.5 sm:left-5"}`}>
          {d.logo ? (
            <Image src={d.logo} alt="" className="h-6 w-auto sm:h-8" />
          ) : d.badge ? (
            <span className="relative h-8 w-8 sm:h-10 sm:w-10">
              <Image src={d.badge} alt="" fill sizes="40px" className="object-contain" />
            </span>
          ) : (
            <Icon className="h-6 w-6" style={{ color: d.hex }} />
          )}
        </span>
        <div className="pt-8 sm:pt-10">
          <span className={`${tile.tileBar} block h-1 rounded-full bg-(--accent)`} />
          <h3 className={`${h} mt-2.5 font-semibold leading-tight sm:mt-3 ${big ? "text-2xl sm:text-5xl" : "text-base sm:text-xl"}`}>{d.title}</h3>
          <p className={`mt-1.5 text-white/75 ${big ? "max-w-md text-sm sm:text-base" : "hidden text-[13px] leading-snug sm:line-clamp-2"}`}>{d.subtitle}</p>
          <div className="mt-3 flex items-center justify-between gap-2 sm:mt-4 sm:gap-3">
            <span className="line-clamp-2 min-w-0 text-xs font-semibold leading-snug text-white/70 sm:truncate">{locked ? (d.guestHref ? "เข้าสู่ระบบ / สมัครสมาชิก" : "เข้าสู่ระบบเพื่อใช้งาน") : extra}</span>
            <span className={`${tile.tileGo} flex h-8 w-8 flex-none items-center justify-center rounded-full bg-white/10 ring-1 ring-white/25 sm:h-10 sm:w-10`}>
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <p className="text-sm font-semibold text-white/55">{title}</p>
      <ul className="mt-2 text-sm sm:mt-3">
        {links.map((l) => (
          <li key={l.label}>
            <Link href={l.href} className="inline-flex min-h-10 items-center py-1 leading-snug hover:text-white sm:min-h-8">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
