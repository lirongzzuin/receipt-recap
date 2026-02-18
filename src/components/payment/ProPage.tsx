'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import type { Session } from 'next-auth'
import { PLAN_PRICES } from '@/lib/plans'
import BottomNav from '@/components/ui/BottomNav'

interface Props {
  session: Session | null
}

const PLANS = [
  {
    id: 'free',
    nameKo: '무료',
    color: '#6b7280',
    bg: 'rgba(107,114,128,0.15)',
    icon: 'free_breakfast',
    features: [
      '무료 체험 2회',
      '영수증 생성 (하루 1회)',
      '템플릿 2종 (편의점/카페)',
      'Top 10 항목',
      '7일 보관',
    ],
    limits: ['워터마크 포함', '고해상도 불가', '비교 기능 불가'],
  },
  {
    id: 'basic',
    nameKo: 'Basic',
    color: '#3b82f6',
    bg: 'rgba(59,130,246,0.15)',
    icon: 'star',
    badge: '인기',
    features: [
      '영수증 생성 하루 20회',
      '템플릿 5종 전체',
      'Top 20 항목',
      '워터마크 제거',
      '2x 고해상도 저장',
      '30일 보관',
    ],
    limits: [],
  },
  {
    id: 'pro',
    nameKo: 'Pro',
    color: '#ff892e',
    bg: 'rgba(255,137,46,0.15)',
    icon: 'rocket_launch',
    badge: '추천',
    features: [
      '영수증 생성 무제한',
      '템플릿 10종 전체',
      'Top 50 항목',
      '워터마크 제거',
      '4x 초고해상도 저장',
      '90일 보관',
      '비교 영수증',
      '커버 이미지 업로드',
    ],
    limits: [],
  },
  {
    id: 'creator',
    nameKo: 'Creator',
    color: '#d97706',
    bg: 'rgba(217,119,6,0.15)',
    icon: 'workspace_premium',
    features: [
      'Pro 전체 포함',
      '브랜딩 커스터마이징',
      '180일 보관',
      '팀 다중 디바이스',
      '워터마크 없는 공유 페이지',
    ],
    limits: [],
  },
]

const ONE_TIME_PRODUCTS = [
  { key: 'hi-res-10', label: '고해상도 10회', price: 1900, desc: '2x 고해상도 10회' },
  { key: 'hi-res-30', label: '고해상도 30회', price: 4900, desc: '2x 고해상도 30회 (할인)' },
  { key: 'watermark-7d', label: '워터마크 제거 7일', price: 990, desc: '7일간 워터마크 없이' },
  { key: 'watermark-30d', label: '워터마크 제거 30일', price: 2900, desc: '30일간 워터마크 없이' },
  { key: 'template-30d', label: '프리미엄 템플릿 30일', price: 2900, desc: '프리미엄 팩 30일' },
  { key: 'credits-50', label: '생성 50회 충전', price: 3900, desc: '생성 크레딧 50회' },
]

