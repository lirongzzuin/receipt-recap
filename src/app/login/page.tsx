'use client'

import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'

function LoginContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get('callbackUrl') ?? '/'

  return (
    <div className="aurora-bg min-h-dvh">
      <div className="page-wrap min-h-dvh flex flex-col items-center justify-center px-6">
        <div className="w-full text-center bounce-in">
          <div
            className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-5"
            style={{ background: 'var(--primary)' }}
          >
            <span className="material-symbols-outlined text-white text-4xl">receipt_long</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white mb-2">취향영수증</h1>
          <p className="text-white/50 text-sm mb-10 leading-relaxed">
            나의 취향을 영수증으로 만들고<br />감각적으로 공유해보세요
          </p>

          <div className="space-y-3">
            <button
              onClick={() => signIn('google', { callbackUrl })}
              className="w-full py-4 rounded-2xl flex items-center justify-center gap-3 font-bold text-gray-900 text-sm"
              style={{ background: 'white' }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Google로 시작하기
            </button>

            <div className="flex items-center gap-4 py-1">
              <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.08)' }} />
              <span className="text-xs text-white/25">또는</span>
              <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.08)' }} />
            </div>

            <button
              onClick={() => router.push('/')}
              className="w-full py-4 glass-card rounded-2xl text-white/60 font-medium text-sm"
            >
              로그인 없이 체험하기 (2회 무료)
            </button>
          </div>

          <p className="mt-8 text-xs text-white/20 leading-relaxed">
            로그인 시 서비스 이용약관 및<br />개인정보처리방침에 동의합니다
          </p>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="aurora-bg min-h-dvh flex items-center justify-center">
        <div className="spinner" />
      </div>
    }>
      <LoginContent />
    </Suspense>
  )
}
