import { Fragment } from "react";
import { FINISHED, LIVE } from "@/lib/match-center/thai";
import type { CardTeam, MatchDetailView } from "@/lib/match-center/view";
import { display } from "@/components/typefaces/federation";
import { TeamLogo } from "./TeamLogo";

const h = display.className;

function Team({ team }: { team: CardTeam }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-3 text-center">
      <TeamLogo src={team.logo} size={72} />
      <span className="break-words text-sm font-semibold sm:text-base">{team.name}</span>
    </div>
  );
}

// หัวหน้าแมตช์: รายการ/รอบ · โลโก้สองทีม · สกอร์ · สถานะ/วันที่ · คะแนนรวม · ผู้ทำประตู
export function MatchHeader({ view }: { view: MatchDetailView }) {
  const { card, scorers } = view;
  const showScore = FINISHED.includes(card.status) || LIVE.includes(card.status);
  const penalties = card.home.penalty != null && card.away.penalty != null ? `ดวลจุดโทษ ${card.home.penalty} - ${card.away.penalty}` : null;
  return (
    <header className="rounded-2xl bg-[#1E1E1E] px-4 py-6 sm:px-8">
      <p className="text-center text-xs text-white/55">{[card.league, card.round].filter(Boolean).join(" · ")}</p>
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        <Team team={card.home} />
        <h1 className={`${h} whitespace-nowrap text-center text-4xl font-semibold tabular-nums sm:text-5xl`}>
          <span className="sr-only">
            {card.home.name} พบ {card.away.name}{" "}
          </span>
          {showScore ? `${card.home.goals ?? 0} - ${card.away.goals ?? 0}` : "VS"}
        </h1>
        <Team team={card.away} />
      </div>
      <p className="mt-4 text-center text-sm">
        <span className="font-semibold">{card.statusText}</span>
        <span className="text-white/55">
          {" "}
          · {card.date}
          {card.upcoming ? ` · ${card.time}` : ""}
        </span>
      </p>
      {(card.aggregate || penalties) && <p className="mt-1 text-center text-sm text-white/70">{[card.aggregate && `คะแนนรวม ${card.aggregate}`, penalties].filter(Boolean).join(" · ")}</p>}
      {(scorers.home.length > 0 || scorers.away.length > 0) && (
        <div className="mt-5 grid grid-cols-2 gap-6 border-t border-white/10 pt-4 text-xs leading-relaxed text-white/70">
          {[scorers.home, scorers.away].map((list, i) => (
            <ul key={i} aria-label={`ผู้ทำประตูทีม${i === 0 ? card.home.name : card.away.name}`} className={i === 0 ? "text-right" : ""}>
              {list.map((s) => (
                <li key={s.player}>
                  {s.player}
                  {/* นาทีกับ (OG)/(จุดโทษ) อยู่ติดกันเสมอ ไม่ตัดกลางคำบนจอแคบ */}
                  {s.marks.map((mark, n) => (
                    <Fragment key={mark}>
                      {n > 0 ? ", " : " "}
                      <span className="whitespace-nowrap">{mark}</span>
                    </Fragment>
                  ))}
                </li>
              ))}
            </ul>
          ))}
        </div>
      )}
    </header>
  );
}
