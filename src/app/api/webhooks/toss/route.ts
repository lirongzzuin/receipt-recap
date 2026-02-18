/**
 * 토스페이먼츠 웹훅 핸들러
 * 결제 상태 변경을 비동기로 동기화
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyWebhookSignature, maskPayload } from '@/lib/toss'

export async function POST(request: NextRequest) {
  try {
    const body = await request.text()
    const signature = request.headers.get('toss-signature') ?? ''

    // 웹훅 서명 검증
    if (process.env.TOSS_WEBHOOK_SECRET) {
      const valid = verifyWebhookSignature(body, signature)
      if (!valid) {
        console.warn('[webhook/toss] invalid signature')
        return NextResponse.json({ ok: false, error: 'Invalid signature' }, { status: 401 })
      }
    }

    const payload = JSON.parse(body)
    const { eventType, data } = payload

    // 민감정보 마스킹 후 기록
    const masked = maskPayload(payload)

    switch (eventType) {
      case 'PAYMENT_STATUS_CHANGED': {
        const { paymentKey, status, orderId } = data ?? {}
        if (!orderId) break

        const order = await prisma.order.findUnique({ where: { tossOrderId: orderId } })
        if (!order) {
          console.warn('[webhook/toss] order not found:', orderId)
          break
        }

        const newStatus =
          status === 'DONE'
            ? 'paid'
            : status === 'CANCELED'
            ? 'canceled'
            : status === 'ABORTED'
            ? 'failed'
            : undefined

        if (newStatus) {
          await prisma.order.update({
            where: { id: order.id },
            data: { status: newStatus, paymentKey: paymentKey ?? order.paymentKey },
          })
        }

        await prisma.paymentEvent.create({
          data: {
            orderId: order.id,
            type: 'webhook',
            rawPayloadMasked: masked,
          },
        })
        break
      }

      case 'BILLING_KEY_DELETED': {
        const { customerKey } = data ?? {}
        if (customerKey) {
          await prisma.subscription.updateMany({
            where: { customerKey },
            data: { billingKeyEncrypted: null, status: 'past_due' },
          })
        }
        break
      }

      default:
        console.info('[webhook/toss] unhandled event:', eventType)
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[webhook/toss] error:', err)
    // 웹훅은 200 반환해야 재시도 방지
    return NextResponse.json({ ok: false, error: 'processing error' }, { status: 200 })
  }
}
