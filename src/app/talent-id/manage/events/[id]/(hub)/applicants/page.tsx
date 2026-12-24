import { requireArea } from "@/lib/auth";
import Link from "next/link";
import { Download, UserPlus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ResultForm } from "@/components/ui/ResultForm";
import { ListSwitch } from "@/components/talent-id/EventTabs";
import { updateEntries } from "@/app/talent-id/manage/actions";
import { ENTRY_STATUS, POSITIONS, be, fullName, posLabel } from "@/lib/talent-id/constants";
import { SelectAll } from "@/components/talent-id/ClientBits";
import { eventPath, hubCounts, hubEvent } from "@/lib/talent-id/event-hub";
import { Card, Empty, EntryStatusPill, Field, T } from "@/components/talent-id/TidUi";

// ผู้สมัคร (ในกล่องอีเวนต์): กรองชื่อ/Player ID/สถานะ · ติ๊กแล้วให้สิทธิ์ (หรือเปลี่ยนสถานะได้ทุกทิศทาง)
type Search = { q?: string; status?: string; pos?: string };

export default async function ApplicantsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  await requireArea("talent");
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const ev = await hubEvent(id);
  const status = sp.status && sp.status in ENTRY_STATUS ? sp.status : undefined;
  const q = (sp.q ?? "").trim();
  const pos = sp.pos && sp.pos in POSITIONS ? sp.pos : undefined;
  const entries = await prisma.talentEntry.findMany({
    where: {
      eventId: ev.id,
      ...(status ? { status } : {}),
      ...(pos || q
        ? {
            player: {
              ...(pos ? { position: pos } : {}),
              ...(q
                ? {
                    OR: [
                      { firstName: { contains: q, mode: "insensitive" } },
                      { lastName: { contains: q, mode: "insensitive" } },
                      { code: { contains: q.toUpperCase() } },
                      { club: { contains: q, mode: "insensitive" } },
                      { school: { contains: q, mode: "insensitive" } },
                    ],
                  }
                : {}),
            },
          }
        : {}),
    },
    include: { player: { omit: { extra: true } } },
    orderBy: [{ status: "asc" }, { createdAt: "asc" }],
  });

  return (
    <>
      <ListSwitch id={ev.id} waiting={(await hubCounts(ev.id)).selected} />
      <form className="flex flex-wrap items-end gap-3">
        <Field label="ค้นหาชื่อ / Player ID / สโมสร" className="min-w-[min(100%,13rem)] flex-[2]">
          <input name="q" defaultValue={q} placeholder="ค้นหา..." className={T.input} />
        </Field>
        <Field label="สถานะ" className="min-w-[10rem] flex-1">
          <select name="status" defaultValue={status ?? ""} className={T.input}>
            <option value="">ทั้งหมด</option>
            {Object.entries(ENTRY_STATUS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="ตำแหน่ง" className="min-w-[9rem] flex-1">
          <select name="pos" defaultValue={pos ?? ""} className={T.input}>
            <option value="">ทุกตำแหน่ง</option>
            {Object.entries(POSITIONS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Field>
        <button className={T.btn2}>กรอง</button>
        <span className="ml-auto flex flex-wrap gap-2">
          <a href={`${eventPath(ev.id)}/export`} className={T.btn2}>
            <Download className="h-4 w-4" /> Excel
          </a>
          <Link href={eventPath(ev.id, "invites")} className={T.btn2}>
            <UserPlus className="h-4 w-4" /> เพิ่ม / เรียกตัว
          </Link>
        </span>
      </form>

      <Card className="mt-4">
        {/* ติ๊กรายชื่อแล้วกดปุ่ม: ปุ่มหลักคือให้สิทธิ์ · ปุ่มอื่นเปลี่ยนสถานะเป็นแบบนั้น · ลบอยู่ท้ายสุด */}
        <ResultForm action={updateEntries} successText="อัปเดตรายชื่อแล้ว">
          <input type="hidden" name="eventId" value={ev.id} />
          <div className="sticky top-16 z-20 -mx-5 mb-2 flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-tid-line-soft bg-tid-card px-5 py-3">
            <span className="text-sm font-semibold">{entries.length} รายชื่อ</span>
            <button name="action" value="SELECT" className={T.btn}>
              ให้สิทธิ์ผู้ที่เลือก
            </button>
            <span className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-sm text-tid-dim">หรือเปลี่ยนเป็น</span>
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
                กลับเป็นสมัครแล้ว
              </button>
            </span>
            <button name="action" value="REMOVE" className="ml-auto inline-flex min-h-10 items-center px-2 text-sm text-tid-red underline-offset-4 hover:underline">
              ลบออกจากอีเวนต์
            </button>
          </div>
          {entries.length ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse md:min-w-[760px]">
                <thead>
                  <tr>
                    <th className={`${T.th} w-10`}>
                      <SelectAll name="entry" />
                    </th>
                    <th className={T.th}>นักกีฬา</th>
                    <th className={`${T.th} ${T.wide}`}>Player ID</th>
                    <th className={`${T.th} ${T.wide}`}>ปีเกิด</th>
                    <th className={`${T.th} ${T.wide}`}>ตำแหน่ง</th>
                    <th className={`${T.th} ${T.wide}`}>สโมสร / โรงเรียน</th>
                    <th className={`${T.th} ${T.wide}`}>ที่มา</th>
                    <th className={T.th}>สถานะ</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((e) => (
                    <tr key={e.id} className={T.tr}>
                      <td className={T.td}>
                        <input type="checkbox" name="entry" value={e.id} aria-label={`เลือก ${fullName(e.player)}`} className={T.check} />
                      </td>
                      <td className={T.td}>
                        <Link href={`/talent-id/manage/players/${e.player.code}`} className={`${T.link} text-sm`}>
                          {fullName(e.player)}
                        </Link>
                        <span className={T.onPhone}>
                          {e.player.code} · เกิด {be(e.player.birthYear) ?? "—"} · {posLabel(e.player.position)}
                        </span>
                      </td>
                      <td className={`${T.td} ${T.wide}`}>{e.player.code}</td>
                      <td className={`${T.td} ${T.wide}`}>{be(e.player.birthYear) ?? "—"}</td>
                      <td className={`${T.td} ${T.wide}`}>{posLabel(e.player.position)}</td>
                      <td className={`${T.td} ${T.wide}`}>{[e.player.club, e.player.school].filter(Boolean).join(" · ") || "—"}</td>
                      <td className={`${T.td} ${T.wide}`}>{e.source === "INVITED" ? "เรียกตัว" : e.source === "WALKIN" ? "ลงทะเบียนหน้างาน" : "สมัครเอง"}</td>
                      <td className={T.td}>
                        <EntryStatusPill status={e.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>{ev.regMode === "APPLY" && ev.status === "DRAFT" ? "อีเวนต์ยังเป็นฉบับร่าง — กด “เปิดรับสมัคร” ที่ปุ่มเปลี่ยนสถานะด้านบน หรือเรียกตัวนักกีฬาในหน้าเรียกตัว" : "ยังไม่มีผู้สมัครในอีเวนต์นี้"}</Empty>
          )}
        </ResultForm>
      </Card>
    </>
  );
}
