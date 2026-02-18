'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import type { Session } from 'next-auth'
import type { ProviderConfig, CatalogItem, Theme, Tone } from '@/types'
import ReceiptResult from './ReceiptResult'

interface Props {
  provider: string
  config: ProviderConfig
  session: Session | null
}

const THEMES: { id: Theme; label: string; emoji: string }[] = [
  { id: 'convenience', label: '편의점', emoji: '🏪' },
  { id: 'cafe', label: '카페', emoji: '☕' },
  { id: 'delivery', label: '배달전표', emoji: '🛵' },
  { id: 'cinema', label: '영화관', emoji: '🎬' },
  { id: 'mart', label: '마트', emoji: '🛒' },
]

const TONES: { id: Tone; label: string; desc: string }[] = [
  { id: 'plain', label: '담백', desc: '깔끔하게' },
  { id: 'fun', label: '유쾌', desc: '재미있게' },
  { id: 'serious', label: '진지', desc: '공식적으로' },
]

export default function CuratedCreatePage({ provider, config }: Omit<Props, 'session'> & { session?: Session | null }) {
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
  const [showCustomize, setShowCustomize] = useState(false)
  const [selectedTheme, setSelectedTheme] = useState<Theme>(config.defaultTheme)
  const [selectedTone, setSelectedTone] = useState<Tone>('plain')
  const [topN] = useState(10)
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>([])
  const [customItems, setCustomItems] = useState<CatalogItem[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<CatalogItem[]>([])
  const [isSearching, setIsSearching] = useState(false)

  const generateReceipt = useCallback(async (opts?: {
    theme?: Theme
    tone?: Tone
    topN?: number
    items?: CatalogItem[]
  }) => {
    setIsGenerating(true)
    setError(null)

    try {
      const res = await fetch('/api/receipts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          theme: opts?.theme ?? selectedTheme,
          tone: opts?.tone ?? selectedTone,
          topN: opts?.topN ?? topN,
          customItems: opts?.items && opts.items.length > 0 ? opts.items : undefined,
        }),
      })

      const data = await res.json()

      if (!data.ok) {
        if (data.code === 'PERMISSION_DENIED') {
          setError(data.error)
          if (data.source === 'blocked') {
            setTimeout(() => router.push('/pro'), 2000)
          }
          return
        }
        setError(data.error ?? '영수증 생성에 실패했습니다.')
        return
      }

      setResult(data.data)
    } catch {
      setError('네트워크 오류가 발생했습니다. 다시 시도해 주세요.')
    } finally {
      setIsGenerating(false)
    }
  }, [provider, selectedTheme, selectedTone, topN, router])

  useEffect(() => {
    generateReceipt()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (showCustomize) {
      fetch(`/api/catalog/${provider}?topN=20&mode=trending`)
        .then((r) => r.json())
        .then((data) => {
          if (data.ok) setCatalogItems(data.data.items)
        })
        .catch(() => {})
    }
  }, [showCustomize, provider])

  useEffect(() => {
    if (!searchQuery) {
      setSearchResults([])
      return
    }
    const t = setTimeout(async () => {
      setIsSearching(true)
      const res = await fetch(`/api/catalog/${provider}?q=${encodeURIComponent(searchQuery)}&mode=search`)
      const data = await res.json()
      if (data.ok) setSearchResults(data.data.items)
      setIsSearching(false)
    }, 300)
    return () => clearTimeout(t)
  }, [searchQuery, provider])

  const handleAddItem = (item: CatalogItem) => {
    if (customItems.find((i) => i.id === item.id)) return
    if (customItems.length >= topN) {
      setCustomItems((prev) => [...prev.slice(1), item])
    } else {
      setCustomItems((prev) => [...prev, item])
    }
  }

  const handleRemoveItem = (id: string) => {
    setCustomItems((prev) => prev.filter((i) => i.id !== id))
  }

  const handleRegenerate = () => {
    generateReceipt({
      theme: selectedTheme,
      tone: selectedTone,
      topN,
      items: customItems.length > 0 ? customItems : undefined,
    })
  }

  if (result) {
    return (
      <ReceiptResult
        result={result}
        onBack={() => setResult(null)}
        onRegenerate={handleRegenerate}
        onCustomize={() => setShowCustomize(true)}
        isGenerating={isGenerating}
        showCustomize={showCustomize}
        onCloseCustomize={() => setShowCustomize(false)}
        customizePanel={
          <div className="space-y-6">
            {/* 테마 선택 */}
            <div>
              <label className="text-xs font-bold text-white/50 uppercase tracking-widest mb-3 block">템플릿</label>
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {THEMES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setSelectedTheme(t.id)}
                    className={`flex flex-col items-center gap-1.5 px-4 py-3 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                      selectedTheme === t.id
                        ? 'text-black'
                        : 'glass-card text-white/50'
                    }`}
                    style={selectedTheme === t.id ? { background: 'var(--primary)' } : {}}
                  >
                    <span className="text-2xl">{t.emoji}</span>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 톤 선택 */}
            <div>
              <label className="text-xs font-bold text-white/50 uppercase tracking-widest mb-3 block">감성</label>
              <div className="flex gap-2">
                {TONES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setSelectedTone(t.id)}
                    className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all ${
                      selectedTone === t.id
                        ? 'text-black'
                        : 'glass-card text-white/50'
                    }`}
                    style={selectedTone === t.id ? { background: 'var(--primary)' } : {}}
                  >
                    <p className="text-sm">{t.label}</p>
                    <p className="opacity-60 mt-0.5">{t.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* 항목 선택 */}
            <div>
              <label className="text-xs font-bold text-white/50 uppercase tracking-widest mb-3 block">
                항목 바꾸기 <span className="normal-case font-normal">(선택 사항)</span>
              </label>

              {/* 검색 */}
              <div className="relative mb-3">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-white/30 text-lg">search</span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`${config.nameKo}에서 검색...`}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm text-white outline-none"
                  style={{
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.1)',
                  }}
                />
              </div>

              {/* 선택된 항목 */}
              {customItems.length > 0 && (
                <div className="mb-3">
                  <p className="text-xs text-white/30 mb-2">선택됨 ({customItems.length}/{topN})</p>
                  <div className="flex flex-wrap gap-1.5">
                    {customItems.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => handleRemoveItem(item.id)}
                        className="flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg text-black"
                        style={{ background: 'var(--primary)' }}
                      >
                        {item.title}
                        <span className="material-symbols-outlined text-xs">close</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 검색 결과 / 트렌딩 */}
              <div className="space-y-1.5 max-h-48 overflow-y-auto no-scrollbar">
                {(searchQuery ? searchResults : catalogItems).map((item) => {
                  const isSelected = !!customItems.find((i) => i.id === item.id)
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleAddItem(item)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl text-sm flex items-center justify-between transition-all ${
                        isSelected ? 'text-black' : 'glass-card text-white/70'
                      }`}
                      style={isSelected ? { background: 'var(--primary)' } : {}}
                    >
                      <div>
                        <p className="font-medium">{item.title}</p>
                        {item.artist && <p className="text-xs opacity-60">{item.artist}</p>}
                      </div>
                      {item.trending && !isSelected && (
                        <span className="text-xs font-bold" style={{ color: 'var(--primary)' }}>HOT</span>
                      )}
                    </button>
                  )
                })}
                {isSearching && (
                  <div className="flex justify-center py-3">
                    <div className="spinner" style={{ width: 20, height: 20 }} />
                  </div>
                )}
              </div>
            </div>

            {/* 재생성 버튼 */}
            <button
              onClick={handleRegenerate}
              disabled={isGenerating}
              className="btn-primary w-full disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
                  생성 중...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-lg">refresh</span>
                  이 설정으로 다시 생성
                </>
              )}
            </button>
          </div>
        }
      />
    )
  }

  return (
    <div className="aurora-bg min-h-dvh">
      <div className="page-wrap min-h-dvh flex flex-col items-center justify-center px-6">
      <div className="text-center bounce-in w-full">
        <div
          className="w-24 h-24 rounded-3xl flex items-center justify-center text-5xl mx-auto mb-6"
          style={{
            background: config.bgColor ?? 'rgba(255,137,46,0.15)',
            border: `1px solid ${config.color ?? 'var(--primary)'}30`,
          }}
        >
          {config.emoji}
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">
          {config.nameKo} 영수증
        </h2>
        <p className="text-white/40 text-sm mb-8">
          트렌딩 콘텐츠 기반으로 즉시 생성합니다
        </p>

        {isGenerating ? (
          <div className="flex justify-center gap-2">
            <span className="loading-dot" style={{ background: config.color ?? 'var(--primary)' }} />
            <span className="loading-dot" style={{ background: config.color ?? 'var(--primary)' }} />
            <span className="loading-dot" style={{ background: config.color ?? 'var(--primary)' }} />
          </div>
        ) : error ? (
          <div className="space-y-4 max-w-xs mx-auto">
            <div
              className="rounded-2xl p-4 text-sm text-red-300"
              style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}
            >
              {error}
            </div>
            <button
              onClick={() => generateReceipt()}
              className="btn-primary w-full"
            >
              다시 시도
            </button>
            <button
              onClick={() => router.push('/')}
              className="w-full py-3 glass-card rounded-2xl text-white/50 text-sm font-medium"
            >
              홈으로
            </button>
          </div>
        ) : null}

        <p className="mt-8 text-xs text-white/20">
          ※ 사용자 선택 기반으로 생성된 콘텐츠입니다
        </p>
      </div>
      </div>
    </div>
  )
}
