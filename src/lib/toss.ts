/**
 * 토스페이먼츠 API 통합
 * 단건 결제 + 구독(빌링) 모두 지원
 * 시크릿키는 서버 환경변수에서만 사용
 */

const TOSS_BASE_URL = 'https://api.tosspayments.com/v1'

function getAuthHeader(): string {
  const secretKey = process.env.TOSS_SECRET_KEY
  if (!secretKey) throw new Error('TOSS_SECRET_KEY is not set')
  // Basic 인증: secretKey + ':' 를 Base64 인코딩
  const encoded = Buffer.from(`${secretKey}:`).toString('base64')
  return `Basic ${encoded}`
}

async function tossRequest<T>(
  method: string,
  path: string,
  body?: object
): Promise<T> {
  const res = await fetch(`${TOSS_BASE_URL}${path}`, {
    method,
    headers: {
      Authorization: getAuthHeader(),
      'Content-Type': 'application/json',
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })

  const data = await res.json()

  if (!res.ok) {
    throw new TossError(
      data.code ?? 'UNKNOWN_ERROR',
      data.message ?? '토스페이먼츠 오류',
      res.status
    )
  }

  return data as T
}

export class TossError extends Error {
  constructor(
    public code: string,
    public message: string,
    public httpStatus: number
  ) {
    super(message)
    this.name = 'TossError'
  }
}

// ─── 단건 결제 ────────────────────────────────────────────────────────────────

export interface TossPaymentResponse {
  paymentKey: string
  orderId: string
  orderName: string
  amount: number
  status: string
  method: string
  approvedAt: string
  requestedAt: string
  totalAmount: number
  card?: {
    number: string
    company: string
    cardType: string
    installmentPlanMonths: number
  }
  virtualAccount?: {
    accountNumber: string
    bank: string
    customerName: string
    dueDate: string
  }
  failure?: {
    code: string
    message: string
  }
}

/**
 * 단건 결제 승인
 */
export async function confirmPayment(
  paymentKey: string,
  orderId: string,
  amount: number
): Promise<TossPaymentResponse> {
  return tossRequest<TossPaymentResponse>('POST', '/payments/confirm', {
    paymentKey,
    orderId,
    amount,
  })
}

/**
 * 결제 취소
 */
export async function cancelPayment(
  paymentKey: string,
  cancelReason: string,
  cancelAmount?: number
): Promise<TossPaymentResponse> {
  return tossRequest<TossPaymentResponse>(
    'POST',
    `/payments/${paymentKey}/cancel`,
    {
      cancelReason,
      ...(cancelAmount !== undefined ? { cancelAmount } : {}),
    }
  )
}

/**
 * 결제 조회
 */
export async function getPayment(paymentKey: string): Promise<TossPaymentResponse> {
  return tossRequest<TossPaymentResponse>('GET', `/payments/${paymentKey}`)
}

/**
 * orderId로 결제 조회
 */
export async function getPaymentByOrderId(
  orderId: string
): Promise<TossPaymentResponse> {
  return tossRequest<TossPaymentResponse>('GET', `/payments/orders/${orderId}`)
}

// ─── 구독 (빌링) ─────────────────────────────────────────────────────────────

export interface TossBillingAuthResponse {
  billingKey: string
  customerKey: string
  cardCompany: string
  cardNumber: string
  authenticatedAt: string
  method: string
}

export interface TossBillingChargeResponse {
  paymentKey: string
  orderId: string
  orderName: string
  amount: number
  status: string
  approvedAt: string
  customerKey: string
  billingKey: string
  card?: {
    company: string
    number: string
    cardType: string
  }
  failure?: {
    code: string
    message: string
  }
}

/**
 * 카드 인증으로 빌링키 발급 (첫 결제 후)
 * authKey: 클라이언트에서 받은 인증 키
 */
export async function issueBillingKey(
  authKey: string,
  customerKey: string
): Promise<TossBillingAuthResponse> {
  return tossRequest<TossBillingAuthResponse>(
    'POST',
    '/billing/authorizations/issue',
    { authKey, customerKey }
  )
}

/**
 * 빌링키로 정기 결제
 */
export async function chargeBilling(
  billingKey: string,
  customerKey: string,
  orderId: string,
  amount: number,
  orderName: string,
  customerEmail?: string,
  customerName?: string
): Promise<TossBillingChargeResponse> {
  return tossRequest<TossBillingChargeResponse>(
    'POST',
    `/billing/${billingKey}`,
    {
      customerKey,
      orderId,
      amount,
      orderName,
      ...(customerEmail ? { customerEmail } : {}),
      ...(customerName ? { customerName } : {}),
    }
  )
}

// ─── 웹훅 검증 ────────────────────────────────────────────────────────────────

export function verifyWebhookSignature(
  payload: string,
  signature: string
): boolean {
  const secret = process.env.TOSS_WEBHOOK_SECRET
  if (!secret) return false

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { createHmac, timingSafeEqual } = require('crypto') as typeof import('crypto')
  const expected = createHmac('sha256', secret)
    .update(payload)
    .digest('hex')

  try {
    return timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(expected, 'hex')
    )
  } catch {
    return false
  }
}

