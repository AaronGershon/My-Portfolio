import {
  format,
  getISOWeek,
  getYear,
  getMonth,
  startOfWeek,
  endOfWeek,
} from 'date-fns';
import type {
  RiotMatch,
  RiotMatchParticipant,
  ProcessedMatch,
  QueueType,
  MonthlyStats,
  ChampionStats,
  RoleStats,
  WeeklyStats,
  TotalStats,
  DashboardData,
  SummonerData,
  LeagueEntry,
} from '@/types';

// ─── Queue helpers ────────────────────────────────────────────────────────────

const QUEUE_MAP: Record<number, QueueType> = {
  420: 'RANKED_SOLO',
  440: 'RANKED_FLEX',
  400: 'NORMAL',
  430: 'NORMAL',
  450: 'ARAM',
};

function getQueueType(queueId: number): QueueType {
  return QUEUE_MAP[queueId] ?? 'OTHER';
}

const ROLE_LABELS: Record<string, string> = {
  TOP: 'Top',
  JUNGLE: 'Jungle',
  MIDDLE: 'Mid',
  BOTTOM: 'Bot',
  UTILITY: 'Support',
  '': 'Fill',
};

export function formatRole(raw: string): string {
  return ROLE_LABELS[raw] ?? (raw || 'Fill');
}

// ─── Performance score ────────────────────────────────────────────────────────

/**
 * Calculate a raw performance score for a participant.
 * Weights: damage > kills > assists > cs > vision > deaths (negative)
 */
function rawScore(p: RiotMatchParticipant): number {
  const cs = p.totalMinionsKilled + p.neutralMinionsKilled;
  return (
    p.kills * 3 +
    p.assists * 1.5 +
    cs / 6 +
    p.visionScore / 4 +
    p.totalDamageDealtToChampions / 600 -
    p.deaths * 2
  );
}

/**
 * Rank all 10 players in a match (1 = best performer, 10 = worst).
 * Returns the rank of the target player (by puuid).
 * Also returns a normalised 0–100 score.
 */
function getPerformanceRankAndScore(
  participant: RiotMatchParticipant,
  allParticipants: RiotMatchParticipant[]
): { rank: number; score: number } {
  const scores = allParticipants.map((p) => ({ puuid: p.puuid, score: rawScore(p) }));
  scores.sort((a, b) => b.score - a.score);

  const rank = scores.findIndex((s) => s.puuid === participant.puuid) + 1;
  const myScore = rawScore(participant);
  const maxScore = scores[0].score;
  const minScore = scores[scores.length - 1].score;
  const range = maxScore - minScore || 1;
  const normalised = Math.round(((myScore - minScore) / range) * 100);

  return { rank, score: normalised };
}

// ─── Match processing ─────────────────────────────────────────────────────────

export function processMatch(
  match: RiotMatch,
  puuid: string
): ProcessedMatch | null {
  const participant = match.info.participants.find((p) => p.puuid === puuid);
  if (!participant) return null;

  // Skip clearly bugged/remade games (< 3 minutes)
  if (match.info.gameDuration < 180) return null;

  const { rank, score } = getPerformanceRankAndScore(
    participant,
    match.info.participants
  );

  const cs =
    participant.totalMinionsKilled + participant.neutralMinionsKilled;

  return {
    matchId: match.metadata.matchId,
    gameCreation: match.info.gameCreation,
    gameDuration: match.info.gameDuration,
    queueId: match.info.queueId,
    queueType: getQueueType(match.info.queueId),
    champion: participant.championName,
    role: formatRole(participant.teamPosition),
    kills: participant.kills,
    deaths: participant.deaths,
    assists: participant.assists,
    cs,
    visionScore: participant.visionScore,
    damage: participant.totalDamageDealtToChampions,
    win: participant.win,
    surrender:
      participant.gameEndedInEarlySurrender || participant.gameEndedInSurrender,
    performanceRank: rank,
    performanceScore: score,
  };
}

export function processMatches(matches: RiotMatch[], puuid: string): ProcessedMatch[] {
  return matches
    .map((m) => processMatch(m, puuid))
    .filter((m): m is ProcessedMatch => m !== null);
}

// ─── Aggregation helpers ──────────────────────────────────────────────────────

