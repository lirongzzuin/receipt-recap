/**
 * 단건 결제 승인 (토스페이먼츠 최종 승인)
 * 클라이언트에서 결제 완료 후 서버에서 검증 및 확정
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { confirmPayment, maskPayload, TossError } from '@/lib/toss'
import { addCredits } from '@/lib/entitlement'
import { getOrCreateDeviceId, hashDeviceId } from '@/lib/device'

const ConfirmSchema = z.object({
  paymentKey: z.string().min(1),
  orderId: z.string().min(1),  // tossOrderId
  amount: z.number().positive(),
})

// 단건 상품 크레딧 매핑
const PRODUCT_CREDITS: Record<string, object> = {
  '고해상도 저장 10회권': { hiRes: 10 },
  '고해상도 저장 30회권': { hiRes: 30 },
  '프리미엄 템플릿 30일 이용권': {
    templatePack: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  },
  '워터마크 제거 7일 패스': {
    watermarkPass: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  },
  '워터마크 제거 30일 패스': {
    watermarkPass: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  },
  '추가 생성 50회 크레딧': { generation: 50 },
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    const deviceId = await getOrCreateDeviceId()
    const deviceIdHash = hashDeviceId(deviceId)

    const body = await request.json()
    const parsed = ConfirmSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: '잘못된 요청입니다.' }, { status: 400 })
    }

    const { paymentKey, orderId: tossOrderId, amount } = parsed.data

    // DB에서 주문 조회
    const order = await prisma.order.findUnique({
      where: { tossOrderId },
      include: { product: true },
    })

    if (!order) {
      return NextResponse.json({ ok: false, error: '주문을 찾을 수 없습니다.' }, { status: 404 })
    }

    // 중복 처리 방지
    if (order.status === 'paid') {
      return NextResponse.json({ ok: true, data: { already: true } })
    }

    // 소유권 검증
    const isOwner =
      (order.userId && order.userId === session?.user?.id) ||
      (order.deviceIdHash && order.deviceIdHash === deviceIdHash)

    if (!isOwner) {
      return NextResponse.json({ ok: false, error: '권한이 없습니다.' }, { status: 403 })
    }

    // ★ 서버에서 금액 검증 (클라이언트 금액 신뢰 안 함)
    if (order.amount !== amount) {
      return NextResponse.json(
        {
          ok: false,
          error: '결제 금액이 일치하지 않습니다.',
          code: 'AMOUNT_MISMATCH',
        },
        { status: 400 }
      )
    }

    // 토스 결제 승인 호출
    let tossResponse
    try {
      tossResponse = await confirmPayment(paymentKey, tossOrderId, amount)
    } catch (err) {
      if (err instanceof TossError) {
        await prisma.order.update({
          where: { id: order.id },
          data: { status: 'failed', failReason: err.message },
        })
        await prisma.paymentEvent.create({
          data: {
            orderId: order.id,
            type: 'failed',
            rawPayloadMasked: JSON.stringify({ code: err.code, message: err.message }),
          },
        })
        return NextResponse.json(
          { ok: false, error: err.message, code: err.code },
          { status: 400 }
        )
      }
      throw err
    }

    // DB 업데이트
    await prisma.order.update({
      where: { id: order.id },
      data: {
        status: 'paid',
        paymentKey,
        updatedAt: new Date(),
      },
    })

    await prisma.paymentEvent.create({
      data: {
        orderId: order.id,
        type: 'confirmed',
        rawPayloadMasked: maskPayload(tossResponse),
      },
    })

    // 크레딧 반영 (로그인 유저만 즉시 반영)
    if (session?.user?.id) {
      const creditMap = PRODUCT_CREDITS[order.product.name]
      if (creditMap) {
        await addCredits(session.user.id, creditMap as Parameters<typeof addCredits>[1])
      }
    }

    return NextResponse.json({
      ok: true,
      data: {
        orderId: order.id,
        amount: tossResponse.amount,
        status: tossResponse.status,
        approvedAt: tossResponse.approvedAt,
        productName: order.product.nameKo,
      },
    })
  } catch (err) {
    console.error('[payments/confirm] error:', err)
    return NextResponse.json({ ok: false, error: '결제 처리 중 오류가 발생했습니다.' }, { status: 500 })
  }
}
