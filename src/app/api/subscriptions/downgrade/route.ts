/**
 * 구독 다운그레이드 (다음 결제일부터 적용)
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { PLAN_ORDER } from '@/lib/plans'

const DowngradeSchema = z.object({
  targetPlanId: z.enum(['basic', 'pro', 'creator']),
})

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ ok: false, error: '로그인이 필요합니다.' }, { status: 401 })
    }

    const userId = session.user.id
    const body = await request.json()
    const parsed = DowngradeSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: '잘못된 요청입니다.' }, { status: 400 })
    }

    const { targetPlanId } = parsed.data

    const subscription = await prisma.subscription.findUnique({ where: { userId } })
    if (!subscription || subscription.status !== 'active') {
      return NextResponse.json({ ok: false, error: '활성 구독이 없습니다.' }, { status: 400 })
    }

    // 다운그레이드 여부 확인
    const currentPlanIdx = PLAN_ORDER.indexOf(subscription.planId as 'free' | 'basic' | 'pro' | 'creator')
    const targetPlanIdx = PLAN_ORDER.indexOf(targetPlanId)
    if (targetPlanIdx >= currentPlanIdx) {
      return NextResponse.json({ ok: false, error: '현재 플랜보다 낮은 플랜으로 다운그레이드해야 합니다.' }, { status: 400 })
    }

    // 기존 예약 변경 취소
    await prisma.scheduledChange.updateMany({
      where: { subscriptionId: subscription.id, applied: false },
      data: { applied: true }, // 무효화 처리
    })

    // 다음 결제일에 다운그레이드 적용 예약
    const effectiveAt = subscription.currentPeriodEnd ?? new Date()
    await prisma.scheduledChange.create({
      data: {
        subscriptionId: subscription.id,
        type: 'downgrade',
        targetPlanId,
        effectiveAt,
        prorationPolicy: 'none',
      },
    })

    return NextResponse.json({
      ok: true,
      data: {
        currentPlanId: subscription.planId,
        targetPlanId,
        effectiveAt: effectiveAt instanceof Date ? effectiveAt.toISOString() : effectiveAt,
        message: `다음 결제일(${new Date(effectiveAt).toLocaleDateString('ko-KR')})부터 ${targetPlanId} 플랜으로 변경됩니다.`,
      },
    })
  } catch (err) {
    console.error('[subscriptions/downgrade] error:', err)
    return NextResponse.json({ ok: false, error: '다운그레이드 처리 중 오류가 발생했습니다.' }, { status: 500 })
  }
}
