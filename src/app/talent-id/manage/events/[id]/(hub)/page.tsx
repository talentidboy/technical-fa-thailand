import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Check, Download, ExternalLink, Printer, QrCode } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { SITE_URL } from "@/lib/seo";
import { ResultForm } from "@/components/ui/ResultForm";
import { setEventStatus } from "@/app/talent-id/manage/actions";
import { ENTRY_STATUS, ON_LIST, POSITION_ORDER, POSITIONS, be, resultVisible } from "@/lib/talent-id/constants";
import { eventPath, hubCounts, hubEvent, nextStep, type EventCounts } from "@/lib/talent-id/event-hub";
import { EVENT_TOOLS, SECRET_TOOLS } from "@/components/talent-id/event-tools";
import { CopyButton } from "@/components/talent-id/ClientBits";
import { QrButton } from "@/components/talent-id/QrDialog";
import { qrSvg } from "@/lib/talent-id/data";
import { Card, Figures, T, tf } from "@/components/talent-id/TidUi";

// ภาพรวมในกล่องอีเวนต์: ขั้นต่อไป (กดทำได้เลย) · กล่องเครื่องมือพร้อมตัวเลข · ความพร้อม (เช็กลิสต์จากข้อมูลจริง)
// · แชร์ลิงก์สมัคร + QR + เอกสารพิมพ์ + Excel · สรุปรายชื่อตามสถานะ · ผู้สมัครแยกตามตำแหน่ง/ปีเกิด/จังหวัด
// ลิงก์เดิมแบบแท็บ (?tab=entries|teams|checkin|scout) พาไปเครื่องมือนั้น
const LEGACY: Record<string, string> = { entries: "applicants", teams: "teams", checkin: "checkin", scout: "scout" };
const DOCS = [
  ["poster", "โปสเตอร์รับสมัคร (มี QR)"],
  ["sheets", "ใบรายชื่อแต่ละทีม"],
  ["slips", "ใบแจ้งทีม / เบอร์ รายคน"],
  ["signin", "ใบลงชื่อมาถึง"],
  ["scout", "ใบให้คะแนนสเกาต์"],
] as const;

