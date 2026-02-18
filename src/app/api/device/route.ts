/**
 * 디바이스 ID 발급 + 트라이얼 상태 조회
 */

import { NextResponse } from 'next/server'
import { getOrCreateDeviceId, hashDeviceId, getDeviceTrial } from '@/lib/device'

export async function GET() {
  try {
    const deviceId = await getOrCreateDeviceId()
    const deviceIdHash = hashDeviceId(deviceId)
    const trial = await getDeviceTrial(deviceIdHash)

    return NextResponse.json({
      ok: true,
      data: {
        deviceId,
        remainingFree: trial.remainingFree,
        totalUsed: trial.totalUsed,
      },
    })
  } catch (err) {
    console.error('[device] error:', err)
    return NextResponse.json({ ok: false, error: '오류가 발생했습니다.' }, { status: 500 })
  }
}
