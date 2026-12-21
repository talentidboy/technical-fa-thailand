import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/ui";
import { PlayersBrowser, type BrowserPlayer } from "@/components/fa-admin/nt/PlayersBrowser";
import { CS_TEAMS } from "@/lib/changsuek";
import type { NtPhoto } from "@/lib/fa-cms/nt";

export const metadata = { title: "นักฟุตบอล" };

// ฐานข้อมูลนักฟุตบอลทีมชาติไทย (ทุกทีมใช้ร่วมกัน) — แก้ข้อมูลที่นี่แล้วหน้าทีมทุกชุดที่คนนั้นติดเปลี่ยนตาม
export default async function FaPlayersPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const sp = await searchParams;
  const players = await prisma.ntPlayer.findMany({
    orderBy: { name: "asc" },
    include: { callups: { select: { callup: { select: { team: true, startsOn: true } } } } },
  });
  const short = (slug: string) => CS_TEAMS.find((t) => t.slug === slug)?.short ?? slug;
  const list: BrowserPlayer[] = players.map((p) => {
    const ph = p.photo && typeof p.photo === "object" && !Array.isArray(p.photo) ? (p.photo as NtPhoto) : null;
    const last = p.callups.map((c) => c.callup).sort((a, b) => +b.startsOn - +a.startsOn)[0];
    return {
      id: p.id,
      name: p.name,
      nameEn: p.nameEn,
      gender: p.gender,
      pos: p.pos,
      dob: p.dob?.toISOString().slice(0, 10) ?? null,
      club: p.club,
      caps: p.caps,
      goals: p.goals,
      photo: ph?.src ?? null,
      cut: !!ph?.cut,
      rounds: p.callups.length,
      last: last ? short(last.team) : null,
    };
  });
  // คนที่ติดทีมชาติล่าสุดขึ้นก่อน (ค้นหาได้ทุกคน)
  const lastDate = new Map(players.map((p) => [p.id, Math.max(0, ...p.callups.map((c) => +c.callup.startsOn))]));
  list.sort((a, b) => lastDate.get(b.id)! - lastDate.get(a.id)! || a.name.localeCompare(b.name, "th"));

  return (
    <>
      <PageHeader title="นักฟุตบอล" description="ฐานข้อมูลนักฟุตบอลทีมชาติไทยทุกชุด — แก้รูปหรือข้อมูลที่นี่ หน้าทีมทุกชุดที่คนนั้นติดจะเปลี่ยนตาม · เพิ่มคนเข้ารอบเรียกตัวได้ที่เมนู “ทีมชาติและการเรียกตัว”" />
      <PlayersBrowser players={list} startNew={sp.new === "1"} />
    </>
  );
}
