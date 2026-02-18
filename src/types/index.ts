// ─── Plan & Entitlement Types ────────────────────────────────────────────────

export type Plan = 'free' | 'basic' | 'pro' | 'creator'

export type SubscriptionStatus =
  | 'none'
  | 'active'
  | 'pending_cancel'
  | 'canceled'
  | 'past_due'
  | 'paused'

export interface Credits {
  hiRes?: number           // 고해상도 잔여 횟수
  generation?: number      // 추가 생성 크레딧
  watermarkPass?: string   // 워터마크 제거 패스 만료일 (ISO)
  templatePack?: string    // 프리미엄 템플릿 팩 만료일 (ISO)
}

export interface EntitlementSnapshot {
  plan: Plan
  // 기능 권한
  watermark: boolean          // true = 워터마크 있음
  maxTopN: number             // 10 | 20 | 50
  maxResolution: '1x' | '2x' | '4x'
  allowedTemplates: string[]  // 허용 템플릿 ID 목록
  allowCompare: boolean
  compareResolution: '1x' | '2x' | '4x'
  retentionDays: number       // 7 | 30 | 90 | 180
  dailyGenLimit: number       // 1 | 20 | -1 (무제한)
  // 단건 크레딧 합산
  hiResCredits: number
  generationCredits: number
  watermarkPassActive: boolean
  templatePackActive: boolean
  // 무료 체험
  trialRemaining: number
}

export interface PlanConfig {
  id: Plan
  nameKo: string
  watermark: boolean
  maxTopN: number
  maxResolution: '1x' | '2x' | '4x'
  templateIds: string[]
  allowCompare: boolean
  compareResolution: '1x' | '2x' | '4x'
  retentionDays: number
  dailyGenLimit: number
}

// ─── Receipt Types ────────────────────────────────────────────────────────────

export type Provider =
  | 'youtube'
  | 'melon'
  | 'genie'
  | 'netflix'
  | 'tving'
  | 'watcha'

export type ProviderMode = 'connected' | 'curated'

export type Theme =
  | 'convenience'
  | 'cafe'
  | 'delivery'
  | 'cinema'
  | 'mart'
  | 'convenience_retro'
  | 'cafe_minimal'
  | 'delivery_midnight'
  | 'cinema_imax'
  | 'mart_eco'

export type Tone = 'plain' | 'fun' | 'serious'
export type Font = 'default' | 'dotum' | 'gothic'
export type Ratio = '1:1' | '4:5' | '9:16'

export interface ReceiptItem {
  rank: number
  title: string
  artist?: string      // 음악용
  platform?: string
  genre?: string
  duration?: string
  score?: number       // 0-100
  dummyPrice: number   // 연출용 단가 (원)
  dummyAmount: number  // 연출용 금액 (원)
  emoji?: string
}

export interface ReceiptSpec {
  storeName: string    // 가맹점명
  storeLocation: string
  storePhone: string
  businessNo: string   // 사업자번호 (더미)
  approvalNo: string   // 승인번호 (더미)
  paymentMethod: string
  cashierName: string
  items: ReceiptItem[]
  subtotal: number
  tax: number
  total: number
  thankYouMsg: string
  qrUrl: string
}

export interface ReceiptCreateInput {
  provider: Provider
  mode: ProviderMode
  theme?: Theme
  tone?: Tone
  font?: Font
  texture?: boolean
  topN?: number
  periodDays?: number
  customItems?: ReceiptItem[]
  deviceIdHash?: string
  userId?: string
}

// ─── Catalog Types ────────────────────────────────────────────────────────────

export interface CatalogItem {
  id: string
  title: string
  artist?: string
  genre?: string
  platform: string
  year?: number
  duration?: string
  trending?: boolean
}

// ─── Payment Types ────────────────────────────────────────────────────────────

export type OrderStatus = 'pending' | 'paid' | 'canceled' | 'failed' | 'refunded'

export interface TossPaymentConfirmRequest {
  paymentKey: string
  orderId: string
  amount: number
}

export interface TossPaymentResponse {
  paymentKey: string
  orderId: string
  orderName: string
  amount: number
  status: string
  method: string
  approvedAt: string
  requestedAt: string
  card?: {
    number: string
    company: string
  }
  failure?: {
    code: string
    message: string
  }
}

export interface TossBillingResponse {
  customerKey: string
  billingKey: string
  cardCompany: string
  cardNumber: string
  authenticatedAt: string
}

// ─── API Response Types ────────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  ok: boolean
  data?: T
  error?: string
  code?: string
}

// ─── Provider Config ───────────────────────────────────────────────────────────

export interface ProviderConfig {
  id: Provider
  nameKo: string
  nameEn: string
  mode: ProviderMode
  color: string
  bgColor: string
  emoji: string
  description: string
  defaultTheme: Theme
}
