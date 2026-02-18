/**
 * 영수증 레이아웃 빌더
 * Satori 호환 React.createElement 기반 (JSX 없음)
 */

import React from 'react'
import type { ReceiptSpec } from '@/types'

const THEME_STYLES: Record<string, {
  bg: string
  headerBg: string
  text: string
  accent: string
  border: string
  fontFamily: string
}> = {
  convenience: {
    bg: '#FFFEF0',
    headerBg: '#003366',
    text: '#1a1a1a',
    accent: '#003366',
    border: '#ccc',
    fontFamily: 'NotoSansKR, sans-serif',
  },
  cafe: {
    bg: '#FDF8F0',
    headerBg: '#4A2C0A',
    text: '#2c1a0a',
    accent: '#8B4513',
    border: '#d4a373',
    fontFamily: 'NotoSansKR, sans-serif',
  },
  delivery: {
    bg: '#FFF9F0',
    headerBg: '#E8003D',
    text: '#1a1a1a',
    accent: '#E8003D',
    border: '#ffb3c1',
    fontFamily: 'NotoSansKR, sans-serif',
  },
  cinema: {
    bg: '#0D0D0D',
    headerBg: '#1a1a2e',
    text: '#F0E68C',
    accent: '#FFD700',
    border: '#333',
    fontFamily: 'NotoSansKR, sans-serif',
  },
  mart: {
    bg: '#F0F8FF',
    headerBg: '#0066CC',
    text: '#1a1a1a',
    accent: '#0066CC',
    border: '#99ccff',
    fontFamily: 'NotoSansKR, sans-serif',
  },
  convenience_retro: {
    bg: '#FFF8DC',
    headerBg: '#8B0000',
    text: '#4a2c0a',
    accent: '#8B0000',
    border: '#daa520',
    fontFamily: 'NotoSansKR, sans-serif',
  },
  cafe_minimal: {
    bg: '#FAFAFA',
    headerBg: '#222',
    text: '#222',
    accent: '#555',
    border: '#e0e0e0',
    fontFamily: 'NotoSansKR, sans-serif',
  },
  delivery_midnight: {
    bg: '#0a0a1a',
    headerBg: '#1a0a2e',
    text: '#e0e0ff',
    accent: '#9966ff',
    border: '#333',
    fontFamily: 'NotoSansKR, sans-serif',
  },
  cinema_imax: {
    bg: '#000000',
    headerBg: '#111111',
    text: '#FFFFFF',
    accent: '#00FFFF',
    border: '#333',
    fontFamily: 'NotoSansKR, sans-serif',
  },
  mart_eco: {
    bg: '#F0FFF0',
    headerBg: '#228B22',
    text: '#1a2a1a',
    accent: '#228B22',
    border: '#90ee90',
    fontFamily: 'NotoSansKR, sans-serif',
  },
}

interface BuilderOptions {
  spec: ReceiptSpec
  theme: string
  tone: string
  font: string
  texture: boolean
  watermark: boolean
  width: number
  height: number
}

function formatPrice(n: number): string {
  return n.toLocaleString('ko-KR') + '원'
}

