'use client'

import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'

export default function CheckoutSuccessPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    const confirm = async () => {
      const type = searchParams.get('type')
      const paymentKey = searchParams.get('paymentKey')
      const orderId = searchParams.get('orderId')
      const amount = parseInt(searchParams.get('amount') ?? '0', 10)
      const authKey = searchParams.get('authKey')
      const planId = searchParams.get('planId')
      const interval = searchParams.get('interval')
      const customerKey = searchParams.get('customerKey')

      try {
        if (type === 'subscription' && authKey && customerKey) {
          const res = await fetch('/api/subscriptions/billing-key', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ authKey, planId, interval }),
          })
          const data = await res.json()
          if (data.ok) {
            setStatus('success')
            setMessage(`${planId?.toUpperCase()} 플랜 구독이 시작되었습니다!`)
          } else {
            setStatus('error')
            setMessage(data.error ?? '구독 처리 중 오류가 발생했습니다.')
          }
        } else if (type === 'onetime' && paymentKey && orderId && amount) {
          const res = await fetch('/api/payments/confirm', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paymentKey, orderId, amount }),
          })
          const data = await res.json()
          if (data.ok) {
            setStatus('success')
            setMessage(`${data.data.productName} 구매가 완료되었습니다!`)
          } else {
            setStatus('error')
            setMessage(data.error ?? '결제 처리 중 오류가 발생했습니다.')
          }
        } else {
          setStatus('error')
          setMessage('잘못된 결제 정보입니다.')
        }
      } catch {
        setStatus('error')
        setMessage('결제 처리 중 오류가 발생했습니다.')
      }
    }

    confirm()
  }, [searchParams])

  return (
    <div className="aurora-bg min-h-dvh">
      <div className="page-wrap min-h-dvh flex items-center justify-center px-6">
      <div className="text-center w-full max-w-sm bounce-in">
        {status === 'loading' ? (
          <>
            <div className="spinner mx-auto mb-5" />
            <p className="text-white/50 text-sm">결제 처리 중...</p>
          </>
        ) : status === 'success' ? (
          <>
            <div
              className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-5"
              style={{ background: 'rgba(74,222,128,0.15)', border: '1px solid rgba(74,222,128,0.3)' }}
            >
              <span className="material-symbols-outlined text-4xl text-green-400">check_circle</span>
            </div>
            <h2 className="text-2xl font-extrabold text-white mb-2">결제 완료!</h2>
            <p className="text-white/50 text-sm mb-8 leading-relaxed">{message}</p>
            <div className="space-y-3">
              <button
                onClick={() => router.push('/')}
                className="btn-primary w-full"
              >
                <span className="material-symbols-outlined text-lg">receipt_long</span>
                영수증 만들러 가기
              </button>
              <button
                onClick={() => router.push('/account/billing')}
                className="w-full py-3 glass-card rounded-2xl text-white/50 text-sm font-medium"
              >
                구독 관리
              </button>
            </div>
          </>
        ) : (
          <>
            <div
              className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-5"
              style={{ background: 'rgba(248,113,113,0.15)', border: '1px solid rgba(248,113,113,0.3)' }}
            >
              <span className="material-symbols-outlined text-4xl text-red-400">error</span>
            </div>
            <h2 className="text-2xl font-extrabold text-white mb-2">처리 실패</h2>
            <p className="text-white/50 text-sm mb-8 leading-relaxed">{message}</p>
            <button
              onClick={() => router.push('/pro')}
              className="btn-primary w-full"
            >
              다시 시도
            </button>
          </>
        )}
      </div>
      </div>
    </div>
  )
}
