import Link from "next/link";
import { FINISHED } from "@/lib/match-center/thai";
import type { CardTeam, MatchCardData } from "@/lib/match-center/view";
import type { Category } from "@/lib/match-center/types";
import { TeamLogo } from "./TeamLogo";

const TABS: { key: Category; label: string }[] = [
  { key: "men", label: "ฟุตบอลชาย" },
  { key: "women", label: "ฟุตบอลหญิง" },
];
export const listHref = (category: Category) => (category === "men" ? "/thailand-national-football-team/match-center" : "/thailand-national-football-team/match-center?c=women");

export function CategoryPills({ active }: { active: Category }) {
  return (
    <nav aria-label="เลือกประเภททีม" className="flex justify-center gap-2">
      {TABS.map((t) => (
        <Link
          key={t.key}
          href={listHref(t.key)}
          replace
          scroll={false}
          aria-current={t.key === active ? "page" : undefined}
          className={`inline-flex min-h-11 items-center rounded-full px-6 text-sm font-semibold ${t.key === active ? "bg-[#D21F3C] text-white" : "bg-[#1E1E1E] text-white/65 hover:text-white"}`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

function Row({ team, upcoming }: { team: CardTeam; upcoming: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <TeamLogo src={team.logo} size={28} />
      <span className={`min-w-0 flex-1 truncate ${team.winner ? "font-semibold text-white" : "text-white/80"}`}>{team.name}</span>
      {!upcoming && (
        <>
          {team.penalty != null && <span className="text-xs text-white/50">({team.penalty})</span>}
          <span className={`w-6 text-right text-lg font-semibold tabular-nums ${team.winner ? "text-white" : "text-white/70"}`}>{team.goals ?? "-"}</span>
          <span className="w-3 text-[10px] text-white">
            {team.winner && (
              <>
                <span aria-hidden>◀</span>
                <span className="sr-only">ชนะ</span>
              </>
            )}
          </span>
        </>
      )}
    </span>
  );
}

function Card({ m }: { m: MatchCardData }) {
  const code = FINISHED.includes(m.status) ? m.status : m.upcoming && m.status !== "PST" ? m.time : m.status === "PST" ? "เลื่อน" : m.status === "รอผล" ? "รอผล" : m.statusText;
  return (
    <Link href={`/thailand-national-football-team/match-center/${m.id}`} className="block rounded-2xl bg-[#1E1E1E] p-4 hover:bg-[#272727] sm:p-5">
      <span className="block truncate text-xs text-white/55">{[m.league, m.round].filter(Boolean).join(" · ")}</span>
      <span className="mt-4 flex items-stretch gap-3">
        <span className="min-w-0 flex-1 space-y-3">
          <Row team={m.home} upcoming={m.upcoming} />
          <Row team={m.away} upcoming={m.upcoming} />
        </span>
        <span className="flex w-20 flex-none flex-col items-center justify-center gap-1 border-l border-white/10 pl-3 text-center">
          <span className="text-sm font-semibold">{code}</span>
          <span className="text-xs text-white/55">{m.date}</span>
        </span>
      </span>
      {m.aggregate && <span className="mt-3 block text-xs text-white/55">คะแนนรวม {m.aggregate}</span>}
    </Link>
  );
}

export function MatchList({ title, matches }: { title: string; matches: MatchCardData[] }) {
  if (!matches.length) return null;
  return (
    <section>
      <h2 className="text-base font-semibold">{title}</h2>
      <ul className="mt-4 grid gap-3 lg:grid-cols-2">
        {matches.map((m) => (
          <li key={m.id}>
            <Card m={m} />
          </li>
        ))}
      </ul>
    </section>
  );
}
