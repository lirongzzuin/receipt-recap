/**
 * 권한 합산 시스템 (getEntitlementSnapshot)
 * 구독 플랜 + 단건 크레딧 조합으로 최종 권한을 결정한다.
 * 모든 API에서 이 함수를 사용해 서버 단에서 권한을 판정한다.
 */

import { prisma } from './prisma'
import { PLAN_CONFIGS } from './plans'
import type { Plan, EntitlementSnapshot, Credits } from '@/types'

const FREE_TRIAL_TOTAL = 2

export async function getEntitlementSnapshot(
  userId: string
): Promise<EntitlementSnapshot> {
  const entitlement = await prisma.entitlement.findUnique({
    where: { userId },
    include: { user: { include: { subscription: true } } },
  })

  // 기본값 (미가입 or 없는 유저)
  const defaultPlan: Plan = 'free'

  if (!entitlement) {
    return buildSnapshot(defaultPlan, {}, FREE_TRIAL_TOTAL)
  }

  // 구독 상태 반영
  let effectivePlan: Plan = entitlement.plan as Plan

  const sub = entitlement.user?.subscription
  if (sub) {
    const now = new Date()
    if (
      (sub.status === 'active' || sub.status === 'pending_cancel') &&
      sub.currentPeriodEnd &&
      new Date(sub.currentPeriodEnd) > now
    ) {
      effectivePlan = sub.planId as Plan
    } else if (sub.status === 'past_due') {
      // 결제 실패 시 free로 강등
      effectivePlan = 'free'
    }
  }

  // planExpiresAt 체크 (단건 플랜 패스)
  if (
    entitlement.planExpiresAt &&
    new Date(entitlement.planExpiresAt) < new Date()
  ) {
    effectivePlan = 'free'
  }

  // 크레딧 파싱
  let credits: Credits = {}
  try {
    credits = JSON.parse(entitlement.creditsJson || '{}')
  } catch {
    credits = {}
  }

  // 무료 체험 잔여
  const trialRemaining = Math.max(0, FREE_TRIAL_TOTAL - entitlement.trialUsedCount)

  return buildSnapshot(effectivePlan, credits, trialRemaining)
}

function buildSnapshot(
  plan: Plan,
  credits: Credits,
  trialRemaining: number
): EntitlementSnapshot {
  const config = PLAN_CONFIGS[plan]
  const now = new Date().toISOString()

  const watermarkPassActive = !!(
    credits.watermarkPass && credits.watermarkPass > now
  )
  const templatePackActive = !!(
    credits.templatePack && credits.templatePack > now
  )

  // 워터마크: 플랜이 FREE이고 패스도 없으면 워터마크 적용
  const watermark = config.watermark && !watermarkPassActive

  // 템플릿: 패스 활성 시 추가 템플릿 제공
  const allowedTemplates = templatePackActive
    ? [...new Set([...config.templateIds, ...getProTemplates()])]
    : config.templateIds

  return {
    plan,
    watermark,
    maxTopN: config.maxTopN,
    maxResolution: config.maxResolution,
    allowedTemplates,
    allowCompare: config.allowCompare,
    compareResolution: config.compareResolution,
    retentionDays: config.retentionDays,
    dailyGenLimit: config.dailyGenLimit,
    hiResCredits: credits.hiRes ?? 0,
    generationCredits: credits.generation ?? 0,
    watermarkPassActive,
    templatePackActive,
    trialRemaining,
  }
}

function getProTemplates(): string[] {
  return [
    'convenience_retro',
    'cafe_minimal',
    'delivery_midnight',
    'cinema_imax',
    'mart_eco',
  ]
}

/**
 * 생성 허용 여부 종합 체크
 * 1. 무료 체험 잔여 > 0 → 허용
 * 2. 추가 생성 크레딧 > 0 → 허용 (차감)
 * 3. 일일 생성 제한 체크
 */
export interface GenerationPermission {
  allowed: boolean
  reason?: string
  source: 'trial' | 'credit' | 'plan' | 'blocked'
  trialRemaining?: number
}

