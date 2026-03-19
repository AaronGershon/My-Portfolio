'use client';

import type { DashboardData } from '@/types';
import { formatSeconds, rankTier } from '@/lib/stats-processor';

interface Props {
  data: DashboardData;
}

function Card({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-lol-card border border-lol-border rounded-xl p-4 flex flex-col gap-1">
      <span className="text-lol-muted text-xs uppercase tracking-widest font-semibold">{label}</span>
      <span className="text-lol-gold-light text-2xl font-bold leading-tight">{value}</span>
      {sub && <span className="text-lol-muted text-xs">{sub}</span>}
    </div>
  );
}

export default function SummaryCards({ data }: Props) {
  const { totalStats, soloEntry } = data;
  const rankStr = soloEntry
    ? `${rankTier(soloEntry.tier, soloEntry.rank)} — ${soloEntry.leaguePoints} LP`
    : 'Unranked';
  const soloWR = soloEntry
    ? Math.round((soloEntry.wins / (soloEntry.wins + soloEntry.losses)) * 100)
    : null;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      <Card label="Solo Rank" value={rankStr} sub={soloWR != null ? `${soloWR}% season WR` : undefined} />
      <Card label="Total Games" value={String(totalStats.totalGames)} sub={`${totalStats.totalRankedGames} ranked`} />
      <Card
        label="Win Rate"
        value={`${totalStats.overallWinRate}%`}
        sub={`${totalStats.totalWins}W ${totalStats.totalLosses}L`}
      />
      <Card
        label="Time Played"
        value={formatSeconds(totalStats.totalTimePlayed)}
        sub="total since Jan 2026"
      />
      <Card
        label="Avg Score"
        value={`#${totalStats.avgPerformanceRank}`}
        sub="avg rank per game (1=MVP)"
      />
      <Card
        label="Months Tracked"
        value={String(data.monthly.length)}
        sub="since January 2026"
      />
    </div>
  );
}
