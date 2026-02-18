/**
 * 구독 시작 - 빌링키 등록 페이지로 리다이렉트할 정보 반환
 * 실제 빌링키 발급은 /api/subscriptions/billing-key 에서 처리
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { PLAN_PRICES, PLAN_CONFIGS } from '@/lib/plans'
import { nanoid } from 'nanoid'

const CreateSubSchema = z.object({
  planId: z.enum(['basic', 'pro', 'creator']),
  interval: z.enum(['monthly', 'yearly']),
})

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ ok: false, error: '로그인이 필요합니다.' }, { status: 401 })
    }

    const userId = session.user.id
    const body = await request.json()
    const parsed = CreateSubSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: '잘못된 요청입니다.' }, { status: 400 })
    }

    const { planId, interval } = parsed.data
    const price = PLAN_PRICES[planId][interval]
    const planConfig = PLAN_CONFIGS[planId]

    // 이미 활성 구독 체크
    const existing = await prisma.subscription.findUnique({ where: { userId } })
    if (existing && (existing.status === 'active' || existing.status === 'pending_cancel')) {
      return NextResponse.json(
        {
          ok: false,
          error: '이미 활성 구독이 있습니다.',
          code: 'SUBSCRIPTION_EXISTS',
          data: { currentPlanId: existing.planId },
        },
        { status: 400 }
      )
    }

    // customerKey는 사용자당 고유
    const customerKey = existing?.customerKey ?? `cust_${userId}_${nanoid(8)}`

    // 구독이 없거나 canceled 상태면 customerKey 생성
    if (!existing) {
      // 예비 생성 (빌링키 등록 전 정보만)
      await prisma.subscription.create({
        data: {
          userId,
          planId,
          status: 'none',
          customerKey,
        },
      })
    }

    return NextResponse.json({
      ok: true,
      data: {
        planId,
        planNameKo: planConfig.nameKo,
        interval,
        price,
        customerKey,
        // 클라이언트에서 빌링키 등록 위젯 사용
        clientKey: process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY,
      },
    })
  } catch (err) {
    console.error('[subscriptions/create] error:', err)
    return NextResponse.json({ ok: false, error: '구독 초기화 중 오류가 발생했습니다.' }, { status: 500 })
  }
}
