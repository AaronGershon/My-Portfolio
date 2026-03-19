'use client';

import type { RoleStats } from '@/types';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface Props {
  roles: RoleStats[];
}

const ROLE_COLORS: Record<string, string> = {
  Top: '#c89b3c',
  Jungle: '#3fc380',
  Mid: '#0bc4e3',
  Bot: '#9b59b6',
  Support: '#e74c3c',
  Fill: '#6b7fa3',
};

export default function RoleChart({ roles }: Props) {
  if (roles.length === 0) {
    return (
      <div className="bg-lol-card border border-lol-border rounded-xl p-6 text-center text-lol-muted text-sm h-64 flex items-center justify-center">
        No role data yet.
      </div>
    );
  }

  const data = roles.map((r) => ({
    name: r.role,
    value: r.gamesPlayed,
    winRate: r.winRate,
  }));

  return (
    <div className="bg-lol-card border border-lol-border rounded-xl p-4">
      <h3 className="text-lol-muted text-xs uppercase tracking-widest mb-4">
        Role Distribution
      </h3>
      <div className="flex gap-4 flex-col sm:flex-row items-center">
        <ResponsiveContainer width={200} height={200}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={85}
              paddingAngle={3}
              dataKey="value"
            >
              {data.map((entry) => (
                <Cell
                  key={entry.name}
                  fill={ROLE_COLORS[entry.name] ?? '#6b7fa3'}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ background: '#111827', border: '1px solid #1e2d47', borderRadius: 8 }}
              labelStyle={{ color: '#f0e6d3' }}
              formatter={(value: number, name: string) => [
                `${value} games`,
                name,
              ]}
            />
          </PieChart>
        </ResponsiveContainer>

        {/* Role breakdown table */}
        <div className="flex-1 w-full">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-lol-muted text-xs uppercase">
                <th className="text-left py-1">Role</th>
                <th className="text-right py-1">Games</th>
                <th className="text-right py-1">WR%</th>
              </tr>
            </thead>
            <tbody>
              {roles.map((r) => (
                <tr key={r.role} className="border-t border-lol-border/30">
                  <td className="py-1.5 flex items-center gap-2">
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-sm"
                      style={{ background: ROLE_COLORS[r.role] ?? '#6b7fa3' }}
                    />
                    <span className="text-lol-gold-light">{r.role}</span>
                  </td>
                  <td className="text-right text-lol-gold-light py-1.5">{r.gamesPlayed}</td>
                  <td
                    className="text-right py-1.5 font-semibold"
                    style={{ color: r.winRate >= 50 ? '#3fc380' : '#e74c3c' }}
                  >
                    {r.winRate}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