export default async function EventOverview({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const [{ id }, { tab }] = await Promise.all([params, searchParams]);
  if (tab && LEGACY[tab]) redirect(eventPath(Number(id), LEGACY[tab]));
  const ev = await hubEvent(id);
  const c = await hubCounts(ev.id);
  const step = nextStep(ev, c);
  const base = eventPath(ev.id);
  const link = `${SITE_URL}/talent-id/events/${ev.code}`;
  const [scouts, players, qr] = await Promise.all([
    prisma.talentEventScout.count({ where: { eventId: ev.id } }),
    prisma.talentEntry.findMany({ where: { eventId: ev.id, status: { in: ON_LIST } }, select: { player: { select: { position: true, birthYear: true, province: true } } } }),
    qrSvg(link),
  ]);

  // ตัวเลขบนกล่องเครื่องมือ: [ค่าหลัก, บรรทัดย่อย, มีงานรอ]
  const figure: Record<string, [React.ReactNode, string, boolean?]> = {
    applicants: [c.total, `รอตรวจ ${c.applied} คน`, c.applied > 0],
    invites: [c.invited, `รอตอบรับ ${c.selected} · ยืนยันแล้ว ${c.confirmed}`, c.selected > 0],
    teams: [`${ev.teamCount} ทีม`, c.unassigned ? `ยังไม่ได้จัดทีม/เบอร์ ${c.unassigned} คน` : `จัดครบ ${c.onList} คน`, c.unassigned > 0],
    checkin: [`${c.arrived}/${c.onList}`, "คนมาถึงแล้ว"],
    scout: [c.evaluated, "คนที่ประเมินแล้ว"],
    results: ["", c.evaluated ? `จัดอันดับจาก ${c.evaluated} คนที่ได้รับการประเมิน` : "ยังไม่มีผลประเมิน"],
    settings: ["", ev.regMode === "INVITE" ? "เรียกตัว / เชิญเท่านั้น" : "เปิดรับสมัคร"],
  };

  // ความพร้อมของอีเวนต์ (ติ๊กเองจากข้อมูล) — กดแต่ละข้อไปเครื่องมือที่แก้ได้
  const ready: { done: boolean; label: string; tool: string }[] = [
    { done: !!ev.eventDate && !!ev.venue, label: "กำหนดวันงานและสถานที่", tool: "settings" },
    { done: !!ev.birthYearFrom, label: "กำหนดช่วงปีเกิดของรุ่น", tool: "settings" },
    { done: scouts > 0, label: scouts ? `มีสเกาต์ประจำอีเวนต์ ${scouts} คน` : "เลือกสเกาต์ประจำอีเวนต์", tool: "settings" },
    { done: c.total > 0, label: ev.regMode === "INVITE" ? "เรียกตัวนักกีฬา" : "มีผู้สมัคร", tool: ev.regMode === "INVITE" ? "invites" : "applicants" },
    { done: c.total > 0 && c.applied === 0, label: "ตรวจผู้สมัครครบทุกคน", tool: "applicants" },
    { done: resultVisible(ev), label: ev.regMode === "INVITE" ? "เปิดให้นักกีฬาเห็นคำเชิญ" : "ประกาศผู้มีสิทธิ์", tool: "" },
    { done: c.onList > 0 && c.unassigned === 0, label: "จัดทีมและเบอร์เสื้อครบ", tool: "teams" },
    { done: c.arrived > 0, label: "ลงทะเบียนวันงาน", tool: "checkin" },
    { done: c.evaluated > 0, label: "สเกาต์ประเมินนักกีฬา", tool: "scout" },
  ];
  const doneCount = ready.filter((r) => r.done).length;

  // ผู้สมัครแยกกลุ่ม (คนที่อยู่ในรายชื่อ)
  const tally = (keys: (string | null)[]) => {
    const m = new Map<string, number>();
    for (const k of keys) m.set(k ?? "", (m.get(k ?? "") ?? 0) + 1);
    return m;
  };
  const pos = tally(players.map((p) => p.player.position));
  const years = tally(players.map((p) => (p.player.birthYear ? String(be(p.player.birthYear)) : null)));
  const prov = tally(players.map((p) => p.player.province));
  const groups = [
    { title: "ตำแหน่ง", rows: [...POSITION_ORDER.map((k) => [POSITIONS[k], pos.get(k) ?? 0] as const), ...(pos.get("") ? [["ไม่ระบุ", pos.get("")!] as const] : [])] },
    {
      title: "ปีเกิด (พ.ศ.)",
      rows: [...years.entries()].sort((a, b) => (a[0] || "9999").localeCompare(b[0] || "9999")).map(([k, n]) => [k || "ไม่ระบุ", n] as const),
    },
    {
      title: "จังหวัด (มากที่สุด 6 อันดับ)",
      rows: [...prov.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([k, n]) => [k || "ไม่ระบุ", n] as const),
    },
  ];

  return (
    <>
      {/* ขั้นต่อไป */}
      <section aria-label="ขั้นต่อไป" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-tid-gold-line bg-tid-gold-wash px-5 py-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-tid-gold-ink">ขั้นต่อไป</p>
          <p className="mt-0.5 text-base font-semibold">{step.text}</p>
        </div>
        {step.status ? (
          <ResultForm action={setEventStatus} quiet>
            <input type="hidden" name="id" value={ev.id} />
            <input type="hidden" name="status" value={step.status} />
            <button className={T.btn}>
              {step.cta} <ArrowRight className="h-4 w-4" />
            </button>
          </ResultForm>
        ) : step.open ? (
          <Link href={`/talent-id/events/${ev.code}`} target="_blank" className={T.btn}>
            {step.cta} <ExternalLink className="h-4 w-4" />
          </Link>
        ) : (
          <Link href={eventPath(ev.id, step.tool)} className={T.btn}>
            {step.cta} <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </section>

      <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_22rem]">
        {/* เครื่องมือ */}
        <section>
          <h3 className="text-base font-semibold">เครื่องมือ</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {EVENT_TOOLS.filter((t) => t.key).map((t) => {
              const [value, sub, due] = figure[t.key];
              return (
                <Link key={t.key} href={eventPath(ev.id, t.key)} className={`${T.card} group flex flex-col p-5 transition-colors hover:border-tid-gold-line`}>
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex items-center gap-2.5">
                      <span className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-tid-raised text-tid-text-2 transition-colors group-hover:bg-tid-gold group-hover:text-tid-on-gold">
                        <t.icon aria-hidden className="h-[18px] w-[18px]" />
                      </span>
                      <b className="text-base">{t.label}</b>
                      {SECRET_TOOLS.includes(t.key) && <span className="text-xs text-tid-red">ลับ</span>}
                    </span>
                    {value !== "" && <span className={`${tf} text-2xl font-bold leading-none`}>{value}</span>}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-tid-muted">{t.desc}</p>
                  <p className={`mt-auto pt-3 text-sm ${due ? "font-semibold text-tid-gold-ink" : "text-tid-dim"}`}>{sub}</p>
                </Link>
              );
            })}
          </div>
        </section>

        <div className="space-y-6">
          {/* ความพร้อม */}
          <Card title="ความพร้อม" action={<span className={`${tf} text-sm text-tid-muted`}>{`${doneCount}/${ready.length}`}</span>}>
            <ul className="-mx-2 -my-1">
              {ready.map((r) => (
                <li key={r.label}>
                  <Link href={eventPath(ev.id, r.tool)} className="flex min-h-10 items-center gap-2.5 rounded-lg px-2 text-sm transition-colors hover:bg-tid-hover">
                    <span className={`grid h-5 w-5 flex-none place-items-center rounded-full ${r.done ? "bg-tid-green-soft text-tid-green" : "border border-tid-line-strong"}`}>
                      {r.done && <Check aria-hidden className="h-3.5 w-3.5" strokeWidth={3} />}
                    </span>
                    <span className={r.done ? "text-tid-muted" : "font-medium"}>{r.label}</span>
                    <span className="sr-only">{r.done ? "(เสร็จแล้ว)" : "(ยังไม่เสร็จ)"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>

          {/* แชร์และเอกสาร */}
          <Card title="แชร์และเอกสาร">
            <p className="text-sm font-semibold">ลิงก์สมัคร / ดูรายละเอียด</p>
            <p className="mt-1 break-all text-xs text-tid-muted">{link}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <CopyButton text={link} label="คัดลอกลิงก์" className={`${T.btn2} min-h-9 px-3 text-xs`} />
              <QrButton svg={qr} title={`QR สมัคร · ${ev.name}`} code={ev.code} note="ให้นักกีฬาสแกนด้วยกล้องมือถือเพื่อดูรายละเอียดและสมัคร" className={`${T.btn2} min-h-9 px-3 text-xs`}>
                <QrCode className="h-4 w-4" /> แสดง QR
              </QrButton>
            </div>
            <ul className="mt-4 border-t border-tid-line-soft pt-1">
              {DOCS.map(([k, label]) => (
                <li key={k}>
                  <Link href={`${base}/print?doc=${k}`} target="_blank" className="flex min-h-10 items-center gap-2.5 border-b border-tid-line-soft text-sm hover:text-tid-gold-ink">
                    <Printer aria-hidden className="h-4 w-4 flex-none text-tid-faint" />
                    <span className="flex-1">{label}</span>
                  </Link>
                </li>
              ))}
              <li>
                <a href={`${base}/export`} className="flex min-h-10 items-center gap-2.5 text-sm hover:text-tid-gold-ink">
                  <Download aria-hidden className="h-4 w-4 flex-none text-tid-faint" />
                  <span className="flex-1">ดาวน์โหลดรายชื่อและผลประเมิน (Excel)</span>
                </a>
              </li>
            </ul>
          </Card>
        </div>
      </div>

      {/* สรุปรายชื่อ */}
      <h3 className="mt-8 text-base font-semibold">สรุปรายชื่อ</h3>
      <Figures className="mt-3" items={Object.entries(ENTRY_STATUS).map(([k, v]) => ({ label: v.label, value: c[k.toLowerCase() as keyof EventCounts] }))} />

      {/* นักกีฬาในรายชื่อแยกกลุ่ม: แท่งสีเดียว ตัวเลขอยู่ท้ายแท่ง */}
      {players.length > 0 && (
        <>
          <h3 className="mt-8 text-base font-semibold">นักกีฬาในรายชื่อ {players.length} คน</h3>
          <div className="mt-3 grid gap-4 lg:grid-cols-3">
            {groups.map((g) => {
              const max = Math.max(1, ...g.rows.map((r) => r[1]));
              return (
                <Card key={g.title} title={g.title}>
                  <ul className="space-y-2.5">
                    {g.rows.map(([label, n]) => (
                      <li key={label} title={`${label}: ${n} คน (${Math.round((n / players.length) * 100)}%)`} className="grid grid-cols-[6.5rem_minmax(0,1fr)_2.5rem] items-center gap-3 text-sm">
                        <span className="truncate text-tid-text-2">{label}</span>
                        <span className="h-2 rounded-r bg-tid-line-soft">
                          <span className="block h-2 rounded-r bg-tid-gold-ink" style={{ width: `${(n / max) * 100}%` }} />
                        </span>
                        <span className={`${tf} text-right font-bold`}>{n}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
