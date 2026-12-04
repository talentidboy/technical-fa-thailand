// เขียนผลการ sync ลงตาราง national_matches (ใช้เฉพาะฝั่งเซิร์ฟเวอร์)
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { Store } from "./sync";
import type { Category, MatchRow } from "./types";

const COLUMNS = {
  fixtureId: true, category: true, leagueName: true, roundName: true, matchDate: true, statusShort: true,
  homeTeamName: true, homeTeamLogo: true, homeGoals: true, homeWinner: true,
  awayTeamName: true, awayTeamLogo: true, awayGoals: true, awayWinner: true,
  aggregateScore: true, homeTeamId: true, awayTeamId: true, leagueId: true, season: true, roundRaw: true,
  venueName: true, venueCity: true, referee: true, homePenalty: true, awayPenalty: true, isDetailSynced: true,
} satisfies Prisma.NationalMatchSelect;

const json = (v: unknown) => v as Prisma.InputJsonValue;

export const prismaStore: Store = {
  async load() {
    const rows = await prisma.nationalMatch.findMany({ select: COLUMNS });
    return rows.map((r): MatchRow => ({ ...r, category: r.category as Category, fixtureId: Number(r.fixtureId), matchDate: r.matchDate.toISOString() }));
  },
  async save(rows) {
    await prisma.$transaction(
      rows.map(({ fixtureId, matchDate, isDetailSynced, ...rest }) => {
        const data = { ...rest, matchDate: new Date(matchDate) };
        return prisma.nationalMatch.upsert({
          where: { fixtureId: BigInt(fixtureId) },
          create: { ...data, fixtureId: BigInt(fixtureId), isDetailSynced },
          update: data,
          select: { fixtureId: true },
        });
      }),
    );
  },
  async saveDetail(fixtureId, detail, synced) {
    await prisma.nationalMatch.update({
      where: { fixtureId: BigInt(fixtureId) },
      data: { timeline: json(detail.timeline), lineups: json(detail.lineups), statistics: json(detail.statistics), isDetailSynced: synced },
      select: { fixtureId: true },
    });
  },
};
