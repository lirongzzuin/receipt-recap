/**
 * 단건 결제 주문 생성
 * 클라이언트에서 결제창 열기 전 서버에서 주문 생성
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getOrCreateDeviceId, hashDeviceId } from '@/lib/device'
import { generateOrderId } from '@/lib/utils'

const ONE_TIME_PRODUCTS = {
  'hi-res-10': { name: '고해상도 저장 10회권', nameKo: '고해상도 10회권', price: 1900 },
  'hi-res-30': { name: '고해상도 저장 30회권', nameKo: '고해상도 30회권', price: 4900 },
  'template-30d': { name: '프리미엄 템플릿 30일 이용권', nameKo: '템플릿팩 30일', price: 2900 },
  'watermark-7d': { name: '워터마크 제거 7일 패스', nameKo: '워터마크 제거 7일', price: 990 },
  'watermark-30d': { name: '워터마크 제거 30일 패스', nameKo: '워터마크 제거 30일', price: 2900 },
  'credits-50': { name: '추가 생성 50회 크레딧', nameKo: '생성 50회 크레딧', price: 3900 },
}

const CreateOrderSchema = z.object({
  productKey: z.enum([
    'hi-res-10', 'hi-res-30', 'template-30d',
    'watermark-7d', 'watermark-30d', 'credits-50',
  ]),
})

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    const deviceId = await getOrCreateDeviceId()
    const deviceIdHash = hashDeviceId(deviceId)

    const body = await request.json()
    const parsed = CreateOrderSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: '잘못된 요청입니다.' }, { status: 400 })
    }

    const { productKey } = parsed.data
    const product = ONE_TIME_PRODUCTS[productKey]

    // DB에서 상품 조회 or 시드 데이터 upsert
    let dbProduct = await prisma.product.findFirst({
      where: { type: 'ONE_TIME', name: product.name, active: true },
    })
    if (!dbProduct) {
      dbProduct = await prisma.product.create({
        data: {
          type: 'ONE_TIME',
          name: product.name,
          nameKo: product.nameKo,
          price: product.price,
        },
      })
    }

    const tossOrderId = generateOrderId()

    const order = await prisma.order.create({
      data: {
        userId: session?.user?.id ?? undefined,
        deviceIdHash: session?.user?.id ? undefined : deviceIdHash,
        productId: dbProduct.id,
        amount: dbProduct.price,
        status: 'pending',
        provider: 'toss',
        tossOrderId,
      },
    })

    return NextResponse.json({
      ok: true,
      data: {
        orderId: order.id,
        tossOrderId,
        amount: dbProduct.price,
        orderName: product.nameKo,
        clientKey: process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY,
      },
    })
  } catch (err) {
    console.error('[payments/create] error:', err)
    return NextResponse.json({ ok: false, error: '주문 생성 중 오류가 발생했습니다.' }, { status: 500 })
  }
}
