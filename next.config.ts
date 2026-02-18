import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // 이미지 최적화 설정
  images: {
    remotePatterns: [
      // AWS S3
      {
        protocol: 'https',
        hostname: '*.amazonaws.com',
      },
      // Cloudflare R2 (내부 스토리지)
      {
        protocol: 'https',
        hostname: '*.r2.cloudflarestorage.com',
      },
      // Cloudflare R2 (퍼블릭 URL)
      {
        protocol: 'https',
        hostname: '*.r2.dev',
      },
      // MinIO (로컬 개발)
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '9000',
      },
      // Google 프로필 이미지
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
    ],
  },

  // 서버 컴포넌트 외부 패키지 (로컬 개발용)
  serverExternalPackages: ['@prisma/client', 'prisma'],

  // 헤더 설정
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
      // OG 이미지 캐시
      {
        source: '/r/:slug',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=3600, s-maxage=3600' },
        ],
      },
    ]
  },
}

export default nextConfig