function safeKDA(k: number, d: number, a: number): number {
  if (d === 0) return parseFloat((k + a).toFixed(2));
  return parseFloat(((k + a) / d).toFixed(2));
}

function aggregateChampionStats(matches: ProcessedMatch[]): ChampionStats[] {
  const map = new Map<string, {
    wins: number; losses: number;
    kills: number; deaths: number; assists: number;
    rankSum: number; rankCount: number;
    roles: Map<string, number>;
  }>();

  for (const m of matches) {
    if (!map.has(m.champion)) {
      map.set(m.champion, {
        wins: 0, losses: 0,
        kills: 0, deaths: 0, assists: 0,
        rankSum: 0, rankCount: 0,
        roles: new Map(),
      });
    }
    const c = map.get(m.champion)!;
    m.win ? c.wins++ : c.losses++;
    c.kills += m.kills;
    c.deaths += m.deaths;
    c.assists += m.assists;
    c.rankSum += m.performanceRank;
    c.rankCount++;
    c.roles.set(m.role, (c.roles.get(m.role) ?? 0) + 1);
  }

  const result: ChampionStats[] = [];
  for (const [name, c] of map.entries()) {
    const games = c.wins + c.losses;
    const primaryRole = [...c.roles.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Fill';
    result.push({
      championName: name,
      gamesPlayed: games,
      wins: c.wins,
      losses: c.losses,
      winRate: games > 0 ? Math.round((c.wins / games) * 100) : 0,
      totalKills: c.kills,
      totalDeaths: c.deaths,
      totalAssists: c.assists,
      kda: safeKDA(c.kills, c.deaths, c.assists),
      primaryRole,
      avgPerformanceRank: c.rankCount > 0
        ? parseFloat((c.rankSum / c.rankCount).toFixed(1))
        : 5.5,
    });
  }

  return result.sort((a, b) => b.gamesPlayed - a.gamesPlayed);
}

function aggregateRoleStats(matches: ProcessedMatch[]): RoleStats[] {
  const map = new Map<string, { wins: number; losses: number }>();

  for (const m of matches) {
    if (!map.has(m.role)) map.set(m.role, { wins: 0, losses: 0 });
    const r = map.get(m.role)!;
    m.win ? r.wins++ : r.losses++;
  }

  return [...map.entries()].map(([role, r]) => {
    const games = r.wins + r.losses;
    return {
      role,
      gamesPlayed: games,
      wins: r.wins,
      losses: r.losses,
      winRate: games > 0 ? Math.round((r.wins / games) * 100) : 0,
    };
  }).sort((a, b) => b.gamesPlayed - a.gamesPlayed);
}

/** Returns "YYYY-WW" key for a match */
function weekKey(gameCreation: number): string {
  const d = new Date(gameCreation);
  const week = getISOWeek(d);
  const year = getYear(d);
  return `${year}-W${String(week).padStart(2, '0')}`;
}

/** Short label like "Jan W1" relative to month */
function weekLabel(gameCreation: number, monthIndex: number): string {
  const d = new Date(gameCreation);
  const dayOfMonth = d.getDate();
  const weekOfMonth = Math.ceil(dayOfMonth / 7);
  const monthAbbr = format(d, 'MMM');
  return `${monthAbbr} W${weekOfMonth}`;
}

function aggregateWeeklyStats(matches: ProcessedMatch[]): WeeklyStats[] {
  const map = new Map<string, { wins: number; losses: number; gameCreation: number }>();

  for (const m of matches) {
    const key = weekKey(m.gameCreation);
    if (!map.has(key)) map.set(key, { wins: 0, losses: 0, gameCreation: m.gameCreation });
    const w = map.get(key)!;
    m.win ? w.wins++ : w.losses++;
  }

  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, w]) => {
      const d = new Date(w.gameCreation);
      const games = w.wins + w.losses;
      return {
        weekLabel: weekLabel(w.gameCreation, getMonth(d)),
        weekNumber: getISOWeek(d),
        year: getYear(d),
        month: getMonth(d) + 1,
        gamesPlayed: games,
        wins: w.wins,
        losses: w.losses,
        winRate: games > 0 ? Math.round((w.wins / games) * 100) : 0,
      };
    });
}

