'use client';

import { useState } from 'react';
import type { ChampionStats } from '@/types';

interface Props {
  champions: ChampionStats[];
  patchVersion?: string;
}

type SortKey = 'gamesPlayed' | 'winRate' | 'kda' | 'avgPerformanceRank';

export default function ChampionTable({ champions, patchVersion = '14.10.1' }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>('gamesPlayed');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  }

  const sorted = [...champions].sort((a, b) => {
    const av = a[sortKey] as number;
    const bv = b[sortKey] as number;
    // For performance rank lower = better, so invert
    if (sortKey === 'avgPerformanceRank') {
      return sortDir === 'desc' ? av - bv : bv - av;
    }
    return sortDir === 'desc' ? bv - av : av - bv;
  });

  if (champions.length === 0) {
    return (
      <div className="bg-lol-card border border-lol-border rounded-xl p-6 text-center text-lol-muted text-sm">
        No champion data yet.
      </div>
    );
  }

  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return <span className="opacity-30"> ↕</span>;
    return <span className="text-lol-gold"> {sortDir === 'desc' ? '↓' : '↑'}</span>;
  }

  function Th({ col, label }: { col: SortKey; label: string }) {
    return (
      <th
        className="text-left text-lol-muted text-xs uppercase tracking-widest py-3 px-3 cursor-pointer hover:text-lol-gold-light transition-colors select-none"
        onClick={() => handleSort(col)}
      >
        {label}
        <SortIcon col={col} />
      </th>
    );
  }

  return (
    <div className="bg-lol-card border border-lol-border rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-lol-border">
            <tr>
              <th className="text-left text-lol-muted text-xs uppercase tracking-widest py-3 px-3">
                Champion
              </th>
              <th className="text-left text-lol-muted text-xs uppercase tracking-widest py-3 px-3">
                Role
              </th>
              <Th col="gamesPlayed" label="Games" />
              <Th col="winRate" label="WR%" />
              <Th col="kda" label="KDA" />
              <th className="text-left text-lol-muted text-xs uppercase tracking-widest py-3 px-3">
                K/D/A
              </th>
              <Th col="avgPerformanceRank" label="Avg Rank" />
            </tr>
          </thead>
          <tbody>
            {sorted.map((c) => (
              <ChampionRow key={c.championName} c={c} patchVersion={patchVersion} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ChampionRow({ c, patchVersion }: { c: ChampionStats; patchVersion: string }) {
  const winRateColor =
    c.winRate >= 55
      ? '#3fc380'
      : c.winRate >= 50
      ? '#f0e6d3'
      : '#e74c3c';

  // Performance rank colour: 1-3 = MVP (gold), 4-6 = good (green), 7-10 = poor (red)
  const rankColor =
    c.avgPerformanceRank <= 3
      ? '#c89b3c'
      : c.avgPerformanceRank <= 6
      ? '#3fc380'
      : '#e74c3c';

  const iconName = c.championName.replace(/[^a-zA-Z0-9]/g, '');

  return (
    <tr className="border-b border-lol-border/40 hover:bg-white/[0.02] transition-colors">
      <td className="py-3 px-3">
        <div className="flex items-center gap-2">
          {/* Champion icon */}
          <img
            src={`https://ddragon.leagueoflegends.com/cdn/${patchVersion}/img/champion/${iconName}.png`}
            alt={c.championName}
            width={28}
            height={28}
            className="rounded-md"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
          <span className="text-lol-gold-light font-medium">{c.championName}</span>
        </div>
      </td>
      <td className="py-3 px-3 text-lol-muted">{c.primaryRole}</td>
      <td className="py-3 px-3 text-lol-gold-light font-semibold">{c.gamesPlayed}</td>
      <td className="py-3 px-3 font-semibold" style={{ color: winRateColor }}>
        {c.winRate}%
        <span className="text-lol-muted font-normal text-xs ml-1">
          ({c.wins}W {c.losses}L)
        </span>
      </td>
      <td className="py-3 px-3 text-lol-gold-light font-semibold">{c.kda}</td>
      <td className="py-3 px-3 text-lol-muted text-xs">
        {(c.totalKills / c.gamesPlayed).toFixed(1)} /&nbsp;
        {(c.totalDeaths / c.gamesPlayed).toFixed(1)} /&nbsp;
        {(c.totalAssists / c.gamesPlayed).toFixed(1)}
      </td>
      <td className="py-3 px-3 font-semibold" style={{ color: rankColor }}>
        #{c.avgPerformanceRank}
        <span className="text-lol-muted font-normal text-xs ml-1">avg</span>
      </td>
    </tr>
  );
}