// ─── 민감정보 마스킹 ──────────────────────────────────────────────────────────

export function maskPayload(payload: object): string {
  const masked = JSON.parse(JSON.stringify(payload))

  // 카드번호 마스킹
  if (masked.card?.number) {
    masked.card.number = masked.card.number.replace(/\d(?=\d{4})/g, '*')
  }
  if (masked.virtualAccount?.accountNumber) {
    masked.virtualAccount.accountNumber = '****' + masked.virtualAccount.accountNumber.slice(-4)
  }
  // 빌링키 마스킹 (앞 8자리만)
  if (masked.billingKey) {
    masked.billingKey = masked.billingKey.substring(0, 8) + '...'
  }
  // 이메일 부분 마스킹
  if (masked.customerEmail) {
    const [name, domain] = masked.customerEmail.split('@')
    masked.customerEmail = name.substring(0, 2) + '***@' + domain
  }

  return JSON.stringify(masked)
}

// ─── 암호화 유틸리티 ──────────────────────────────────────────────────────────

const ALGORITHM = 'aes-256-cbc'

import { randomBytes, createCipheriv, createDecipheriv } from 'crypto'

export function encryptSecret(text: string): string {
  const key = process.env.ENCRYPTION_KEY ?? ''
  // ENCRYPTION_KEY는 openssl rand -hex 32 로 생성한 64자 hex 문자열
  if (key.length < 64) {
    console.warn('[SECURITY] ENCRYPTION_KEY not set properly - using plaintext storage (dev only)')
    return text
  }
  const keyBuf = Buffer.from(key.slice(0, 64), 'hex') // 32바이트
  const iv = randomBytes(16)
  const cipher = createCipheriv(ALGORITHM, keyBuf, iv)
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  return iv.toString('hex') + ':' + encrypted.toString('hex')
}

export function decryptSecret(encrypted: string): string {
  const key = process.env.ENCRYPTION_KEY ?? ''
  if (key.length < 64 || !encrypted.includes(':')) {
    // 키 미설정 시 평문으로 저장된 값을 그대로 반환 (dev fallback)
    return encrypted
  }
  const keyBuf = Buffer.from(key.slice(0, 64), 'hex') // 32바이트
  const [ivHex, encHex] = encrypted.split(':')
  const iv = Buffer.from(ivHex, 'hex')
  const decipher = createDecipheriv(ALGORITHM, keyBuf, iv)
  const decrypted = Buffer.concat([decipher.update(Buffer.from(encHex, 'hex')), decipher.final()])
  return decrypted.toString('utf8')
}
