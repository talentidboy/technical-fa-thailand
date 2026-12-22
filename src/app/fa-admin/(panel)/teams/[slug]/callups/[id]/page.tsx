import { requireFaUser } from "@/lib/auth";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/fa-admin/ui";
import { CallupEditor, type Entry } from "@/components/fa-admin/nt/CallupEditor";
import { baseTeam } from "@/lib/fa-cms/defaults";
import { teamGender, type NtPhoto } from "@/lib/fa-cms/nt";
import type { PlayerRow } from "@/app/fa-admin/nt-actions";
import type { Prisma } from "@/generated/prisma/client";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const r = await prisma.ntCallup.findUnique({ where: { id: Number((await params).id) || 0 }, select: { title: true } });
  return { title: r?.title ?? "ไม่พบรอบ" };
}

type P = { id: number; name: string; nameEn: string | null; gender: string; pos: string | null; dob: Date | null; club: string | null; caps: number | null; goals: number | null; photo: Prisma.JsonValue | null };
const row = (p: P): PlayerRow => {
  const ph = p.photo && typeof p.photo === "object" && !Array.isArray(p.photo) ? (p.photo as NtPhoto) : null;
  return { id: p.id, name: p.name, nameEn: p.nameEn, gender: p.gender, pos: p.pos, dob: p.dob?.toISOString().slice(0, 10) ?? null, club: p.club, caps: p.caps, goals: p.goals, photo: ph?.src ?? null, cut: !!ph?.cut };
};
const SELECT = { id: true, name: true, nameEn: true, gender: true, pos: true, dob: true, club: true, caps: true, goals: true, photo: true } as const;

// รอบเรียกตัวหนึ่งรอบ: เพิ่ม/เอาออกรายชื่อ · เบอร์เสื้อ · กัปตัน · แก้ข้อมูลรอบ
export default async function FaCallupPage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  await requireFaUser();
  const { slug, id } = await params;
  const t = baseTeam(slug);
  const r = t ? await prisma.ntCallup.findFirst({ where: { id: Number(id) || 0, team: slug }, include: { players: { orderBy: { sort: "asc" }, include: { player: { select: SELECT } } } } }) : null;
  if (!t || !r) notFound();
  const gender = teamGender(t.group);
  const [latest, pool] = await Promise.all([
    prisma.ntCallup.findFirst({ where: { team: slug }, orderBy: [{ startsOn: "desc" }, { id: "desc" }], select: { id: true } }),
    prisma.ntPlayer.findMany({ where: { gender }, orderBy: { name: "asc" }, select: SELECT }),
  ]);
  const entries: Entry[] = r.players.map((e) => ({ ...row(e.player), no: e.no, captain: e.captain, entryClub: e.club }));
  const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

  return (
    <>
      <PageHeader back={{ href: `/fa-admin/teams/${slug}`, label: `${t.short}` }} title={r.title} />
      <CallupEditor
        // ห้ามผูกกับ updatedAt: เพิ่มคนทีละคนแล้วช่องค้นหา/ตัวกรองจะถูกล้างทุกครั้ง
        key={r.id}
        callup={{ id: r.id, team: slug, title: r.title, startsOn: iso(r.startsOn)!, endsOn: iso(r.endsOn), venue: r.venue, period: r.period, isLatest: latest?.id === r.id }}
        entries={entries}
        pool={pool.map(row)}
        gender={gender}
      />
    </>
  );
}
