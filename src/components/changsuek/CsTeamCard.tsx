import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import type { CsTeam } from "@/lib/changsuek";
import { CS_CATS, csBadge, csCat, csTeamPhoto, csTitle } from "@/lib/changsuek-media";
import { TeamArt } from "./CsTeamArt";
import { FormGuide } from "./CsMotion";
import { formOf, h, headCoach, nextOf, thDate } from "./CsUi";

// การ์ดทีมชาติหนึ่งชุด: ภาพ (หรือกราฟิกสนาม) อยู่บน ข้อมูลอยู่ใต้ภาพ ไม่ทับกัน · การ์ดกว้างมาก = ภาพซ้าย ข้อมูลขวา
export function CsTeamCard({ t, today }: { t: CsTeam; today: string }) {
  const cat = csCat(t);
  const photo = csTeamPhoto(t);
  const coach = headCoach(t);
  const next = nextOf(t, today)[0];
  const form = formOf(t);
  const squad = t.players.length;
  return (
    <Link href={`/thailand-national-football-team/${t.slug}`} aria-label={`เข้าหน้า ${csTitle(t)}`} className="group block h-full rounded-[1.75rem] [container-type:inline-size]">
      <article className="flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-linear-to-b from-[#102340] to-[#0A1829] ring-1 ring-white/10 group-hover:ring-[#D21F3C]/70 @min-[52rem]:flex-row">
        <div className="relative aspect-16/9 flex-none overflow-hidden @min-[52rem]:aspect-auto @min-[52rem]:min-h-[24rem] @min-[52rem]:w-3/5">
          {photo ? <Image src={photo} alt={`ภาพ${csTitle(t)}`} fill sizes="(min-width: 1024px) 40rem, (min-width: 640px) 50vw, 100vw" className="object-cover object-[50%_25%]" /> : <TeamArt cat={cat} badge={csBadge(t)} />}
        </div>
        <div className="flex flex-1 flex-col justify-center p-6 sm:p-7">
          <p className="flex items-center gap-2.5 text-xs font-semibold text-[#CDBB7E]">
            <span aria-hidden className="h-1 w-6 -skew-x-[24deg] bg-[#D21F3C]" />
            {CS_CATS.find((c) => c.key === cat)!.label}
          </p>
          <h2 className={`${h} mt-3 text-xl font-semibold normal-case leading-relaxed sm:text-2xl`}>{csTitle(t)}</h2>
          <p className="mt-2 text-sm text-white/60">{coach ? `หัวหน้าผู้ฝึกสอน · ${coach.name}` : "ยังไม่มีข้อมูลหัวหน้าผู้ฝึกสอน"}</p>
          <dl className="mt-5 flex flex-wrap items-end gap-x-8 gap-y-4">
            {squad > 0 && (
              <div>
                <dt className="text-xs text-white/45">นักเตะชุดล่าสุด</dt>
                <dd className={`${h} mt-1 text-3xl font-semibold leading-none`}>{squad}</dd>
              </div>
            )}
            {next && (
              <div className="min-w-0">
                <dt className="text-xs text-white/45">นัดถัดไป</dt>
                <dd className="mt-1 text-sm font-semibold">
                  {next.home === "ไทย" ? next.away : next.home}
                  <span className="font-normal text-white/55"> · {next.date ? thDate(next.date, { day: "numeric", month: "short" }) : "รอกำหนดวัน"}</span>
                </dd>
              </div>
            )}
            {form.length > 0 && (
              <div>
                <dt className="mb-1.5 text-xs text-white/45">ฟอร์มล่าสุด</dt>
                <dd>
                  <FormGuide results={form} />
                </dd>
              </div>
            )}
          </dl>
          <span className="mt-6 inline-flex items-center gap-3 text-sm font-semibold">
            เข้าหน้าทีม
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 group-hover:bg-[#D21F3C]">
              <ArrowRight className="h-5 w-5" />
            </span>
          </span>
        </div>
      </article>
    </Link>
  );
}
