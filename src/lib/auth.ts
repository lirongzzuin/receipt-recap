import NextAuth from 'next-auth'
import Google from 'next-auth/providers/google'
import { PrismaAdapter } from '@auth/prisma-adapter'
import { prisma } from './prisma'

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID!,
      clientSecret: process.env.AUTH_GOOGLE_SECRET!,
      authorization: {
        params: {
          scope: [
            'openid',
            'email',
            'profile',
            'https://www.googleapis.com/auth/youtube.readonly',
          ].join(' '),
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    }),
  ],
  session: {
    strategy: 'jwt',
  },
  callbacks: {
    async jwt({ token, account, user }) {
      if (account && user) {
        token.userId = user.id
        // YouTube 연동 토큰은 Connection 테이블에 별도 저장
        if (account.provider === 'google' && account.access_token) {
          await prisma.connection.upsert({
            where: { userId_provider: { userId: user.id!, provider: 'youtube' } },
            update: {
              accessTokenEncrypted: account.access_token,
              refreshTokenEncrypted: account.refresh_token ?? undefined,
              scopes: account.scope ?? '',
              expiresAt: account.expires_at
                ? new Date(account.expires_at * 1000)
                : undefined,
              revokedAt: null,
            },
            create: {
              userId: user.id!,
              provider: 'youtube',
              accessTokenEncrypted: account.access_token,
              refreshTokenEncrypted: account.refresh_token ?? undefined,
              scopes: account.scope ?? '',
              expiresAt: account.expires_at
                ? new Date(account.expires_at * 1000)
                : undefined,
            },
          })
        }

        // 신규 사용자 Entitlement 초기화
        await prisma.entitlement.upsert({
          where: { userId: user.id! },
          update: {},
          create: {
            userId: user.id!,
            plan: 'free',
            creditsJson: '{}',
          },
        })

        // 디바이스 무료 체험 횟수를 계정으로 이전
        try {
          const { transferDeviceTrialToAccount } = await import('./device')
          const deviceId = token.deviceId as string | undefined
          if (deviceId) {
            await transferDeviceTrialToAccount(deviceId, user.id!)
          }
        } catch {
          // 이전 실패는 무시 (비필수)
        }
      }
      return token
    },
    async session({ session, token }) {
      if (token.userId) {
        session.user.id = token.userId as string
      }
      return session
    },
  },
  pages: {
    signIn: '/login',
  },
})

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      name?: string | null
      email?: string | null
      image?: string | null
    }
  }
}
