import type { SummonerData, LeagueEntry, RiotMatch } from '@/types';

const API_KEY = process.env.RIOT_API_KEY;

// EUNE platform routing (summoner, league)
const PLATFORM_URL = 'https://eun1.api.riotgames.com';
// Europe regional routing (match v5)
const REGIONAL_URL = 'https://europe.api.riotgames.com';

// January 1, 2026 00:00:00 UTC in seconds (match v5 uses seconds for start param)
export const SEASON_START_TIMESTAMP = Math.floor(new Date('2026-01-01T00:00:00Z').getTime() / 1000);

/** Sleep helper for rate-limit compliance */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Generic fetch wrapper with retries */
async function riotFetch<T>(url: string, apiKey?: string, retries = 3): Promise<T> {
  const key = apiKey ?? API_KEY;
  if (!key) {
    throw new Error(
      'RIOT_API_KEY is not set. Copy .env.local.example to .env.local and add your key.'
    );
  }

  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(url, {
      headers: { 'X-Riot-Token': key },
      next: { revalidate: 0 },
    });

    if (res.status === 429) {
      // Rate limited – wait for the Retry-After header or default 10s
      const retryAfter = parseInt(res.headers.get('Retry-After') ?? '10', 10);
      await sleep(retryAfter * 1000);
      continue;
    }

    if (res.status === 404) {
      return null as T;
    }

    if (!res.ok) {
      const text = await res.text().catch(() => res.statusText);
      throw new Error(`Riot API error ${res.status}: ${text}`);
    }

    return res.json() as Promise<T>;
  }

  throw new Error('Riot API: max retries exceeded');
}

// ─── Summoner ─────────────────────────────────────────────────────────────────

export async function getSummonerByName(name: string, apiKey?: string): Promise<SummonerData> {
  const encoded = encodeURIComponent(name);
  return riotFetch<SummonerData>(
    `${PLATFORM_URL}/lol/summoner/v4/summoners/by-name/${encoded}`,
    apiKey
  );
}

// ─── League ───────────────────────────────────────────────────────────────────

export async function getLeagueEntries(summonerId: string, apiKey?: string): Promise<LeagueEntry[]> {
  return riotFetch<LeagueEntry[]>(
    `${PLATFORM_URL}/lol/league/v4/entries/by-summoner/${summonerId}`,
    apiKey
  );
}

// ─── Matches ──────────────────────────────────────────────────────────────────

/**
 * Fetch all match IDs for a PUUID since the given start timestamp (seconds).
 * Paginates automatically using start/count parameters.
 */
export async function getAllMatchIds(
  puuid: string,
  startTime: number = SEASON_START_TIMESTAMP,
  queueId?: number,
  apiKey?: string
): Promise<string[]> {
  const allIds: string[] = [];
  let startIndex = 0;
  const count = 100;

  while (true) {
    const params = new URLSearchParams({
      start: String(startIndex),
      count: String(count),
      startTime: String(startTime),
    });
    if (queueId !== undefined) {
      params.set('queue', String(queueId));
    }

    const ids = await riotFetch<string[]>(
      `${REGIONAL_URL}/lol/match/v5/matches/by-puuid/${puuid}/ids?${params}`,
      apiKey
    );

    if (!ids || ids.length === 0) break;
    allIds.push(...ids);

    if (ids.length < count) break;
    startIndex += count;

    // Small delay to respect rate limits
    await sleep(200);
  }

  return allIds;
}

/**
 * Fetch a single match by ID.
 */
export async function getMatch(matchId: string, apiKey?: string): Promise<RiotMatch | null> {
  return riotFetch<RiotMatch>(
    `${REGIONAL_URL}/lol/match/v5/matches/${matchId}`,
    apiKey
  );
}

/**
 * Fetch multiple matches with rate-limit-aware batching.
 * Calls onProgress(fetched, total) on each resolved match.
 */
export async function getMatches(
  matchIds: string[],
  onProgress?: (fetched: number, total: number) => void,
  apiKey?: string
): Promise<RiotMatch[]> {
  const results: RiotMatch[] = [];

  for (let i = 0; i < matchIds.length; i++) {
    const match = await getMatch(matchIds[i], apiKey);
    if (match) results.push(match);
    onProgress?.(i + 1, matchIds.length);

    // ~5 requests/second to stay comfortably under dev key limits
    if (i < matchIds.length - 1) await sleep(200);
  }

  return results;
}

// ─── Patch version / Data Dragon ─────────────────────────────────────────────

export async function getLatestPatchVersion(): Promise<string> {
  try {
    const versions = await fetch(
      'https://ddragon.leagueoflegends.com/api/versions.json'
    ).then((r) => r.json() as Promise<string[]>);
    return versions[0] ?? '14.10.1';
  } catch {
    return '14.10.1';
  }
}

export async function getChampionIdMap(
  patchVersion: string
): Promise<Record<number, string>> {
  try {
    const data = await fetch(
      `https://ddragon.leagueoflegends.com/cdn/${patchVersion}/data/en_US/champion.json`
    ).then((r) => r.json() as Promise<{ data: Record<string, { key: string; name: string }> }>);

    const map: Record<number, string> = {};
    for (const champion of Object.values(data.data)) {
      map[parseInt(champion.key, 10)] = champion.name;
    }
    return map;
  } catch {
    return {};
  }
}
