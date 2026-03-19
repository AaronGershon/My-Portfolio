'use client';

import type { MonthlyStats } from '@/types';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface Props {
  monthly: MonthlyStats[];
}

export default function SeasonTrendChart({ monthly }: Props) {
  const data = monthly.map((m) => ({
    name: m.monthLabel.split(' ')[0], // e.g. "January"
    Games: m.gamesPlayed,
    'Win Rate': m.winRate,
    'Est. LP Δ': m.estimatedLPChange,
  }));

  return (
    <div className="bg-lol-card border border-lol-border rounded-xl p-4">
      <h3 className="text-lol-muted text-xs uppercase tracking-widest mb-4">
        Season Trend
      </h3>
      <ResponsiveContainer width="100%" height={260}>
        <ComposedChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e2d47" />
          <XAxis dataKey="name" stroke="#6b7fa3" tick={{ fill: '#6b7fa3', fontSize: 12 }} />
          <YAxis
            yAxisId="left"
            stroke="#6b7fa3"
            tick={{ fill: '#6b7fa3', fontSize: 12 }}
            allowDecimals={false}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            stroke="#6b7fa3"
            tick={{ fill: '#6b7fa3', fontSize: 12 }}
            domain={[0, 100]}
            unit="%"
          />
          <Tooltip
            contentStyle={{
              background: '#111827',
              border: '1px solid #1e2d47',
              borderRadius: 8,
            }}
            labelStyle={{ color: '#f0e6d3' }}
            itemStyle={{ color: '#f0e6d3' }}
          />
          <Legend wrapperStyle={{ color: '#6b7fa3', fontSize: 12 }} />
          <Bar yAxisId="left" dataKey="Games" fill="#1e2d47" radius={[4, 4, 0, 0]} />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="Win Rate"
            stroke="#3fc380"
            strokeWidth={2}
            dot={{ fill: '#3fc380', r: 4 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