function formatDate(): string {
  const now = new Date()
  return now.toLocaleString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SatoriElement = any

const e = React.createElement

export function buildReceiptElement(options: BuilderOptions): SatoriElement {
  const { spec, theme, watermark, width, height } = options
  const style = THEME_STYLES[theme] ?? THEME_STYLES.convenience

  const isCinema = ['cinema', 'cinema_imax', 'delivery_midnight'].includes(theme)
  const textColor = style.text
  const bgColor = style.bg

  const receiptWidth = Math.min(width * 0.88, 900)

  // 아이템당 높이 계산
  const itemH = Math.max(36, height / (spec.items.length + 12))

  return e(
    'div',
    {
      style: {
        width: `${width}px`,
        height: `${height}px`,
        background: bgColor,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: style.fontFamily,
        position: 'relative',
        overflow: 'hidden',
      },
    },
    // 배경 노이즈 효과 (텍스처)
    options.texture &&
      e('div', {
        style: {
          position: 'absolute',
          inset: 0,
          background: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.04'/%3E%3C/svg%3E")`,
          opacity: 0.04,
          zIndex: 0,
        },
      }),

    // 영수증 본체
    e(
      'div',
      {
        style: {
          width: `${receiptWidth}px`,
          background: bgColor,
          borderLeft: `1px solid ${style.border}`,
          borderRight: `1px solid ${style.border}`,
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          boxShadow: `4px 4px 20px rgba(0,0,0,0.15)`,
          // 영수증 상단 지그재그
          borderTop: `4px solid ${style.headerBg}`,
          minHeight: `${height * 0.95}px`,
        },
      },

      // ── 헤더 ─────────────────────────────────────────────────────
      e(
        'div',
        {
          style: {
            background: style.headerBg,
            padding: '20px 24px 16px',
            color: isCinema ? style.accent : '#fff',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
          },
        },
        e(
          'div',
          { style: { fontSize: `${Math.max(18, itemH * 0.7)}px`, fontWeight: 'bold', letterSpacing: '1px' } },
          spec.storeName
        ),
        e(
          'div',
          { style: { fontSize: `${Math.max(11, itemH * 0.42)}px`, opacity: 0.85 } },
          spec.storeLocation
        ),
        e(
          'div',
          { style: { fontSize: `${Math.max(11, itemH * 0.42)}px`, opacity: 0.75 } },
          `☎ ${spec.storePhone}  |  사업자: ${spec.businessNo}`
        )
      ),

      // ── 결제 정보 ─────────────────────────────────────────────────
      e(
        'div',
        {
          style: {
            padding: '10px 24px',
            borderBottom: `1px dashed ${style.border}`,
            display: 'flex',
            flexDirection: 'column',
            gap: '3px',
          },
        },
        e(
          'div',
          { style: { fontSize: `${Math.max(10, itemH * 0.4)}px`, color: textColor, display: 'flex', gap: '12px' } },
          e('span', null, `결제일시: ${formatDate()}`),
          e('span', null, `승인: ${spec.approvalNo}`)
        ),
        e(
          'div',
          { style: { fontSize: `${Math.max(10, itemH * 0.4)}px`, color: textColor } },
          `결제수단: ${spec.paymentMethod}  |  담당: ${spec.cashierName}`
        )
      ),

      // ── 구분선 ────────────────────────────────────────────────────
      e('div', {
        style: {
          borderBottom: `2px solid ${style.accent}`,
          margin: '0 24px',
        },
      }),

      // ── 아이템 헤더 ───────────────────────────────────────────────
      e(
        'div',
        {
          style: {
            display: 'flex',
            padding: '8px 24px',
            borderBottom: `1px solid ${style.border}`,
            fontSize: `${Math.max(10, itemH * 0.38)}px`,
            color: style.accent,
            fontWeight: 'bold',
          },
        },
        e('span', { style: { width: '28px' } }, 'NO'),
        e('span', { style: { flex: 1 } }, '콘텐츠명'),
        e('span', { style: { width: '48px', textAlign: 'right' } }, '점수'),
        e('span', { style: { width: '72px', textAlign: 'right' } }, '금액')
      ),

      // ── 아이템 목록 ───────────────────────────────────────────────
      e(
        'div',
        { style: { flex: 1 } },
        ...spec.items.map((item) =>
          e(
            'div',
            {
              key: item.rank,
              style: {
                display: 'flex',
                flexDirection: 'column',
                padding: `${Math.max(5, itemH * 0.15)}px 24px`,
                borderBottom: `1px dashed ${style.border}`,
              },
            },
            // 메인 라인
            e(
              'div',
              { style: { display: 'flex', alignItems: 'center', gap: '4px' } },
              e(
                'span',
                {
                  style: {
                    width: '28px',
                    fontSize: `${Math.max(10, itemH * 0.42)}px`,
                    color: item.rank <= 3 ? style.accent : textColor,
                    fontWeight: item.rank <= 3 ? 'bold' : 'normal',
                  },
                },
                `${item.emoji ?? '🎵'} ${item.rank}`
              ),
              e(
                'div',
                { style: { flex: 1, display: 'flex', flexDirection: 'column' } },
                e(
                  'span',
                  {
                    style: {
                      fontSize: `${Math.max(11, itemH * 0.46)}px`,
                      fontWeight: item.rank <= 3 ? 'bold' : 'normal',
                      color: textColor,
                    },
                  },
                  item.title
                ),
                item.artist &&
                  e(
                    'span',
                    { style: { fontSize: `${Math.max(9, itemH * 0.36)}px`, color: textColor, opacity: 0.7 } },
                    item.artist
                  )
              ),
              e(
                'span',
                {
                  style: {
                    width: '48px',
                    textAlign: 'right',
                    fontSize: `${Math.max(10, itemH * 0.4)}px`,
                    color: style.accent,
                    fontWeight: 'bold',
                  },
                },
                `${item.score ?? 0}pt`
              ),
              e(
                'span',
                {
                  style: {
                    width: '72px',
                    textAlign: 'right',
                    fontSize: `${Math.max(10, itemH * 0.4)}px`,
                    color: textColor,
                  },
                },
                formatPrice(item.dummyAmount)
              )
            )
          )
        )
      ),

      // ── 합계 ──────────────────────────────────────────────────────
      e(
        'div',
        {
          style: {
            padding: '12px 24px',
            borderTop: `2px solid ${style.accent}`,
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
          },
        },
        e(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', fontSize: `${Math.max(10, itemH * 0.4)}px`, color: textColor } },
          e('span', null, '공급가액'),
          e('span', null, formatPrice(spec.subtotal))
        ),
        e(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', fontSize: `${Math.max(10, itemH * 0.4)}px`, color: textColor } },
          e('span', null, '부가세(VAT 10%)'),
          e('span', null, formatPrice(spec.tax))
        ),
        e('div', { style: { borderTop: `1px solid ${style.border}`, margin: '4px 0' } }),
        e(
          'div',
          {
            style: {
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: `${Math.max(14, itemH * 0.55)}px`,
              fontWeight: 'bold',
              color: style.accent,
            },
          },
          e('span', null, '합  계'),
          e('span', null, formatPrice(spec.total))
        )
      ),

      // ── 감사 메시지 ───────────────────────────────────────────────
      e(
        'div',
        {
          style: {
            padding: '12px 24px',
            textAlign: 'center',
            borderTop: `1px dashed ${style.border}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '8px',
          },
        },
        e(
          'div',
          { style: { fontSize: `${Math.max(12, itemH * 0.5)}px`, fontWeight: 'bold', color: textColor } },
          spec.thankYouMsg
        ),
        e(
          'div',
          { style: { fontSize: `${Math.max(9, itemH * 0.36)}px`, color: textColor, opacity: 0.6 } },
          '* 이 영수증은 취향 기록용 콘텐츠입니다. 실제 결제 내역이 아닙니다.'
        ),
        // QR 자리 (텍스트로 대체)
        e(
          'div',
          {
            style: {
              marginTop: '8px',
              padding: '8px 16px',
              border: `1px solid ${style.border}`,
              fontSize: `${Math.max(9, itemH * 0.36)}px`,
              color: textColor,
              opacity: 0.7,
            },
          },
          `🔗 ${spec.qrUrl}`
        )
      ),

      // ── 워터마크 ──────────────────────────────────────────────────
      watermark &&
        e(
          'div',
          {
            style: {
              position: 'absolute',
              bottom: '8px',
              right: '12px',
              fontSize: '10px',
              color: style.accent,
              opacity: 0.5,
              fontWeight: 'bold',
            },
          },
          '취향영수증 by rcpt.kr'
        )
    )
  )
}
