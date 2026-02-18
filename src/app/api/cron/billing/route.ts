/**
 * 정기 결제 크론잡
 * Vercel Cron 또는 외부 스케줄러에서 매일 호출
 * POST /api/cron/billing
 * Header: Authorization: Bearer {CRON_SECRET}
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  chargeBilling,
  maskPayload,
  decryptSecret,
  TossError,
} from '@/lib/toss'
import { generateOrderId, getNextBillingDate } from '@/lib/utils'
import { PLAN_PRICES, PLAN_CONFIGS } from '@/lib/plans'

const MAX_RETRY = 3

async function runBillingCron(request: NextRequest): Promise<NextResponse> {
  // 크론 시크릿 검증 (Vercel Cron 또는 수동 호출 모두)
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  }

  const now = new Date()
  const results = { processed: 0, success: 0, failed: 0, skipped: 0 }

  try {
    // 결제 예정 구독 조회 (nextBillingAt <= now, status = active or past_due)
    const subscriptions = await prisma.subscription.findMany({
      where: {
        status: { in: ['active', 'past_due'] },
        nextBillingAt: { lte: now },
        billingKeyEncrypted: { not: null },
      },
      include: {
        user: { select: { id: true, email: true, name: true } },
        scheduledChanges: {
          where: { applied: false, effectiveAt: { lte: now } },
        },
      },
    })

    for (const sub of subscriptions) {
      results.processed++

      // past_due 재시도 제한
      if (sub.status === 'past_due' && sub.retryCount >= MAX_RETRY) {
        // 최대 재시도 초과 → canceled
        await prisma.subscription.update({
          where: { id: sub.id },
          data: { status: 'canceled' },
        })
        await prisma.entitlement.update({
          where: { userId: sub.userId },
          data: { plan: 'free' },
        })
        results.skipped++
        continue
      }

      // 예약된 변경 적용 (다운그레이드 등)
      let effectivePlanId = sub.planId
      for (const change of sub.scheduledChanges) {
        if (change.type === 'downgrade' && change.targetPlanId) {
          effectivePlanId = change.targetPlanId
        } else if (change.type === 'cancel') {
          // 취소 예약 → 그냥 넘어감 (아래 cancelAtPeriodEnd 처리)
        }
      }

      // 기간 종료 취소 예약
      if (sub.cancelAtPeriodEnd) {
        await prisma.subscription.update({
          where: { id: sub.id },
          data: { status: 'canceled' },
        })
        await prisma.entitlement.update({
          where: { userId: sub.userId },
          data: { plan: 'free' },
        })
        results.skipped++
        continue
      }

      // 결제 금액 계산
      const interval: 'monthly' | 'yearly' =
        sub.currentPeriodEnd && sub.currentPeriodStart
          ? Math.ceil(
              (new Date(sub.currentPeriodEnd).getTime() -
                new Date(sub.currentPeriodStart).getTime()) /
                (1000 * 60 * 60 * 24)
            ) > 31
            ? 'yearly'
            : 'monthly'
          : 'monthly'

      const price = PLAN_PRICES[effectivePlanId as keyof typeof PLAN_PRICES]?.[interval] ?? 0
      if (price === 0) {
        results.skipped++
        continue
      }

      const billingKey = decryptSecret(sub.billingKeyEncrypted!)
      const orderId = generateOrderId()
      const orderName = `${PLAN_CONFIGS[effectivePlanId as keyof typeof PLAN_CONFIGS]?.nameKo ?? effectivePlanId} ${interval === 'monthly' ? '월간' : '연간'} 구독`

      try {
        const chargeResponse = await chargeBilling(
          billingKey,
          sub.customerKey,
          orderId,
          price,
          orderName,
          sub.user?.email ?? undefined,
          sub.user?.name ?? undefined
        )

        // 새 기간 계산
        const newPeriodStart = now
        const newPeriodEnd = getNextBillingDate(interval, now)

        // 구독 업데이트
        await prisma.subscription.update({
          where: { id: sub.id },
          data: {
            planId: effectivePlanId,
            status: 'active',
            currentPeriodStart: newPeriodStart,
            currentPeriodEnd: newPeriodEnd,
            nextBillingAt: newPeriodEnd,
            retryCount: 0,
            lastRetryAt: null,
          },
        })

        // 예약 변경 적용 완료
        if (sub.scheduledChanges.length > 0) {
          await prisma.scheduledChange.updateMany({
            where: {
              id: { in: sub.scheduledChanges.map((c) => c.id) },
            },
            data: { applied: true },
          })
        }

        // Entitlement 업데이트
        await prisma.entitlement.update({
          where: { userId: sub.userId },
          data: { plan: effectivePlanId },
        })

        // 주문 기록
        let dbProduct = await prisma.product.findFirst({
          where: { type: 'SUBSCRIPTION', planId: effectivePlanId, interval },
        })
        if (!dbProduct) {
          dbProduct = await prisma.product.create({
            data: {
              type: 'SUBSCRIPTION',
              name: orderName,
              nameKo: orderName,
              price,
              interval,
              planId: effectivePlanId,
            },
          })
        }

        const order = await prisma.order.create({
          data: {
            userId: sub.userId,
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

        results.success++
      } catch (err) {
        // 결제 실패
        const retryCount = (sub.retryCount ?? 0) + 1

        await prisma.subscription.update({
          where: { id: sub.id },
          data: {
            status: 'past_due',
            retryCount,
            lastRetryAt: now,
            // 3일 후 재시도
            nextBillingAt: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
          },
        })

        // Entitlement 제한 모드
        await prisma.entitlement.update({
          where: { userId: sub.userId },
          data: { plan: 'free' },
        })

        if (err instanceof TossError) {
          console.error(`[billing/cron] charge failed for ${sub.id}: ${err.code} ${err.message}`)
        } else {
          console.error(`[billing/cron] charge error for ${sub.id}:`, err)
        }
        results.failed++
      }
    }

    return NextResponse.json({
      ok: true,
      data: results,
      processedAt: now.toISOString(),
    })
  } catch (err) {
    console.error('[cron/billing] error:', err)
    return NextResponse.json({ ok: false, error: '크론잡 오류가 발생했습니다.' }, { status: 500 })
  }
}

// Vercel Cron Jobs call via GET; manual invocation supports POST
export const GET = runBillingCron
export const POST = runBillingCron
