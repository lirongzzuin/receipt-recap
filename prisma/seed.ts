/**
 * Prisma 시드 데이터
 * npx prisma db seed
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding products...')

  // 구독 상품
  const subscriptionProducts = [
    { type: 'SUBSCRIPTION', name: 'Basic 월간 구독', nameKo: 'Basic 월간', price: 3900, interval: 'monthly', planId: 'basic' },
    { type: 'SUBSCRIPTION', name: 'Basic 연간 구독', nameKo: 'Basic 연간', price: 39000, interval: 'yearly', planId: 'basic' },
    { type: 'SUBSCRIPTION', name: 'Pro 월간 구독', nameKo: 'Pro 월간', price: 7900, interval: 'monthly', planId: 'pro' },
    { type: 'SUBSCRIPTION', name: 'Pro 연간 구독', nameKo: 'Pro 연간', price: 79000, interval: 'yearly', planId: 'pro' },
    { type: 'SUBSCRIPTION', name: 'Creator 월간 구독', nameKo: 'Creator 월간', price: 14900, interval: 'monthly', planId: 'creator' },
    { type: 'SUBSCRIPTION', name: 'Creator 연간 구독', nameKo: 'Creator 연간', price: 149000, interval: 'yearly', planId: 'creator' },
  ]

  // 단건 상품
  const oneTimeProducts = [
    { type: 'ONE_TIME', name: '고해상도 저장 10회권', nameKo: '고해상도 10회권', price: 1900, credits: 10 },
    { type: 'ONE_TIME', name: '고해상도 저장 30회권', nameKo: '고해상도 30회권', price: 4900, credits: 30 },
    { type: 'ONE_TIME', name: '프리미엄 템플릿 30일 이용권', nameKo: '템플릿팩 30일', price: 2900, credits: 0 },
    { type: 'ONE_TIME', name: '워터마크 제거 7일 패스', nameKo: '워터마크 제거 7일', price: 990, credits: 0 },
    { type: 'ONE_TIME', name: '워터마크 제거 30일 패스', nameKo: '워터마크 제거 30일', price: 2900, credits: 0 },
    { type: 'ONE_TIME', name: '추가 생성 50회 크레딧', nameKo: '생성 50회 크레딧', price: 3900, credits: 50 },
  ]

  for (const product of [...subscriptionProducts, ...oneTimeProducts]) {
    await prisma.product.upsert({
      where: { id: `seed-${product.name.replace(/\s/g, '-')}` },
      update: { ...product },
      create: { id: `seed-${product.name.replace(/\s/g, '-')}`, ...product },
    })
  }

  console.log('Seeding complete!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
