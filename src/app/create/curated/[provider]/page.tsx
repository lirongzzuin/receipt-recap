import { notFound } from 'next/navigation'
import { auth } from '@/lib/auth'
import CuratedCreatePage from '@/components/receipt/CuratedCreatePage'
import { PROVIDER_CONFIGS } from '@/lib/providers'

interface Props {
  params: Promise<{ provider: string }>
}

export default async function CuratedPage({ params }: Props) {
  const { provider } = await params
  const config = PROVIDER_CONFIGS[provider]

  if (!config || config.mode !== 'curated') {
    notFound()
  }

  const session = await auth()
  return <CuratedCreatePage provider={provider} config={config} session={session} />
}

export async function generateMetadata({ params }: Props) {
  const { provider } = await params
  const config = PROVIDER_CONFIGS[provider]
  return {
    title: `${config?.nameKo ?? provider} 취향영수증 만들기`,
    description: `${config?.nameKo ?? provider}에서 나의 취향을 영수증으로 만들어보세요`,
  }
}
