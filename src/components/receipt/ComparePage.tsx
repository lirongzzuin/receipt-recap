'use client'

import { useRouter } from 'next/navigation'

interface ReceiptData {
  id: string
  provider: string
  shareSlug: string
  image916Url: string | null
  image45Url: string | null
}

interface Props {
  compare: {
    id: string
    shareSlug: string
    receiptA: ReceiptData
    receiptB: ReceiptData | null
    expiresAt: string
  }
}

const PROVIDER_NAMES: Record<string, string> = {
  youtube: '유튜브', melon: '멜론', genie: '지니뮤직',
  netflix: '넷플릭스', tving: '티빙', watcha: '왓챠',
}

const PROVIDER_COLORS: Record<string, string> = {
  youtube: '#FF0000', melon: '#00CD3C', genie: '#1DA1F2',
  netflix: '#E50914', tving: '#FF1744', watcha: '#FF0558',
}

export default function ComparePage({ compare }: Props) {
  const router = useRouter()
  const { receiptA, receiptB } = compare

  const handleCreateMine = () => {
    const provider = receiptA.provider
    if (provider === 'youtube') {
      router.push('/create/youtube')
    } else {
      router.push(`/create/curated/${provider}`)
    }
  }

  return (
    <div className="aurora-bg min-h-dvh">
      <div className="page-wrap min-h-dvh flex flex-col">

        {/* 헤더 */}
        <header className="safe-top flex items-center justify-between px-5 pb-3">
          <button
            onClick={() => router.push('/')}
            className="w-10 h-10 glass-card rounded-xl flex items-center justify-center"
          >
            <span className="material-symbols-outlined text-white/70 text-xl">arrow_back</span>
          </button>
          <h1 className="font-bold text-white">취향 대결</h1>
          <button
            onClick={handleCreateMine}
            className="text-xs font-bold px-3 py-2 rounded-xl text-black"
            style={{ background: 'var(--primary)' }}
          >
            나도 만들기
          </button>
        </header>

        <main className="flex-1 px-5 pb-10">
          <div className="text-center mb-6">
            <p className="text-2xl font-extrabold text-white mb-1">취향 비교</p>
            <p className="text-white/40 text-sm">두 사람의 취향 영수증을 비교해보세요</p>
          </div>

          {receiptB ? (
            // A vs B 나란히 비교
            <div className="grid grid-cols-2 gap-3">
              {([receiptA, receiptB] as ReceiptData[]).map((receipt, i) => {
                const imageUrl = receipt.image916Url ?? receipt.image45Url
                const color = PROVIDER_COLORS[receipt.provider] ?? 'var(--primary)'
                const labelColor = i === 0 ? 'var(--primary)' : 'rgba(139,92,246,1)'
                return (
                  <div key={receipt.id} className="space-y-2">
                    <div className="flex items-center justify-center gap-2">
                      <span
                        className="text-sm font-extrabold w-6 h-6 rounded-lg flex items-center justify-center text-white shrink-0"
                        style={{ background: labelColor }}
                      >
                        {i === 0 ? 'A' : 'B'}
                      </span>
                      <p className="text-xs font-bold truncate" style={{ color }}>
                        {PROVIDER_NAMES[receipt.provider] ?? receipt.provider}
                      </p>
                    </div>
                    <div
                      className="rounded-2xl overflow-hidden cursor-pointer"
                      style={{ boxShadow: '0 12px 30px rgba(0,0,0,0.4)' }}
                      onClick={() => router.push(`/r/${receipt.shareSlug}`)}
                    >
                      {imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={imageUrl}
                          alt={`취향영수증 ${i === 0 ? 'A' : 'B'}`}
                          className="w-full"
                          style={{ aspectRatio: '9/16', objectFit: 'cover' }}
                        />
                      ) : (
                        <div
                          className="w-full flex items-center justify-center"
                          style={{ aspectRatio: '9/16', background: `${color}15` }}
                        >
                          <span className="material-symbols-outlined text-4xl text-white/20">receipt_long</span>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => router.push(`/r/${receipt.shareSlug}`)}
                      className="w-full py-2 glass-card rounded-xl text-white/50 text-xs font-medium"
                    >
                      자세히 보기
                    </button>
                  </div>
                )
              })}
            </div>
          ) : (
            // A만 있음 → B 생성 유도
            <div className="space-y-5">
              <div className="max-w-[200px] mx-auto">
                <div className="flex items-center justify-center gap-2 mb-3">
                  <span
                    className="text-sm font-extrabold w-6 h-6 rounded-lg flex items-center justify-center text-white"
                    style={{ background: 'var(--primary)' }}
                  >
                    A
                  </span>
                  <p className="text-sm font-bold text-white/70">
                    {PROVIDER_NAMES[receiptA.provider] ?? receiptA.provider}
                  </p>
                </div>
                <div className="rounded-2xl overflow-hidden" style={{ boxShadow: '0 12px 30px rgba(0,0,0,0.4)' }}>
                  {receiptA.image916Url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={receiptA.image916Url} alt="A의 취향영수증" className="w-full" />
                  ) : (
                    <div
                      className="w-full flex items-center justify-center"
                      style={{ aspectRatio: '9/16', background: 'rgba(255,137,46,0.1)' }}
                    >
                      <span className="material-symbols-outlined text-4xl text-white/20">receipt_long</span>
                    </div>
                  )}
                </div>
              </div>

              <div
                className="glass-card rounded-2xl p-5 text-center"
                style={{ border: '1px solid rgba(255,137,46,0.2)' }}
              >
                <p className="text-3xl font-extrabold mb-3" style={{ color: 'var(--primary)' }}>VS</p>
                <p className="text-white font-bold text-lg mb-2">네 취향영수증은?</p>
                <p className="text-white/40 text-sm mb-5 leading-relaxed">
                  너도 만들어서 A와 취향을 비교해봐!<br />결과가 얼마나 다를지 궁금하지 않아? 🔥
                </p>
                <button onClick={handleCreateMine} className="btn-primary w-full">
                  <span className="material-symbols-outlined text-lg">receipt_long</span>
                  나도 만들기
                </button>
              </div>
            </div>
          )}

          <button onClick={handleCreateMine} className="mt-6 btn-primary w-full">
            <span className="material-symbols-outlined text-lg">receipt_long</span>
            나도 취향영수증 만들기
          </button>
        </main>

      </div>
    </div>
  )
}
