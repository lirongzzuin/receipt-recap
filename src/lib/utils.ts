import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { nanoid } from 'nanoid'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * 공유 슬러그 생성 (URL-safe)
 */
export function generateSlug(): string {
  return nanoid(12)
}

/**
 * 한국 원화 포맷
 */
export function formatKRW(amount: number): string {
  return new Intl.NumberFormat('ko-KR', {
    style: 'currency',
    currency: 'KRW',
  }).format(amount)
}

/**
 * 날짜 포맷
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

/**
 * 상대 시간
 */
export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (days > 0) return `${days}일 전`
  if (hours > 0) return `${hours}시간 전`
  if (minutes > 0) return `${minutes}분 전`
  return '방금 전'
}

/**
 * 서버 요청에서 클라이언트 IP 추출
 */
export function getClientIP(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for')
  const realIP = request.headers.get('x-real-ip')
  const cfConnectingIP = request.headers.get('cf-connecting-ip')

  return cfConnectingIP ?? forwardedFor?.split(',')[0].trim() ?? realIP ?? 'unknown'
}

/**
 * 안전한 JSON 파싱
 */
export function safeJsonParse<T>(json: string, fallback: T): T {
  try {
    return JSON.parse(json) as T
  } catch {
    return fallback
  }
}

/**
 * 배열 랜덤 섞기
 */
export function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * 프로레이션(잔여 기간) 계산
 * 업그레이드 시 차액 정산
 */
export function calculateProration(
  currentPlanPrice: number, // 현재 플랜 월 단가
  newPlanPrice: number,     // 새 플랜 월 단가
  remainingDays: number,    // 현재 기간 내 남은 일수
  totalDays: number         // 현재 기간 총 일수
): number {
  const remainingRatio = remainingDays / totalDays
  const currentValue = Math.round(currentPlanPrice * remainingRatio)
  const newValue = Math.round(newPlanPrice * remainingRatio)
  return Math.max(0, newValue - currentValue)
}

/**
 * 구독 주기 계산
 */
export function getNextBillingDate(interval: 'monthly' | 'yearly', from?: Date): Date {
  const base = from ?? new Date()
  const next = new Date(base)
  if (interval === 'monthly') {
    next.setMonth(next.getMonth() + 1)
  } else {
    next.setFullYear(next.getFullYear() + 1)
  }
  return next
}

/**
 * 주문 ID 생성 (토스 orderId 요구사항: 6~64자, 영숫자/특수문자)
 */
export function generateOrderId(): string {
  const timestamp = Date.now().toString(36).toUpperCase()
  const random = nanoid(8).toUpperCase()
  return `ORD-${timestamp}-${random}`
}
