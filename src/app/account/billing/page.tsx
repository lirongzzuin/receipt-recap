import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import BillingPage from '@/components/payment/BillingPage'

export const metadata = { title: '구독 관리 | 취향영수증' }

export default async function Billing() {
  const session = await auth()
  if (!session?.user) {
    redirect('/login')
  }
  return <BillingPage session={session} />
}
