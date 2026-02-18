'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import ProviderIcon from '@/components/ui/ProviderIcon'

interface ReceiptData {
  id: string
  provider: string
  theme: string
  tone: string
  topN: number
  shareSlug: string
  image11Url: string | null
  image45Url: string | null
  image916Url: string | null
  watermark: boolean
  specJson: string
  createdAt: string
  expiresAt: string
}

interface Props {
  receipt: ReceiptData
  isCompareMode: boolean
}

const PROVIDER_NAMES: Record<string, string> = {
  youtube: '유튜브', melon: '멜론', genie: '지니뮤직',
  netflix: '넷플릭스', tving: '티빙', watcha: '왓챠',
}

const PROVIDER_EMOJIS: Record<string, string> = {
  youtube: '▶', melon: '🍈', genie: '🧞', netflix: '🎬', tving: '📺', watcha: '🎭',
}

const PROVIDER_COLORS: Record<string, string> = {
  youtube: '#FF0000', melon: '#00CD3C', genie: '#1DA1F2',
  netflix: '#E50914', tving: '#FF1744', watcha: '#FF0558',
}

type Ratio = '9:16' | '4:5' | '1:1'

export default function SharePage({ receipt, isCompareMode }: Props) {
  const router = useRouter()
  const [selectedRatio, setSelectedRatio] = useState<Ratio>('9:16')
  const [copied, setCopied] = useState(false)
  const [saving, setSaving] = useState(false)

  const appUrl = typeof window !== 'undefined' ? window.location.origin : ''
  const shareUrl = `${appUrl}/r/${receipt.shareSlug}`
  const color = PROVIDER_COLORS[receipt.provider] ?? 'var(--primary)'

  const imageUrlMap: Record<Ratio, string | null> = {
    '9:16': receipt.image916Url,
    '4:5': receipt.image45Url,
    '1:1': receipt.image11Url,
  }

  const currentImageUrl = imageUrlMap[selectedRatio]

  const handleCopy = async () => {
    await navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleSave = async () => {
    if (!currentImageUrl) return
    setSaving(true)
    try {
      if (currentImageUrl.startsWith('data:')) {
        const a = document.createElement('a')
        a.href = currentImageUrl
        a.download = `receipt-${receipt.shareSlug}.png`
        a.click()
      } else {
        const res = await fetch(currentImageUrl)
        const blob = await res.blob()
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `receipt-${receipt.shareSlug}.png`
        a.click()
        URL.revokeObjectURL(url)
      }
    } catch {
      alert('저장 실패')
    } finally {
      setSaving(false)
    }
  }

  const handleCreateMine = () => {
    const provider = receipt.provider
    if (provider === 'youtube') {
      router.push('/create/youtube')
    } else {
      router.push(`/create/curated/${provider}?fromShare=${receipt.shareSlug}`)
    }
  }

  return (
    <div className="aurora-bg min-h-dvh">
      <div className="page-wrap min-h-dvh flex flex-col">

        {/* 헤더 */}
        <header className="safe-top flex items-center justify-between px-5 pb-3">
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-1.5"
          >
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: 'var(--primary)' }}
            >
              <span className="material-symbols-outlined text-white text-sm">receipt_long</span>
            </div>
            <span className="font-bold text-white text-sm">취향영수증</span>
          </button>

          <div
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold"
            style={{ background: `${color}20`, color }}
          >
            {PROVIDER_EMOJIS[receipt.provider]} {PROVIDER_NAMES[receipt.provider] ?? receipt.provider}
          </div>

          <button
            onClick={handleCreateMine}
            className="text-xs font-bold px-3 py-2 rounded-xl text-black"
            style={{ background: 'var(--primary)' }}
          >
            나도 만들기
          </button>
        </header>

        <main className="flex-1 px-5 pb-10 flex flex-col gap-4">
          {/* 비교 모드 배너 */}
          {isCompareMode && (
            <div
              className="rounded-2xl p-4"
              style={{
                background: 'linear-gradient(135deg, rgba(124,58,237,0.3), rgba(236,72,153,0.3))',
                border: '1px solid rgba(124,58,237,0.4)',
              }}
            >
              <p className="font-bold text-white text-base mb-1">친구의 취향영수증 👀</p>
              <p className="text-sm text-white/60 mb-3">
                너도 만들어서 취향을 비교해봐! 얼마나 다를지 궁금하지 않아? 🔥
              </p>
              <button
                onClick={handleCreateMine}
                className="btn-primary w-full text-sm"
              >
                나도 영수증 만들기
              </button>
            </div>
          )}

          {/* 비율 선택 */}
          <div className="flex gap-2">
            {(['9:16', '4:5', '1:1'] as Ratio[]).map((ratio) => (
              <button
                key={ratio}
                onClick={() => setSelectedRatio(ratio)}
                className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  selectedRatio === ratio ? 'text-black' : 'glass-card text-white/40'
                }`}
                style={selectedRatio === ratio ? { background: 'var(--primary)' } : {}}
              >
                {ratio}
              </button>
            ))}
          </div>

          {/* 영수증 이미지 */}
          {currentImageUrl ? (
            <div className="rounded-2xl overflow-hidden" style={{ boxShadow: '0 24px 60px rgba(0,0,0,0.5)' }}>
              {currentImageUrl.startsWith('data:') ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={currentImageUrl}
                  alt="취향영수증"
                  className="w-full h-auto"
                />
              ) : (
                <Image
                  src={currentImageUrl}
                  alt="취향영수증"
                  width={1080}
                  height={selectedRatio === '9:16' ? 1920 : selectedRatio === '4:5' ? 1350 : 1080}
                  className="w-full h-auto"
                />
              )}
            </div>
          ) : (
            <div
              className="w-full glass-card rounded-2xl flex items-center justify-center"
              style={{ aspectRatio: '9/16' }}
            >
              <div className="spinner" />
            </div>
          )}

          <p className="text-center text-xs text-white/30">
            {new Date(receipt.createdAt).toLocaleDateString('ko-KR')} 생성
          </p>

          {/* 액션 버튼 */}
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleSave}
                disabled={saving}
                className="glass-card rounded-2xl py-4 flex flex-col items-center gap-1.5 active:scale-95 transition-transform"
              >
                <span className="material-symbols-outlined text-white/70 text-2xl">download</span>
                <span className="text-xs font-bold text-white/60">
                  {saving ? '저장 중...' : '저장'}
                </span>
              </button>
              <button
                onClick={handleCopy}
                className="glass-card rounded-2xl py-4 flex flex-col items-center gap-1.5 active:scale-95 transition-transform"
              >
                <span className="material-symbols-outlined text-white/70 text-2xl">
                  {copied ? 'check_circle' : 'link'}
                </span>
                <span className="text-xs font-bold text-white/60">
                  {copied ? '복사됨!' : '링크 복사'}
                </span>
              </button>
            </div>

            <button
              onClick={handleCreateMine}
              className="btn-primary w-full text-sm"
            >
              <span className="material-symbols-outlined text-lg">receipt_long</span>
              나도 취향영수증 만들기
            </button>
          </div>

          {/* 워터마크 안내 */}
          {receipt.watermark && (
            <div
              className="glass-card rounded-2xl p-4 text-center"
              style={{ border: '1px solid rgba(255,137,46,0.2)' }}
            >
              <p className="text-sm text-white/50">
                워터마크 없이 만들고 싶다면?{' '}
                <button
                  onClick={() => router.push('/pro')}
                  className="font-bold"
                  style={{ color: 'var(--primary)' }}
                >
                  구독하기 →
                </button>
              </p>
            </div>
          )}
        </main>

      </div>
    </div>
  )
}