export default function ProPage({ session }: Props) {
  const router = useRouter()
  const [interval, setInterval] = useState<'monthly' | 'yearly'>('monthly')
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null)
  const [currentPlan, setCurrentPlan] = useState<string>('free')
  const [purchasingProduct, setPurchasingProduct] = useState<string | null>(null)

  useEffect(() => {
    if (session?.user?.id) {
      fetch('/api/subscriptions/status')
        .then((r) => r.json())
        .then((data) => {
          if (data.ok) setCurrentPlan(data.data.entitlement?.plan ?? 'free')
        })
        .catch(() => {})
    }
  }, [session])

  const handleSubscribe = async (planId: string) => {
    if (!session?.user) {
      signIn('google', { callbackUrl: '/pro' })
      return
    }
    setLoadingPlan(planId)
    try {
      const res = await fetch('/api/subscriptions/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId, interval }),
      })
      const data = await res.json()
      if (!data.ok) {
        if (data.code === 'SUBSCRIPTION_EXISTS') { router.push('/account/billing'); return }
        alert(data.error)
        return
      }
      router.push(`/checkout?type=subscription&planId=${planId}&interval=${interval}&customerKey=${encodeURIComponent(data.data.customerKey)}&amount=${data.data.price}`)
    } catch {
      alert('오류가 발생했습니다.')
    } finally {
      setLoadingPlan(null)
    }
  }

  const handleOneTimePurchase = async (productKey: string) => {
    if (!session?.user) {
      signIn('google', { callbackUrl: '/pro' })
      return
    }
    setPurchasingProduct(productKey)
    try {
      const res = await fetch('/api/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productKey }),
      })
      const data = await res.json()
      if (!data.ok) { alert(data.error); return }
      router.push(`/checkout?orderId=${data.data.tossOrderId}&amount=${data.data.amount}&orderName=${encodeURIComponent(data.data.orderName)}&type=onetime`)
    } catch {
      alert('오류가 발생했습니다.')
    } finally {
      setPurchasingProduct(null)
    }
  }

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
          <h1 className="font-bold text-white text-base">플랜 선택</h1>
        </header>

        <main className="flex-1 px-5 pb-36 space-y-6">
          {/* 히어로 */}
          <div className="text-center py-2">
            <h2 className="text-2xl font-extrabold text-white mb-1">나에게 맞는 플랜</h2>
            <p className="text-sm text-white/40">언제든지 변경하거나 취소할 수 있어요</p>
          </div>

          {/* 월/연간 토글 */}
          <div
            className="flex p-1 rounded-2xl"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <button
              onClick={() => setInterval('monthly')}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${
                interval === 'monthly' ? 'bg-white text-gray-900' : 'text-white/50'
              }`}
            >
              월간
            </button>
            <button
              onClick={() => setInterval('yearly')}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                interval === 'yearly' ? 'bg-white text-gray-900' : 'text-white/50'
              }`}
            >
              연간
              <span
                className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full text-black"
                style={{ background: '#4ade80' }}
              >
                -17%
              </span>
            </button>
          </div>

          {/* 플랜 카드 */}
          <div className="space-y-3">
            {PLANS.map((plan) => {
              const isCurrentPlan = currentPlan === plan.id
              const price = plan.id === 'free'
                ? 0
                : PLAN_PRICES[plan.id as keyof typeof PLAN_PRICES]?.[interval] ?? 0
              const isPro = plan.id === 'pro'

              return (
                <div
                  key={plan.id}
                  className="glass-card rounded-2xl p-5 relative"
                  style={isPro ? { border: `1px solid ${plan.color}50`, boxShadow: `0 0 24px ${plan.color}15` } : {}}
                >
                  {plan.badge && (
                    <div
                      className="absolute -top-3 left-5 text-xs font-extrabold px-3 py-1 rounded-full text-black"
                      style={{ background: plan.color }}
                    >
                      {plan.badge}
                    </div>
                  )}

                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <div
                          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                          style={{ background: plan.bg }}
                        >
                          <span className="material-symbols-outlined text-sm" style={{ color: plan.color }}>
                            {plan.icon}
                          </span>
                        </div>
                        <h3 className="font-bold text-white">{plan.nameKo}</h3>
                      </div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-extrabold" style={{ color: plan.color }}>
                          {price === 0 ? '무료' : `₩${price.toLocaleString()}`}
                        </span>
                        {price > 0 && (
                          <span className="text-xs text-white/30">/{interval === 'monthly' ? '월' : '년'}</span>
                        )}
                      </div>
                    </div>

                    {isCurrentPlan ? (
                      <span
                        className="text-xs font-bold px-3 py-1.5 rounded-xl shrink-0"
                        style={{ background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)' }}
                      >
                        현재 플랜
                      </span>
                    ) : plan.id !== 'free' ? (
                      <button
                        onClick={() => handleSubscribe(plan.id)}
                        disabled={loadingPlan === plan.id}
                        className="text-sm font-bold px-4 py-2 rounded-xl text-black disabled:opacity-50 transition-all shrink-0"
                        style={{ background: plan.color }}
                      >
                        {loadingPlan === plan.id ? '...' : '구독'}
                      </button>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    {plan.features.map((f, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-sm shrink-0" style={{ color: plan.color }}>check_circle</span>
                        <span className="text-sm text-white/70">{f}</span>
                      </div>
                    ))}
                    {plan.limits.map((f, i) => (
                      <div key={i} className="flex items-center gap-2 opacity-40">
                        <span className="material-symbols-outlined text-sm text-white/30 shrink-0">cancel</span>
                        <span className="text-sm text-white/30 line-through">{f}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>

          {/* 단건 결제 섹션 */}
          <div>
            <div className="mb-3">
              <h3 className="font-bold text-white text-base">단건 구매</h3>
              <p className="text-xs text-white/40 mt-0.5">구독이 부담스러울 때 필요한 것만</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {ONE_TIME_PRODUCTS.map((product) => (
                <button
                  key={product.key}
                  onClick={() => handleOneTimePurchase(product.key)}
                  disabled={purchasingProduct === product.key}
                  className="glass-card rounded-2xl p-4 text-left active:scale-95 transition-transform disabled:opacity-50"
                >
                  <p className="font-bold text-white text-sm mb-1 leading-tight">{product.label}</p>
                  <p className="text-xs text-white/40 mb-3 leading-relaxed">{product.desc}</p>
                  <p className="text-base font-extrabold" style={{ color: 'var(--primary)' }}>
                    ₩{product.price.toLocaleString()}
                  </p>
                  {purchasingProduct === product.key && (
                    <p className="text-xs text-white/30 mt-1">처리 중...</p>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* 환불 정책 */}
          <div
            className="rounded-2xl p-4"
            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
          >
            <p className="text-xs font-bold text-white/40 mb-2 uppercase tracking-widest">환불 정책</p>
            <ul className="text-xs text-white/30 space-y-1">
              <li>• 구독: 취소 시 기간 종료일까지 사용 가능</li>
              <li>• 단건 구매: 구매 후 7일 이내, 미사용 시 환불 가능</li>
              <li>• 문의: support@rcpt.kr</li>
            </ul>
          </div>
        </main>

        <BottomNav />
      </div>
    </div>
  )
}
