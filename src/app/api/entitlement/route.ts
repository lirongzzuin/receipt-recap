/**
 * 현재 사용자 권한 스냅샷 조회
 */

import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { getEntitlementSnapshot } from '@/lib/entitlement'
import { getOrCreateDeviceId, hashDeviceId, getDeviceTrial } from '@/lib/device'
import { PLAN_CONFIGS } from '@/lib/plans'

export async function GET() {
  const session = await auth()

  if (session?.user?.id) {
    const snap = await getEntitlementSnapshot(session.user.id)
    return NextResponse.json({ ok: true, data: snap })
  }

  // 비로그인: 디바이스 트라이얼 정보
  const deviceId = await getOrCreateDeviceId()
  const deviceIdHash = hashDeviceId(deviceId)
  const trial = await getDeviceTrial(deviceIdHash)
  const freePlan = PLAN_CONFIGS.free

  return NextResponse.json({
    ok: true,
    data: {
      plan: 'free',
      watermark: true,
      maxTopN: freePlan.maxTopN,
      maxResolution: freePlan.maxResolution,
      allowedTemplates: freePlan.templateIds,
      allowCompare: freePlan.allowCompare,
      compareResolution: freePlan.compareResolution,
      retentionDays: freePlan.retentionDays,
      dailyGenLimit: freePlan.dailyGenLimit,
      hiResCredits: 0,
      generationCredits: 0,
      watermarkPassActive: false,
      templatePackActive: false,
      trialRemaining: trial.remainingFree,
    },
  })
}
