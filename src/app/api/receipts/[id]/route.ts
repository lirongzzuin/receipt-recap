/**
 * 영수증 단건 조회/삭제
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getOrCreateDeviceId, hashDeviceId } from '@/lib/device'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const session = await auth()
  const deviceId = await getOrCreateDeviceId()
  const deviceIdHash = hashDeviceId(deviceId)

  const receipt = await prisma.receipt.findUnique({
    where: { id },
  })

  if (!receipt) {
    return NextResponse.json({ ok: false, error: '영수증을 찾을 수 없습니다.' }, { status: 404 })
  }

  if (new Date(receipt.expiresAt) < new Date()) {
    return NextResponse.json({ ok: false, error: '만료된 영수증입니다.' }, { status: 410 })
  }

  // 소유권 체크 (공개 slug 조회는 별도 엔드포인트)
  const isOwner =
    (receipt.userId && receipt.userId === session?.user?.id) ||
    (receipt.deviceIdHash && receipt.deviceIdHash === deviceIdHash)

  if (!isOwner) {
    return NextResponse.json({ ok: false, error: '권한이 없습니다.' }, { status: 403 })
  }

  return NextResponse.json({ ok: true, data: receipt })
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const session = await auth()
  const deviceId = await getOrCreateDeviceId()
  const deviceIdHash = hashDeviceId(deviceId)

  const receipt = await prisma.receipt.findUnique({ where: { id } })
  if (!receipt) {
    return NextResponse.json({ ok: false, error: '영수증을 찾을 수 없습니다.' }, { status: 404 })
  }

  const isOwner =
    (receipt.userId && receipt.userId === session?.user?.id) ||
    (receipt.deviceIdHash && receipt.deviceIdHash === deviceIdHash)

  if (!isOwner) {
    return NextResponse.json({ ok: false, error: '권한이 없습니다.' }, { status: 403 })
  }

  await prisma.receipt.delete({ where: { id } })

  return NextResponse.json({ ok: true, message: '삭제되었습니다.' })
}
