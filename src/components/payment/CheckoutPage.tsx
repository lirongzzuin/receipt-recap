'use client'

import { useEffect, useRef, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'

// 토스페이먼츠 SDK 타입 선언
declare global {
  interface Window {
    TossPayments?: (clientKey: string) => {
      requestPayment: (method: string, options: object) => Promise<void>
      requestBillingAuth: (method: string, options: object) => Promise<void>
    }
  }
}

function CheckoutContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const paymentRef = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const type = searchParams.get('type')
  const planId = searchParams.get('planId')
  const intervalParam = searchParams.get('interval')
  const customerKey = searchParams.get('customerKey')
  const amount = parseInt(searchParams.get('amount') ?? '0', 10)
  const orderName = searchParams.get('orderName') ?? '취향영수증 구독'
  const orderId = searchParams.get('orderId')

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  const clientKey = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY ?? ''

  const initPayment = async () => {
    if (!window.TossPayments || !clientKey) {
      setError('결제 설정이 올바르지 않습니다. 관리자에게 문의하세요.')
      return
    }

    try {
      const tossPayments = window.TossPayments(clientKey)

      if (type === 'subscription' && customerKey) {
        await tossPayments.requestBillingAuth('카드', {
          customerKey,
          successUrl: `${appUrl}/checkout/success?type=subscription&planId=${planId}&interval=${intervalParam}`,
          failUrl: `${appUrl}/checkout/fail`,
        })
      } else if (orderId) {
        await tossPayments.requestPayment('카드', {
          amount,
          orderId,
          orderName,
          successUrl: `${appUrl}/checkout/success?type=onetime`,
          failUrl: `${appUrl}/checkout/fail`,
          customerEmail: undefined,
          customerName: undefined,
        })
      } else {
        setError('잘못된 결제 정보입니다.')
      }
    } catch (err) {
      const e = err as { code?: string; message?: string }
      if (e.code === 'USER_CANCEL') {
        router.push('/pro')
        return
      }
      setError(e.message ?? '결제 중 오류가 발생했습니다.')
    }
  }

  useEffect(() => {
    const script = document.createElement('script')
    script.src = 'https://js.tosspayments.com/v1/payment'
    script.onload = () => {
      setLoading(false)
      initPayment()
    }
    script.onerror = () => {
      setError('결제 모듈 로드 실패')
      setLoading(false)
    }
    document.head.appendChild(script)

    return () => {
      if (document.head.contains(script)) {
        document.head.removeChild(script)
      }
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="aurora-bg min-h-dvh">
        <div className="page-wrap min-h-dvh flex items-center justify-center">
          <div className="text-center">
            <div className="spinner mx-auto mb-4" />
            <p className="text-white/50 text-sm">결제 모듈 로드 중...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="aurora-bg min-h-dvh">
        <div className="page-wrap min-h-dvh flex items-center justify-center px-6">
          <div className="text-center max-w-sm">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
              style={{ background: 'rgba(248,113,113,0.15)', border: '1px solid rgba(248,113,113,0.3)' }}
            >
              <span className="material-symbols-outlined text-3xl text-red-400">error</span>
            </div>
            <h2 className="text-xl font-bold text-white mb-2">결제 오류</h2>
            <p className="text-white/50 text-sm mb-6">{error}</p>
            <button
              onClick={() => router.push('/pro')}
              className="btn-primary w-full"
            >
              플랜 페이지로 돌아가기
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="aurora-bg min-h-dvh">
      <div className="page-wrap min-h-dvh flex items-center justify-center">
        <div className="text-center">
          <div className="spinner mx-auto mb-4" />
          <p className="text-white/50 text-sm">결제창을 여는 중...</p>
        </div>
        <div ref={paymentRef} />
      </div>
    </div>
  )
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={
      <div className="aurora-bg min-h-dvh">
        <div className="page-wrap min-h-dvh flex items-center justify-center">
          <div className="spinner" />
        </div>
      </div>
    }>
      <CheckoutContent />
    </Suspense>
  )
}
