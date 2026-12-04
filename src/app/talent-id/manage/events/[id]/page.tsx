import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Printer, Shuffle, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";
import { ResultForm } from "@/components/ui/ResultForm";
import { autoTeams, callUpFromEvents, deleteEvent, invitePlayers, saveTeams, setEventScouts, setEventStatus, undoCheckIn, updateEntries } from "@/app/talent-id/manage/actions";
import { averageGrade } from "@/lib/talent-id/data";
import { ENTRY_STATUS, EVENT_FLOW, EVENT_STATUS, GENDERS, GRADES, ON_LIST, POSITIONS, REG_MODES, be, bibText, fullName, kindLabel, posLabel, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { EventForm } from "@/components/talent-id/EventForm";
import { QrScanner } from "@/components/talent-id/QrScanner";
import { ScoutBoard, type ScoutRow } from "@/components/talent-id/ScoutBoard";
import { SelectAll } from "@/components/talent-id/ClientBits";
import { Empty, EntryStatusPill, Field, PageHead, Pill, T, Tabs, tf } from "@/components/talent-id/TidUi";

// พื้นที่ทำงานของอีเวนต์: ภาพรวม/ขั้นตอน · ผู้สมัคร/เรียกตัว · จัดทีม · ลงทะเบียนหน้างาน · ประเมิน Scout
type Search = { tab?: string; status?: string; q?: string; find?: string };

export default async function EventWorkspace({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const user = await requireStaff();
  const id = Number((await params).id);
  const sp = await searchParams;
  const ev = Number.isInteger(id) ? await prisma.talentEvent.findUnique({ where: { id } }) : null;
  if (!ev) notFound();
  const tab = ["overview", "entries", "teams", "checkin", "scout"].includes(sp.tab ?? "") ? sp.tab! : "overview";
  const counts = Object.fromEntries((await prisma.talentEntry.groupBy({ by: ["status"], where: { eventId: id }, _count: true })).map((g) => [g.status, g._count]));
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const active = (counts.APPLIED ?? 0) + (counts.SELECTED ?? 0) + (counts.CONFIRMED ?? 0);
  const arrived = await prisma.talentEntry.count({ where: { eventId: id, checkedInAt: { not: null } } });
  const base = `/talent-id/manage/events/${id}`;

  return (
    <>
      <Link href="/talent-id/manage/events" className="mb-3 inline-flex items-center gap-1.5 text-sm text-[#5b6470] hover:text-[#1f2328]">
        <ArrowLeft className="h-4 w-4" /> อีเวนต์ทั้งหมด
      </Link>
      <PageHead
        eyebrow={`${ev.code} · ${kindLabel(ev.kind)} · ${GENDERS[ev.gender as "M" | "F"]}`}
        title={ev.name}
        desc={`${ev.ageGroup}${ev.birthYearFrom ? ` (เกิด พ.ศ. ${be(ev.birthYearFrom)}${ev.birthYearTo && ev.birthYearTo !== ev.birthYearFrom ? `–${be(ev.birthYearTo)}` : ""})` : ""} · ${thDate(ev.eventDate, { weekday: "short", day: "numeric", month: "long", year: "numeric" })} · ${sessionLabel(ev.session)}${ev.venue ? ` · ${ev.venue}` : ""}`}
        action={
          <Link href={`/talent-id/events/${ev.code}`} target="_blank" className={T.btn2}>
            <ExternalLink className="h-4 w-4" /> หน้าสาธารณะ
          </Link>
        }
      />
      <StatusBar ev={ev} />
      <Tabs
        base={base}
        active={tab}
        tabs={[
          { key: "overview", label: "ภาพรวม" },
          { key: "entries", label: ev.regMode === "INVITE" ? "เรียกตัว / รายชื่อ" : "ผู้สมัคร / เรียกตัว", count: total },
          { key: "teams", label: "จัดทีม · พิมพ์", count: active },
          { key: "checkin", label: "ลงทะเบียนหน้างาน", count: arrived },
          { key: "scout", label: "ประเมิน Scout" },
        ]}
      />
      {tab === "overview" && <Overview ev={ev} counts={counts} total={total} arrived={arrived} scouts={await prisma.talentScout.findMany({ include: { user: { select: { email: true, isActive: true } }, events: { where: { eventId: id }, select: { eventId: true } } }, orderBy: { name: "asc" } })} />}
      {tab === "entries" && <Entries ev={ev} sp={sp} base={base} />}
      {tab === "teams" && <Teams ev={ev} base={base} />}
      {tab === "checkin" && <CheckIn ev={ev} />}
      {tab === "scout" && <Scout ev={ev} userId={user.id} />}
    </>
  );
}

type Ev = NonNullable<Awaited<ReturnType<typeof prisma.talentEvent.findUnique>>>;

// สถานะอีเวนต์: กดเลือกขั้นไหนก็ได้ทันที (ย้อน/ข้ามได้)
const STATUS_HINT: Record<string, string> = {
  DRAFT: "นักกีฬายังไม่เห็นอีเวนต์",
  OPEN: "นักกีฬาเห็นและกดสมัครได้",
  CLOSED: "ปิดรับสมัคร ตรวจรายชื่อได้",
  ANNOUNCED: "นักกีฬาเห็นผล ทีม เบอร์ และกดยืนยันได้",
  DONE: "จบแล้ว ดูย้อนหลังได้",
};
function StatusBar({ ev }: { ev: Ev }) {
  return (
    <section className={`${T.card} mb-5 p-3`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="px-2 text-xs font-semibold text-[#5b6470]">สถานะอีเวนต์</span>
        {EVENT_FLOW.map((s, k) => (
          <ResultForm key={s} action={setEventStatus} quiet>
            <input type="hidden" name="id" value={ev.id} />
            <input type="hidden" name="status" value={s} />
            <button
              title={STATUS_HINT[s]}
              aria-pressed={ev.status === s}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${ev.status === s ? "bg-[#23272b] text-[#f2c62e]" : "bg-[#f3f4f6] text-[#4b535c] hover:bg-[#fff4cc] hover:text-[#1f2328]"}`}
            >
              <span className={`${tf} text-xs opacity-70`}>{k + 1}</span>
              {EVENT_STATUS[s].label}
            </button>
          </ResultForm>
        ))}
        <span className="ml-auto px-2 text-xs text-[#5b6470]">{STATUS_HINT[ev.status]}</span>
      </div>
    </section>
  );
}

// ---------- ภาพรวม: ขั้นตอน + ตัวเลข + แก้ไขรายละเอียด ----------
type ScoutPick = { id: number; name: string; user: { email: string; isActive: boolean }; events: { eventId: number }[] };
function Overview({ ev, counts, total, arrived, scouts }: { ev: Ev; counts: Record<string, number>; total: number; arrived: number; scouts: ScoutPick[] }) {
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
          {[["ทั้งหมด", total], ...Object.entries(ENTRY_STATUS).map(([k, v]) => [v.label, counts[k] ?? 0]), ["มาถึงแล้ว", arrived]].map(([k, v], i) => (
            <div key={k} className={`${i === 0 ? "rounded-2xl bg-[#23272b] text-white" : T.card} p-4`}>
              <p className={`text-[11px] ${i === 0 ? "text-white/70" : T.muted}`}>{k}</p>
              <p className={`${tf} mt-1 text-3xl font-bold ${i === 0 ? "text-[#8a6200]" : ""}`}>{v}</p>
            </div>
          ))}
        </div>
        <section className={`${T.card} p-5`}>
          <h2 className="font-bold">แก้ไขรายละเอียดอีเวนต์</h2>
          <p className={`mt-1 text-xs ${T.muted}`}>{REG_MODES[ev.regMode as keyof typeof REG_MODES]} · แก้ได้ทุกเมื่อ</p>
          <div className="mt-4">
            <EventForm ev={ev} gender={ev.gender as "M" | "F"} />
          </div>
        </section>
      </div>
      <div className="space-y-4">
        {/* สเกาต์ประจำอีเวนต์: สเกาต์เห็นและประเมินได้เฉพาะอีเวนต์ที่ถูกเลือก */}
        <ResultForm action={setEventScouts} className={`${T.card} p-5`} successText="บันทึกสเกาต์ประจำอีเวนต์แล้ว">
          <input type="hidden" name="eventId" value={ev.id} />
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold">สเกาต์ประจำอีเวนต์</h2>
            <Link href="/talent-id/manage/scouts" className="text-xs text-[#8a6200] hover:underline">
              จัดการบัญชีสเกาต์
            </Link>
          </div>
          {scouts.length ? (
            <>
              <div className="mt-3 max-h-56 space-y-1.5 overflow-y-auto">
                {scouts.map((s) => (
                  <label key={s.id} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="scout" value={s.id} defaultChecked={s.events.length > 0} className="h-4 w-4 accent-[#f2c62e]" />
                    <span className="truncate">{s.name}</span>
                    <span className={`truncate text-[11px] ${T.muted}`}>{s.user.email}</span>
                    {!s.user.isActive && <Pill tone="red">ระงับ</Pill>}
                  </label>
                ))}
              </div>
              <button className={`${T.btn} mt-3`}>บันทึกสเกาต์</button>
            </>
          ) : (
            <p className={`mt-2 text-xs ${T.muted}`}>ยังไม่มีบัญชีสเกาต์ — สร้างในเมนูสเกาต์</p>
          )}
        </ResultForm>
        <details className={`${T.card} p-5`}>
          <summary className="cursor-pointer text-sm font-semibold text-[#b42318]">ลบอีเวนต์นี้</summary>
          <form action={deleteEvent} className="mt-3">
            <input type="hidden" name="id" value={ev.id} />
            <p className={`text-xs ${T.muted}`}>ลบพร้อมรายชื่อและผลประเมินทั้งหมดของอีเวนต์นี้ (ข้อมูลนักกีฬาในฐานข้อมูลยังอยู่)</p>
            <button className={`${T.btnDanger} mt-3`}>
              <Trash2 className="h-4 w-4" /> ยืนยันลบอีเวนต์
            </button>
          </form>
        </details>
      </div>
    </div>
  );
}

// ---------- ผู้สมัคร / เรียกตัว ----------
async function Entries({ ev, sp, base }: { ev: Ev; sp: Search; base: string }) {
  const status = sp.status && sp.status in ENTRY_STATUS ? sp.status : undefined;
  const q = (sp.q ?? "").trim();
  const entries = await prisma.talentEntry.findMany({
    where: {
      eventId: ev.id,
      ...(status ? { status } : {}),
      ...(q ? { player: { OR: [{ firstName: { contains: q, mode: "insensitive" } }, { lastName: { contains: q, mode: "insensitive" } }, { code: { contains: q.toUpperCase() } }, { club: { contains: q, mode: "insensitive" } }] } } : {}),
    },
    include: { player: true },
    orderBy: [{ status: "asc" }, { createdAt: "asc" }],
  });
  const find = (sp.find ?? "").trim();
  const candidates = find
    ? await prisma.talentPlayer.findMany({
        where: {
          gender: ev.gender,
          entries: { none: { eventId: ev.id } },
          OR: [{ firstName: { contains: find, mode: "insensitive" } }, { lastName: { contains: find, mode: "insensitive" } }, { code: { contains: find.toUpperCase() } }, { club: { contains: find, mode: "insensitive" } }, { school: { contains: find, mode: "insensitive" } }],
        },
        take: 30,
        orderBy: { code: "asc" },
      })
    : [];
  const sources = await prisma.talentEvent.findMany({
    where: { gender: ev.gender, id: { not: ev.id }, entries: { some: { evaluations: { some: {} } } } },
    orderBy: { eventDate: "desc" },
    take: 20,
    select: { id: true, name: true, code: true, eventDate: true },
  });

  return (
    <div className="space-y-4">
      <section className={`${T.card} p-5`}>
        <form className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="tab" value="entries" />
          <Field label="ค้นหา ชื่อ / Player ID / สโมสร" className="min-w-0 flex-1">
            <input name="q" defaultValue={q} className={T.input} />
          </Field>
          <Field label="สถานะ">
            <select name="status" defaultValue={status ?? ""} className={T.input}>
              <option value="">ทั้งหมด</option>
              {Object.entries(ENTRY_STATUS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </Field>
          <button className={T.btn2}>กรอง</button>
        </form>
        <ResultForm action={updateEntries} className="mt-4" successText="อัปเดตรายชื่อแล้ว">
          <input type="hidden" name="eventId" value={ev.id} />
          <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-[#f6f7f8] p-2">
            <span className="px-1 text-xs font-semibold text-[#5b6470]">ติ๊กรายชื่อแล้วเปลี่ยนเป็น</span>
            <button name="action" value="SELECT" className={T.btn}>
              ให้สิทธิ์ / เรียกตัว
            </button>
            <button name="action" value="CONFIRM" className={T.btn2}>
              ยืนยันแล้ว
            </button>
            <button name="action" value="DECLINE" className={T.btn2}>
              สละสิทธิ์
            </button>
            <button name="action" value="REJECT" className={T.btn2}>
              ไม่ผ่าน
            </button>
            <button name="action" value="RESET" className={T.btn2}>
              สมัครแล้ว
            </button>
            <button name="action" value="REMOVE" className={`${T.btnDanger} ml-auto`}>
              ลบออกจากอีเวนต์
            </button>
          </div>
          <p className={`mb-2 text-xs ${T.muted}`}>{entries.length} รายชื่อ · เปลี่ยนสถานะได้ทุกทิศทาง กดซ้ำ/ย้อนกลับได้</p>
          {entries.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px]">
                <thead>
                  <tr>
                    <th className={`${T.th} w-10`}>
                      <SelectAll name="entry" />
                    </th>
                    <th className={T.th}>นักกีฬา</th>
                    <th className={T.th}>ปีเกิด</th>
                    <th className={T.th}>ตำแหน่ง</th>
                    <th className={T.th}>สโมสร / โรงเรียน</th>
                    <th className={T.th}>ที่มา</th>
                    <th className={T.th}>สถานะ</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((e) => (
                    <tr key={e.id} className="hover:bg-[#fffbea]">
                      <td className={T.td}>
                        <input type="checkbox" name="entry" value={e.id} aria-label={`เลือก ${fullName(e.player)}`} className="h-4 w-4 accent-[#f2c62e]" />
                      </td>
                      <td className={T.td}>
                        <Link href={`/talent-id/manage/players/${e.player.code}`} className="font-semibold hover:text-[#8a6200]">
                          {fullName(e.player)}
                        </Link>
                        <span className={`block text-xs ${T.muted}`}>{e.player.code}</span>
                      </td>
                      <td className={T.td}>{be(e.player.birthYear) ?? "—"}</td>
                      <td className={T.td}>{posLabel(e.player.position)}</td>
                      <td className={`${T.td} text-xs`}>{[e.player.club, e.player.school].filter(Boolean).join(" · ") || "—"}</td>
                      <td className={`${T.td} text-xs`}>{e.source === "INVITED" ? "เรียกตัว" : e.source === "WALKIN" ? "ลงทะเบียนหน้างาน" : "สมัครเอง"}</td>
                      <td className={T.td}>
                        <EntryStatusPill status={e.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>{ev.regMode === "APPLY" && ev.status === "DRAFT" ? "อีเวนต์ยังเป็นฉบับร่าง — เปิดรับสมัครในแท็บภาพรวม หรือเรียกตัวนักกีฬาด้านล่าง" : "ยังไม่มีรายชื่อ"}</Empty>
          )}
        </ResultForm>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${T.card} p-5`}>
          <h2 className="font-bold">เรียกตัวจากฐานข้อมูลนักกีฬา</h2>
          <p className={`mt-1 text-xs ${T.muted}`}>ค้นหานักกีฬา{GENDERS[ev.gender as "M" | "F"]} แล้วติ๊กเลือก → ได้สิทธิ์ทันที นักกีฬายืนยัน/สละสิทธิ์ในหน้าของตัวเอง</p>
          <form className="mt-3 flex gap-2" action={base}>
            <input type="hidden" name="tab" value="entries" />
            <input name="find" defaultValue={find} placeholder="ชื่อ / Player ID / สโมสร / โรงเรียน" className={T.input} />
            <button className={T.btn2}>ค้นหา</button>
          </form>
          {find && (
            <ResultForm action={invitePlayers} className="mt-3" successText="เรียกตัวแล้ว">
              <input type="hidden" name="eventId" value={ev.id} />
              {candidates.length ? (
                <>
                  <ul className="max-h-80 divide-y divide-[#eef0f2] overflow-y-auto">
                    {candidates.map((p) => (
                      <li key={p.id}>
                        <label className="flex cursor-pointer items-center gap-3 py-2.5 text-sm">
                          <input type="checkbox" name="player" value={p.id} className="h-4 w-4 accent-[#f2c62e]" />
                          <span className="min-w-0 flex-1">
                            <span className="block font-semibold">{fullName(p)}</span>
                            <span className={`block text-xs ${T.muted}`}>
                              {p.code} · เกิด {be(p.birthYear) ?? "—"} · {posLabel(p.position)} · {p.club ?? "—"}
                            </span>
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>
                  <button className={`${T.btn} mt-3`}>เรียกตัวที่เลือก</button>
                </>
              ) : (
                <Empty>ไม่พบนักกีฬาที่ยังไม่อยู่ในอีเวนต์นี้</Empty>
              )}
            </ResultForm>
          )}
        </section>
        <section className={`${T.card} p-5`}>
          <h2 className="font-bold">เรียกจากผลคัดเลือก (เข้าแคมป์)</h2>
          <p className={`mt-1 text-xs ${T.muted}`}>ดึงนักกีฬาที่สเกาต์ติดดาว &quot;น่าจับตามอง&quot; หรือได้เกรดตามที่กำหนด จากอีเวนต์ที่เลือก</p>
          {sources.length ? (
            <ResultForm action={callUpFromEvents} className="mt-3 space-y-3" successText="เรียกตัวแล้ว">
              <input type="hidden" name="eventId" value={ev.id} />
              <div className="max-h-48 space-y-1 overflow-y-auto">
                {sources.map((s) => (
                  <label key={s.id} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="source" value={s.id} className="h-4 w-4 accent-[#f2c62e]" /> {s.name}
                    <span className={`text-xs ${T.muted}`}>
                      {s.code} · {thDate(s.eventDate)}
                    </span>
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <Field label="เกรดอย่างน้อย">
                  <select name="minGrade" defaultValue="B" className={T.input}>
                    {GRADES.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </Field>
                <label className="flex items-center gap-2 pb-2.5 text-sm">
                  <input type="checkbox" name="watch" className="h-4 w-4 accent-[#f2c62e]" /> เฉพาะคนที่ติดดาว
                </label>
              </div>
              <button className={T.btn}>เรียกตัวตามเงื่อนไข</button>
            </ResultForm>
          ) : (
            <div className="mt-3">
              <Empty>ยังไม่มีอีเวนต์ที่มีผลประเมิน</Empty>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

// ---------- จัดทีม ----------
async function Teams({ ev, base }: { ev: Ev; base: string }) {
  const entries = await prisma.talentEntry.findMany({
    where: { eventId: ev.id, status: { in: ON_LIST } },
    include: { player: true },
    orderBy: [{ team: "asc" }, { shirtNo: "asc" }, { id: "asc" }],
  });
  return (
    <div className="space-y-4">
      <section className={`${T.card} flex flex-wrap items-end justify-between gap-3 p-5`}>
        <ResultForm action={autoTeams} className="flex flex-wrap items-end gap-2" successText="แบ่งทีมแล้ว">
          <input type="hidden" name="eventId" value={ev.id} />
          <Field label="จำนวนทีม (1–9)">
            <input name="teamCount" type="number" min={1} max={9} defaultValue={ev.teamCount} className={`${T.input} w-28`} />
          </Field>
          <button className={T.btn}>
            <Shuffle className="h-4 w-4" /> แบ่งทีมอัตโนมัติ
          </button>
        </ResultForm>
        <div className="flex flex-wrap gap-2">
          <Link href={`${base}/print?doc=sheets`} target="_blank" className={T.btn2}>
            <Printer className="h-4 w-4" /> ใบรายชื่อแต่ละทีม
          </Link>
          <Link href={`${base}/print?doc=slips`} target="_blank" className={T.btn2}>
            <Printer className="h-4 w-4" /> ใบแจ้งทีม/เบอร์รายคน
          </Link>
          <Link href={`${base}/print?doc=scout`} target="_blank" className={T.btn2}>
            <Printer className="h-4 w-4" /> ใบให้คะแนนสเกาต์
          </Link>
        </div>
      </section>
      <p className={`text-xs ${T.muted}`}>รวมทุกคนในรายชื่อ (ยกเว้นไม่ผ่าน/สละสิทธิ์) ไม่ต้องรอให้สิทธิ์ก่อน · แบ่งอัตโนมัติกระจายตำแหน่งให้ทุกทีมใกล้เคียงกัน แล้วแก้ทีม/เบอร์/ตำแหน่งเองได้ · เลข 3 หลัก = ทีม × 100 + เบอร์ (ทีม 3 เบอร์ 7 → 307)</p>
      {entries.length ? (
        <ResultForm action={saveTeams} className={`${T.card} overflow-x-auto p-2`} successText="บันทึกการจัดทีมแล้ว">
          <input type="hidden" name="eventId" value={ev.id} />
          <table className="w-full min-w-[720px]">
            <thead>
              <tr>
                <th className={T.th}>เลข 3 หลัก</th>
                <th className={T.th}>นักกีฬา</th>
                <th className={T.th}>ทีม</th>
                <th className={T.th}>เบอร์</th>
                <th className={T.th}>ตำแหน่งวันงาน</th>
                <th className={T.th}>ปีเกิด</th>
                <th className={T.th}>สถานะ</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id}>
                  <td className={`${T.td} ${tf} text-lg font-bold text-[#8a6200]`}>
                    <input type="hidden" name="entry" value={e.id} />
                    {bibText(e.bib)}
                  </td>
                  <td className={T.td}>
                    <span className="font-semibold">{fullName(e.player)}</span>
                    <span className={`block text-xs ${T.muted}`}>
                      {e.player.code} · {posLabel(e.player.position)}
                    </span>
                  </td>
                  <td className={T.td}>
                    <select name={`team_${e.id}`} defaultValue={e.team ?? ""} className={`${T.input} w-24`}>
                      <option value="">—</option>
                      {Array.from({ length: Math.max(ev.teamCount, e.team ?? 0) }, (_, k) => (
                        <option key={k + 1} value={k + 1}>
                          ทีม {k + 1}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className={T.td}>
                    <input name={`shirt_${e.id}`} type="number" min={1} max={99} defaultValue={e.shirtNo ?? ""} className={`${T.input} w-20`} />
                  </td>
                  <td className={T.td}>
                    <select name={`pos_${e.id}`} defaultValue={e.dayPosition ?? e.player.position ?? ""} className={`${T.input} w-36`}>
                      <option value="">—</option>
                      {Object.entries(POSITIONS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className={T.td}>{be(e.player.birthYear) ?? "—"}</td>
                  <td className={T.td}>
                    <EntryStatusPill status={e.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="p-3">
            <button className={T.btn}>บันทึกการจัดทีม</button>
          </div>
        </ResultForm>
      ) : (
        <Empty>ยังไม่มีรายชื่อในอีเวนต์นี้ — เพิ่ม/เรียกตัวในแท็บผู้สมัคร</Empty>
      )}
    </div>
  );
}

// ---------- ลงทะเบียนหน้างาน ----------
async function CheckIn({ ev }: { ev: Ev }) {
  const arrived = await prisma.talentEntry.findMany({ where: { eventId: ev.id, checkedInAt: { not: null } }, include: { player: true }, orderBy: { checkedInAt: "desc" } });
  const expected = await prisma.talentEntry.count({ where: { eventId: ev.id, status: { in: ON_LIST } } });
  return (
    <div className="space-y-4">
      <QrScanner eventId={ev.id} />
      <section className={`${T.card} p-5`}>
        <div className="flex items-center justify-between">
          <h2 className="font-bold">สรุปการมาถึง</h2>
          <Pill tone="green">
            {arrived.length} / {expected} คน
          </Pill>
        </div>
        {arrived.length ? (
          <ul className="mt-3 divide-y divide-[#eef0f2]">
            {arrived.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="flex min-w-0 items-center gap-3">
                  <span className={`${tf} w-12 text-center text-lg font-bold text-[#8a6200]`}>{bibText(e.bib)}</span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{fullName(e.player)}</span>
                    <span className={`block text-xs ${T.muted}`}>
                      {e.player.code} {e.team ? `· ทีม ${e.team} เบอร์ ${e.shirtNo ?? "—"}` : ""}
                    </span>
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <Pill tone="green">{e.checkedInAt!.toLocaleTimeString("th-TH", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit" })}</Pill>
                  <ResultForm action={undoCheckIn} quiet>
                    <input type="hidden" name="entryId" value={e.id} />
                    <input type="hidden" name="eventId" value={ev.id} />
                    <button className="text-xs text-[#5b6470] hover:text-[#1f2328]">ยกเลิก</button>
                  </ResultForm>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-3">
            <Empty>ยังไม่มีการลงทะเบียน</Empty>
          </div>
        )}
      </section>
    </div>
  );
}

// ---------- ประเมิน Scout ----------
async function Scout({ ev, userId }: { ev: Ev; userId: number }) {
  const entries = await prisma.talentEntry.findMany({
    where: { eventId: ev.id, status: { in: ON_LIST } },
    include: { player: true, evaluations: true },
    orderBy: [{ bib: "asc" }, { id: "asc" }],
  });
  const rows: ScoutRow[] = entries.map((e) => {
    const mine = e.evaluations.find((x) => x.scoutId === userId);
    return {
      entryId: e.id,
      bib: e.bib ? bibText(e.bib) : null,
      team: e.team,
      name: fullName(e.player),
      code: e.player.code,
      position: e.dayPosition ?? e.player.position,
      birthYear: e.player.birthYear,
      club: e.player.club,
      checkedIn: !!e.checkedInAt,
      mine: { grade: mine?.grade ?? null, watch: mine?.watch ?? false, note: mine?.note ?? null, attributes: (mine?.attributes as Record<string, number> | null) ?? null },
      scouts: e.evaluations.length,
      avg: averageGrade(e.evaluations.map((x) => x.grade)),
      watchers: e.evaluations.filter((x) => x.watch).length,
    };
  });
  return rows.length ? <ScoutBoard rows={rows} teams={Math.max(ev.teamCount, ...entries.map((e) => e.team ?? 0))} /> : <Empty>ยังไม่มีรายชื่อในอีเวนต์นี้</Empty>;
}
