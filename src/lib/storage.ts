/**
 * S3 호환 스토리지 (AWS S3 / Cloudflare R2 / MinIO)
 */

import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

const s3 = new S3Client({
  region: process.env.STORAGE_REGION ?? 'us-east-1',
  credentials: {
    accessKeyId: process.env.STORAGE_ACCESS_KEY ?? '',
    secretAccessKey: process.env.STORAGE_SECRET_KEY ?? '',
  },
  ...(process.env.STORAGE_ENDPOINT
    ? {
        endpoint: process.env.STORAGE_ENDPOINT,
        forcePathStyle: true, // MinIO/R2용
      }
    : {}),
})

const BUCKET = process.env.STORAGE_BUCKET ?? 'receipt-recap'
const CDN_URL = process.env.STORAGE_CDN_URL ?? ''

/**
 * PNG 버퍼 업로드
 * @returns 퍼블릭 URL
 */
export async function uploadPNG(
  key: string,
  buffer: Buffer,
  expiresAt?: Date
): Promise<string> {
  const cmd = new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: buffer,
    ContentType: 'image/png',
    CacheControl: 'public, max-age=86400',
    ...(expiresAt ? { Expires: expiresAt } : {}),
  })

  await s3.send(cmd)
  return getPublicUrl(key)
}

/**
 * 퍼블릭 CDN URL 반환
 */
export function getPublicUrl(key: string): string {
  if (CDN_URL) {
    return `${CDN_URL}/${key}`
  }
  // Fallback: S3 public URL
  const endpoint = process.env.STORAGE_ENDPOINT
  if (endpoint) {
    return `${endpoint}/${BUCKET}/${key}`
  }
  return `https://${BUCKET}.s3.${process.env.STORAGE_REGION ?? 'us-east-1'}.amazonaws.com/${key}`
}

/**
 * 서명된 다운로드 URL (비공개 파일용)
 */
export async function getSignedDownloadUrl(key: string, expiresIn = 3600): Promise<string> {
  const cmd = new GetObjectCommand({ Bucket: BUCKET, Key: key })
  return getSignedUrl(s3, cmd, { expiresIn })
}

/**
 * 파일 삭제
 */
export async function deleteFile(key: string): Promise<void> {
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }))
}

/**
 * 영수증 이미지 키 생성
 */
export function buildReceiptKey(receiptId: string, ratio: string): string {
  const normalized = ratio.replace(':', '')
  return `receipts/${receiptId}/${normalized}.png`
}

/**
 * 비교 영수증 키 생성
 */
export function buildCompareKey(compareId: string): string {
  return `compares/${compareId}/compare.png`
}

/**
 * 스토리지 연결 테스트
 */
export async function testStorage(): Promise<boolean> {
  try {
    const testKey = '__health_check__.txt'
    await s3.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: testKey,
        Body: 'ok',
        ContentType: 'text/plain',
      })
    )
    await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: testKey }))
    return true
  } catch {
    return false
  }
}
