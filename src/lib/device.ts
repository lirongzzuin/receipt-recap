/**
 * 디바이스 트라이얼 관리
 * 로그인 없이 무료 2회 생성을 지원하기 위한 deviceId 기반 시스템
 */

import { cookies } from 'next/headers'
import { createHash, randomBytes } from 'crypto'
import { prisma } from './prisma'

const COOKIE_NAME = 'rcpt_did'
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365 // 1년

/**
 * 요청에서 deviceId를 가져오거나 신규 발급
 */
export async function getOrCreateDeviceId(): Promise<string> {
  const cookieStore = await cookies()
  let deviceId = cookieStore.get(COOKIE_NAME)?.value

  if (!deviceId) {
    deviceId = randomBytes(16).toString('hex')
    cookieStore.set(COOKIE_NAME, deviceId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: COOKIE_MAX_AGE,
      path: '/',
    })
  }

  return deviceId
}

/**
 * deviceId → hash (DB 저장용)
 */
export function hashDeviceId(deviceId: string): string {
  return createHash('sha256')
    .update(deviceId + (process.env.ENCRYPTION_KEY ?? 'salt'))
    .digest('hex')
}

/**
 * 디바이스 트라이얼 레코드 조회 (없으면 생성)
 */
export async function getDeviceTrial(deviceIdHash: string) {
  return prisma.deviceTrial.upsert({
    where: { deviceIdHash },
    update: {},
    create: {
      deviceIdHash,
      remainingFree: 2,
    },
  })
}

/**
 * 무료 생성 가능 여부 확인
 * @returns true = 무료 사용 가능, false = 소진
 */
export async function canUseFreeGeneration(deviceIdHash: string): Promise<boolean> {
  const trial = await getDeviceTrial(deviceIdHash)
  return trial.remainingFree > 0
}

/**
 * 무료 생성 횟수 차감 (트랜잭션)
 * @returns 차감 성공 여부
 */
export async function consumeFreeGeneration(deviceIdHash: string): Promise<boolean> {
  const trial = await getDeviceTrial(deviceIdHash)
  if (trial.remainingFree <= 0) return false

  await prisma.deviceTrial.update({
    where: { deviceIdHash },
    data: {
      remainingFree: { decrement: 1 },
      totalUsed: { increment: 1 },
    },
  })
  return true
}

/**
 * 계정 생성 시 device trial 잔여를 계정으로 이관 (1회만)
 * 악용 방지: 이미 이관된 경우 무시
 */
export async function transferDeviceTrialToAccount(
  deviceIdHash: string,
  userId: string
): Promise<void> {
  const trial = await prisma.deviceTrial.findUnique({ where: { deviceIdHash } })
  const entitlement = await prisma.entitlement.findUnique({ where: { userId } })

  if (!trial || !entitlement) return
  // 이미 트라이얼을 사용한 계정이면 이관 불가
  if (entitlement.trialUsedCount > 0) return

  // device에 남은 잔여를 계정 trial로 이관 (최대 2회)
  const toTransfer = Math.min(trial.remainingFree, 2)
  if (toTransfer <= 0) return

  await prisma.$transaction([
    prisma.deviceTrial.update({
      where: { deviceIdHash },
      data: { remainingFree: 0 },
    }),
    // 계정 Entitlement에는 trialUsedCount로 관리 (max 2 - toTransfer = used)
    prisma.entitlement.update({
      where: { userId },
      data: {
        trialUsedCount: 2 - toTransfer, // 남은 것만큼 사용 안 한 것으로
      },
    }),
  ])
}
