/**
 * 영수증 스펙 빌더
 * CatalogItem → ReceiptSpec 변환
 */

import type { CatalogItem, ReceiptItem, ReceiptSpec, Theme, Tone, Provider } from '@/types'

const STORE_CONFIGS: Record<string, {
  name: string
  location: string
  phone: string
}> = {
  convenience: { name: 'GS25 취향편의점', location: '서울 마포구 홍대입구역점', phone: '02-1234-5678' },
  cafe: { name: '블루보틀 취향카페', location: '서울 성수동 1가', phone: '02-9876-5432' },
  delivery: { name: '쿠팡이츠 취향배달', location: '배달대행 중구센터', phone: '1588-0000' },
  cinema: { name: 'CGV 취향영화관', location: '서울 용산 아이파크몰', phone: '1544-1122' },
  mart: { name: '이마트 취향마트', location: '서울 성동구 왕십리점', phone: '02-3456-7890' },
  convenience_retro: { name: '훼미리마트 추억편의점', location: '서울 종로구 삼청동점', phone: '02-2222-3333' },
  cafe_minimal: { name: 'MONO 취향카페', location: '서울 용산구 이태원점', phone: '02-4444-5555' },
  delivery_midnight: { name: '야식특급 취향배달', location: '서울 강남구 24H센터', phone: '1600-2400' },
  cinema_imax: { name: 'MEGABOX IMAX관', location: '서울 강남구 코엑스', phone: '1544-0070' },
  mart_eco: { name: '마켓컬리 취향마켓', location: '서울 강서구 물류센터', phone: '1644-0107' },
}

const TONE_MESSAGES: Record<string, Record<string, string>> = {
  plain: {
    thank: '이용해 주셔서 감사합니다.',
    footer: '취향을 담은 소중한 기록입니다.',
  },
  fun: {
    thank: '오늘도 취향대로 살았습니다! 🎉',
    footer: '당신의 취향, 틀리지 않았습니다 ✨',
  },
  serious: {
    thank: '귀하의 문화 소비 내역을 출력합니다.',
    footer: '이 기록은 귀하의 취향 데이터에 기반합니다.',
  },
}

// 더미 단가 범위 (원)
const PRICE_RANGES: Record<string, [number, number]> = {
  melon: [129, 990],
  genie: [129, 990],
  netflix: [1500, 5500],
  tving: [1200, 4500],
  watcha: [990, 3300],
  youtube: [200, 1500],
}

function randomPrice(provider: Provider): number {
  const [min, max] = PRICE_RANGES[provider] ?? [200, 1000]
  const price = Math.floor(Math.random() * (max - min + 1)) + min
  // 990, 1900, 2900 등의 심리적 가격
  return Math.round(price / 10) * 10
}

function randomBusinessNo(): string {
  const p1 = String(Math.floor(Math.random() * 900) + 100)
  const p2 = String(Math.floor(Math.random() * 90) + 10)
  const p3 = String(Math.floor(Math.random() * 90000) + 10000)
  return `${p1}-${p2}-${p3}`
}

function randomApprovalNo(): string {
  return String(Math.floor(Math.random() * 90000000) + 10000000)
}

const PAYMENT_METHODS = ['신용카드', '카카오페이', '네이버페이', '토스페이', '삼성페이']
const CASHIER_NAMES = ['김담당', '이직원', '박캐셔', '정매니저', '최서버']
const EMOJIS: Record<string, string[]> = {
  music: ['🎵', '🎶', '🎸', '🎹', '🎤', '🎧', '🎼', '🥁'],
  video: ['🎬', '🍿', '📺', '🎭', '🌟', '⭐', '🏆', '🎯'],
}

function getEmoji(provider: Provider, index: number): string {
  const set = ['melon', 'genie', 'youtube'].includes(provider)
    ? EMOJIS.music
    : EMOJIS.video
  return set[index % set.length]
}

export function buildReceiptSpec(
  items: CatalogItem[],
  provider: Provider,
  theme: Theme,
  tone: Tone,
  shareSlug: string,
  appUrl: string
): ReceiptSpec {
  const store = STORE_CONFIGS[theme] ?? STORE_CONFIGS.convenience
  const toneMsg = TONE_MESSAGES[tone] ?? TONE_MESSAGES.plain

  const receiptItems: ReceiptItem[] = items.map((item, i) => {
    const dummyPrice = randomPrice(provider)
    const dummyAmount = dummyPrice * (10 - Math.min(i, 9)) // 상위 순위일수록 높은 금액
    return {
      rank: i + 1,
      title: item.title,
      artist: item.artist,
      platform: item.platform,
      genre: item.genre,
      duration: item.duration,
      score: Math.max(60, 100 - i * 4 + Math.floor(Math.random() * 5)),
      dummyPrice,
      dummyAmount,
      emoji: getEmoji(provider, i),
    }
  })

  const subtotal = receiptItems.reduce((s, i) => s + i.dummyAmount, 0)
  const tax = Math.round(subtotal * 0.1)
  const total = subtotal + tax

  return {
    storeName: store.name,
    storeLocation: store.location,
    storePhone: store.phone,
    businessNo: randomBusinessNo(),
    approvalNo: randomApprovalNo(),
    paymentMethod: PAYMENT_METHODS[Math.floor(Math.random() * PAYMENT_METHODS.length)],
    cashierName: CASHIER_NAMES[Math.floor(Math.random() * CASHIER_NAMES.length)],
    items: receiptItems,
    subtotal,
    tax,
    total,
    thankYouMsg: toneMsg.thank,
    qrUrl: `${appUrl}/r/${shareSlug}`,
  }
}
