import Link from "next/link";
import Image from "next/image";
import { UserRound } from "lucide-react";
import { h } from "@/components/fa-home/ui";
import type { CsFixture, CsPerson, CsPlayer, CsTeam } from "@/lib/changsuek";

// ชิ้นส่วนหน้า "ช้างศึก" (ทีมชาติไทย) — โทนเดียวกับเว็บสมาคมฯ: การ์ดมุมโค้ง กรมท่า + ทอง · แดงจากตราช้างศึกเป็นสีเน้นเล็กน้อย
export const CREST = "/changsuek/crest.webp";
export const RED = "#D21F3C";
export const POS_LABEL: Record<string, string> = {
  GK: "ผู้รักษาประตู",
  DF: "กองหลัง",
  MF: "กองกลาง",
  FW: "กองหน้า",
};
export const POS_ORDER = ["GK", "DF", "MF", "FW", null] as const;

const TZ = { timeZone: "Asia/Bangkok" } as const;
export const thDate = (
  iso: string | null,
  opts: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
  },
) =>
  iso
    ? new Date(`${iso}T12:00:00+07:00`).toLocaleDateString("th-TH", {
        ...TZ,
        ...opts,
      })
    : "รอกำหนดวัน";
export const age = (dob: string | null) => {
  if (!dob) return null;
  const d = new Date(`${dob}T00:00:00+07:00`);
  const now = new Date();
  let a = now.getFullYear() - d.getFullYear();
  if (
    now.getMonth() < d.getMonth() ||
    (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())
  )
    a--;
  return a;
};

// ภาพบุคคล (สัดส่วน 4:5) — ไม่มีภาพ: พื้นกรมท่า + ตราช้างศึกจางๆ + ไอคอนคน
export function PersonPhoto({
  p,
  label,
  sizes = "(min-width: 1024px) 15rem, 45vw",
  priority = false,
}: {
  p: CsPerson;
  label?: string | null;
  sizes?: string;
  priority?: boolean;
}) {
  return (
    <div className="relative aspect-4/5 overflow-hidden bg-linear-to-b from-[#123f63] to-[#082941]">
      {p.photo ? (
        <Image
          src={p.photo.src}
          alt={p.name}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]"
        />
      ) : (
        <>
          <Image
            src={CREST}
            alt=""
            width={120}
            height={158}
            aria-hidden
            className="absolute -right-6 -top-4 w-28 rotate-12 opacity-10"
          />
          <UserRound
            aria-hidden
            className="absolute bottom-0 left-1/2 h-3/4 w-3/4 -translate-x-1/2 translate-y-[12%] text-white/12"
            strokeWidth={1.2}
          />
        </>
      )}
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-[#082941]/70 to-transparent" />
      {label && (
        <span
          className={`${h} absolute left-4 top-3 text-3xl font-semibold text-white drop-shadow`}
        >
          {label}
        </span>
      )}
    </div>
  );
}

