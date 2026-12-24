import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Check, Download, ExternalLink, Printer, QrCode } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { SITE_URL } from "@/lib/seo";
import { ResultForm } from "@/components/ui/ResultForm";
import { setEventStatus } from "@/app/talent-id/manage/actions";
import { ON_LIST, POSITION_ORDER, be, isPosition, posLabel } from "@/lib/talent-id/constants";
import { eventPath, hubCounts, hubEvent, nextStep } from "@/lib/talent-id/event-hub";
import { EVENT_TOOLS } from "@/components/talent-id/event-tools";
import { CopyButton } from "@/components/talent-id/ClientBits";
import { QrButton } from "@/components/talent-id/QrDialog";
import { qrSvg } from "@/lib/talent-id/data";
import { Card, T, tf } from "@/components/talent-id/TidUi";

// ภาพรวมในกล่องอีเวนต์: ขั้นต่อไป (กดทำได้เลย) · งาน 5 อย่างตามลำดับ · ลิงก์สมัครและเอกสารพิมพ์ · สรุปนักกีฬา (พับไว้)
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

  // งานของอีเวนต์ตามลำดับ: [ตอนนี้เป็นอย่างไร, เสร็จหรือยัง]
  const invite = ev.regMode === "INVITE";
  const work: Record<string, [string, boolean]> = {
    applicants: [
      !c.total
        ? invite
          ? "ยังไม่ได้เรียกตัวใคร"
          : "ยังไม่มีผู้สมัคร"
        : [`${c.onList} คน`, c.applied && `รอตรวจ ${c.applied}`, c.selected && `รอตอบรับ ${c.selected}`, c.confirmed && `ยืนยันแล้ว ${c.confirmed}`].filter(Boolean).join(" · "),
      c.invited > 0 && !c.applied && !c.selected,
    ],
    teams: [!c.onList ? "รอรายชื่อ" : c.unassigned === c.onList ? "ยังไม่ได้จัดทีม" : c.unassigned ? `ยังไม่มีทีมหรือเบอร์ ${c.unassigned} คน` : `จัดครบ ${c.onList} คน`, c.onList > 0 && !c.unassigned],
    checkin: [c.arrived ? `มาแล้ว ${c.arrived} จาก ${c.onList} คน` : "สแกน QR วันงาน", c.arrived > 0 && c.arrived >= c.onList],
    scout: [c.evaluated ? `ประเมินแล้ว ${c.evaluated} จาก ${c.onList} คน` : "ยังไม่มีใครประเมิน", c.evaluated > 0 && c.evaluated >= c.onList],
    results: [c.evaluated ? `จัดอันดับ ${c.evaluated} คนที่ประเมินแล้ว` : "รอผลประเมิน", ev.status === "DONE"],
  };
  // ข้อมูลอีเวนต์ที่ยังขาด (แก้ในตั้งค่า) — ครบแล้วไม่แสดง
  const lacking = ev.status === "DONE" ? [] : [!ev.eventDate && "วันงาน", !ev.venue && "สถานที่", !ev.birthYearFrom && "ช่วงปีเกิด", !scouts && "สเกาต์ประจำอีเวนต์"].filter(Boolean);

  // ผู้สมัครแยกกลุ่ม (คนที่อยู่ในรายชื่อ)
  const tally = (keys: (string | null)[]) => {
    const m = new Map<string, number>();
    for (const k of keys) m.set(k ?? "", (m.get(k ?? "") ?? 0) + 1);
    return m;
  };
  const pos = tally(players.map((p) => p.player.position));
  const years = tally(players.map((p) => (p.player.birthYear ? String(be(p.player.birthYear)) : null)));
  const prov = tally(players.map((p) => p.player.province));
  const posRank = (k: string) => (isPosition(k) ? POSITION_ORDER.indexOf(k) : k ? 98 : 99);
  const groups = [
    { title: "ตำแหน่ง", rows: [...pos.entries()].sort((a, b) => posRank(a[0]) - posRank(b[0])).map(([k, n]) => [k ? posLabel(k) : "ไม่ระบุ", n] as const) },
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

      {lacking.length > 0 && (
        <p className="mt-3 text-sm text-tid-muted">
          ยังไม่ได้ใส่ {lacking.join(" · ")} —{" "}
          <Link href={eventPath(ev.id, "settings")} className="font-semibold text-tid-text underline decoration-tid-underline underline-offset-4">
            ใส่ในตั้งค่า
          </Link>
        </p>
      )}

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        {/* งานตามลำดับ */}
        <ol className={`${T.card} overflow-hidden`}>
          {EVENT_TOOLS.filter((t) => t.key).map((t, k) => {
            const [text, done] = work[t.key];
            const now = step.tool === t.key || (t.key === "applicants" && step.tool === "invites");
            return (
              <li key={t.key} className="border-b border-tid-line-soft last:border-0">
                <Link href={eventPath(ev.id, t.key)} className="flex min-h-[4.5rem] items-center gap-4 px-5 py-3 transition-colors hover:bg-tid-hover">
                  <span className={`${tf} grid h-9 w-9 flex-none place-items-center rounded-full text-base font-bold ${done ? "bg-tid-green-soft text-tid-green" : now ? "bg-tid-gold text-tid-on-gold" : "bg-tid-raised text-tid-text-2"}`}>
                    {done ? <Check role="img" aria-label="เสร็จแล้ว" className="h-5 w-5" strokeWidth={3} /> : k + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block">{t.label}</b>
                    <span className="block text-sm text-tid-muted">{text}</span>
                  </span>
                  <ArrowRight aria-hidden className="h-4 w-4 flex-none text-tid-faint" />
                </Link>
              </li>
            );
          })}
        </ol>

        <div>
          {/* แชร์และเอกสาร */}
          <Card title="แชร์และเอกสาร">
            <p className="text-sm font-semibold">ลิงก์สมัคร / ดูรายละเอียด</p>
            <p className="mt-1 break-all text-xs text-tid-muted">{link}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <CopyButton text={link} label="คัดลอกลิงก์" className={`${T.btn2} min-h-9 px-3 text-xs`} />
              <Link href={`/talent-id/events/${ev.code}`} target="_blank" className={`${T.btn2} min-h-9 px-3 text-xs`}>
                <ExternalLink className="h-4 w-4" /> เปิดดู
              </Link>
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

      {/* นักกีฬาในรายชื่อแยกกลุ่ม (พับไว้): แท่งสีเดียว ตัวเลขอยู่ท้ายแท่ง */}
      {players.length > 0 && (
        <details className="mt-6">
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold">ดูสรุปตำแหน่ง ปีเกิด และจังหวัดของนักกีฬา {players.length} คน</summary>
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
        </details>
      )}
    </>
  );
}
