import type { Metadata, Viewport } from 'next'
import { Plus_Jakarta_Sans, Noto_Sans_KR } from 'next/font/google'
import './globals.css'
import { SessionProvider } from './providers'

const plusJakarta = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
})

const notoSansKR = Noto_Sans_KR({
  variable: '--font-noto',
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: '취향영수증 | 나의 취향을 영수증으로',
  description: '유튜브, 멜론, 넷플릭스 등 내가 좋아하는 콘텐츠를 한국 감성 영수증으로 만들어 공유해보세요.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: '취향영수증',
  },
  openGraph: {
    title: '취향영수증',
    description: '나의 취향을 영수증으로 만들어 공유해보세요 🧾',
    type: 'website',
    locale: 'ko_KR',
    siteName: '취향영수증',
  },
  twitter: {
    card: 'summary_large_image',
    title: '취향영수증',
    description: '나의 취향을 영수증으로 만들어 공유해보세요 🧾',
  },
}

export const viewport: Viewport = {
  themeColor: '#0f0a07',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <head>
        <link rel="apple-touch-icon" href="/icons/icon-192.png" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body
        className={`${plusJakarta.variable} ${notoSansKR.variable} antialiased`}
        style={{ fontFamily: "'Plus Jakarta Sans', 'Noto Sans KR', sans-serif" }}
      >
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  )
}
