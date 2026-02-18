'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import type { Session } from 'next-auth'
import { PROVIDER_CONFIGS } from '@/lib/providers'
import BottomNav from '@/components/ui/BottomNav'
import ProviderIcon from '@/components/ui/ProviderIcon'

interface HomePageProps {
  session: Session | null
}

const PROVIDER_COLORS: Record<string, string> = {
  youtube: '#FF0000',
  netflix: '#E50914',
  melon: '#00CD3C',
  genie: '#1DA1F2',
  tving: '#FF1744',
  watcha: '#FF0558',
}

const PROVIDER_BG: Record<string, string> = {
  youtube: 'rgba(255,0,0,0.15)',
  netflix: 'rgba(229,9,20,0.15)',
  melon: 'rgba(0,205,60,0.15)',
  genie: 'rgba(29,161,242,0.15)',
  tving: 'rgba(255,23,68,0.15)',
  watcha: 'rgba(255,5,88,0.15)',
}

export default function HomePage({ session }: HomePageProps) {
  const router = useRouter()
  const [trialRemaining, setTrialRemaining] = useState<number | null>(null)
  const [plan, setPlan] = useState<string>('free')
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/entitlement')
      .then((r) => r.json())
      .then((data) => {
        if (data.ok) {
          setTrialRemaining(data.data.trialRemaining)
          setPlan(data.data.plan)
        }
      })
      .catch(() => {})
  }, [])

  const handleProviderClick = (providerId: string, mode: 'connected' | 'curated') => {
    setLoadingProvider(providerId)
    if (mode === 'connected') {
      router.push('/create/youtube')
    } else {
      router.push(`/create/curated/${providerId}`)
    }
  }

  const providers = Object.values(PROVIDER_CONFIGS)
  const connectedProviders = providers.filter((p) => p.mode === 'connected')
  const curatedProviders = providers.filter((p) => p.mode === 'curated')

  const planLabel = plan === 'free' ? 'FREE' : plan === 'basic' ? 'BASIC' : plan === 'pro' ? 'PRO' : 'CREATOR'

  return (
    <div className="aurora-bg min-h-dvh">
      <div className="page-wrap min-h-dvh flex flex-col">

        {/* Header */}
        <header className="safe-top flex justify-between items-center px-5 pb-3">
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ background: 'var(--primary)' }}
            >
              <span className="material-symbols-outlined text-white text-xl">receipt_long</span>
            </div>
            <span className="font-bold text-lg tracking-tight text-white">취향영수증</span>
          </div>

          <button
            onClick={() => session ? router.push('/account/billing') : router.push('/login')}
            className="relative"
          >
            <div className="w-10 h-10 rounded-full border-2 border-white/10 glass-card flex items-center justify-center text-white font-bold text-sm">
              {session?.user?.name?.[0] ?? '?'}
            </div>
            {session && (
              <div
                className="absolute -top-1 -right-1 text-[9px] font-extrabold px-1.5 py-0.5 rounded-full border-2 border-[#0f0a07] text-black"
                style={{ background: plan === 'free' ? '#9ca3af' : 'var(--primary)' }}
              >
                {planLabel}
              </div>
            )}
          </button>
        </header>

        {/* Hero Headline */}
        <div className="px-5 pt-6 pb-5">
          <h1 className="text-[clamp(32px,10vw,42px)] font-extrabold leading-[1.1] tracking-tight text-white mb-3">
            오늘의 취향을<br />
            <span className="relative">
              영수증으로
              <span
                className="absolute left-0 -bottom-0.5 w-full h-[3px] rounded-full"
                style={{ background: 'rgba(240,234,208,0.25)' }}
              />
            </span>
          </h1>
          <p className="text-white/50 text-sm font-medium leading-relaxed">
            나만의 미디어 취향을<br />감각적인 영수증 카드로 간직하세요.
          </p>
        </div>

        {/* Provider Grid */}
        <main className="flex-1 px-5 pb-36 space-y-3">

          {/* CONNECTED — Full width cards */}
          {connectedProviders.map((p) => (
            <button
              key={p.id}
              onClick={() => handleProviderClick(p.id, p.mode)}
              disabled={loadingProvider === p.id}
              className="glass-card w-full rounded-2xl p-5 flex items-center justify-between active:scale-[0.98] transition-transform"
            >
              <div className="flex items-center gap-4">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: PROVIDER_BG[p.id] ?? 'rgba(255,255,255,0.1)' }}
                >
                  {loadingProvider === p.id ? (
                    <div className="spinner" />
                  ) : (
                    <ProviderIcon provider={p.id} size={26} />
                  )}
                </div>
                <div className="text-left min-w-0">
                  <p className="font-bold text-white text-base">{p.nameKo}</p>
                  <p className="text-white/40 text-xs mt-0.5 truncate">{p.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-2">
                <span
                  className="text-xs font-bold px-2 py-1 rounded-lg"
                  style={{ background: PROVIDER_BG[p.id], color: PROVIDER_COLORS[p.id] ?? 'var(--primary)' }}
                >
                  연동
                </span>
                <span className="text-white/30 text-lg">›</span>
              </div>
            </button>
          ))}

          {/* CURATED — 2-col bento grid */}
          <div className="grid grid-cols-2 gap-3">
            {curatedProviders.map((p) => (
              <button
                key={p.id}
                onClick={() => handleProviderClick(p.id, p.mode)}
                disabled={loadingProvider === p.id}
                className="glass-card rounded-2xl p-4 flex flex-col gap-3 active:scale-[0.97] transition-transform"
                style={{ aspectRatio: '1/1' }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center self-start shrink-0"
                  style={{ background: PROVIDER_BG[p.id] ?? 'rgba(255,255,255,0.1)' }}
                >
                  {loadingProvider === p.id ? (
                    <div className="spinner" style={{ width: 20, height: 20 }} />
                  ) : (
                    <ProviderIcon provider={p.id} size={22} />
                  )}
                </div>
                <div className="mt-auto text-left">
                  <p className="font-bold text-white text-sm leading-tight">{p.nameKo}</p>
                  <p className="text-white/40 text-[11px] mt-0.5 leading-tight line-clamp-2">{p.description}</p>
                  <div
                    className="flex items-center gap-0.5 text-[11px] font-bold mt-2"
                    style={{ color: 'var(--primary)' }}
                  >
                    바로 생성
                    <span className="material-symbols-outlined text-xs">arrow_forward</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </main>

        {/* Floating Trial Pill */}
        {trialRemaining !== null && trialRemaining > 0 && (
          <div className="fixed bottom-24 inset-x-0 flex justify-center z-50 px-5">
            <button
              onClick={() => router.push('/pro')}
              className="pulse flex items-center gap-2 px-5 py-3 rounded-full font-bold text-sm text-white whitespace-nowrap"
              style={{
                background: 'var(--primary)',
                boxShadow: '0 8px 30px var(--primary-glow)',
              }}
            >
              <span className="w-2 h-2 bg-white rounded-full shrink-0" />
              ✦ 무료 체험 {trialRemaining}회 남음
            </button>
          </div>
        )}

        {trialRemaining === 0 && !session && (
          <div className="fixed bottom-24 inset-x-0 flex justify-center z-50 px-5">
            <button
              onClick={() => router.push('/pro')}
              className="flex items-center gap-2 px-5 py-3 rounded-full font-bold text-sm text-black whitespace-nowrap"
              style={{ background: '#FFD700', boxShadow: '0 8px 30px rgba(255,215,0,0.3)' }}
            >
              ⚡ 무료 체험 종료 · 구독하기
            </button>
          </div>
        )}

        <BottomNav />
      </div>
    </div>
  )
}
