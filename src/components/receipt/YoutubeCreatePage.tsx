'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import type { Session } from 'next-auth'
import ReceiptResult from './ReceiptResult'

interface Props {
  session: Session | null
}

export default function YoutubeCreatePage({ session }: Props) {
  const router = useRouter()
  const [isGenerating, setIsGenerating] = useState(false)
  const [result, setResult] = useState<null | {
    shareUrl: string
    image916Url: string
    image45Url: string
    image11Url: string
    watermark: boolean
    plan: string
    trialRemaining: number
    spec: object
    theme: string
    provider: string
    id: string
    shareSlug: string
    expiresAt: string
  }>(null)
  const [error, setError] = useState<string | null>(null)
  const [hasYoutubeConnection, setHasYoutubeConnection] = useState(false) // eslint-disable-line @typescript-eslint/no-unused-vars

  const generateReceipt = useCallback(async () => {
    setIsGenerating(true)
    setError(null)
    try {
      const res = await fetch('/api/receipts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'youtube', theme: 'cinema', tone: 'plain', topN: 10 }),
      })
      const data = await res.json()
      if (!data.ok) { setError(data.error ?? '영수증 생성에 실패했습니다.'); return }
      setResult(data.data)
    } catch {
      setError('네트워크 오류가 발생했습니다.')
    } finally {
      setIsGenerating(false)
    }
  }, [])

  useEffect(() => {
    if (session?.user?.id) {
      setHasYoutubeConnection(true)
      generateReceipt()
    }
  }, [session, generateReceipt])

  const handleGoogleLogin = () => signIn('google', { callbackUrl: '/create/youtube' })

  if (result) {
    return (
      <ReceiptResult
        result={result}
        onBack={() => setResult(null)}
        onRegenerate={generateReceipt}
        onCustomize={() => {}}
        isGenerating={isGenerating}
        showCustomize={false}
        onCloseCustomize={() => {}}
        customizePanel={null}
      />
    )
  }

  if (!session?.user) {
    return (
      <div className="aurora-bg min-h-dvh">
        <div className="page-wrap min-h-dvh flex flex-col items-center justify-center px-6">
          <div className="text-center w-full max-w-sm bounce-in">
            <div
              className="w-20 h-20 rounded-2xl flex items-center justify-center text-4xl mx-auto mb-5"
              style={{ background: 'rgba(255,0,0,0.15)', border: '1px solid rgba(255,0,0,0.3)' }}
            >
              ▶
            </div>
            <h2 className="text-xl font-bold text-white mb-2">YouTube 취향영수증</h2>
            <p className="text-sm text-white/50 mb-6 leading-relaxed">
              Google 계정으로 로그인하면 YouTube 기록 기반으로<br />영수증이 자동 생성됩니다.
            </p>

            <div
              className="rounded-2xl p-4 mb-6 text-left"
              style={{ background: 'rgba(255,193,7,0.08)', border: '1px solid rgba(255,193,7,0.2)' }}
            >
              <p className="text-xs font-bold text-yellow-400 mb-2">수집하는 정보</p>
              <ul className="text-xs text-yellow-300/60 space-y-1">
                <li>• YouTube 좋아요/시청 기록 (공개 범위 내)</li>
                <li>• 저장된 플레이리스트</li>
              </ul>
              <p className="text-xs text-yellow-300/40 mt-2">※ Google 공식 OAuth 범위 내에서만 접근합니다</p>
            </div>

            <button
              onClick={handleGoogleLogin}
              className="w-full py-4 rounded-2xl flex items-center justify-center gap-3 font-bold text-gray-900 text-sm"
              style={{ background: 'white' }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Google로 로그인 후 생성
            </button>
            <button
              onClick={() => router.push('/')}
              className="mt-3 w-full py-3 text-white/30 text-sm flex items-center justify-center gap-1"
            >
              <span className="material-symbols-outlined text-base">arrow_back</span>
              홈으로
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="aurora-bg min-h-dvh">
      <div className="page-wrap min-h-dvh flex flex-col items-center justify-center px-6">
        <div className="text-center bounce-in">
          <div
            className="w-24 h-24 rounded-3xl flex items-center justify-center text-5xl mx-auto mb-6"
            style={{ background: 'rgba(255,0,0,0.15)', border: '1px solid rgba(255,0,0,0.3)' }}
          >
            ▶
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">YouTube 영수증 생성 중</h2>
          <p className="text-sm text-white/40 mb-8">
            {session.user.name}님의 YouTube 기록으로 영수증을 만들고 있어요
          </p>

          {isGenerating ? (
            <div className="flex justify-center gap-2">
              <span className="loading-dot" style={{ background: '#FF0000' }} />
              <span className="loading-dot" style={{ background: '#FF0000' }} />
              <span className="loading-dot" style={{ background: '#FF0000' }} />
            </div>
          ) : error ? (
            <div className="space-y-3 max-w-xs mx-auto">
              <div
                className="rounded-2xl p-4 text-sm"
                style={{ background: 'rgba(255,100,0,0.1)', border: '1px solid rgba(255,100,0,0.2)' }}
              >
                <p className="font-bold text-orange-400 mb-1">YouTube 연동 실패</p>
                <p className="text-orange-300/70">{error}</p>
                <p className="text-xs text-orange-300/40 mt-1">트렌딩 콘텐츠 기반으로 대신 생성됩니다</p>
              </div>
              <button
                onClick={generateReceipt}
                className="w-full py-3 rounded-2xl font-bold text-white text-sm"
                style={{ background: '#FF0000' }}
              >
                다시 시도
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
