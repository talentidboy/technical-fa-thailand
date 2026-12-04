import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { adminGender } from "@/lib/talent-id/data";
import { GENDERS, POSITIONS, be, fullName, posLabel } from "@/lib/talent-id/constants";
import { Empty, Field, PageHead, Pill, T, tf } from "@/components/talent-id/TidUi";

// ฐานข้อมูลนักกีฬา (แยกชาย/หญิงตามสวิตช์ด้านบน): ค้นหา ชื่อ / Player ID / สโมสร / โรงเรียน · กรองตำแหน่ง · ปีเกิด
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
        eyebrow="Player Database"
        title={`ฐานข้อมูลนักกีฬา · ${GENDERS[gender]}`}
        desc="Player ID ถาวร 1 คนต่อ 1 หมายเลข ใช้สมัครและถูกเรียกได้ทุกอีเวนต์"
        action={
          <Link href="/talent-id/manage/players/new" className={T.btn}>
            <Plus className="h-4 w-4" /> เพิ่มนักกีฬา
          </Link>
        }
      />
      <form className={`${T.card} mb-4 flex flex-wrap items-end gap-3 p-4`}>
        <Field label="ค้นหา ชื่อ / Player ID / สโมสร / โรงเรียน" className="min-w-0 flex-1">
          <input name="q" defaultValue={q} className={T.input} />
        </Field>
        <Field label="ตำแหน่ง">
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
      <div className={`${T.card} overflow-x-auto`}>
        {players.length ? (
          <table className="w-full min-w-[720px]">
            <thead>
              <tr>
                <th className={T.th}>Player ID</th>
                <th className={T.th}>นักกีฬา</th>
                <th className={T.th}>ปีเกิด</th>
                <th className={T.th}>ตำแหน่ง</th>
                <th className={T.th}>สโมสร / โรงเรียน</th>
                <th className={`${T.th} text-right`}>อีเวนต์</th>
              </tr>
            </thead>
            <tbody>
              {players.map((p) => (
                <tr key={p.id} className="hover:bg-[#fffbea]">
                  <td className={`${T.td} ${tf} font-bold text-[#8a6200]`}>{p.code}</td>
                  <td className={T.td}>
                    <Link href={`/talent-id/manage/players/${p.code}`} className="font-semibold hover:text-[#8a6200]">
                      {fullName(p)}
                    </Link>
                    {p.entries.length > 0 && (
                      <Pill tone="gold" className="ml-2">
                        ★ น่าจับตามอง
                      </Pill>
                    )}
                    {!p.userId && <span className={`block text-[11px] ${T.muted}`}>เพิ่มโดยเจ้าหน้าที่ (ยังไม่มีบัญชี)</span>}
                  </td>
                  <td className={T.td}>{be(p.birthYear) ?? "—"}</td>
                  <td className={T.td}>{posLabel(p.position)}</td>
                  <td className={`${T.td} text-xs`}>{[p.club, p.school].filter(Boolean).join(" · ") || "—"}</td>
                  <td className={`${T.td} text-right`}>{p._count.entries}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="p-5">
            <Empty>ไม่พบนักกีฬา</Empty>
          </div>
        )}
      </div>
      {pages > 1 && (
        <nav className="mt-4 flex flex-wrap gap-1.5">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <Link key={n} href={`?${new URLSearchParams({ ...(q ? { q } : {}), ...(pos ? { pos } : {}), ...(sp.year ? { year: sp.year } : {}), page: String(n) })}`} className={`rounded-lg px-3 py-1.5 text-sm ${n === page ? "bg-[#f2c62e] font-bold text-[#1f2328]" : "bg-[#f3f4f6]"}`}>
              {n}
            </Link>
          ))}
        </nav>
      )}
      <p className={`mt-3 text-xs ${T.muted}`}>ทั้งหมด {total} คน</p>
    </>
  );
}