// ─── Monthly aggregation ──────────────────────────────────────────────────────

export function buildMonthlyStats(matches: ProcessedMatch[]): MonthlyStats[] {
  const monthMap = new Map<string, ProcessedMatch[]>();

  for (const m of matches) {
    const key = format(new Date(m.gameCreation), 'yyyy-MM');
    if (!monthMap.has(key)) monthMap.set(key, []);
    monthMap.get(key)!.push(m);
  }

  const result: MonthlyStats[] = [];

  for (const [key, monthMatches] of monthMap.entries()) {
    const wins = monthMatches.filter((m) => m.win).length;
    const losses = monthMatches.length - wins;
    const ranked = monthMatches.filter(
      (m) => m.queueType === 'RANKED_SOLO' || m.queueType === 'RANKED_FLEX'
    );
    const rankedWins = ranked.filter((m) => m.win).length;
    const rankedLosses = ranked.length - rankedWins;
    const totalTimePlayed = monthMatches.reduce((s, m) => s + m.gameDuration, 0);
    const avgPerf =
      monthMatches.length > 0
        ? parseFloat(
            (
              monthMatches.reduce((s, m) => s + m.performanceRank, 0) /
              monthMatches.length
            ).toFixed(1)
          )
        : 5.5;

    const [year, month] = key.split('-').map(Number);
    const dateForLabel = new Date(year, month - 1, 1);

    result.push({
      monthKey: key,
      monthLabel: format(dateForLabel, 'MMMM yyyy'),
      gamesPlayed: monthMatches.length,
      wins,
      losses,
      winRate: monthMatches.length > 0
        ? Math.round((wins / monthMatches.length) * 100)
        : 0,
      totalTimePlayed,
      rankedGames: ranked.length,
      rankedWins,
      rankedLosses,
      // Rough LP estimate: +20 per win, -18 per loss (typical gold/plat range)
      estimatedLPChange: rankedWins * 20 - rankedLosses * 18,
      avgPerformanceRank: avgPerf,
      champions: aggregateChampionStats(monthMatches),
      roles: aggregateRoleStats(monthMatches),
      weeks: aggregateWeeklyStats(monthMatches),
    });
  }

  return result.sort((a, b) => a.monthKey.localeCompare(b.monthKey));
}

// ─── Total stats ──────────────────────────────────────────────────────────────

export function buildTotalStats(matches: ProcessedMatch[]): TotalStats {
  const wins = matches.filter((m) => m.win).length;
  const ranked = matches.filter(
    (m) => m.queueType === 'RANKED_SOLO' || m.queueType === 'RANKED_FLEX'
  );
  return {
    totalGames: matches.length,
    totalWins: wins,
    totalLosses: matches.length - wins,
    totalTimePlayed: matches.reduce((s, m) => s + m.gameDuration, 0),
    overallWinRate: matches.length > 0 ? Math.round((wins / matches.length) * 100) : 0,
    totalRankedGames: ranked.length,
    avgPerformanceRank:
      matches.length > 0
        ? parseFloat(
            (
              matches.reduce((s, m) => s + m.performanceRank, 0) / matches.length
            ).toFixed(1)
          )
        : 5.5,
  };
}

// ─── Dashboard builder ────────────────────────────────────────────────────────

export function buildDashboardData(
  summoner: SummonerData,
  leagueEntries: LeagueEntry[],
  matches: ProcessedMatch[],
  lastUpdated: string
): DashboardData {
  const soloEntry = leagueEntries.find((e) => e.queueType === 'RANKED_SOLO_5x5') ?? null;
  const flexEntry = leagueEntries.find((e) => e.queueType === 'RANKED_TEAM_5x5') ?? null;

  return {
    summoner,
    soloEntry,
    flexEntry,
    lastUpdated,
    totalStats: buildTotalStats(matches),
    monthly: buildMonthlyStats(matches),
    allTimeChampions: aggregateChampionStats(matches),
  };
}

// ─── Formatting helpers ───────────────────────────────────────────────────────

export function formatSeconds(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function rankTier(tier: string, rank: string): string {
  if (!tier) return 'Unranked';
  return `${tier.charAt(0)}${tier.slice(1).toLowerCase()} ${rank}`;
}
