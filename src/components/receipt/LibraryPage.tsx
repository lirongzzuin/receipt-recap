'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import type { Session } from 'next-auth'
import Image from 'next/image'
import BottomNav from '@/components/ui/BottomNav'
import ProviderIcon from '@/components/ui/ProviderIcon'

interface Props {
  session: Session | null
}

interface ReceiptItem {
  id: string
  provider: string
  theme: string
  tone: string
  topN: number
  shareSlug: string
  image916Url: string | null
  image45Url: string | null
  image11Url: string | null
  watermark: boolean
  createdAt: string
  expiresAt: string
}

const PROVIDER_COLORS: Record<string, string> = {
  youtube: '#FF0000',
  melon: '#00CD3C',
  genie: '#1DA1F2',
  netflix: '#E50914',
  tving: '#FF1744',
  watcha: '#FF0558',
}

const PROVIDER_EMOJIS: Record<string, string> = {
  youtube: '▶', melon: '🍈', genie: '🧞', netflix: '🎬', tving: '📺', watcha: '🎭',
}

const PROVIDER_NAMES: Record<string, string> = {
  youtube: '유튜브', melon: '멜론', genie: '지니뮤직', netflix: '넷플릭스', tving: '티빙', watcha: '왓챠',
}

export default function LibraryPage({ session }: Props) {
  const router = useRouter()
  const [receipts, setReceipts] = useState<ReceiptItem[]>([])
  const [loading, setLoading] = useState(!!session?.user)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    if (!session?.user) return

    fetch(`/api/receipts?page=${page}&limit=12`)
      .then((r) => r.json())
      .then((data) => {
        if (data.ok) {
          setReceipts(data.data.receipts)
          setTotalPages(data.data.totalPages)
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [session, page])

  const handleDelete = async (id: string) => {
    if (!confirm('이 영수증을 삭제할까요?')) return
    const res = await fetch(`/api/receipts/${id}`, { method: 'DELETE' })
    const data = await res.json()
    if (data.ok) {
      setReceipts((prev) => prev.filter((r) => r.id !== id))
    }
  }

  if (!session?.user) {
    return (
      <div className="aurora-bg min-h-dvh">
        <div className="page-wrap min-h-dvh flex flex-col items-center justify-center px-6">
          <div className="text-center bounce-in w-full">
            <div
              className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-5"
              style={{ background: 'rgba(255,137,46,0.15)', border: '1px solid rgba(255,137,46,0.3)' }}
            >
              <span className="material-symbols-outlined text-4xl" style={{ color: 'var(--primary)' }}>collections_bookmark</span>
            </div>
            <h2 className="text-xl font-bold text-white mb-2">보관함</h2>
            <p className="text-sm text-white/50 mb-8 leading-relaxed">
              로그인하면 내 영수증을 보관하고<br />언제든지 다시 볼 수 있어요
            </p>
            <button
              onClick={() => signIn('google', { callbackUrl: '/library' })}
              className="btn-primary w-full max-w-xs mx-auto"
            >
              <span className="material-symbols-outlined text-lg">login</span>
              Google로 로그인
            </button>
            <button
              onClick={() => router.push('/')}
              className="mt-3 w-full max-w-xs mx-auto py-3 glass-card rounded-2xl text-white/60 text-sm font-medium block"
            >
              홈으로
            </button>
          </div>
          <BottomNav />
        </div>
      </div>
    )
  }

  return (
    <div className="aurora-bg min-h-dvh">
      <div className="page-wrap min-h-dvh flex flex-col">

        {/* 헤더 */}
        <header className="safe-top flex items-center justify-between px-5 pb-3">
          <h1 className="font-bold text-white text-lg">내 보관함</h1>
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-black"
            style={{ background: 'var(--primary)' }}
          >
            <span className="material-symbols-outlined text-sm">add</span>
            새로 만들기
          </button>
        </header>

        <main className="flex-1 px-4 pb-36">
          {loading ? (
            <div className="flex justify-center py-24">
              <div className="spinner" />
            </div>
          ) : receipts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 gap-5">
              <div
                className="w-20 h-20 rounded-2xl flex items-center justify-center"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}
              >
                <span className="material-symbols-outlined text-4xl text-white/20">receipt_long</span>
              </div>
              <div className="text-center">
                <p className="text-white font-bold mb-1">아직 만든 영수증이 없어요</p>
                <p className="text-white/40 text-sm">첫 취향 영수증을 만들어보세요</p>
              </div>
              <button
                onClick={() => router.push('/')}
                className="btn-primary px-8"
              >
                첫 영수증 만들기
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                {receipts.map((r) => {
                  const imageUrl = r.image916Url ?? r.image45Url ?? r.image11Url
                  const expiresTime = new Date(r.expiresAt).getTime()
                  const daysLeft = Math.max(0, Math.ceil(
                    (expiresTime - new Date().getTime()) / (1000 * 60 * 60 * 24)
                  ))
                  const color = PROVIDER_COLORS[r.provider] ?? 'var(--primary)'
                  const isExpiringSoon = daysLeft <= 3 && daysLeft > 0

                  return (
                    <div
                      key={r.id}
                      className="glass-card rounded-2xl overflow-hidden"
                    >
                      <div
                        className="relative cursor-pointer"
                        onClick={() => router.push(`/r/${r.shareSlug}`)}
                      >
                        {imageUrl ? (
                          imageUrl.startsWith('data:') ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={imageUrl}
                              alt="영수증"
                              className="w-full"
                              style={{ aspectRatio: '9/16', objectFit: 'cover' }}
                            />
                          ) : (
                            <Image
                              src={imageUrl}
                              alt="영수증"
                              width={400}
                              height={711}
                              className="w-full"
                              style={{ aspectRatio: '9/16', objectFit: 'cover' }}
                            />
                          )
                        ) : (
                          <div
                            className="w-full flex items-center justify-center"
                            style={{ aspectRatio: '9/16', background: `${color}18` }}
                          >
                            <ProviderIcon provider={r.provider} size={40} />
                          </div>
                        )}

                        {r.watermark && (
                          <div
                            className="absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded-lg text-black"
                            style={{ background: 'var(--primary)' }}
                          >
                            WM
                          </div>
                        )}
                      </div>

                      <div className="p-3 space-y-2">
                        <span
                          className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-md"
                          style={{ background: `${color}20`, color }}
                        >
                          <ProviderIcon provider={r.provider} size={12} />
                          {PROVIDER_NAMES[r.provider]}
                        </span>
                        <p className="text-white/40 text-[11px]">
                          Top {r.topN} · {new Date(r.createdAt).toLocaleDateString('ko-KR')}
                        </p>
                        <p className={`text-[11px] font-medium ${isExpiringSoon ? 'text-red-400' : daysLeft === 0 ? 'text-white/25 line-through' : 'text-white/30'}`}>
                          {daysLeft > 0 ? `${daysLeft}일 후 만료` : '만료됨'}
                        </p>

                        <div className="flex gap-1.5">
                          <button
                            onClick={() => router.push(`/r/${r.shareSlug}`)}
                            className="flex-1 py-2 rounded-xl text-[11px] font-bold"
                            style={{ background: `${color}25`, color }}
                          >
                            공유
                          </button>
                          <button
                            onClick={() => handleDelete(r.id)}
                            className="flex-1 py-2 rounded-xl text-[11px] font-medium text-white/40"
                            style={{ background: 'rgba(255,255,255,0.05)' }}
                          >
                            삭제
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* 페이지네이션 */}
              {totalPages > 1 && (
                <div className="flex justify-center items-center gap-4 mt-6">
                  <button
                    onClick={() => setPage(Math.max(1, page - 1))}
                    disabled={page === 1}
                    className="w-10 h-10 glass-card rounded-xl flex items-center justify-center disabled:opacity-30"
                  >
                    <span className="material-symbols-outlined text-white/60 text-xl">chevron_left</span>
                  </button>
                  <span className="text-white/40 text-sm font-medium">{page} / {totalPages}</span>
                  <button
                    onClick={() => setPage(Math.min(totalPages, page + 1))}
                    disabled={page === totalPages}
                    className="w-10 h-10 glass-card rounded-xl flex items-center justify-center disabled:opacity-30"
                  >
                    <span className="material-symbols-outlined text-white/60 text-xl">chevron_right</span>
                  </button>
                </div>
              )}
            </>
          )}
        </main>

        <BottomNav />
      </div>
    </div>
  )
}
