'use client';

import { useState } from 'react';
import type { MonthlyStats } from '@/types';
import MonthlyOverview from './MonthlyOverview';
import ChampionTable from './ChampionTable';
import RoleChart from './RoleChart';

interface Props {
  monthly: MonthlyStats[];
  patchVersion?: string;
}

type TabId = 'overview' | 'champions' | 'roles';

const TABS: { id: TabId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'champions', label: 'Champions' },
  { id: 'roles', label: 'Roles' },
];

export default function MonthlyTabs({ monthly, patchVersion }: Props) {
  // Show latest month first
  const reversed = [...monthly].reverse();
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(
    reversed[0]?.monthKey ?? ''
  );
  const [activeTab, setActiveTab] = useState<TabId>('overview');

  const selectedMonth = monthly.find((m) => m.monthKey === selectedMonthKey);

  return (
    <div className="space-y-4">
      {/* Month selector */}
      <div className="flex flex-wrap gap-2">
        {reversed.map((m) => (
          <button
            key={m.monthKey}
            onClick={() => setSelectedMonthKey(m.monthKey)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              selectedMonthKey === m.monthKey
                ? 'bg-lol-gold text-lol-bg'
                : 'bg-lol-card border border-lol-border text-lol-muted hover:text-lol-gold-light'
            }`}
          >
            {m.monthLabel}
            <span
              className={`ml-2 text-xs ${
                selectedMonthKey === m.monthKey ? 'opacity-70' : 'opacity-50'
              }`}
            >
              {m.gamesPlayed}g
            </span>
          </button>
        ))}
      </div>

      {selectedMonth ? (
        <div className="bg-lol-card border border-lol-border rounded-xl overflow-hidden">
          {/* Tab nav */}
          <div className="flex border-b border-lol-border">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-5 py-3 text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'text-lol-gold border-b-2 border-lol-gold'
                    : 'text-lol-muted hover:text-lol-gold-light'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="p-4">
            {activeTab === 'overview' && <MonthlyOverview stats={selectedMonth} />}
            {activeTab === 'champions' && (
              <ChampionTable
                champions={selectedMonth.champions}
                patchVersion={patchVersion}
              />
            )}
            {activeTab === 'roles' && <RoleChart roles={selectedMonth.roles} />}
          </div>
        </div>
      ) : (
        <div className="text-center text-lol-muted py-12">
          No data for this period.
        </div>
      )}
    </div>
  );
}
