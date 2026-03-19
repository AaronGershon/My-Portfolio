'use client';

import { useCallback, useEffect, useState } from 'react';
import type { DashboardData } from '@/types';
import SummaryCards from '@/components/SummaryCards';
import MonthlyTabs from '@/components/MonthlyTabs';
import SeasonTrendChart from '@/components/SeasonTrendChart';
import ChampionTable from '@/components/ChampionTable';
import RefreshButton from '@/components/RefreshButton';
import SetupGuide from '@/components/SetupGuide';

type AppState =
  | { status: 'loading' }
  | { status: 'setup' }
  | { status: 'ready'; data: DashboardData; patchVersion?: string }
  | { status: 'error'; message: string };

export default function HomePage() {
  const [state, setState] = useState<AppState>({ status: 'loading' });
  const [view, setView] = useState<'monthly' | 'all-time'>('monthly');

  const fetchStats = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const res = await fetch('/api/stats');
      const json = await res.json();

      if (!res.ok) {
        setState({ status: 'error', message: json.error ?? 'Failed to load stats' });
        return;
      }

      if (json.needsRefresh) {
        setState({ status: 'setup' });
        return;
      }

      setState({ status: 'ready', data: json.data });
    } catch (e) {
      setState({
        status: 'error',
        message: e instanceof Error ? e.message : 'Network error',
      });
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // ─── Setup screen ──────────────────────────────────────────────────────────
  if (state.status === 'setup') {
    return <SetupGuide onRefreshComplete={fetchStats} />;
  }

  // ─── Loading ───────────────────────────────────────────────────────────────
  if (state.status === 'loading') {
    return (
      <div className="min-h-screen bg-lol-bg flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="inline-block w-10 h-10 border-2 border-lol-gold border-t-transparent rounded-full animate-spin" />
          <p className="text-lol-muted text-sm">Loading stats…</p>
        </div>
      </div>
    );
  }

  // ─── Error ─────────────────────────────────────────────────────────────────
  if (state.status === 'error') {
    return (
      <div className="min-h-screen bg-lol-bg flex items-center justify-center px-4">
        <div className="bg-lol-card border border-lol-border rounded-xl p-8 max-w-md text-center space-y-4">
          <p className="text-lol-loss text-lg font-semibold">Something went wrong</p>
          <p className="text-lol-muted text-sm">{state.message}</p>
          <button
            onClick={fetchStats}
            className="px-4 py-2 bg-lol-gold text-lol-bg font-semibold rounded-lg text-sm"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // ─── Dashboard ─────────────────────────────────────────────────────────────
  const { data } = state;
  const { summoner, soloEntry, lastUpdated } = data;
  const updatedAt = new Date(lastUpdated).toLocaleString();

  const tierBadgeColor: Record<string, string> = {
    IRON: '#8e8e8e',
    BRONZE: '#ad5600',
    SILVER: '#a8b5bf',
    GOLD: '#c89b3c',
    PLATINUM: '#0bc4e3',
    EMERALD: '#00c8a5',
    DIAMOND: '#576bce',
    MASTER: '#9d48e0',
    GRANDMASTER: '#e04848',
    CHALLENGER: '#f0e6d3',
  };

  const tierColor = soloEntry
    ? (tierBadgeColor[soloEntry.tier] ?? '#f0e6d3')
    : '#6b7fa3';

  return (
    <div className="min-h-screen bg-lol-bg text-lol-gold-light">
      {/* ── Header ── */}
      <header className="border-b border-lol-border/60 sticky top-0 z-20 backdrop-blur-sm bg-lol-bg/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* Profile icon */}
            <div className="relative flex-shrink-0">
              <img
                src={`https://ddragon.leagueoflegends.com/cdn/14.10.1/img/profileicon/${summoner.profileIconId}.png`}
                alt="Profile icon"
                width={44}
                height={44}
                className="rounded-lg border border-lol-border"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
              <span className="absolute -bottom-1 -right-1 bg-lol-bg border border-lol-border text-lol-muted text-[9px] font-bold px-1 rounded">
                {summoner.summonerLevel}
              </span>
            </div>

            <div>
              <h1 className="text-lg font-bold leading-tight text-lol-gold-light">
                {summoner.name}
              </h1>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-lol-muted">EUNE</span>
                {soloEntry && (
                  <>
                    <span className="text-lol-border">·</span>
                    <span className="font-semibold" style={{ color: tierColor }}>
                      {soloEntry.tier.charAt(0) + soloEntry.tier.slice(1).toLowerCase()}{' '}
                      {soloEntry.rank}
                    </span>
                    <span className="text-lol-muted">{soloEntry.leaguePoints} LP</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-lol-muted text-xs hidden sm:block">
              Updated {updatedAt}
            </span>
            <RefreshButton onRefreshComplete={fetchStats} />
          </div>
        </div>
      </header>

      {/* ── Main content ── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8">
        {/* Summary cards */}
        <SummaryCards data={data} />

        {/* Season trend */}
        {data.monthly.length > 1 && (
          <SeasonTrendChart monthly={data.monthly} />
        )}

        {/* View toggle */}
        <div className="flex items-center gap-1 bg-lol-card border border-lol-border rounded-lg p-1 w-fit">
          <button
            onClick={() => setView('monthly')}
            className={`px-4 py-2 rounded text-sm font-medium transition-all ${
              view === 'monthly'
                ? 'bg-lol-gold text-lol-bg'
                : 'text-lol-muted hover:text-lol-gold-light'
            }`}
          >
            By Month
          </button>
          <button
            onClick={() => setView('all-time')}
            className={`px-4 py-2 rounded text-sm font-medium transition-all ${
              view === 'all-time'
                ? 'bg-lol-gold text-lol-bg'
                : 'text-lol-muted hover:text-lol-gold-light'
            }`}
          >
            All-time Champions
          </button>
        </div>

        {/* Monthly view */}
        {view === 'monthly' && (
          <section>
            <h2 className="text-lol-gold text-sm font-semibold uppercase tracking-widest mb-4">
              Monthly Breakdown
            </h2>
            {data.monthly.length === 0 ? (
              <div className="text-center py-12 text-lol-muted">
                No games found since January 2026. Hit{' '}
                <strong className="text-lol-gold">Sync Data</strong> to fetch your matches.
              </div>
            ) : (
              <MonthlyTabs monthly={data.monthly} patchVersion="14.10.1" />
            )}
          </section>
        )}

        {/* All-time champions */}
        {view === 'all-time' && (
          <section>
            <h2 className="text-lol-gold text-sm font-semibold uppercase tracking-widest mb-4">
              All-time Champion Stats
            </h2>
            <ChampionTable
              champions={data.allTimeChampions}
              patchVersion="14.10.1"
            />
          </section>
        )}
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-lol-border/40 mt-12 py-6">
        <p className="text-center text-lol-muted text-xs">
          Data sourced from{' '}
          <a
            href="https://developer.riotgames.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-lol-gold hover:underline"
          >
            Riot Games API
          </a>
          {' '}· Tracking since January 2026 · Stats refresh on demand
        </p>
      </footer>
    </div>
  );
}
