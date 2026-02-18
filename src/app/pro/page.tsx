import { auth } from '@/lib/auth'
import ProPage from '@/components/payment/ProPage'

export const metadata = {
  title: '플랜 선택 | 취향영수증',
  description: '취향영수증 구독 플랜을 선택하세요',
}

export default async function Pro() {
  const session = await auth()
  return <ProPage session={session} />
}
