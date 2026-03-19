'use client';

import { useState } from 'react';

interface Props {
  onRefreshComplete: () => void;
}

export default function RefreshButton({ onRefreshComplete }: Props) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleRefresh() {
    setLoading(true);
    setStatus('Fetching data from Riot API…');
    setError(null);

    try {
      const res = await fetch('/api/refresh', { method: 'POST' });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error ?? 'Unknown error');
      } else {
        const { newMatchesFetched, totalMatches } = json;
        setStatus(
          `Done! +${newMatchesFetched} new games (${totalMatches} total)`
        );
        onRefreshComplete();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Network error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={handleRefresh}
        disabled={loading}
        className="flex items-center gap-2 px-4 py-2 bg-lol-gold hover:bg-lol-gold/80 text-lol-bg font-semibold rounded-lg text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={loading ? 'animate-spin' : ''}
        >
          <polyline points="23 4 23 10 17 10" />
          <polyline points="1 20 1 14 7 14" />
          <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
        </svg>
        {loading ? 'Syncing…' : 'Sync Data'}
      </button>

      {status && !error && (
        <span className="text-lol-muted text-sm">{status}</span>
      )}
      {error && (
        <span className="text-lol-loss text-sm">Error: {error}</span>
      )}
    </div>
  );
}
