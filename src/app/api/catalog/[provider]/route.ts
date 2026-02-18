/**
 * 카탈로그 API - CURATED 플랫폼 콘텐츠 목록 / 검색
 */

import { NextRequest, NextResponse } from 'next/server'
import { getAllItems, getTrendingItems, searchCatalog } from '@/lib/catalog'
import type { Provider } from '@/types'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  const { provider } = await params
  const { searchParams } = new URL(request.url)
  const query = searchParams.get('q') ?? ''
  const topN = parseInt(searchParams.get('topN') ?? '10', 10)
  const mode = searchParams.get('mode') ?? 'trending' // trending | all | search

  const validProviders: Provider[] = ['melon', 'genie', 'netflix', 'tving', 'watcha']
  if (!validProviders.includes(provider as Provider)) {
    return NextResponse.json({ ok: false, error: '지원하지 않는 플랫폼입니다.' }, { status: 400 })
  }

  const p = provider as Provider

  let items
  if (mode === 'search' && query) {
    items = searchCatalog(p, query)
  } else if (mode === 'all') {
    items = getAllItems(p)
  } else {
    items = getTrendingItems(p, Math.min(topN, 50))
  }

  return NextResponse.json({ ok: true, data: { items, provider, mode } })
}
