import { NextResponse } from 'next/server';
import { readCache } from '@/lib/data-cache';
import { buildDashboardData } from '@/lib/stats-processor';

export const runtime = 'nodejs';

export async function GET() {
  const cache = readCache();

  if (!cache) {
    // No data yet – tell the client to trigger a refresh
    return NextResponse.json({ needsRefresh: true }, { status: 200 });
  }

  const dashboard = buildDashboardData(
    cache.summoner,
    cache.leagueEntries,
    cache.matches,
    cache.lastUpdated
  );

  return NextResponse.json({ needsRefresh: false, data: dashboard });
}