export async function checkGenerationPermission(
  userId?: string,
  deviceIdHash?: string
): Promise<GenerationPermission> {
  // 로그인 유저
  if (userId) {
    const snap = await getEntitlementSnapshot(userId)

    // 무료 체험 먼저
    if (snap.trialRemaining > 0) {
      return { allowed: true, source: 'trial', trialRemaining: snap.trialRemaining }
    }

    // 추가 생성 크레딧
    if (snap.generationCredits > 0) {
      return { allowed: true, source: 'credit' }
    }

    // 플랜 일일 제한
    if (snap.dailyGenLimit === -1) {
      return { allowed: true, source: 'plan' }
    }

    const entitlement = await prisma.entitlement.findUnique({ where: { userId } })
    if (!entitlement) return { allowed: false, reason: '권한 없음', source: 'blocked' }

    const today = new Date().toISOString().split('T')[0]
    const todayCount = entitlement.dailyGenDate === today ? entitlement.dailyGenCount : 0

    if (todayCount < snap.dailyGenLimit) {
      return { allowed: true, source: 'plan' }
    }

    return {
      allowed: false,
      reason: `일일 생성 한도(${snap.dailyGenLimit}회)를 초과했습니다.`,
      source: 'blocked',
    }
  }

  // 비로그인 유저 → deviceId 기반
  if (deviceIdHash) {
    const { canUseFreeGeneration } = await import('./device')
    const canUse = await canUseFreeGeneration(deviceIdHash)
    if (canUse) {
      return { allowed: true, source: 'trial' }
    }
    return {
      allowed: false,
      reason: '무료 체험 2회를 모두 사용했습니다. 로그인하거나 구독하여 계속 이용하세요.',
      source: 'blocked',
    }
  }

  return { allowed: false, reason: '인증이 필요합니다.', source: 'blocked' }
}

/**
 * 생성 후 권한 차감 처리
 */
export async function consumeGeneration(userId?: string, deviceIdHash?: string): Promise<void> {
  if (userId) {
    const entitlement = await prisma.entitlement.findUnique({ where: { userId } })
    if (!entitlement) return

    const snap = await getEntitlementSnapshot(userId)

    if (snap.trialRemaining > 0) {
      // 무료 체험 차감
      await prisma.entitlement.update({
        where: { userId },
        data: { trialUsedCount: { increment: 1 } },
      })
      return
    }

    if (snap.generationCredits > 0) {
      // 크레딧 차감
      const credits = JSON.parse(entitlement.creditsJson || '{}') as Credits
      credits.generation = Math.max(0, (credits.generation ?? 0) - 1)
      await prisma.entitlement.update({
        where: { userId },
        data: { creditsJson: JSON.stringify(credits) },
      })
      return
    }

    // 일일 카운트 증가
    const today = new Date().toISOString().split('T')[0]
    await prisma.entitlement.update({
      where: { userId },
      data: {
        dailyGenCount:
          entitlement.dailyGenDate === today
            ? { increment: 1 }
            : 1,
        dailyGenDate: today,
      },
    })
  } else if (deviceIdHash) {
    const { consumeFreeGeneration } = await import('./device')
    await consumeFreeGeneration(deviceIdHash)
  }
}

/**
 * 단건 크레딧 추가 (결제 성공 후 호출)
 */
export async function addCredits(
  userId: string,
  credits: Partial<Credits>
): Promise<void> {
  const entitlement = await prisma.entitlement.findUnique({ where: { userId } })
  if (!entitlement) return

  const existing = JSON.parse(entitlement.creditsJson || '{}') as Credits

  if (credits.hiRes !== undefined) {
    existing.hiRes = (existing.hiRes ?? 0) + credits.hiRes
  }
  if (credits.generation !== undefined) {
    existing.generation = (existing.generation ?? 0) + credits.generation
  }
  if (credits.watermarkPass) {
    // 나중에 만료되는 날짜를 선택
    const newExpiry = credits.watermarkPass
    const currentExpiry = existing.watermarkPass
    existing.watermarkPass =
      !currentExpiry || newExpiry > currentExpiry ? newExpiry : currentExpiry
  }
  if (credits.templatePack) {
    const newExpiry = credits.templatePack
    const currentExpiry = existing.templatePack
    existing.templatePack =
      !currentExpiry || newExpiry > currentExpiry ? newExpiry : currentExpiry
  }

  await prisma.entitlement.update({
    where: { userId },
    data: { creditsJson: JSON.stringify(existing) },
  })
}

/**
 * 고해상도 크레딧 차감
 */
export async function consumeHiResCredit(userId: string): Promise<boolean> {
  const entitlement = await prisma.entitlement.findUnique({ where: { userId } })
  if (!entitlement) return false

  const credits = JSON.parse(entitlement.creditsJson || '{}') as Credits
  if ((credits.hiRes ?? 0) <= 0) return false

  credits.hiRes = (credits.hiRes ?? 0) - 1
  await prisma.entitlement.update({
    where: { userId },
    data: { creditsJson: JSON.stringify(credits) },
  })
  return true
}
