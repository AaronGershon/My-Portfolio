// ─── Riot API Raw Types ───────────────────────────────────────────────────────

export interface SummonerData {
  id: string;
  accountId: string;
  puuid: string;
  name: string;
  profileIconId: number;
  revisionDate: number;
  summonerLevel: number;
}

export interface LeagueEntry {
  leagueId: string;
  summonerId: string;
  queueType: string;
  tier: string;
  rank: string;
  leaguePoints: number;
  wins: number;
  losses: number;
  hotStreak: boolean;
  veteran: boolean;
  freshBlood: boolean;
  inactive: boolean;
}

export interface RiotMatchParticipant {
  puuid: string;
  summonerId: string;
  summonerName: string;
  riotIdGameName?: string;
  riotIdTagline?: string;
  championId: number;
  championName: string;
  teamPosition: string; // TOP | JUNGLE | MIDDLE | BOTTOM | UTILITY | ''
  kills: number;
  deaths: number;
  assists: number;
  totalMinionsKilled: number;
  neutralMinionsKilled: number;
  visionScore: number;
  totalDamageDealtToChampions: number;
  goldEarned: number;
  win: boolean;
  gameEndedInEarlySurrender: boolean;
  gameEndedInSurrender: boolean;
  teamId: number;
  individualPosition: string;
}

export interface RiotMatchInfo {
  gameId: number;
  gameCreation: number; // unix ms
  gameDuration: number; // seconds
  gameMode: string;
  gameType: string;
  queueId: number;
  participants: RiotMatchParticipant[];
}

export interface RiotMatchMetadata {
  matchId: string;
  participants: string[]; // puuids
}

export interface RiotMatch {
  metadata: RiotMatchMetadata;
  info: RiotMatchInfo;
}

// ─── Processed / App Types ───────────────────────────────────────────────────

export type QueueType = 'RANKED_SOLO' | 'RANKED_FLEX' | 'NORMAL' | 'ARAM' | 'OTHER';

export interface ProcessedMatch {
  matchId: string;
  gameCreation: number; // unix ms
  gameDuration: number; // seconds
  queueId: number;
  queueType: QueueType;
  champion: string;
  role: string;
  kills: number;
  deaths: number;
  assists: number;
  cs: number;
  visionScore: number;
  damage: number;
  win: boolean;
  surrender: boolean;
  performanceRank: number;  // 1–10, 1 = best performer
  performanceScore: number; // 0–100, higher = better
}

export interface ChampionStats {
  championName: string;
  gamesPlayed: number;
  wins: number;
  losses: number;
  winRate: number;
  totalKills: number;
  totalDeaths: number;
  totalAssists: number;
  kda: number;
  primaryRole: string;
  avgPerformanceRank: number;
}

export interface RoleStats {
  role: string;
  gamesPlayed: number;
  wins: number;
  losses: number;
  winRate: number;
}

export interface WeeklyStats {
  weekLabel: string;   // e.g. "Jan W1"
  weekNumber: number;  // ISO week number
  year: number;
  month: number;       // 1-based
  gamesPlayed: number;
  wins: number;
  losses: number;
  winRate: number;
}

export interface MonthlyStats {
  monthKey: string;      // "2026-01"
  monthLabel: string;    // "January 2026"
  gamesPlayed: number;
  wins: number;
  losses: number;
  winRate: number;
  totalTimePlayed: number; // seconds
  rankedGames: number;
  rankedWins: number;
  rankedLosses: number;
  estimatedLPChange: number; // rough estimate: rankedWins*20 - rankedLosses*18
  avgPerformanceRank: number;
  champions: ChampionStats[];
  roles: RoleStats[];
  weeks: WeeklyStats[];
}

export interface TotalStats {
  totalGames: number;
  totalWins: number;
  totalLosses: number;
  totalTimePlayed: number; // seconds
  overallWinRate: number;
  totalRankedGames: number;
  avgPerformanceRank: number;
}

export interface CachedData {
  lastUpdated: string; // ISO date
  summoner: SummonerData;
  leagueEntries: LeagueEntry[];
  matches: ProcessedMatch[];
  patchVersion: string;
}

export interface DashboardData {
  summoner: SummonerData;
  soloEntry: LeagueEntry | null;
  flexEntry: LeagueEntry | null;
  lastUpdated: string;
  totalStats: TotalStats;
  monthly: MonthlyStats[];
  allTimeChampions: ChampionStats[];
}
