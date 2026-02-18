/**
 * 구독 재개 (pending_cancel → active)
 * canceled는 신규 구독으로 처리
 */

import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ ok: false, error: '로그인이 필요합니다.' }, { status: 401 })
    }

    const userId = session.user.id
    const subscription = await prisma.subscription.findUnique({ where: { userId } })

    if (!subscription) {
      return NextResponse.json({ ok: false, error: '구독 정보가 없습니다.' }, { status: 404 })
    }

    if (subscription.status === 'canceled') {
      return NextResponse.json(
        {
          ok: false,
          error: '완전히 취소된 구독은 재개할 수 없습니다. 새로 구독을 시작해 주세요.',
          code: 'SUBSCRIPTION_CANCELED',
        },
        { status: 400 }
      )
    }

    if (subscription.status !== 'pending_cancel') {
      return NextResponse.json(
        { ok: false, error: '재개 가능한 상태가 아닙니다.' },
        { status: 400 }
      )
    }

    // pending_cancel → active로 복원
    await prisma.subscription.update({
      where: { userId },
      data: {
        status: 'active',
        cancelAtPeriodEnd: false,
      },
    })

    // 예약된 취소 변경 취소
    await prisma.scheduledChange.updateMany({
      where: {
        subscriptionId: subscription.id,
        type: 'cancel',
        applied: false,
      },
      data: { applied: true },
    })

    return NextResponse.json({
      ok: true,
      data: {
        status: 'active',
        planId: subscription.planId,
        nextBillingAt: subscription.nextBillingAt,
        message: '구독이 재개되었습니다.',
      },
    })
  } catch (err) {
    console.error('[subscriptions/resume] error:', err)
    return NextResponse.json({ ok: false, error: '재개 처리 중 오류가 발생했습니다.' }, { status: 500 })
  }
}
