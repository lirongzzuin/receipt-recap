'use client'

import { useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'

type Ratio = '9:16' | '4:5' | '1:1'

interface Result {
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
}

interface Props {
  result: Result
  onBack: () => void
  onRegenerate: () => void
  onCustomize: () => void
  isGenerating: boolean
  showCustomize: boolean
  onCloseCustomize: () => void
  customizePanel: ReactNode
}

const RATIO_LABELS: Record<Ratio, { label: string; icon: string }> = {
  '9:16': { label: '스토리', icon: 'stay_current_portrait' },
  '4:5': { label: '피드', icon: 'crop_portrait' },
  '1:1': { label: '정사각', icon: 'crop_square' },
}

export default function ReceiptResult({
  result,
  onBack,
  onRegenerate,
  onCustomize,
  isGenerating,
  showCustomize,
  onCloseCustomize,
  customizePanel,
}: Props) {
  const router = useRouter()
  const [selectedRatio, setSelectedRatio] = useState<Ratio>('9:16')
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)
  const [shared, setShared] = useState(false)

  const imageUrlMap: Record<Ratio, string> = {
    '9:16': result.image916Url,
    '4:5': result.image45Url,
    '1:1': result.image11Url,
  }

  const currentImageUrl = imageUrlMap[selectedRatio]

  const handleSave = async () => {
    if (!currentImageUrl) return
    setSaving(true)
    try {
      if (currentImageUrl.startsWith('data:')) {
        const a = document.createElement('a')
        a.href = currentImageUrl
        a.download = `receipt-${result.shareSlug}-${selectedRatio.replace(':', '')}.png`
        a.click()
      } else {
        const res = await fetch(currentImageUrl)
        const blob = await res.blob()
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `receipt-${result.shareSlug}-${selectedRatio.replace(':', '')}.png`
        a.click()
        URL.revokeObjectURL(url)
      }
    } catch {
      alert('저장에 실패했습니다.')
    } finally {
      setSaving(false)
    }
  }

  const handleShare = async () => {
    const shareUrl = result.shareUrl
    if (navigator.share) {
      try {
        await navigator.share({
          title: '나의 취향영수증',
          text: '내 취향을 영수증으로 만들었어요! 🧾',
          url: shareUrl,
        })
        setShared(true)
        setTimeout(() => setShared(false), 2000)
      } catch {
        // 사용자 취소
      }
    } else {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="aurora-bg min-h-dvh">
      <div className="page-wrap min-h-dvh flex flex-col">

        {/* 상단 헤더 */}
        <header className="safe-top flex items-center justify-between px-5 pb-3">
          <button
            onClick={onBack}
            className="w-10 h-10 glass-card rounded-xl flex items-center justify-center"
          >
            <span className="material-symbols-outlined text-white/70 text-xl">arrow_back</span>
          </button>
          <span className="font-bold text-white text-base">영수증 완성</span>
          <button
            onClick={onRegenerate}
            disabled={isGenerating}
            className="w-10 h-10 glass-card rounded-xl flex items-center justify-center"
          >
            <span className="material-symbols-outlined text-white/70 text-xl">
              {isGenerating ? 'hourglass_top' : 'refresh'}
            </span>
          </button>
        </header>

        <main className="flex-1 px-5 pb-10 flex flex-col gap-4">
          {/* 비율 선택 탭 */}
          <div className="flex gap-2">
            {(['9:16', '4:5', '1:1'] as Ratio[]).map((ratio) => {
              const isActive = selectedRatio === ratio
              return (
                <button
                  key={ratio}
                  onClick={() => setSelectedRatio(ratio)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    isActive ? 'text-black' : 'glass-card text-white/50'
                  }`}
                  style={isActive ? { background: 'var(--primary)' } : {}}
                >
                  <span className="material-symbols-outlined text-sm">{RATIO_LABELS[ratio].icon}</span>
                  {RATIO_LABELS[ratio].label}
                </button>
              )
            })}
          </div>

          {/* 영수증 이미지 */}
          <div className="relative rounded-2xl overflow-hidden" style={{ boxShadow: '0 24px 60px rgba(0,0,0,0.5)' }}>
            {currentImageUrl ? (
              <>
                {currentImageUrl.startsWith('data:') ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={currentImageUrl}
                    alt="취향영수증"
                    className="w-full h-auto"
                    style={{
                      aspectRatio: selectedRatio === '9:16' ? '9/16' : selectedRatio === '4:5' ? '4/5' : '1/1',
                      objectFit: 'cover',
                    }}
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
                {result.watermark && (
                  <div
                    className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg text-xs font-bold text-black cursor-pointer"
                    style={{ background: 'var(--primary)' }}
                    onClick={() => router.push('/pro')}
                  >
                    워터마크 제거 →
                  </div>
                )}
              </>
            ) : (
              <div
                className="w-full glass-card flex items-center justify-center"
                style={{ aspectRatio: '9/16' }}
              >
                <div className="spinner" />
              </div>
            )}
          </div>

          {/* 만료일 */}
          <p className="text-center text-xs text-white/30">
            {new Date(result.expiresAt).toLocaleDateString('ko-KR')}까지 보관
            {result.plan === 'free' && ' · 무료 플랜 7일'}
          </p>

          {/* 주요 액션 버튼들 */}
          <div className="space-y-3">
            {/* 저장 — 메인 CTA */}
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-primary w-full gap-2 text-sm font-bold"
            >
              <span className="material-symbols-outlined text-xl">download</span>
              {saving ? '저장 중...' : 'PNG로 저장하기'}
            </button>

            {/* 공유 + 커스터마이징 2-col */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleShare}
                className="glass-card rounded-2xl py-4 flex flex-col items-center gap-1.5 active:scale-95 transition-transform"
              >
                <span className="material-symbols-outlined text-white/80 text-2xl">
                  {copied || shared ? 'check_circle' : 'share'}
                </span>
                <span className="text-xs font-bold text-white/70">
                  {copied ? '복사됨!' : shared ? '공유됨!' : '공유하기'}
                </span>
              </button>

              <button
                onClick={onCustomize}
                className="glass-card rounded-2xl py-4 flex flex-col items-center gap-1.5 active:scale-95 transition-transform"
              >
                <span className="material-symbols-outlined text-white/80 text-2xl">tune</span>
                <span className="text-xs font-bold text-white/70">꾸미기</span>
              </button>
            </div>

            {/* 보관함 이동 */}
            <button
              onClick={() => router.push('/library')}
              className="w-full py-3 flex items-center justify-center gap-2 text-white/40 text-sm"
            >
              <span className="material-symbols-outlined text-lg">collections_bookmark</span>
              보관함에서 보기
            </button>
          </div>

          {/* 워터마크 업그레이드 유도 */}
          {result.watermark && (
            <div className="glass-card rounded-2xl p-4" style={{ border: '1px solid rgba(255,137,46,0.3)' }}>
              <div className="flex items-start gap-3">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: 'rgba(255,137,46,0.15)' }}
                >
                  <span className="material-symbols-outlined text-lg" style={{ color: 'var(--primary)' }}>workspace_premium</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white mb-0.5">워터마크 없이 깔끔하게</p>
                  <p className="text-xs text-white/50 mb-3">Basic 구독 시 워터마크 제거 + 고해상도 저장</p>
                  <button
                    onClick={() => router.push('/pro')}
                    className="text-xs font-bold px-4 py-2 rounded-xl text-black"
                    style={{ background: 'var(--primary)' }}
                  >
                    플랜 업그레이드
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* 커스터마이징 하단 시트 */}
        {showCustomize && (
          <div className="fixed inset-0 z-50 flex flex-col justify-end">
            <div className="absolute inset-0 bg-black/60" onClick={onCloseCustomize} />
            <div
              className="relative page-wrap rounded-t-3xl max-h-[85dvh] overflow-y-auto no-scrollbar"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
            >
              <div
                className="sticky top-0 z-10 flex items-center justify-between px-5 pt-5 pb-3"
                style={{ background: 'var(--bg-surface)' }}
              >
                <h3 className="font-bold text-white text-base">영수증 꾸미기</h3>
                <button
                  onClick={onCloseCustomize}
                  className="w-8 h-8 glass-card rounded-xl flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-white/60 text-lg">close</span>
                </button>
              </div>
              <div className="px-5 sheet-content">
                {customizePanel}
              </div>
            </div>
          </div>
        )}

        {/* 생성 중 오버레이 */}
        {isGenerating && (
          <div className="fixed inset-0 z-50 aurora-bg flex flex-col items-center justify-center gap-5">
            <div
              className="w-20 h-20 rounded-2xl flex items-center justify-center"
              style={{ background: 'rgba(255,137,46,0.15)', border: '1px solid rgba(255,137,46,0.3)' }}
            >
              <span className="material-symbols-outlined text-4xl" style={{ color: 'var(--primary)' }}>receipt_long</span>
            </div>
            <div className="text-center">
              <p className="font-bold text-white text-lg">영수증 재생성 중</p>
              <p className="text-white/40 text-sm mt-1">잠시만 기다려주세요...</p>
            </div>
            <div className="flex gap-2">
              <span className="loading-dot" style={{ background: 'var(--primary)' }} />
              <span className="loading-dot" style={{ background: 'var(--primary)' }} />
              <span className="loading-dot" style={{ background: 'var(--primary)' }} />
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