export function PlayerCard({ p }: { p: CsPlayer }) {
  const a = age(p.dob);
  return (
    <li className="group relative overflow-hidden rounded-3xl bg-white ring-1 ring-black/5 shadow-[0_20px_40px_-30px_rgb(8_41_65/0.5)] transition-transform duration-300 hover:-translate-y-1">
      <PersonPhoto p={p} label={p.no} />
      {p.captain && (
        <span
          title={p.captain === "captain" ? "กัปตันทีม" : "รองกัปตัน"}
          className="absolute right-3 top-3 flex h-8 min-w-8 items-center justify-center rounded-full bg-[#9B8740] px-2 text-xs font-bold text-[#051A2B]"
        >
          {p.captain === "captain" ? "C" : "VC"}
        </span>
      )}
      <div className="p-4">
        <p className={`${h} font-medium leading-snug text-[#0C3A5D]`}>
          {p.name}
        </p>
        {p.club && (
          <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{p.club}</p>
        )}
        {(p.caps != null || a != null) && (
          <p className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-medium text-[#7D6B2C]">
            {a != null && (
              <span className="rounded-full bg-[#F6F4EE] px-2 py-0.5">
                อายุ {a} ปี
              </span>
            )}
            {p.caps != null && (
              <span className="rounded-full bg-[#F6F4EE] px-2 py-0.5">
                {p.caps} นัด
              </span>
            )}
            {p.goals != null && p.goals > 0 && (
              <span className="rounded-full bg-[#F6F4EE] px-2 py-0.5">
                {p.goals} ประตู
              </span>
            )}
          </p>
        )}
      </div>
    </li>
  );
}

export function StaffCard({ p, role }: { p: CsPerson; role: string }) {
  return (
    <li className="group overflow-hidden rounded-3xl bg-white ring-1 ring-black/5">
      <PersonPhoto p={p} sizes="(min-width: 1024px) 12rem, 40vw" />
      <div className="p-4">
        <p className={`${h} font-medium leading-snug text-[#0C3A5D]`}>
          {p.name}
        </p>
        <p className="mt-0.5 text-xs text-[#7D6B2C]">{role}</p>
      </div>
    </li>
  );
}

// แถวนัดแข่ง: วันที่ · รายการ · ทีม-สกอร์-ทีม · สนาม — สกอร์ใส่สีตามผล (ชนะเขียว เสมอเทา แพ้แดง) · ยังไม่แข่ง = "VS"
const RESULT = {
  W: "bg-emerald-600 text-white",
  D: "bg-slate-400 text-white",
  L: "bg-[#D21F3C] text-white",
} as const;
const RESULT_TH = { W: "ชนะ", D: "เสมอ", L: "แพ้" } as const;
export function FixtureRow({ f, team }: { f: CsFixture; team?: string }) {
  const thai = (s: string) => s === "ไทย";
  return (
    <li className="grid gap-3 rounded-3xl bg-white p-4 ring-1 ring-black/5 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-center sm:p-5">
      <div className="flex items-center gap-3 sm:block">
        <p
          className={`${h} text-lg font-semibold leading-tight text-[#0C3A5D]`}
        >
          {thDate(f.date, { day: "numeric", month: "short" })}
        </p>
        <p className="text-xs text-slate-500">
          {f.date ? thDate(f.date, { year: "numeric" }) : ""}
        </p>
        {team && (
          <span className="rounded-full bg-[#F6F4EE] px-2 py-0.5 text-[11px] font-semibold text-[#7D6B2C] sm:mt-1 sm:inline-block">
            {team}
          </span>
        )}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-[#7D6B2C]">{f.comp}</p>
        <div className="mt-1.5 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
          <span
            className={`truncate text-right font-semibold ${thai(f.home) ? "text-[#0C3A5D]" : "text-slate-600"}`}
          >
            {f.home}
          </span>
          {f.score ? (
            <span
              title={f.result ? RESULT_TH[f.result] : undefined}
              className={`${h} whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold ${f.result ? RESULT[f.result] : "bg-[#0C3A5D] text-white"}`}
            >
              {f.score.split(" (")[0]}
            </span>
          ) : (
            <span
              className={`${h} rounded-full bg-[#9B8740]/15 px-3 py-1 text-sm font-semibold text-[#7D6B2C]`}
            >
              VS
            </span>
          )}
          <span
            className={`truncate font-semibold ${thai(f.away) ? "text-[#0C3A5D]" : "text-slate-600"}`}
          >
            {f.away}
          </span>
        </div>
        {(f.venue || f.city || (f.score && f.score.includes("("))) && (
          <p className="mt-1.5 truncate text-center text-xs text-slate-500">
            {f.score && f.score.includes("(") && (
              <span className="mr-2 font-medium text-slate-600">
                {f.score.slice(f.score.indexOf("("))}
              </span>
            )}
            {[f.venue, f.city].filter(Boolean).join(" · ")}
          </p>
        )}
      </div>
    </li>
  );
}

// แถบเลือกทีม (เลื่อนแนวนอนได้บนมือถือ)
export function TeamTabs({
  teams,
  active,
}: {
  teams: CsTeam[];
  active?: string;
}) {
  return (
    <nav
      aria-label="เลือกทีม"
      className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2"
    >
      <Link
        href="/chang-suek"
        aria-current={!active ? "page" : undefined}
        className="min-h-10 flex-none rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-600 ring-1 ring-black/5 hover:text-[#0C3A5D] aria-[current=page]:bg-[#0C3A5D] aria-[current=page]:text-white"
      >
        ภาพรวม
      </Link>
      {teams.map((t) => (
        <Link
          key={t.slug}
          href={`/chang-suek/${t.slug}`}
          aria-current={active === t.slug ? "page" : undefined}
          className="min-h-10 flex-none whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-600 ring-1 ring-black/5 hover:text-[#0C3A5D] aria-[current=page]:bg-[#0C3A5D] aria-[current=page]:text-white"
        >
          {t.short}
        </Link>
      ))}
      <Link
        href="/chang-suek/coaches"
        aria-current={active === "coaches" ? "page" : undefined}
        className="min-h-10 flex-none whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-600 ring-1 ring-black/5 hover:text-[#0C3A5D] aria-[current=page]:bg-[#0C3A5D] aria-[current=page]:text-white"
      >
        ทำเนียบโค้ช
      </Link>
    </nav>
  );
}

// หัวหน้าผู้ฝึกสอนของทีม (จากรายชื่อสตาฟ)
export const headCoach = (t: CsTeam) =>
  t.staff.find((r) => /หัวหน้าผู้ฝึกสอน/.test(r.role))?.people[0] ?? null;
