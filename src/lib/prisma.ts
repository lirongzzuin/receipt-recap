import { PrismaClient } from '@prisma/client'

function createPrismaClient(): PrismaClient {
  // Cloudflare Workers / Edge 환경: Neon HTTP 어댑터 사용
  if (process.env.USE_NEON_ADAPTER === 'true') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PrismaNeon } = require('@prisma/adapter-neon')
    const adapter = new PrismaNeon({
      connectionString: process.env.DATABASE_URL!,
    })
    return new PrismaClient({
      adapter,
      log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    } as ConstructorParameters<typeof PrismaClient>[0])
  }

  // 로컬 개발: 표준 PostgreSQL 드라이버 사용
  return new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
