/**
 * 빌링키 등록 (첫 구독 결제)
 * 카드 인증 완료 후 authKey를 받아 빌링키를 발급하고 첫 결제를 진행
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import {
  issueBillingKey,
  chargeBilling,
  maskPayload,
  encryptSecret,
  TossError,
} from '@/lib/toss'
import { generateOrderId, getNextBillingDate } from '@/lib/utils'
import { PLAN_PRICES, PLAN_CONFIGS } from '@/lib/plans'
import { nanoid } from 'nanoid'

const RegisterBillingSchema = z.object({
  authKey: z.string().min(1),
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
    const parsed = RegisterBillingSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: '잘못된 요청입니다.' }, { status: 400 })
    }

    const { authKey, planId, interval } = parsed.data
    const price = PLAN_PRICES[planId][interval]
    const planConfig = PLAN_CONFIGS[planId]

    // 이미 구독이 있는지 확인
    const existing = await prisma.subscription.findUnique({ where: { userId } })
    if (existing && (existing.status === 'active' || existing.status === 'pending_cancel')) {
      return NextResponse.json(
        { ok: false, error: '이미 활성 구독이 있습니다. 업그레이드/다운그레이드를 이용하세요.' },
        { status: 400 }
      )
    }

    // customerKey 생성 (사용자당 고유)
    const customerKey = existing?.customerKey ?? `cust_${userId}_${nanoid(8)}`

    // 빌링키 발급
    let billingResponse
    try {
      billingResponse = await issueBillingKey(authKey, customerKey)
    } catch (err) {
      if (err instanceof TossError) {
        return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: 400 })
      }
      throw err
    }

    const billingKey = billingResponse.billingKey
    const billingKeyEncrypted = encryptSecret(billingKey)

    // 구독 DB upsert
    const now = new Date()
    const periodEnd = getNextBillingDate(interval, now)

    const subscription = await prisma.subscription.upsert({
      where: { userId },
      update: {
        planId,
        status: 'active',
        billingKeyEncrypted,
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        nextBillingAt: periodEnd,
        cancelAtPeriodEnd: false,
        retryCount: 0,
        customerKey,
      },
      create: {
        userId,
        planId,
        status: 'active',
        customerKey,
        billingKeyEncrypted,
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        nextBillingAt: periodEnd,
      },
    })

    // 첫 결제 진행
    const orderId = generateOrderId()
    const orderName = `${planConfig.nameKo} ${interval === 'monthly' ? '월간' : '연간'} 구독`

    const user = await prisma.user.findUnique({ where: { id: userId } })

    let chargeResponse
    try {
      chargeResponse = await chargeBilling(
        billingKey,
        customerKey,
        orderId,
        price,
        orderName,
        user?.email ?? undefined,
        user?.name ?? undefined
      )
    } catch (err) {
      // 첫 결제 실패 시 구독 취소
      await prisma.subscription.update({
        where: { userId },
        data: { status: 'past_due' },
      })
      if (err instanceof TossError) {
        return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: 400 })
      }
      throw err
    }

    // 상품 DB 조회/생성
    let dbProduct = await prisma.product.findFirst({
      where: { type: 'SUBSCRIPTION', planId, interval },
    })
    if (!dbProduct) {
      dbProduct = await prisma.product.create({
        data: {
          type: 'SUBSCRIPTION',
          name: orderName,
          nameKo: orderName,
          price,
          interval,
          planId,
        },
      })
    }

    // 주문 기록
    const order = await prisma.order.create({
      data: {
        userId,
        productId: dbProduct.id,
        amount: price,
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

    // Entitlement 업데이트
    await prisma.entitlement.upsert({
      where: { userId },
      update: { plan: planId },
      create: { userId, plan: planId, creditsJson: '{}' },
    })

    return NextResponse.json({
      ok: true,
      data: {
        subscriptionId: subscription.id,
        planId,
        status: 'active',
        nextBillingAt: periodEnd.toISOString(),
        amount: price,
        approvedAt: chargeResponse.approvedAt,
      },
    })
  } catch (err) {
    console.error('[subscriptions/billing-key] error:', err)
    return NextResponse.json({ ok: false, error: '구독 등록 중 오류가 발생했습니다.' }, { status: 500 })
  }
}
