'use client';

import type { MonthlyStats } from '@/types';
import { formatSeconds } from '@/lib/stats-processor';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

interface Props {
  stats: MonthlyStats;
}

const COLORS = {
  win: '#3fc380',
  loss: '#e74c3c',
  gold: '#c89b3c',
};

export default function MonthlyOverview({ stats }: Props) {
  const weeklyData = stats.weeks.map((w) => ({
    name: w.weekLabel,
    Wins: w.wins,
    Losses: w.losses,
  }));

  const lpColor = stats.estimatedLPChange >= 0 ? COLORS.win : COLORS.loss;
  const lpSign = stats.estimatedLPChange >= 0 ? '+' : '';

  return (
    <div className="space-y-6">
      {/* Month headline */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatBox label="Games" value={String(stats.gamesPlayed)} />
        <StatBox
          label="Win Rate"
          value={`${stats.winRate}%`}
          sub={`${stats.wins}W ${stats.losses}L`}
          color={stats.winRate >= 50 ? COLORS.win : COLORS.loss}
        />
        <StatBox
          label="Est. LP Change"
          value={`${lpSign}${stats.estimatedLPChange}`}
          sub={`${stats.rankedGames} ranked games`}
          color={lpColor}
        />
        <StatBox
          label="Time Played"
          value={formatSeconds(stats.totalTimePlayed)}
        />
        <StatBox
          label="Avg Rank"
          value={`#${stats.avgPerformanceRank}`}
          sub="per game (1=MVP)"
        />
        <StatBox
          label="Ranked Games"
          value={String(stats.rankedGames)}
          sub={`${stats.rankedWins}W ${stats.rankedLosses}L`}
        />
      </div>

      {/* Weekly games chart */}
      <div className="bg-lol-card border border-lol-border rounded-xl p-4">
        <h3 className="text-lol-muted text-xs uppercase tracking-widest mb-4">
          Games per Week
        </h3>
        {weeklyData.length > 0 ? (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={weeklyData} barCategoryGap="30%">
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d47" />
              <XAxis dataKey="name" stroke="#6b7fa3" tick={{ fill: '#6b7fa3', fontSize: 12 }} />
              <YAxis stroke="#6b7fa3" tick={{ fill: '#6b7fa3', fontSize: 12 }} allowDecimals={false} />
              <Tooltip
                contentStyle={{ background: '#111827', border: '1px solid #1e2d47', borderRadius: 8 }}
                labelStyle={{ color: '#f0e6d3' }}
                itemStyle={{ color: '#f0e6d3' }}
              />
              <Legend wrapperStyle={{ color: '#6b7fa3', fontSize: 12 }} />
              <Bar dataKey="Wins" fill={COLORS.win} radius={[4, 4, 0, 0]} />
              <Bar dataKey="Losses" fill={COLORS.loss} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-lol-muted text-sm text-center py-8">No games this month yet.</p>
        )}
      </div>
    </div>
  );
}

function StatBox({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string;
  sub?: string;
  color?: string;
}) {
  return (
    <div className="bg-lol-card border border-lol-border rounded-xl p-4">
      <div className="text-lol-muted text-xs uppercase tracking-widest mb-1">{label}</div>
      <div className="text-xl font-bold" style={{ color: color ?? '#f0e6d3' }}>
        {value}
      </div>
      {sub && <div className="text-lol-muted text-xs mt-0.5">{sub}</div>}
    </div>
  );
}
