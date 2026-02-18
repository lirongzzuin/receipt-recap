/**
 * 플랜 설정 및 권한 정의
 * 모든 플랜 제한은 이 파일을 단일 진실 소스로 한다.
 */

import type { Plan, PlanConfig } from '@/types'

export const ALL_TEMPLATES = [
  'convenience',
  'cafe',
  'delivery',
  'cinema',
  'mart',
  'convenience_retro',
  'cafe_minimal',
  'delivery_midnight',
  'cinema_imax',
  'mart_eco',
]

export const PLAN_CONFIGS: Record<Plan, PlanConfig> = {
  free: {
    id: 'free',
    nameKo: '무료',
    watermark: true,
    maxTopN: 10,
    maxResolution: '1x',
    templateIds: ['convenience', 'cafe'],
    allowCompare: false,
    compareResolution: '1x',
    retentionDays: 7,
    dailyGenLimit: 1,  // 무료 2회 소진 후 하루 1회
  },
  basic: {
    id: 'basic',
    nameKo: 'Basic',
    watermark: false,
    maxTopN: 20,
    maxResolution: '2x',
    templateIds: ['convenience', 'cafe', 'delivery', 'cinema', 'mart'],
    allowCompare: true,
    compareResolution: '1x',
    retentionDays: 30,
    dailyGenLimit: 20,
  },
  pro: {
    id: 'pro',
    nameKo: 'Pro',
    watermark: false,
    maxTopN: 50,
    maxResolution: '4x',
    templateIds: ALL_TEMPLATES,
    allowCompare: true,
    compareResolution: '4x',
    retentionDays: 90,
    dailyGenLimit: -1, // 무제한
  },
  creator: {
    id: 'creator',
    nameKo: 'Creator',
    watermark: false,
    maxTopN: 50,
    maxResolution: '4x',
    templateIds: ALL_TEMPLATES,
    allowCompare: true,
    compareResolution: '4x',
    retentionDays: 180,
    dailyGenLimit: -1,
  },
}

export const PLAN_PRICES: Record<Plan, { monthly: number; yearly: number }> = {
  free: { monthly: 0, yearly: 0 },
  basic: { monthly: 3900, yearly: 39000 },
  pro: { monthly: 7900, yearly: 79000 },
  creator: { monthly: 14900, yearly: 149000 },
}

// 플랜 등급 순서 (업/다운그레이드 판정)
export const PLAN_ORDER: Plan[] = ['free', 'basic', 'pro', 'creator']

export function isPlanHigher(a: Plan, b: Plan): boolean {
  return PLAN_ORDER.indexOf(a) > PLAN_ORDER.indexOf(b)
}

export function isPlanLower(a: Plan, b: Plan): boolean {
  return PLAN_ORDER.indexOf(a) < PLAN_ORDER.indexOf(b)
}

/**
 * 보관 기간 → expiresAt 계산
 */
export function calculateExpiresAt(plan: Plan): Date {
  const days = PLAN_CONFIGS[plan].retentionDays
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d
}
