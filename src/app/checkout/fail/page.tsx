'use client'

import { useRouter } from 'next/navigation'
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'

function FailContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const message = searchParams.get('message') ?? '결제가 취소되었습니다.'
  const code = searchParams.get('code')

  return (
    <div className="aurora-bg min-h-dvh">
      <div className="page-wrap min-h-dvh flex items-center justify-center px-6">
        <div className="text-center w-full max-w-sm bounce-in">
          <div
            className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-5"
            style={{ background: 'rgba(248,113,113,0.15)', border: '1px solid rgba(248,113,113,0.3)' }}
          >
            <span className="material-symbols-outlined text-4xl text-red-400">payment</span>
          </div>
          <h2 className="text-2xl font-extrabold text-white mb-2">결제 실패</h2>
          <p className="text-white/50 text-sm mb-2 leading-relaxed">{message}</p>
          {code && <p className="text-xs text-white/25 mb-6">오류 코드: {code}</p>}
          <div className="space-y-3">
            <button
              onClick={() => router.push('/pro')}
              className="btn-primary w-full"
            >
              다시 시도
            </button>
            <button
              onClick={() => router.push('/')}
              className="w-full py-3 glass-card rounded-2xl text-white/50 font-medium text-sm"
            >
              홈으로
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function FailPage() {
  return (
    <Suspense fallback={
      <div className="aurora-bg min-h-dvh">
        <div className="page-wrap min-h-dvh flex items-center justify-center">
          <div className="spinner" />
        </div>
      </div>
    }>
      <FailContent />
    </Suspense>
  )
}
