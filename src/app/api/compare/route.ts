/**
 * 비교 영수증 생성 (바이럴 루프)
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getOrCreateDeviceId, hashDeviceId } from '@/lib/device'
import { getEntitlementSnapshot } from '@/lib/entitlement'
import { PLAN_CONFIGS } from '@/lib/plans'
import { generateSlug } from '@/lib/utils'

const CreateCompareSchema = z.object({
  receiptASlug: z.string().min(1),
  receiptBSlug: z.string().optional(), // B의 slug (이미 생성된 경우)
})

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    const userId = session?.user?.id
    const deviceId = await getOrCreateDeviceId()
    const deviceIdHash = hashDeviceId(deviceId)

    const body = await request.json()
    const parsed = CreateCompareSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: '잘못된 요청입니다.' }, { status: 400 })
    }

    const { receiptASlug, receiptBSlug } = parsed.data

    // 권한 체크: BASIC 이상만 비교 가능 (무료는 1회 가능)
    let allowCompare = false
    if (userId) {
      const snap = await getEntitlementSnapshot(userId)
      allowCompare = snap.allowCompare || snap.trialRemaining > 0
    } else {
      // 비로그인 비교는 1회 허용 (무료 체험의 일부)
      const trial = await import('@/lib/device').then(m => m.getDeviceTrial(deviceIdHash))
      allowCompare = trial.remainingFree > 0
    }

    if (!allowCompare) {
      return NextResponse.json(
        {
          ok: false,
          error: '비교 영수증은 Basic 이상 구독자만 이용할 수 있습니다.',
          code: 'PLAN_REQUIRED',
        },
        { status: 403 }
      )
    }

    // A 영수증 조회
    const receiptA = await prisma.receipt.findUnique({
      where: { shareSlug: receiptASlug },
    })

    if (!receiptA || new Date(receiptA.expiresAt) < new Date()) {
      return NextResponse.json({ ok: false, error: 'A 영수증을 찾을 수 없습니다.' }, { status: 404 })
    }

    // B 영수증이 있는 경우 (이미 B가 본인 영수증 생성 후 비교 요청)
    let receiptB = null
    if (receiptBSlug) {
      receiptB = await prisma.receipt.findUnique({
        where: { shareSlug: receiptBSlug },
      })
    }

    const shareSlug = generateSlug()
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

    // 비교 레코드 생성
    const retentionDays = userId
      ? (await getEntitlementSnapshot(userId)).retentionDays
      : PLAN_CONFIGS.free.retentionDays

    const expiresAt = new Date(Date.now() + retentionDays * 24 * 60 * 60 * 1000)

    const compare = await prisma.compare.create({
      data: {
        userId: userId ?? undefined,
        receiptAId: receiptA.id,
        receiptBId: receiptB?.id ?? receiptA.id, // B 미제공 시 임시로 A 사용 (UI에서 나중에 업데이트)
        shareSlug,
        expiresAt,
      },
    })

    return NextResponse.json({
      ok: true,
      data: {
        compareId: compare.id,
        shareSlug: compare.shareSlug,
        shareUrl: `${appUrl}/compare/${compare.shareSlug}`,
        receiptAImageUrl: receiptA.image916Url ?? receiptA.image45Url,
        receiptBImageUrl: receiptB?.image916Url ?? receiptB?.image45Url ?? null,
        hasB: !!receiptB,
      },
    })
  } catch (err) {
    console.error('[compare] error:', err)
    return NextResponse.json({ ok: false, error: '서버 오류가 발생했습니다.' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const slug = searchParams.get('slug')

  if (!slug) {
    return NextResponse.json({ ok: false, error: 'slug가 필요합니다.' }, { status: 400 })
  }

  const compare = await prisma.compare.findUnique({
    where: { shareSlug: slug },
    include: {
      receiptA: {
        select: {
          id: true, provider: true, theme: true, shareSlug: true,
          image11Url: true, image45Url: true, image916Url: true,
          specJson: true, createdAt: true,
        },
      },
      receiptB: {
        select: {
          id: true, provider: true, theme: true, shareSlug: true,
          image11Url: true, image45Url: true, image916Url: true,
          specJson: true, createdAt: true,
        },
      },
    },
  })

  if (!compare) {
    return NextResponse.json({ ok: false, error: '비교 영수증을 찾을 수 없습니다.' }, { status: 404 })
  }

  if (new Date(compare.expiresAt) < new Date()) {
    return NextResponse.json({ ok: false, error: '만료된 비교 영수증입니다.' }, { status: 410 })
  }

  return NextResponse.json({ ok: true, data: compare })
}
