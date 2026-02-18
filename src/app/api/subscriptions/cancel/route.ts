/**
 * 구독 취소
 * 기본: 기간 종료 후 취소 (pending_cancel)
 * 즉시 취소: 선택 사항 (환불 정책 명시)
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const CancelSubSchema = z.object({
  immediate: z.boolean().default(false),
  reason: z.string().max(200).optional(),
})

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ ok: false, error: '로그인이 필요합니다.' }, { status: 401 })
    }

    const userId = session.user.id
    const body = await request.json()
    const parsed = CancelSubSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: '잘못된 요청입니다.' }, { status: 400 })
    }

    const { immediate } = parsed.data

    const subscription = await prisma.subscription.findUnique({ where: { userId } })
    if (!subscription) {
      return NextResponse.json({ ok: false, error: '구독 정보가 없습니다.' }, { status: 404 })
    }

    if (!['active', 'pending_cancel'].includes(subscription.status)) {
      return NextResponse.json({ ok: false, error: '취소 가능한 구독 상태가 아닙니다.' }, { status: 400 })
    }

    if (immediate) {
      // 즉시 취소 - 잔여 기간 환불 없음 (정책: 즉시 종료, 환불 없음)
      // 운영 정책에 따라 환불 로직 추가 가능
      await prisma.subscription.update({
        where: { userId },
        data: {
          status: 'canceled',
          cancelAtPeriodEnd: false,
        },
      })

      // Entitlement 즉시 free로
      await prisma.entitlement.update({
        where: { userId },
        data: { plan: 'free', planExpiresAt: null },
      })

      return NextResponse.json({
        ok: true,
        data: {
          status: 'canceled',
          message: '구독이 즉시 취소되었습니다. 환불은 고객센터에 문의하세요.',
        },
      })
    } else {
      // 기간 종료 후 취소 (pending_cancel)
      await prisma.subscription.update({
        where: { userId },
        data: {
          status: 'pending_cancel',
          cancelAtPeriodEnd: true,
        },
      })

      const periodEnd = subscription.currentPeriodEnd

      return NextResponse.json({
        ok: true,
        data: {
          status: 'pending_cancel',
          effectiveAt: periodEnd instanceof Date ? periodEnd.toISOString() : periodEnd,
          message: `${periodEnd ? new Date(periodEnd).toLocaleDateString('ko-KR') : '기간 종료일'}까지 현재 플랜을 계속 이용할 수 있습니다.`,
        },
      })
    }
  } catch (err) {
    console.error('[subscriptions/cancel] error:', err)
    return NextResponse.json({ ok: false, error: '취소 처리 중 오류가 발생했습니다.' }, { status: 500 })
  }
}
