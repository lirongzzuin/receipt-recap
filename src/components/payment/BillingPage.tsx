'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { signOut } from 'next-auth/react'
import type { Session } from 'next-auth'
import { formatKRW } from '@/lib/utils'
import BottomNav from '@/components/ui/BottomNav'

interface Props {
  session: Session
}

interface SubStatus {
  subscription: {
    id: string
    planId: string
    status: string
    currentPeriodStart: string
    currentPeriodEnd: string
    nextBillingAt: string
    cancelAtPeriodEnd: boolean
    scheduledChanges: Array<{
      type: string
      targetPlanId: string
      effectiveAt: string
    }>
    prices: { monthly: number; yearly: number }
  } | null
  entitlement: {
    plan: string
    trialRemaining: number
    hiResCredits: number
    generationCredits: number
    watermarkPassActive: boolean
    templatePackActive: boolean
  }
  recentOrders: Array<{
    id: string
    productName: string
    productType: string
    amount: number
    createdAt: string
  }>
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  none: { label: '구독 없음', color: '#6b7280' },
  active: { label: '이용 중', color: '#4ade80' },
  pending_cancel: { label: '취소 예약', color: '#fb923c' },
  canceled: { label: '취소됨', color: '#f87171' },
  past_due: { label: '결제 실패', color: '#f87171' },
  paused: { label: '일시정지', color: '#6b7280' },
}

const PLAN_NAMES: Record<string, string> = {
  free: '무료', basic: 'Basic', pro: 'Pro', creator: 'Creator',
}

const PLAN_COLORS: Record<string, string> = {
  free: '#6b7280', basic: '#3b82f6', pro: '#ff892e', creator: '#d97706',
}

