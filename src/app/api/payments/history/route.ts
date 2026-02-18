/**
 * 결제 내역 조회
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: '로그인이 필요합니다.' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get('page') ?? '1', 10)
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '20', 10), 50)
  const skip = (page - 1) * limit

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        product: {
          select: { name: true, nameKo: true, type: true, price: true },
        },
      },
    }),
    prisma.order.count({ where: { userId: session.user.id } }),
  ])

  return NextResponse.json({
    ok: true,
    data: {
      orders: orders.map((o) => ({
        id: o.id,
        productName: o.product.nameKo,
        productType: o.product.type,
        amount: o.amount,
        status: o.status,
        createdAt: o.createdAt,
        paymentKey: o.paymentKey ? '****' + o.paymentKey.slice(-8) : null,
      })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    },
  })
}
