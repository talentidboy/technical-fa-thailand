import { requireArea } from "@/lib/auth";
import Image from "next/image";
import Link from "next/link";
import { FileSpreadsheet, Printer } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { adminGender } from "@/lib/talent-id/data";
import { GENDERS, fullName, posLabel, thDate } from "@/lib/talent-id/constants";
import { IDP_STATUS, currentSeason, idpText } from "@/lib/talent-id/idp";
import { filterQuery, idpSeasons, loadIdpRows, readIdpFilter } from "@/lib/talent-id/idp-data";
import { SelectAll } from "@/components/talent-id/ClientBits";
import { IdpBulkDelete } from "@/components/talent-id/IdpBulkDelete";
import { Card, Empty, FilterTabs, PageHead, Pill, T, tf } from "@/components/talent-id/TidUi";

export const metadata = { title: "IDP แผนพัฒนารายบุคคล — Talent ID" };

// IDP ของทุกคน (ฐานข้อมูลชาย/หญิงตามที่เลือก) · เลือกอีเวนต์ = ทุกคนในอีเวนต์ รวมคนที่ยังไม่เริ่มกรอก
// พิมพ์ / บันทึก PDF และ Excel: ทั้งหมดตามตัวกรอง หรือติ๊กเลือกรายคน
export default async function IdpList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireArea("talent");
  const sp = await searchParams;
  const gender = await adminGender();
  const now = currentSeason();
  const f = readIdpFilter(sp, gender, now);
  const [all, seasons, events] = await Promise.all([
    loadIdpRows({ ...f, status: null, codes: [] }),
    idpSeasons(now),
    prisma.talentEvent.findMany({ where: { gender }, orderBy: { createdAt: "desc" }, select: { id: true, code: true, name: true, ageGroup: true } }),
  ]);
  const st = (r: (typeof all)[number]) => r.idp?.status ?? "NONE";
  const count = (s: string) => all.filter((r) => st(r) === s).length;
  const rows = f.status ? all.filter((r) => st(r) === f.status) : all;
  const withIdp = rows.filter((r) => r.idp).length;
  const base = { ...f, status: null, codes: [] };
  const statusTabs = [
    { key: "", label: "ทั้งหมด", n: all.length },
    { key: "SUBMITTED", label: "รอโค้ชตรวจ", n: count("SUBMITTED") },
    { key: "REVIEWED", label: "ตรวจแล้ว", n: count("REVIEWED") },
    { key: "DRAFT", label: "ร่าง", n: count("DRAFT") },
    ...(f.event ? [{ key: "NONE", label: "ยังไม่เริ่ม", n: count("NONE") }] : []),
  ];
  const ev = events.find((e) => e.id === f.event);
  const view = filterQuery({ ...f, codes: [] });

  return (
    <>
      <PageHead
        title="IDP แผนพัฒนารายบุคคล"
        desc={`นักกีฬากรอกเองที่เมนูเครื่องมือในหน้าของนักกีฬา · โค้ชประเมินและวางแผนที่นี่ · ฐานข้อมูล${GENDERS[gender]} ปี ${f.season}`}
        action={
          <>
            <Link href={`/talent-id/manage/idp/print?${view}`} target="_blank" className={`${T.btn} ${withIdp ? "" : "pointer-events-none opacity-40"}`} aria-disabled={!withIdp}>
              <Printer className="h-4 w-4" /> พิมพ์ / PDF ทั้งหมด ({withIdp})
            </Link>
            <a href={`/talent-id/manage/idp/export?${view}`} className={T.btn2}>
              <FileSpreadsheet className="h-4 w-4" /> Excel ({rows.length})
            </a>
          </>
        }
      />

      {/* ตัวกรอง */}
      <form method="get" className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_minmax(0,1fr)_auto] lg:items-end">
        {f.status && <input type="hidden" name="status" value={f.status} />}
        <label className="block">
          <span className={T.label}>ค้นหา</span>
          <input name="q" defaultValue={f.q ?? ""} placeholder="ชื่อ ชื่อเล่น หรือ Player ID" className={T.input} />
        </label>
        <label className="block">
          <span className={T.label}>อีเวนต์</span>
          <select name="event" defaultValue={f.event ?? ""} className={T.input}>
            <option value="">ทุกคนที่มี IDP</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.code} · {e.name} ({e.ageGroup})
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={T.label}>ปี</span>
          <select name="season" defaultValue={f.season} className={T.input}>
            {seasons.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <button className={T.btn2}>กรอง</button>
      </form>

      <FilterTabs items={statusTabs.map((t) => ({ href: `/talent-id/manage/idp?${filterQuery({ ...base, status: t.key || null })}`, label: t.label, count: t.n, active: (f.status ?? "") === t.key }))} />

      {ev && (
        <p className="mb-4 text-sm text-tid-muted">
          นักกีฬาในอีเวนต์{" "}
          <Link href={`/talent-id/manage/events/${ev.id}`} className="font-semibold text-tid-text hover:text-tid-gold-ink">
            {ev.name}
          </Link>{" "}
          ทุกคน (ผู้สมัครและผู้มีสิทธิ์) — แท็บ &quot;ยังไม่เริ่ม&quot; คือคนที่ยังไม่ได้เปิดแบบฟอร์ม
        </p>
      )}

      <Card>
        {rows.length ? (
          <form method="get" action="/talent-id/manage/idp/print" target="_blank">
            <input type="hidden" name="season" value={f.season} />
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="text-sm text-tid-muted">ติ๊กเลือกแล้ว</span>
              <button className={T.btn2}>
                <Printer className="h-4 w-4" /> พิมพ์ / PDF ที่เลือก
              </button>
              <button formAction="/talent-id/manage/idp/export" formTarget="_self" className={T.btn2}>
                <FileSpreadsheet className="h-4 w-4" /> Excel ที่เลือก
              </button>
              <IdpBulkDelete season={f.season} />
            </div>
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse">
                <thead>
                  <tr>
                    <th className={`${T.th} w-10 pl-5`}>
                      <SelectAll name="p" />
                    </th>
                    <th className={T.th}>นักกีฬา</th>
                    <th className={T.th}>รุ่น · ตำแหน่ง</th>
                    <th className={T.th}>นักกีฬากรอก</th>
                    <th className={T.th}>สถานะ</th>
                    <th className={`${T.th} ${T.wide}`}>อัปเดตล่าสุด</th>
                    <th className={`${T.th} pr-5`} />
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ player: p, idp, progress }) => {
                    const href = `/talent-id/manage/idp/${p.code}?season=${f.season}`;
                    const s = idp ? IDP_STATUS[idp.status] : null;
                    return (
                      <tr key={p.id} className={T.tr}>
                        <td className={`${T.td} pl-5`}>
                          <input type="checkbox" name="p" value={p.code} aria-label={`เลือก ${fullName(p)}`} className={T.check} />
                        </td>
                        <td className={T.td}>
                          <Link href={href} className="flex items-center gap-3">
                            <span className="relative grid h-10 w-9 flex-none place-items-center overflow-hidden rounded-md bg-tid-raised text-sm font-bold text-tid-dim">
                              {p.photoUrl ? <Image src={p.photoUrl} alt="" fill sizes="36px" className="object-cover" /> : p.firstName.slice(0, 1)}
                            </span>
                            <span className="min-w-0">
                              <b className="block truncate font-semibold text-tid-text hover:text-tid-gold-ink">{fullName(p)}</b>
                              <span className={`${tf} text-xs text-tid-muted`}>{p.code}</span>
                              {p.nickname && <span className="text-xs text-tid-muted"> · {p.nickname}</span>}
                            </span>
                          </Link>
                        </td>
                        <td className={`${T.td} text-tid-text-2`}>{[idpText(idp?.data, "age_group"), idpText(idp?.data, "primary_role") || (p.position ? posLabel(p.position) : "")].filter(Boolean).join(" · ") || "—"}</td>
                        <td className={T.td}>
                          <div className="flex items-center gap-2">
                            <span className="h-1.5 w-20 overflow-hidden rounded-full bg-tid-raised">
                              <span className="block h-full rounded-full bg-tid-gold" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
                            </span>
                            <span className={`${tf} text-xs text-tid-muted`}>
                              {progress.done}/{progress.total}
                            </span>
                          </div>
                        </td>
                        <td className={T.td}>{s ? <Pill tone={s.tone}>{s.short}</Pill> : <Pill tone="slate">ยังไม่เริ่ม</Pill>}</td>
                        <td className={`${T.td} ${T.wide} text-tid-muted`}>{idp ? thDate(idp.updatedAt, { day: "numeric", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—"}</td>
                        <td className={`${T.td} pr-5 text-right`}>
                          <Link href={href} className="text-sm font-semibold text-tid-gold-ink hover:underline">
                            {idp ? "เปิด" : "เริ่มกรอกแทน"}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </form>
        ) : (
          <Empty>{f.event ? "ไม่มีนักกีฬาในตัวกรองนี้" : `ยังไม่มีนักกีฬาที่เริ่มกรอก IDP ปี ${f.season} — นักกีฬากรอกได้ที่หน้าของนักกีฬา เมนูเครื่องมือ › IDP แผนพัฒนาตัวเอง หรือเลือกอีเวนต์เพื่อดูทุกคนในอีเวนต์`}</Empty>
        )}
      </Card>
    </>
  );
}
