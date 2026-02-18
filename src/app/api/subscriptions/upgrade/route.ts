/**
 * 구독 업그레이드 (즉시 적용 + 차액 정산)
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { chargeBilling, maskPayload, decryptSecret, TossError } from '@/lib/toss'
import { generateOrderId, calculateProration } from '@/lib/utils'
import { PLAN_PRICES, PLAN_CONFIGS, PLAN_ORDER } from '@/lib/plans'

const UpgradeSchema = z.object({
  targetPlanId: z.enum(['basic', 'pro', 'creator']),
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
    const parsed = UpgradeSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: '잘못된 요청입니다.' }, { status: 400 })
    }

    const { targetPlanId } = parsed.data

    const subscription = await prisma.subscription.findUnique({ where: { userId } })
    if (!subscription || subscription.status !== 'active') {
      return NextResponse.json({ ok: false, error: '활성 구독이 없습니다.' }, { status: 400 })
    }

    // 업그레이드 여부 확인
    const currentPlanIdx = PLAN_ORDER.indexOf(subscription.planId as 'free' | 'basic' | 'pro' | 'creator')
    const targetPlanIdx = PLAN_ORDER.indexOf(targetPlanId)
    if (targetPlanIdx <= currentPlanIdx) {
      return NextResponse.json({ ok: false, error: '현재 플랜보다 높은 플랜으로 업그레이드해야 합니다.' }, { status: 400 })
    }

    if (!subscription.billingKeyEncrypted) {
      return NextResponse.json({ ok: false, error: '빌링키가 없습니다.' }, { status: 400 })
    }

    // 차액 계산
    const now = new Date()
    const periodEnd = subscription.currentPeriodEnd ? new Date(subscription.currentPeriodEnd) : now
    const periodStart = subscription.currentPeriodStart ? new Date(subscription.currentPeriodStart) : now
    const totalDays = Math.max(1, Math.ceil((periodEnd.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24)))
    const remainingDays = Math.max(0, Math.ceil((periodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))

    // 현재 플랜 가격 (월간 기준)
    const currentPrice = PLAN_PRICES[subscription.planId as keyof typeof PLAN_PRICES]?.monthly ?? 0
    const newPrice = PLAN_PRICES[targetPlanId].monthly
    const prorationAmount = calculateProration(currentPrice, newPrice, remainingDays, totalDays)

    // 차액이 있으면 즉시 청구
    if (prorationAmount > 0) {
      const billingKey = decryptSecret(subscription.billingKeyEncrypted)
      const orderId = generateOrderId()
      const orderName = `${PLAN_CONFIGS[targetPlanId].nameKo} 업그레이드 차액 정산`

      const user = await prisma.user.findUnique({ where: { id: userId } })

      let chargeResponse
      try {
        chargeResponse = await chargeBilling(
          billingKey,
          subscription.customerKey,
          orderId,
          prorationAmount,
          orderName,
          user?.email ?? undefined,
          user?.name ?? undefined
        )
      } catch (err) {
        if (err instanceof TossError) {
          return NextResponse.json(
            { ok: false, error: `차액 결제 실패: ${err.message}`, code: err.code },
            { status: 400 }
          )
        }
        throw err
      }

      // 주문 기록
      let dbProduct = await prisma.product.findFirst({
        where: { type: 'ONE_TIME', name: orderName },
      })
      if (!dbProduct) {
        dbProduct = await prisma.product.create({
          data: { type: 'ONE_TIME', name: orderName, nameKo: orderName, price: prorationAmount },
        })
      }

      const order = await prisma.order.create({
        data: {
          userId,
          productId: dbProduct.id,
          amount: prorationAmount,
          status: 'paid',
          paymentKey: chargeResponse.paymentKey,
          tossOrderId: orderId,
        },
      })

      await prisma.paymentEvent.create({
        data: {
          orderId: order.id,
          type: 'confirmed',
          rawPayloadMasked: maskPayload(chargeResponse),
        },
      })
    }

    // 구독 플랜 즉시 변경
    await prisma.subscription.update({
      where: { userId },
      data: {
        planId: targetPlanId,
        cancelAtPeriodEnd: false,
      },
    })

    // Entitlement 즉시 업그레이드
    await prisma.entitlement.update({
      where: { userId },
      data: { plan: targetPlanId },
    })

    return NextResponse.json({
      ok: true,
      data: {
        planId: targetPlanId,
        prorationAmount,
        status: 'active',
      },
    })
  } catch (err) {
    console.error('[subscriptions/upgrade] error:', err)
    return NextResponse.json({ ok: false, error: '업그레이드 중 오류가 발생했습니다.' }, { status: 500 })
  }
}
