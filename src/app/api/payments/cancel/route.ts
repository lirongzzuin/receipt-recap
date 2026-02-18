/**
 * 단건 결제 취소/환불
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { cancelPayment, maskPayload, TossError } from '@/lib/toss'

const CancelSchema = z.object({
  orderId: z.string().min(1),
  cancelReason: z.string().min(1).max(200),
  cancelAmount: z.number().positive().optional(), // 부분 취소
})

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ ok: false, error: '로그인이 필요합니다.' }, { status: 401 })
    }

    const body = await request.json()
    const parsed = CancelSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: '잘못된 요청입니다.' }, { status: 400 })
    }

    const { orderId, cancelReason, cancelAmount } = parsed.data

    const order = await prisma.order.findFirst({
      where: { id: orderId, userId: session.user.id },
      include: { product: true },
    })

    if (!order) {
      return NextResponse.json({ ok: false, error: '주문을 찾을 수 없습니다.' }, { status: 404 })
    }

    if (order.status !== 'paid') {
      return NextResponse.json({ ok: false, error: '취소 가능한 상태가 아닙니다.' }, { status: 400 })
    }

    if (!order.paymentKey) {
      return NextResponse.json({ ok: false, error: '결제 키가 없습니다.' }, { status: 400 })
    }

    // 구매 후 7일 이내만 취소 (정책)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    if (order.updatedAt < sevenDaysAgo) {
      return NextResponse.json(
        { ok: false, error: '취소 가능 기간(7일)이 지났습니다.', code: 'CANCEL_PERIOD_EXPIRED' },
        { status: 400 }
      )
    }

    let tossResponse
    try {
      tossResponse = await cancelPayment(order.paymentKey, cancelReason, cancelAmount)
    } catch (err) {
      if (err instanceof TossError) {
        return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: 400 })
      }
      throw err
    }

    await prisma.order.update({
      where: { id: order.id },
      data: { status: 'refunded', updatedAt: new Date() },
    })

    await prisma.paymentEvent.create({
      data: {
        orderId: order.id,
        type: 'refunded',
        rawPayloadMasked: maskPayload(tossResponse),
      },
    })

    // 크레딧 롤백 (간단히: 취소 기록만, 복잡한 로직은 생략)
    // 실제 운영에서는 이미 사용한 크레딧 여부를 체크해야 함

    return NextResponse.json({
      ok: true,
      data: {
        orderId: order.id,
        cancelAmount: cancelAmount ?? order.amount,
        status: 'refunded',
      },
    })
  } catch (err) {
    console.error('[payments/cancel] error:', err)
    return NextResponse.json({ ok: false, error: '취소 처리 중 오류가 발생했습니다.' }, { status: 500 })
  }
}
