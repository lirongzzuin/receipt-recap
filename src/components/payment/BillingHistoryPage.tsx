'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { formatKRW } from '@/lib/utils'

interface Order {
  id: string
  productName: string
  productType: string
  amount: number
  status: string
  createdAt: string
  paymentKey: string | null
}

interface PageData {
  orders: Order[]
  total: number
  page: number
  totalPages: number
}

const ORDER_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  pending: { label: '처리 중', color: '#fb923c' },
  paid: { label: '결제 완료', color: '#4ade80' },
  canceled: { label: '취소됨', color: '#6b7280' },
  failed: { label: '실패', color: '#f87171' },
  refunded: { label: '환불', color: '#a78bfa' },
}

const PRODUCT_TYPE_LABELS: Record<string, string> = {
  subscription: '구독', onetime: '단건 결제', credit: '크레딧',
}

export default function BillingHistoryPage() {
  const router = useRouter()
  const [data, setData] = useState<PageData | null>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)

  const fetchHistory = useCallback(async (p: number) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/payments/history?page=${p}&limit=20`)
      const json = await res.json()
      if (json.ok) setData(json.data)
    } catch {}
    setLoading(false)
  }, [])

  useEffect(() => { void fetchHistory(page) }, [page, fetchHistory])

  return (
    <div className="aurora-bg min-h-dvh">
      <div className="page-wrap min-h-dvh flex flex-col">

        {/* 헤더 */}
        <header className="safe-top flex items-center gap-3 px-5 pb-3">
          <button
            onClick={() => router.back()}
            className="w-10 h-10 glass-card rounded-xl flex items-center justify-center"
          >
            <span className="material-symbols-outlined text-white/70 text-xl">arrow_back</span>
          </button>
          <h1 className="font-bold text-white text-base flex-1">전체 결제 내역</h1>
          {data && (
            <span className="text-xs text-white/30">총 {data.total}건</span>
          )}
        </header>

        <main className="flex-1 px-5 pb-10">
          {loading ? (
            <div className="flex justify-center py-20">
              <div className="spinner" />
            </div>
          ) : !data || data.orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.05)' }}>
                <span className="material-symbols-outlined text-3xl text-white/20">receipt</span>
              </div>
              <p className="text-white/40 text-sm">결제 내역이 없습니다.</p>
            </div>
          ) : (
            <>
              <div className="glass-card rounded-2xl overflow-hidden">
                {data.orders.map((order, index) => {
                  const statusInfo = ORDER_STATUS_LABELS[order.status] ?? { label: order.status, color: '#6b7280' }
                  return (
                    <div
                      key={order.id}
                      className="px-4 py-4 flex items-start justify-between"
                      style={index < data.orders.length - 1 ? { borderBottom: '1px solid rgba(255,255,255,0.05)' } : {}}
                    >
                      <div className="flex-1 min-w-0 pr-3">
                        <p className="text-sm font-medium text-white truncate">{order.productName}</p>
                        <p className="text-xs text-white/30 mt-0.5">
                          {PRODUCT_TYPE_LABELS[order.productType] ?? order.productType}
                          {' · '}
                          {new Date(order.createdAt).toLocaleDateString('ko-KR')}
                        </p>
                        {order.paymentKey && (
                          <p className="text-[10px] text-white/15 mt-0.5 font-mono truncate">{order.paymentKey}</p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-white">{formatKRW(order.amount)}</p>
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-full text-black mt-1 inline-block"
                          style={{ background: statusInfo.color }}
                        >
                          {statusInfo.label}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>

              {data.totalPages > 1 && (
                <div className="flex items-center justify-center gap-4 mt-6">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="w-10 h-10 glass-card rounded-xl flex items-center justify-center disabled:opacity-30"
                  >
                    <span className="material-symbols-outlined text-white/60 text-xl">chevron_left</span>
                  </button>
                  <span className="text-sm text-white/40">{page} / {data.totalPages}</span>
                  <button
                    onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                    disabled={page === data.totalPages}
                    className="w-10 h-10 glass-card rounded-xl flex items-center justify-center disabled:opacity-30"
                  >
                    <span className="material-symbols-outlined text-white/60 text-xl">chevron_right</span>
                  </button>
                </div>
              )}
            </>
          )}
        </main>

      </div>
    </div>
  )
}