export default function BillingPage({ session }: Props) {
  const router = useRouter()
  const [data, setData] = useState<SubStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)

  const fetchStatus = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/subscriptions/status')
      const json = await res.json()
      if (json.ok) setData(json.data)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { void fetchStatus() }, [])

  const handleCancel = async (immediate = false) => {
    setActionLoading('cancel')
    try {
      const res = await fetch('/api/subscriptions/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ immediate, reason: '사용자 직접 취소' }),
      })
      const json = await res.json()
      if (json.ok) { alert(json.data.message); fetchStatus() }
      else alert(json.error)
    } catch { alert('오류가 발생했습니다.') }
    setActionLoading(null)
    setShowCancelConfirm(false)
  }

  const handleResume = async () => {
    setActionLoading('resume')
    try {
      const res = await fetch('/api/subscriptions/resume', { method: 'POST' })
      const json = await res.json()
      if (json.ok) { alert('구독이 재개되었습니다!'); fetchStatus() }
      else alert(json.error)
    } catch { alert('오류가 발생했습니다.') }
    setActionLoading(null)
  }

  if (loading) {
    return (
      <div className="aurora-bg min-h-dvh flex items-center justify-center">
        <div className="spinner" />
      </div>
    )
  }

  const sub = data?.subscription
  const ent = data?.entitlement
  const subStatus = sub?.status
  const statusInfo = STATUS_LABELS[subStatus ?? 'none']
  const planColor = PLAN_COLORS[ent?.plan ?? 'free']

  return (
    <div className="aurora-bg min-h-dvh">
      <div className="page-wrap min-h-dvh flex flex-col">

        {/* 헤더 */}
        <header className="safe-top flex items-center gap-3 px-5 pb-3">
          <button
            onClick={() => router.back()}
            className="w-10 h-10 glass-card rounded-xl flex items-center justify-center"
          >
            <span className="material-symbols-outlined text-white/70 text-xl">arrow_back</span>
          </button>
          <h1 className="font-bold text-white text-base">구독 관리</h1>
        </header>

        <main className="flex-1 px-5 pb-36 space-y-4">
          {/* 사용자 프로필 */}
          <div className="glass-card rounded-2xl p-4 flex items-center gap-4">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl font-extrabold text-white shrink-0"
              style={{ background: `${planColor}30`, border: `1px solid ${planColor}40` }}
            >
              {session.user.name?.[0] ?? 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-white truncate">{session.user.name}</p>
              <p className="text-sm text-white/40 truncate">{session.user.email}</p>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: '/' })}
              className="text-xs text-white/30 font-medium px-3 py-1.5 glass-card rounded-lg shrink-0"
            >
              로그아웃
            </button>
          </div>

          {/* 현재 권한 */}
          <div className="glass-card rounded-2xl p-4">
            <h3 className="font-bold text-white mb-3">현재 권한</h3>
            <div className="grid grid-cols-2 gap-3">
              <div
                className="rounded-xl p-3"
                style={{ background: `${planColor}15`, border: `1px solid ${planColor}25` }}
              >
                <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: planColor }}>플랜</p>
                <p className="text-lg font-extrabold text-white">{PLAN_NAMES[ent?.plan ?? 'free']}</p>
              </div>
              <div
                className="rounded-xl p-3"
                style={{ background: 'rgba(74,222,128,0.1)', border: '1px solid rgba(74,222,128,0.2)' }}
              >
                <p className="text-xs font-bold uppercase tracking-widest text-green-400 mb-1">무료 체험</p>
                <p className="text-lg font-extrabold text-white">{ent?.trialRemaining ?? 0}회 남음</p>
              </div>
              {(ent?.hiResCredits ?? 0) > 0 && (
                <div
                  className="rounded-xl p-3"
                  style={{ background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.2)' }}
                >
                  <p className="text-xs font-bold uppercase tracking-widest text-purple-400 mb-1">고해상도</p>
                  <p className="text-lg font-extrabold text-white">{ent?.hiResCredits}회</p>
                </div>
              )}
              {(ent?.generationCredits ?? 0) > 0 && (
                <div
                  className="rounded-xl p-3"
                  style={{ background: 'rgba(255,137,46,0.1)', border: '1px solid rgba(255,137,46,0.2)' }}
                >
                  <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: 'var(--primary)' }}>생성 크레딧</p>
                  <p className="text-lg font-extrabold text-white">{ent?.generationCredits}회</p>
                </div>
              )}
            </div>
          </div>

          {/* 구독 상태 */}
          {sub ? (
            <div className="glass-card rounded-2xl p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-white">구독 정보</h3>
                <span
                  className="text-xs font-bold px-3 py-1.5 rounded-xl text-black"
                  style={{ background: statusInfo.color }}
                >
                  {statusInfo.label}
                </span>
              </div>

              <div className="space-y-3">
                {[
                  { label: '플랜', value: PLAN_NAMES[sub.planId] },
                  sub.currentPeriodEnd && { label: '현재 기간 종료', value: new Date(sub.currentPeriodEnd).toLocaleDateString('ko-KR') },
                  (sub.nextBillingAt && subStatus === 'active') && { label: '다음 결제일', value: new Date(sub.nextBillingAt).toLocaleDateString('ko-KR') },
                  { label: '월간 요금', value: `${formatKRW(sub.prices.monthly)}/월` },
                ].filter(Boolean).map((item, i) => {
                  if (!item) return null
                  return (
                    <div key={i} className="flex justify-between items-center">
                      <span className="text-sm text-white/40">{item.label}</span>
                      <span className="text-sm font-medium text-white">{item.value}</span>
                    </div>
                  )
                })}
              </div>

              {sub.scheduledChanges?.length > 0 && (
                <div className="mt-3 rounded-xl p-3" style={{ background: 'rgba(251,146,60,0.1)', border: '1px solid rgba(251,146,60,0.2)' }}>
                  {sub.scheduledChanges.map((c, i) => (
                    <p key={i} className="text-xs text-orange-300">
                      {new Date(c.effectiveAt).toLocaleDateString('ko-KR')}부터{' '}
                      {c.type === 'downgrade' ? `${PLAN_NAMES[c.targetPlanId]}으로 다운그레이드` : '취소'} 예약됨
                    </p>
                  ))}
                </div>
              )}

              {subStatus === 'past_due' && (
                <div className="mt-3 rounded-xl p-4" style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)' }}>
                  <p className="text-sm font-bold text-red-400 mb-1">결제 실패</p>
                  <p className="text-xs text-red-300/70 mb-3">자동 재시도 중입니다. 결제 수단을 변경하면 즉시 해결됩니다.</p>
                  <button onClick={() => router.push('/pro')} className="w-full py-2 bg-red-500 text-white font-bold rounded-xl text-sm">결제 수단 변경</button>
                </div>
              )}

              <div className="mt-4 space-y-2">
                {subStatus === 'active' && (
                  <>
                    <button onClick={() => router.push('/pro')} className="btn-primary w-full text-sm">플랜 변경 (업/다운그레이드)</button>
                    <button
                      onClick={() => setShowCancelConfirm(true)}
                      disabled={actionLoading === 'cancel'}
                      className="w-full py-3 glass-card rounded-2xl text-white/50 text-sm font-medium"
                    >
                      구독 취소
                    </button>
                  </>
                )}
                {subStatus === 'pending_cancel' && (
                  <button onClick={handleResume} disabled={actionLoading === 'resume'} className="w-full py-3 rounded-2xl text-sm font-bold text-black" style={{ background: '#4ade80' }}>
                    {actionLoading === 'resume' ? '처리 중...' : '구독 재개'}
                  </button>
                )}
                {(subStatus === 'canceled' || !subStatus) && (
                  <button onClick={() => router.push('/pro')} className="btn-primary w-full text-sm">구독 시작</button>
                )}
              </div>
            </div>
          ) : (
            <div className="glass-card rounded-2xl p-5 text-center">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: 'rgba(255,137,46,0.1)' }}>
                <span className="material-symbols-outlined text-2xl" style={{ color: 'var(--primary)' }}>workspace_premium</span>
              </div>
              <p className="text-white/50 text-sm mb-4">구독 중인 플랜이 없어요</p>
              <button onClick={() => router.push('/pro')} className="btn-primary w-full">구독 시작하기</button>
            </div>
          )}

          {/* 결제 내역 */}
          {data?.recentOrders && data.recentOrders.length > 0 && (
            <div className="glass-card rounded-2xl p-4">
              <h3 className="font-bold text-white mb-3">최근 결제 내역</h3>
              <div className="space-y-3">
                {data.recentOrders.map((order, i) => (
                  <div
                    key={order.id}
                    className="flex items-center justify-between py-2"
                    style={i < data.recentOrders.length - 1 ? { borderBottom: '1px solid rgba(255,255,255,0.05)' } : {}}
                  >
                    <div className="min-w-0 mr-3">
                      <p className="text-sm font-medium text-white truncate">{order.productName}</p>
                      <p className="text-xs text-white/30">{new Date(order.createdAt).toLocaleDateString('ko-KR')}</p>
                    </div>
                    <span className="text-sm font-bold text-white shrink-0">{formatKRW(order.amount)}</span>
                  </div>
                ))}
              </div>
              <button
                onClick={() => router.push('/account/billing/history')}
                className="mt-3 w-full py-2 text-sm font-medium flex items-center justify-center gap-1"
                style={{ color: 'var(--primary)' }}
              >
                전체 내역 보기
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </button>
            </div>
          )}
        </main>

        {/* 취소 확인 모달 */}
        {showCancelConfirm && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            <div className="absolute inset-0 bg-black/60" onClick={() => setShowCancelConfirm(false)} />
            <div
              className="relative page-wrap rounded-t-3xl"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
            >
              <div className="px-6 pt-6 sheet-content space-y-4">
                <h3 className="font-bold text-white text-lg">구독을 취소할까요?</h3>
                <div
                  className="rounded-xl p-4 text-sm"
                  style={{ background: 'rgba(251,146,60,0.1)', border: '1px solid rgba(251,146,60,0.2)' }}
                >
                  <p className="font-bold text-orange-300 mb-1">기간 종료 후 취소 (권장)</p>
                  <p className="text-orange-200/60 text-xs">
                    {sub?.currentPeriodEnd ? new Date(sub.currentPeriodEnd).toLocaleDateString('ko-KR') : '기간 종료일'}까지 현재 플랜을 계속 이용할 수 있습니다.
                  </p>
                </div>
                <div className="space-y-2">
                  <button
                    onClick={() => handleCancel(false)}
                    disabled={actionLoading === 'cancel'}
                    className="w-full py-3 rounded-2xl font-bold text-sm text-black"
                    style={{ background: 'var(--primary)' }}
                  >
                    {actionLoading === 'cancel' ? '처리 중...' : '기간 종료 후 취소 (권장)'}
                  </button>
                  <button
                    onClick={() => setShowCancelConfirm(false)}
                    className="w-full py-3 glass-card rounded-2xl text-white/50 font-medium text-sm"
                  >
                    취소 안 함
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <BottomNav />
      </div>
    </div>
  )
}
