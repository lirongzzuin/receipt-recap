/**
 * 구독 상태 조회
 */

import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getEntitlementSnapshot } from '@/lib/entitlement'
import { PLAN_PRICES } from '@/lib/plans'

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ ok: false, error: '로그인이 필요합니다.' }, { status: 401 })
    }

    const userId = session.user.id

    const [subscription, snap] = await Promise.all([
      prisma.subscription.findUnique({
        where: { userId },
        include: {
          scheduledChanges: {
            where: { applied: false },
            orderBy: { effectiveAt: 'asc' },
          },
        },
      }),
      getEntitlementSnapshot(userId),
    ])

    const orders = await prisma.order.findMany({
      where: { userId, status: 'paid' },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        product: { select: { nameKo: true, type: true } },
      },
    })

    return NextResponse.json({
      ok: true,
      data: {
        subscription: subscription
          ? {
              id: subscription.id,
              planId: subscription.planId,
              status: subscription.status,
              currentPeriodStart: subscription.currentPeriodStart,
              currentPeriodEnd: subscription.currentPeriodEnd,
              nextBillingAt: subscription.nextBillingAt,
              cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
              scheduledChanges: subscription.scheduledChanges.map((sc) => ({
                type: sc.type,
                targetPlanId: sc.targetPlanId,
                effectiveAt: sc.effectiveAt,
              })),
              prices: {
                monthly: PLAN_PRICES[subscription.planId as keyof typeof PLAN_PRICES]?.monthly ?? 0,
                yearly: PLAN_PRICES[subscription.planId as keyof typeof PLAN_PRICES]?.yearly ?? 0,
              },
            }
          : null,
        entitlement: snap,
        recentOrders: orders.map((o) => ({
          id: o.id,
          productName: o.product.nameKo,
          productType: o.product.type,
          amount: o.amount,
          createdAt: o.createdAt,
        })),
      },
    })
  } catch (err) {
    console.error('[subscriptions/status] error:', err)
    return NextResponse.json({ ok: false, error: '조회 중 오류가 발생했습니다.' }, { status: 500 })
  }
}
