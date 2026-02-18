/**
 * 영수증 생성 API (POST) + 목록 조회 (GET)
 *
 * 클릭 1~2번으로 즉시 생성:
 * 1. provider + 기본값으로 즉시 생성
 * 2. 생성 후 커스터마이징은 선택 사항
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getOrCreateDeviceId, hashDeviceId } from '@/lib/device'
import { checkGenerationPermission, consumeGeneration, getEntitlementSnapshot } from '@/lib/entitlement'
import { getTrendingItems } from '@/lib/catalog'
import { buildReceiptSpec } from '@/lib/receipt-builder'
import { renderAllRatios } from '@/lib/render'
import { uploadPNG, buildReceiptKey } from '@/lib/storage'
import { calculateExpiresAt, PLAN_CONFIGS } from '@/lib/plans'
import { generateSlug } from '@/lib/utils'
import type { Provider, Theme, Tone, Font, CatalogItem } from '@/types'

const CreateReceiptSchema = z.object({
  provider: z.enum(['youtube', 'melon', 'genie', 'netflix', 'tving', 'watcha']),
  theme: z.enum([
    'convenience', 'cafe', 'delivery', 'cinema', 'mart',
    'convenience_retro', 'cafe_minimal', 'delivery_midnight', 'cinema_imax', 'mart_eco',
  ]).optional(),
  tone: z.enum(['plain', 'fun', 'serious']).optional(),
  font: z.enum(['default', 'dotum', 'gothic']).optional(),
  texture: z.boolean().optional(),
  topN: z.number().min(1).max(50).optional(),
  customItems: z.array(z.object({
    id: z.string(),
    title: z.string(),
    artist: z.string().optional(),
    genre: z.string().optional(),
    platform: z.string(),
    year: z.number().optional(),
  })).optional(),
})

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    const userId = session?.user?.id

    // 디바이스 ID (로그인/비로그인 모두)
    const deviceId = await getOrCreateDeviceId()
    const deviceIdHash = hashDeviceId(deviceId)

    // 요청 파싱
    const body = await request.json()
    const parsed = CreateReceiptSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: '잘못된 요청입니다.', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const {
      provider,
      theme: requestedTheme,
      tone = 'plain',
      font = 'default',
      texture = false,
      topN: requestedTopN,
      customItems,
    } = parsed.data

    // ── 권한 체크 ──────────────────────────────────────────────────
    const permission = await checkGenerationPermission(userId, deviceIdHash)
    if (!permission.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error: permission.reason ?? '생성 권한이 없습니다.',
          code: 'PERMISSION_DENIED',
          source: permission.source,
        },
        { status: 403 }
      )
    }

    // ── 플랜에 따른 제한 적용 ──────────────────────────────────────
    let snap
    if (userId) {
      snap = await getEntitlementSnapshot(userId)
    } else {
      snap = {
        plan: 'free' as const,
        watermark: true,
        maxTopN: PLAN_CONFIGS.free.maxTopN,
        maxResolution: '1x' as const,
        allowedTemplates: PLAN_CONFIGS.free.templateIds,
        allowCompare: false,
        compareResolution: '1x' as const,
        retentionDays: PLAN_CONFIGS.free.retentionDays,
        dailyGenLimit: 1,
        hiResCredits: 0,
        generationCredits: 0,
        watermarkPassActive: false,
        templatePackActive: false,
        trialRemaining: 2,
      }
    }

    // topN 제한
    const maxTopN = snap.maxTopN
    const topN = Math.min(requestedTopN ?? 10, maxTopN)

    // 테마 권한 체크
    const DEFAULT_THEME_MAP: Record<string, Theme> = {
      youtube: 'cinema',
      melon: 'cafe',
      genie: 'convenience',
      netflix: 'cinema',
      tving: 'delivery',
      watcha: 'mart',
    }
    const defaultTheme = DEFAULT_THEME_MAP[provider] ?? 'convenience'
    const theme: Theme = (() => {
      if (!requestedTheme) return defaultTheme
      if (snap.allowedTemplates.includes(requestedTheme)) return requestedTheme as Theme
      // 권한 없는 테마 → 기본 테마
      return defaultTheme
    })()

    // ── 콘텐츠 아이템 선택 ─────────────────────────────────────────
    let items: CatalogItem[]
    if (customItems && customItems.length > 0) {
      // 사용자 선택 항목
      items = customItems.slice(0, topN).map((i) => ({
        id: i.id,
        title: i.title,
        artist: i.artist,
        genre: i.genre,
        platform: i.platform,
        year: i.year,
        trending: false,
      }))
    } else if (provider === 'youtube' && userId) {
      // YouTube CONNECTED 모드 (OAuth로 플레이리스트 기반)
      items = await getYoutubeItems(userId, topN)
    } else {
      // CURATED 모드: 트렌딩 기본 선택
      items = getTrendingItems(provider as Provider, topN)
    }

    if (items.length === 0) {
      // 폴백: curated 기본 데이터
      items = getTrendingItems('netflix', topN)
    }

    // ── 영수증 스펙 빌드 ───────────────────────────────────────────
    const shareSlug = generateSlug()
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
    const spec = buildReceiptSpec(items, provider as Provider, theme, tone as Tone, shareSlug, appUrl)

    // ── PNG 렌더링 ─────────────────────────────────────────────────
    const expiresAt = calculateExpiresAt(snap.plan)
    const { resolution, watermark } = {
      resolution: snap.maxResolution,
      watermark: snap.watermark,
    }

    let images: { '1:1': Buffer; '4:5': Buffer; '9:16': Buffer }
    try {
      images = await renderAllRatios({
        spec,
        theme,
        tone: tone as Tone,
        font: font as Font,
        texture,
        resolution,
        watermark,
      })
    } catch (renderErr) {
      console.error('[render] error:', renderErr)
      return NextResponse.json(
        { ok: false, error: '이미지 생성 중 오류가 발생했습니다.' },
        { status: 500 }
      )
    }

    // ── DB 저장 ────────────────────────────────────────────────────
    const receipt = await prisma.receipt.create({
      data: {
        userId: userId ?? undefined,
        deviceIdHash: userId ? undefined : deviceIdHash,
        provider,
        mode: provider === 'youtube' ? 'connected' : (customItems?.length ? 'curated' : 'curated'),
        theme,
        tone,
        font,
        texture,
        topN,
        specJson: JSON.stringify(spec),
        shareSlug,
        watermark,
        resolution,
        expiresAt,
      },
    })

    // ── S3 업로드 ─────────────────────────────────────────────────
    let image11Url: string | null = null
    let image45Url: string | null = null
    let image916Url: string | null = null

    try {
      const [u11, u45, u916] = await Promise.all([
        uploadPNG(buildReceiptKey(receipt.id, '1:1'), images['1:1'], expiresAt),
        uploadPNG(buildReceiptKey(receipt.id, '4:5'), images['4:5'], expiresAt),
        uploadPNG(buildReceiptKey(receipt.id, '9:16'), images['9:16'], expiresAt),
      ])
      image11Url = u11
      image45Url = u45
      image916Url = u916
    } catch (uploadErr) {
      console.warn('[storage] upload failed, using base64 fallback:', uploadErr)
      // 스토리지 실패 시 base64 URL로 폴백 (개발 환경)
      image11Url = `data:image/png;base64,${images['1:1'].toString('base64')}`
      image45Url = `data:image/png;base64,${images['4:5'].toString('base64')}`
      image916Url = `data:image/png;base64,${images['9:16'].toString('base64')}`
    }

    // URL 저장
    await prisma.receipt.update({
      where: { id: receipt.id },
      data: { image11Url, image45Url, image916Url },
    })

    // ── 생성 횟수 차감 ─────────────────────────────────────────────
    await consumeGeneration(userId, userId ? undefined : deviceIdHash)

    return NextResponse.json({
      ok: true,
      data: {
        id: receipt.id,
        shareSlug: receipt.shareSlug,
        shareUrl: `${appUrl}/r/${receipt.shareSlug}`,
        image11Url,
        image45Url,
        image916Url,
        watermark,
        provider,
        theme,
        tone,
        expiresAt: expiresAt.toISOString(),
        spec,
        // 생성 후 남은 권한
        trialRemaining: permission.source === 'trial'
          ? (snap.trialRemaining - 1)
          : snap.trialRemaining,
        plan: snap.plan,
      },
    })
  } catch (err) {
    console.error('[receipts/create] error:', err)
    return NextResponse.json(
      { ok: false, error: '서버 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

// 영수증 목록 조회
export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: '로그인이 필요합니다.' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get('page') ?? '1', 10)
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '20', 10), 50)
  const skip = (page - 1) * limit

  const [receipts, total] = await Promise.all([
    prisma.receipt.findMany({
      where: {
        userId: session.user.id,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      select: {
        id: true,
        provider: true,
        theme: true,
        tone: true,
        topN: true,
        shareSlug: true,
        image916Url: true,
        image45Url: true,
        image11Url: true,
        watermark: true,
        createdAt: true,
        expiresAt: true,
      },
    }),
    prisma.receipt.count({
      where: {
        userId: session.user.id,
        expiresAt: { gt: new Date() },
      },
    }),
  ])

  return NextResponse.json({
    ok: true,
    data: {
      receipts,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    },
  })
}

// YouTube API 호출 (CONNECTED 모드)
async function getYoutubeItems(userId: string, topN: number): Promise<CatalogItem[]> {
  try {
    const connection = await prisma.connection.findUnique({
      where: { userId_provider: { userId, provider: 'youtube' } },
    })

    if (!connection || connection.revokedAt) {
      return getTrendingItems('netflix', topN) // 폴백
    }

    const accessToken = connection.accessTokenEncrypted // 개발 환경: 평문 저장

    // YouTube Data API v3: 좋아요 표시 영상 목록
    const res = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&myRating=like&maxResults=${topN}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    )

    if (!res.ok) {
      console.warn('[youtube] API failed, falling back to curated')
      return getTrendingItems('netflix', topN)
    }

    const data = await res.json()
    const videos = data.items ?? []

    return videos.map(
      (v: { id: string; snippet: { title: string; channelTitle: string; categoryId: string } }, i: number) => ({
        id: v.id,
        title: v.snippet.title,
        artist: v.snippet.channelTitle,
        genre: mapYoutubeCategory(v.snippet.categoryId),
        platform: 'youtube',
        trending: i < 3,
      })
    )
  } catch (err) {
    console.warn('[youtube] error, falling back:', err)
    return getTrendingItems('netflix', topN)
  }
}

function mapYoutubeCategory(categoryId: string): string {
  const map: Record<string, string> = {
    '1': '영화/애니메이션',
    '2': '자동차/교통',
    '10': '음악',
    '15': '동물/펫',
    '17': '스포츠',
    '20': '게임',
    '22': '인물/블로그',
    '23': '코미디',
    '24': '엔터테인먼트',
    '25': '뉴스/정치',
    '26': '노하우/스타일',
    '27': '교육',
    '28': '과학/기술',
    '29': '비영리/사회운동',
  }
  return map[categoryId] ?? '기타'
}
