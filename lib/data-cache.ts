import fs from 'fs';
import path from 'path';
import type { CachedData, ProcessedMatch } from '@/types';

const DATA_DIR = path.join(process.cwd(), 'data');
const CACHE_FILE = path.join(DATA_DIR, 'stats-cache.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readCache(): CachedData | null {
  try {
    if (!fs.existsSync(CACHE_FILE)) return null;
    const raw = fs.readFileSync(CACHE_FILE, 'utf-8');
    return JSON.parse(raw) as CachedData;
  } catch {
    return null;
  }
}

export function writeCache(data: CachedData): void {
  ensureDataDir();
  fs.writeFileSync(CACHE_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

/**
 * Returns the unix timestamp (ms) of the most recently cached match,
 * or the season start if no cache exists.
 */
export function getLastCachedMatchTimestamp(cache: CachedData | null): number {
  if (!cache || cache.matches.length === 0) {
    // January 1, 2026 00:00:00 UTC in ms
    return new Date('2026-01-01T00:00:00Z').getTime();
  }

  return Math.max(...cache.matches.map((m) => m.gameCreation));
}

/** Merge new matches into existing cache (deduplicates by matchId) */
export function mergeMatches(
  existing: ProcessedMatch[],
  incoming: ProcessedMatch[]
): ProcessedMatch[] {
  const existingIds = new Set(existing.map((m) => m.matchId));
  const newMatches = incoming.filter((m) => !existingIds.has(m.matchId));
  return [...existing, ...newMatches].sort((a, b) => a.gameCreation - b.gameCreation);
}
