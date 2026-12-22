import { requireFaUser } from "@/lib/auth";
import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Face, PageHeader, btn, cardCls } from "@/components/fa-admin/ui";
import { CS_TEAMS } from "@/lib/changsuek";
import type { NtPhoto } from "@/lib/fa-cms/nt";

export const metadata = { title: "ทีมชาติและการเรียกตัว" };

const GROUPS = ["ฟุตบอลชาย", "ฟุตบอลหญิง", "ฟุตซอล", "ฟุตบอลชายหาด"];

// เลือกทีม — การ์ดบอกรอบเรียกตัวล่าสุด (= รายชื่อชุดปัจจุบันบนหน้าเว็บ) · ปุ่มลัด "เรียกตัวรอบใหม่"
export default async function FaTeamsPage() {
  await requireFaUser();
  const rounds = await prisma.ntCallup.findMany({
    orderBy: [{ startsOn: "desc" }, { id: "desc" }],
    select: { id: true, team: true, title: true, period: true, _count: { select: { players: true } } },
  });
  const latest = (slug: string) => rounds.find((r) => r.team === slug);

  // รูปนักฟุตบอลบางคนของรอบล่าสุดแต่ละทีม
  const current = CS_TEAMS.map((t) => latest(t.slug)?.id).filter((x) => x !== undefined);
  const faces = await prisma.ntCallup.findMany({ where: { id: { in: current } }, select: { id: true, players: { orderBy: { sort: "asc" }, select: { player: { select: { photo: true } } } } } });
  const photos = (id: number) =>
    (faces.find((x) => x.id === id)?.players ?? [])
      .map(({ player: { photo } }) => (photo && typeof photo === "object" && !Array.isArray(photo) ? (photo as NtPhoto).src : null))
      .filter((x) => x !== null)
      .slice(0, 5);

  return (
    <>
      <PageHeader title="ทีมและการเรียกตัว" description="รอบล่าสุดของแต่ละทีม คือรายชื่อชุดปัจจุบันบนหน้าเว็บ" />
      <div className="space-y-10">
        {GROUPS.map((g) => (
          <section key={g}>
            <h2 className="normal-case mb-3 text-[17px] font-semibold">{g}</h2>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {CS_TEAMS.filter((t) => t.group === g).map((t) => {
                const r = latest(t.slug);
                const pics = r ? photos(r.id) : [];
                return (
                  <li key={t.slug} className={`relative flex flex-col p-5 transition-colors hover:bg-adm-tint ${cardCls}`}>
                    <h3 className="text-lg font-semibold">
                      {/* ทั้งการ์ดกดได้ */}
                      <Link href={`/fa-admin/teams/${t.slug}`} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-adm-blue">
                        {t.short}
                      </Link>
                    </h3>
                    {r ? (
                      <>
                        <p className="mt-1 line-clamp-2 text-[15px] leading-snug">{r.title}</p>
                        <p className="mt-1 text-sm text-adm-soft">{r.period}</p>
                      </>
                    ) : (
                      <p className="mt-1 text-[15px] text-adm-soft">ยังไม่มีรอบเรียกตัว</p>
                    )}
                    <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                      <span className="flex items-center gap-2.5 text-sm text-adm-soft">
                        {pics.length > 0 && (
                          <span className="flex -space-x-2.5">
                            {pics.map((src, i) => (
                              <Face key={i} src={src} size={34} className="ring-2 ring-white" />
                            ))}
                          </span>
                        )}
                        {r && `${r._count.players} คน`}
                      </span>
                      <Link href={`/fa-admin/teams/${t.slug}?new=1`} aria-label={`เรียกตัวรอบใหม่: ${t.short}`} className={`relative ${btn.smallTint}`}>
                        <Plus className="h-4 w-4" />
                        รอบใหม่
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
