import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { adminGender } from "@/lib/talent-id/data";
import { GENDERS, POSITIONS, be, fullName, posLabel } from "@/lib/talent-id/constants";
import { Card, Empty, Field, PageHead, Pill, T } from "@/components/talent-id/TidUi";

// ฐานข้อมูลนักกีฬา (PLAYER DATABASE) แยกชาย/หญิงตามสวิตช์ด้านบน: ค้นหา ชื่อ / Player ID / สโมสร / โรงเรียน · กรองตำแหน่ง · ปีเกิด
export default async function PlayersPage({ searchParams }: { searchParams: Promise<{ q?: string; pos?: string; year?: string; page?: string }> }) {
  const gender = await adminGender();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const pos = sp.pos && sp.pos in POSITIONS ? sp.pos : undefined;
  const yearBE = Number(sp.year);
  const page = Math.max(1, Number(sp.page) || 1);
  const where = {
    gender,
    ...(pos ? { position: pos } : {}),
    ...(yearBE > 2400 ? { birthYear: yearBE - 543 } : {}),
    ...(q
      ? {
          OR: [
            { firstName: { contains: q, mode: "insensitive" as const } },
            { lastName: { contains: q, mode: "insensitive" as const } },
            { nickname: { contains: q, mode: "insensitive" as const } },
            { code: { contains: q.toUpperCase() } },
            { club: { contains: q, mode: "insensitive" as const } },
            { school: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
            ...(q.replace(/\D/g, "").length >= 4 ? [{ nationalId: { contains: q.replace(/\D/g, "") } }] : []),
          ],
        }
      : {}),
  };
  const [total, players] = await Promise.all([
    prisma.talentPlayer.count({ where }),
    prisma.talentPlayer.findMany({
      where,
      orderBy: { code: "asc" },
      take: 50,
      skip: (page - 1) * 50,
      include: { _count: { select: { entries: true } }, entries: { where: { evaluations: { some: { watch: true } } }, select: { id: true } } },
    }),
  ]);
  const pages = Math.ceil(total / 50);

  return (
    <>
      <PageHead
        title="ฐานข้อมูลนักกีฬา"
        desc={`Player ID กลางหนึ่งคนต่อหนึ่งบัญชี ใช้สมัครได้ทุกอีเวนต์ · ฐานข้อมูล${GENDERS[gender]} ${total} คน`}
        action={
          <Link href="/talent-id/manage/players/new" className={T.btn}>
            <Plus className="h-4 w-4" /> เพิ่มนักกีฬา
          </Link>
        }
      />
      <Card>
        <form className="flex flex-wrap items-end gap-2.5">
          <Field label="ค้นหานักกีฬา" className="min-w-[min(100%,13rem)] flex-[2]">
            <input name="q" defaultValue={q} placeholder="ชื่อ / Player ID / เลขบัตร / สโมสร / โรงเรียน" className={T.input} />
          </Field>
          <Field label="ตำแหน่ง" className="min-w-[10rem] flex-1">
            <select name="pos" defaultValue={pos ?? ""} className={T.input}>
              <option value="">ทุกตำแหน่ง</option>
              {Object.entries(POSITIONS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <Field label="ปีเกิด (พ.ศ.)">
            <input name="year" type="number" defaultValue={sp.year ?? ""} placeholder="2554" className={`${T.input} w-28`} />
          </Field>
          <button className={T.btn2}>ค้นหา</button>
        </form>
        <div className="mt-[14px] overflow-x-auto">
          {players.length ? (
            <table className="w-full border-collapse md:min-w-[760px]">
              <thead>
                <tr>
                  <th className={T.th}>นักกีฬา</th>
                  <th className={`${T.th} ${T.wide}`}>Player ID</th>
                  <th className={`${T.th} ${T.wide}`}>เพศ</th>
                  <th className={`${T.th} ${T.wide}`}>ปีเกิด</th>
                  <th className={`${T.th} ${T.wide}`}>ตำแหน่ง</th>
                  <th className={`${T.th} ${T.wide}`}>สโมสร / โรงเรียน</th>
                  <th className={`${T.th} text-right`}>อีเวนต์</th>
                </tr>
              </thead>
              <tbody>
                {players.map((p) => (
                  <tr key={p.id} className={T.tr}>
                    <td className={T.td}>
                      <Link href={`/talent-id/manage/players/${p.code}`} className={`${T.link} text-sm`}>
                        {fullName(p)}
                      </Link>
                      {p.entries.length > 0 && (
                        <Pill tone="gold" className="ml-2">
                          ★ น่าจับตามอง
                        </Pill>
                      )}
                      <span className={T.onPhone}>
                        {p.code} · เกิด {be(p.birthYear) ?? "—"} · {posLabel(p.position)}
                      </span>
                      {!p.userId && <small className="block text-tid-muted">เพิ่มโดยเจ้าหน้าที่ (ยังไม่มีบัญชี)</small>}
                    </td>
                    <td className={`${T.td} ${T.wide}`}>{p.code}</td>
                    <td className={`${T.td} ${T.wide}`}>{GENDERS[p.gender as "M" | "F"]}</td>
                    <td className={`${T.td} ${T.wide}`}>{be(p.birthYear) ?? "—"}</td>
                    <td className={`${T.td} ${T.wide}`}>{posLabel(p.position)}</td>
                    <td className={`${T.td} ${T.wide}`}>{[p.club, p.school].filter(Boolean).join(" · ") || "—"}</td>
                    <td className={`${T.td} text-right`}>{p._count.entries}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty>ไม่พบข้อมูล</Empty>
          )}
        </div>
      </Card>
      {pages > 1 && (
        <nav className="mt-4 flex flex-wrap gap-1.5" aria-label="หน้า">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <Link
              key={n}
              href={`?${new URLSearchParams({ ...(q ? { q } : {}), ...(pos ? { pos } : {}), ...(sp.year ? { year: sp.year } : {}), page: String(n) })}`}
              aria-current={n === page ? "page" : undefined}
              className={`rounded-lg px-3 py-1.5 text-sm ${n === page ? "bg-tid-gold font-bold text-tid-on-gold" : "border border-tid-line-mid bg-tid-card text-tid-text-3"}`}
            >
              {n}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
