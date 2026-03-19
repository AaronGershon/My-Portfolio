import { NextResponse } from 'next/server';
import {
  getSummonerByName,
  getLeagueEntries,
  getAllMatchIds,
  getMatches,
  getLatestPatchVersion,
  SEASON_START_TIMESTAMP,
} from '@/lib/riot-api';
import { processMatches } from '@/lib/stats-processor';
import { readCache, writeCache, mergeMatches, getLastCachedMatchTimestamp } from '@/lib/data-cache';
import type { CachedData } from '@/types';

export const runtime = 'nodejs';
export const maxDuration = 300; // 5 min timeout for large initial fetches

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const apiKey: string | undefined = body.apiKey || process.env.RIOT_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: 'RIOT_API_KEY is not configured. See .env.local.example for setup instructions.' },
      { status: 503 }
    );
  }

  try {
    const summonerName = process.env.SUMMONER_NAME ?? 'R0BIN SPARKLES';

    // 1. Fetch summoner info
    const summoner = await getSummonerByName(summonerName, apiKey);
    if (!summoner) {
      return NextResponse.json(
        { error: `Summoner "${summonerName}" not found on EUNE.` },
        { status: 404 }
      );
    }

    // 2. Fetch league entries (rank/LP)
    const leagueEntries = await getLeagueEntries(summoner.id, apiKey);

    // 3. Determine start time for new match fetching
    const existingCache = readCache();
    const lastTimestampMs = getLastCachedMatchTimestamp(existingCache);
    // Convert ms → seconds for Riot API, add 1s to avoid re-fetching the last game
    const startTimeSec = Math.floor(lastTimestampMs / 1000) + 1;
    const fetchFrom = existingCache ? startTimeSec : SEASON_START_TIMESTAMP;

    // 4. Fetch new match IDs
    const newMatchIds = await getAllMatchIds(summoner.puuid, fetchFrom, undefined, apiKey);

    let newProcessed: ReturnType<typeof processMatches> = [];

    if (newMatchIds.length > 0) {
      // 5. Fetch full match data
      const rawMatches = await getMatches(newMatchIds, undefined, apiKey);

      // 6. Process into our format
      newProcessed = processMatches(rawMatches, summoner.puuid);
    }

    // 7. Merge with existing cache
    const existingMatches = existingCache?.matches ?? [];
    const allMatches = mergeMatches(existingMatches, newProcessed);

    // 8. Fetch patch version for Data Dragon
    const patchVersion = await getLatestPatchVersion();

    // 9. Write updated cache
    const updatedCache: CachedData = {
      lastUpdated: new Date().toISOString(),
      summoner,
      leagueEntries,
      matches: allMatches,
      patchVersion,
    };
    writeCache(updatedCache);

    return NextResponse.json({
      success: true,
      newMatchesFetched: newMatchIds.length,
      totalMatches: allMatches.length,
      lastUpdated: updatedCache.lastUpdated,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
