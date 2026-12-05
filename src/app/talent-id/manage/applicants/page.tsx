import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ResultForm } from "@/components/ui/ResultForm";
import { updateEntries } from "@/app/talent-id/manage/actions";
import { ENTRY_STATUS, be, fullName, posLabel } from "@/lib/talent-id/constants";
import { SelectAll } from "@/components/talent-id/ClientBits";
import { StatusBar } from "@/components/talent-id/StatusBar";
import { EventBar, NoEvent, workspaceEvent } from "@/components/talent-id/Workspace";
import { Card, Empty, EntryStatusPill, Field, PageHead, T } from "@/components/talent-id/TidUi";

// ผู้สมัครอีเวนต์ (APPLICATIONS): กรองชื่อ/Player ID/สถานะ · ติ๊กแล้วให้สิทธิ์ (หรือเปลี่ยนสถานะได้ทุกทิศทาง)
type Search = { event?: string; q?: string; status?: string };

export default async function ApplicantsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const { ev, options } = await workspaceEvent(sp.event);
  const head = <PageHead title="ผู้สมัครอีเวนต์" desc="ตรวจรายชื่อ กรองตามรุ่น ตำแหน่ง และสถานะก่อนประกาศสิทธิ์" />;
  if (!ev)
    return (
      <>
        {head}
        <NoEvent />
      </>
    );

  const status = sp.status && sp.status in ENTRY_STATUS ? sp.status : undefined;
  const q = (sp.q ?? "").trim();
  const entries = await prisma.talentEntry.findMany({
    where: {
      eventId: ev.id,
      ...(status ? { status } : {}),
      ...(q
        ? {
            player: {
              OR: [
                { firstName: { contains: q, mode: "insensitive" } },
                { lastName: { contains: q, mode: "insensitive" } },
                { code: { contains: q.toUpperCase() } },
                { club: { contains: q, mode: "insensitive" } },
                { school: { contains: q, mode: "insensitive" } },
              ],
            },
          }
        : {}),
    },
    include: { player: true },
    orderBy: [{ status: "asc" }, { createdAt: "asc" }],
  });

  return (
    <>
      {head}
      <EventBar ev={ev} options={options} />
      <StatusBar ev={ev} />
      <form className="mt-6 flex flex-wrap items-end gap-3">
        <input type="hidden" name="event" value={ev.id} />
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
        <button className={T.btn2}>กรอง</button>
      </form>

      <Card className="mt-4">
        {/* ติ๊กรายชื่อแล้วกดปุ่ม: ปุ่มหลักคือให้สิทธิ์ · ปุ่มอื่นเปลี่ยนสถานะเป็นแบบนั้น · ลบอยู่ท้ายสุด */}
        <ResultForm action={updateEntries} successText="อัปเดตรายชื่อแล้ว">
          <input type="hidden" name="eventId" value={ev.id} />
          <div className="sticky top-16 z-20 -mx-5 mb-2 flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-[#23282b] bg-[#151819] px-5 py-3">
            <span className="text-sm font-semibold">{entries.length} รายชื่อ</span>
            <button name="action" value="SELECT" className={T.btn}>
              ให้สิทธิ์ผู้ที่เลือก
            </button>
            <span className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-sm text-[#8b9499]">หรือเปลี่ยนเป็น</span>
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
            <button name="action" value="REMOVE" className="ml-auto inline-flex min-h-10 items-center px-2 text-sm text-[#ff9b9b] underline-offset-4 hover:underline">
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
            <Empty>{ev.regMode === "APPLY" && ev.status === "DRAFT" ? "อีเวนต์ยังเป็นฉบับร่าง — กด “เปิดรับสมัคร” ในแถบสถานะด้านบน หรือเรียกตัวนักกีฬาในหน้าเรียกตัว / คำเชิญ" : "ยังไม่มีผู้สมัครในอีเวนต์นี้"}</Empty>
          )}
        </ResultForm>
      </Card>
    </>
  );
}
