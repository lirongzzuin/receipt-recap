import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { prisma } from '@/lib/prisma'
import ComparePage from '@/components/receipt/ComparePage'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

  return {
    title: '취향 비교 영수증 | 취향영수증',
    description: '두 사람의 취향 영수증을 비교해보세요! 🔥',
    openGraph: {
      title: '취향 비교 영수증 ⚡',
      description: '우리의 취향이 얼마나 다를까? 직접 확인해봐! 🧾',
      url: `${appUrl}/compare/${slug}`,
      type: 'website',
    },
  }
}

export default async function ComparePageRoute({ params }: Props) {
  const { slug } = await params

  const compare = await prisma.compare.findUnique({
    where: { shareSlug: slug },
    include: {
      receiptA: true,
      receiptB: true,
    },
  })

  if (!compare || new Date(compare.expiresAt) < new Date()) {
    notFound()
  }

  return (
    <ComparePage
      compare={{
        id: compare.id,
        shareSlug: compare.shareSlug,
        receiptA: {
          id: compare.receiptA.id,
          provider: compare.receiptA.provider,
          shareSlug: compare.receiptA.shareSlug,
          image916Url: compare.receiptA.image916Url,
          image45Url: compare.receiptA.image45Url,
        },
        receiptB: compare.receiptB
          ? {
              id: compare.receiptB.id,
              provider: compare.receiptB.provider,
              shareSlug: compare.receiptB.shareSlug,
              image916Url: compare.receiptB.image916Url,
              image45Url: compare.receiptB.image45Url,
            }
          : null,
        expiresAt: compare.expiresAt.toISOString(),
      }}
    />
  )
}
