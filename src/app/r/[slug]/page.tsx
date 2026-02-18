import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { prisma } from '@/lib/prisma'
import SharePage from '@/components/receipt/SharePage'

interface Props {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ compare?: string }>
}

async function getReceipt(slug: string) {
  return prisma.receipt.findUnique({
    where: { shareSlug: slug },
  })
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const receipt = await getReceipt(slug)

  if (!receipt) {
    return { title: '취향영수증을 찾을 수 없습니다' }
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  const ogImage = receipt.image916Url ?? receipt.image45Url ?? receipt.image11Url

  const PROVIDER_NAMES: Record<string, string> = {
    youtube: '유튜브', melon: '멜론', genie: '지니뮤직',
    netflix: '넷플릭스', tving: '티빙', watcha: '왓챠',
  }

  const providerName = PROVIDER_NAMES[receipt.provider] ?? receipt.provider
  const title = `${providerName} 취향영수증`
  const description = '내 취향을 영수증으로! 🧾 나의 취향영수증을 확인하고 나도 만들어보세요.'

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `${appUrl}/r/${slug}`,
      siteName: '취향영수증',
      locale: 'ko_KR',
      type: 'website',
      images: ogImage
        ? [
            {
              url: ogImage,
              width: 1080,
              height: 1920,
              alt: title,
            },
          ]
        : [],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ogImage ? [ogImage] : [],
    },
  }
}

export default async function SharePageRoute({ params, searchParams }: Props) {
  const { slug } = await params
  const { compare } = await searchParams
  const receipt = await getReceipt(slug)

  if (!receipt || new Date(receipt.expiresAt) < new Date()) {
    notFound()
  }

  return (
    <SharePage
      receipt={{
        id: receipt.id,
        provider: receipt.provider,
        theme: receipt.theme,
        tone: receipt.tone,
        topN: receipt.topN,
        shareSlug: receipt.shareSlug,
        image11Url: receipt.image11Url,
        image45Url: receipt.image45Url,
        image916Url: receipt.image916Url,
        watermark: receipt.watermark,
        specJson: receipt.specJson,
        createdAt: receipt.createdAt.toISOString(),
        expiresAt: receipt.expiresAt.toISOString(),
      }}
      isCompareMode={compare === '1'}
    />
  )
}
