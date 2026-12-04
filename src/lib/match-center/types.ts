// ชนิดข้อมูลของ API-Football (เฉพาะส่วนที่ใช้) และแถวข้อมูลที่เก็บในตาราง national_matches

export type Category = "men" | "women";

type ApiSide = { id: number; name: string; logo: string | null; winner: boolean | null };
type Ref = { id: number | null; name: string | null };

export type ApiEvent = {
  time: { elapsed: number; extra: number | null };
  team: { id: number; name: string };
  player: Ref;
  assist: Ref;
  type: string; // Goal | Card | subst | Var
  detail: string;
  comments: string | null;
};
export type ApiLineupPlayer = { player: { id: number | null; name: string; number: number | null; pos: string | null } };
export type ApiLineup = {
  team: { id: number };
  formation: string | null;
  coach?: { name: string | null } | null;
  startXI: ApiLineupPlayer[];
  substitutes: ApiLineupPlayer[];
};
export type ApiTeamStats = { team: { id: number }; statistics: { type: string; value: number | string | null }[] };
type Num = number | null;
export type ApiPlayerStat = {
  games?: { minutes?: Num; rating?: string | null; position?: string | null };
  shots?: { total?: Num; on?: Num };
  goals?: { total?: Num; assists?: Num; saves?: Num; conceded?: Num };
  passes?: { total?: Num; key?: Num };
  tackles?: { total?: Num; interceptions?: Num };
  duels?: { total?: Num; won?: Num };
  dribbles?: { attempts?: Num; success?: Num };
  fouls?: { drawn?: Num; committed?: Num };
  cards?: { yellow?: Num; red?: Num };
};
export type ApiTeamPlayers = { team: { id: number }; players: { player: { id: number; name: string }; statistics: ApiPlayerStat[] }[] };

export type ApiFixture = {
  fixture: {
    id: number;
    referee: string | null;
    date: string;
    venue: { name: string | null; city: string | null } | null;
    status: { short: string };
  };
  league: { id: number; name: string; season: number; round: string | null };
  teams: { home: ApiSide; away: ApiSide };
  goals: { home: number | null; away: number | null };
  score?: { penalty?: { home: number | null; away: number | null } };
  // มีเฉพาะตอนเรียก /fixtures?id=
  events?: ApiEvent[];
  lineups?: ApiLineup[];
  statistics?: ApiTeamStats[];
  players?: ApiTeamPlayers[];
};

export type MatchRow = {
  fixtureId: number;
  category: Category;
  leagueName: string;
  roundName: string;
  matchDate: string; // ISO
  statusShort: string;
  homeTeamName: string;
  homeTeamLogo: string | null;
  homeGoals: number | null;
  homeWinner: boolean | null;
  awayTeamName: string;
  awayTeamLogo: string | null;
  awayGoals: number | null;
  awayWinner: boolean | null;
  aggregateScore: string | null;
  homeTeamId: number;
  awayTeamId: number;
  leagueId: number;
  season: number;
  roundRaw: string;
  venueName: string | null;
  venueCity: string | null;
  referee: string | null;
  homePenalty: number | null;
  awayPenalty: number | null;
  isDetailSynced: boolean;
};

export type MatchDetailData = {
  timeline: ApiEvent[];
  lineups: { lineups: ApiLineup[]; players: ApiTeamPlayers[] };
  statistics: ApiTeamStats[];
};
