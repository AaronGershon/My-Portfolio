'use client';

import { useState } from 'react';

interface Props {
  onRefreshComplete: () => void;
}

export default function SetupGuide({ onRefreshComplete }: Props) {
  return (
    <div className="min-h-screen bg-lol-bg flex items-center justify-center px-4">
      <div className="max-w-lg w-full bg-lol-card border border-lol-border rounded-2xl p-8 space-y-6">
        <div>
          <div className="text-lol-gold text-3xl mb-2">⚔️</div>
          <h1 className="text-lol-gold-light text-2xl font-bold">
            LoL Stats Tracker
          </h1>
          <p className="text-lol-muted mt-1 text-sm">R0BIN SPARKLES — EUNE</p>
        </div>

        <div className="space-y-4">
          <h2 className="text-lol-gold-light font-semibold">First-time Setup</h2>

          <div className="space-y-3 text-sm">
            <Step number={1}>
              Get a free API key at{' '}
              <a
                href="https://developer.riotgames.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-lol-gold hover:underline"
              >
                developer.riotgames.com
              </a>
              . Sign in and copy your key from the dashboard.
              <span className="text-lol-muted block mt-0.5">
                Development keys expire every 24h. Apply for a Personal key for permanent access.
              </span>
            </Step>

            <Step number={2}>
              Copy <code className="bg-black/30 px-1 rounded">.env.local.example</code> to{' '}
              <code className="bg-black/30 px-1 rounded">.env.local</code> and paste your key:
              <pre className="bg-black/40 border border-lol-border rounded-lg p-3 mt-2 text-xs text-lol-gold-light overflow-x-auto">
                {`RIOT_API_KEY=RGAPI-your-key-here`}
              </pre>
            </Step>

            <Step number={3}>
              Restart the dev server, then click{' '}
              <strong className="text-lol-gold">Sync Data</strong> below. The initial
              fetch pulls all your games since January 2026 — this may take a few minutes.
            </Step>
          </div>
        </div>

        <div className="pt-2">
          <SyncButton onRefreshComplete={onRefreshComplete} />
        </div>
      </div>
    </div>
  );
}

function Step({ number, children }: { number: number; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-lol-gold/20 text-lol-gold text-xs font-bold flex items-center justify-center">
        {number}
      </span>
      <div className="text-lol-muted leading-relaxed">{children}</div>
    </div>
  );
}

function SyncButton({ onRefreshComplete }: { onRefreshComplete: () => void }) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleRefresh() {
    setLoading(true);
    setStatus('Connecting to Riot API…');
    setError(null);

    try {
      const res = await fetch('/api/refresh', { method: 'POST' });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error ?? 'Unknown error');
      } else {
        setStatus(`Synced ${json.totalMatches} games. Loading dashboard…`);
        setTimeout(onRefreshComplete, 1000);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Network error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        onClick={handleRefresh}
        disabled={loading}
        className="w-full py-3 bg-lol-gold hover:bg-lol-gold/80 text-lol-bg font-bold rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? 'Syncing data…' : 'Sync Data Now'}
      </button>
      {status && !error && (
        <p className="text-center text-lol-muted text-xs">{status}</p>
      )}
      {error && (
        <p className="text-center text-lol-loss text-xs">⚠️ {error}</p>
      )}
    </div>
  );
}

